import { Injectable, BadRequestException } from '@nestjs/common';
import { AwsService } from '../aws/aws.service';
import { PutCommand, QueryCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { AuthenticatedUser } from '../auth/cognito-auth.guard';

export interface DictationBlockDto {
  id: string;
  speaker: string;
  speakerCode?: string;
  text: string;
  timestamp: string;
}

export interface SaveDictationDto {
  title: string;
  language: string;
  speaker1Name?: string;
  speaker2Name?: string;
  blocks: DictationBlockDto[];
}

@Injectable()
export class DictationService {
  private transcriptionsTableName =
    process.env.TRANSCRIPTIONS_TABLE_NAME ||
    'nestjs-serverless-backend-transcriptions-dev';
  private bucketName =
    process.env.USER_STORAGE_BUCKET_NAME ||
    'nestjs-serverless-backend-user-storage-dev';

  constructor(private readonly awsService: AwsService) {}

  async saveDictationSession(user: AuthenticatedUser, dto: SaveDictationDto) {
    const dynamoDocClient = this.awsService.getDynamoDocClient();

    const transcriptionId = `dict_${Date.now()}`;
    const createdAt = new Date().toISOString();

    const dictationEntry = {
      userId: user.userId,
      createdAt,
      id: transcriptionId,
      type: 'dictation',
      status: 'saved',
      title:
        dto.title ||
        `Dictado ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      language: dto.language || 'es',
      speaker1Name: dto.speaker1Name || 'Médico',
      speaker2Name: dto.speaker2Name || 'Paciente',
      blocks: dto.blocks || [],
      s3AudioBucket: this.bucketName,
      s3AudioKey: '', // se actualizará tras la subida directa desde el navegador
    };

    try {
      await dynamoDocClient.send(
        new PutCommand({
          TableName: this.transcriptionsTableName,
          Item: dictationEntry,
        }),
      );
      return {
        message: 'Transcripción guardada correctamente en DynamoDB',
        transcriptionId,
        dictation: dictationEntry,
      };
    } catch (error: any) {
      throw new BadRequestException(
        `Error al guardar transcripción en DynamoDB: ${error.message}`,
      );
    }
  }

  async getDictationSessions(
    user: AuthenticatedUser,
    startDate?: string,
    endDate?: string,
  ) {
    const dynamoDocClient = this.awsService.getDynamoDocClient();

    try {
      let keyConditionExpression = 'userId = :u';
      const expressionAttributeValues: Record<string, any> = {
        ':u': user.userId,
      };

      if (startDate && endDate) {
        keyConditionExpression += ' AND createdAt BETWEEN :start AND :end';
        expressionAttributeValues[':start'] = startDate;
        expressionAttributeValues[':end'] = endDate;
      } else if (startDate) {
        keyConditionExpression += ' AND createdAt >= :start';
        expressionAttributeValues[':start'] = startDate;
      }

      const result = await dynamoDocClient.send(
        new QueryCommand({
          TableName: this.transcriptionsTableName,
          KeyConditionExpression: keyConditionExpression,
          ExpressionAttributeValues: expressionAttributeValues,
          ScanIndexForward: false, // más recientes primero
        }),
      );

      return result.Items || [];
    } catch (error: any) {
      throw new BadRequestException(
        `Error al consultar transcripciones en DynamoDB: ${error.message}`,
      );
    }
  }

  async getAudioUploadUrl(
    user: AuthenticatedUser,
    transcriptionId: string,
    mimeType: string,
  ) {
    const s3Client = this.awsService.getS3Client();
    const dynamoDocClient = this.awsService.getDynamoDocClient();

    const ext = mimeType?.includes('wav') ? 'wav' : 'webm';
    const s3AudioKey = `users/${user.userId}/dictados/${transcriptionId}.${ext}`;

    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: s3AudioKey,
    });

    try {
      const presignedUrl = await getSignedUrl(s3Client, command, {
        expiresIn: 300,
      }); // 5 minutos

      // Actualizar s3AudioKey en DynamoDB para que quede registrado
      try {
        const queryResult = await dynamoDocClient.send(
          new QueryCommand({
            TableName: this.transcriptionsTableName,
            KeyConditionExpression: 'userId = :u',
            FilterExpression: 'id = :id',
            ExpressionAttributeValues: {
              ':u': user.userId,
              ':id': transcriptionId,
            },
            Limit: 1,
          }),
        );

        if (queryResult.Items && queryResult.Items.length > 0) {
          const item = queryResult.Items[0];
          await dynamoDocClient.send(
            new UpdateCommand({
              TableName: this.transcriptionsTableName,
              Key: { userId: user.userId, createdAt: item.createdAt },
              UpdateExpression: 'SET s3AudioKey = :key',
              ExpressionAttributeValues: { ':key': s3AudioKey },
            }),
          );
        }
      } catch (updateErr: any) {
        console.warn(
          `No se pudo actualizar s3AudioKey en DynamoDB: ${updateErr.message}`,
        );
      }

      return {
        uploadUrl: presignedUrl,
        s3Key: s3AudioKey,
        bucket: this.bucketName,
        expiresIn: 300,
      };
    } catch (error: any) {
      throw new BadRequestException(
        `Error al generar URL firmada de S3: ${error.message}`,
      );
    }
  }
}
