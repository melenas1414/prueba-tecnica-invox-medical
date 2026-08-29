import { Injectable, BadRequestException } from '@nestjs/common';
import { AwsService } from '../aws/aws.service';
import { PutCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import { AuthenticatedUser } from './cognito-auth.guard';

export interface SaveProfileDto {
  fullName?: string;
  specialty?: string;
  organization?: string;
  preferredLanguage?: string;
}

@Injectable()
export class AuthService {
  private tableName =
    process.env.USERS_TABLE_NAME || 'nestjs-serverless-backend-users-dev';
  private bucketName =
    process.env.USER_STORAGE_BUCKET_NAME ||
    'nestjs-serverless-backend-user-storage-dev';

  constructor(private readonly awsService: AwsService) {}

  async getMyProfile(user: AuthenticatedUser) {
    const dynamoDocClient = this.awsService.getDynamoDocClient();
    const userFolder = `users/${user.userId}/`;

    try {
      const result = await dynamoDocClient.send(
        new GetCommand({
          TableName: this.tableName,
          Key: { userId: user.userId },
        }),
      );

      if (!result.Item) {
        return {
          userId: user.userId,
          email: user.email,
          fullName: '',
          specialty: '',
          organization: '',
          preferredLanguage: 'es-ES',
          s3Bucket: this.bucketName,
          s3Folder: userFolder,
        };
      }

      return {
        ...result.Item,
        s3Bucket: this.bucketName,
        s3Folder: userFolder,
      };
    } catch (error: any) {
      throw new BadRequestException(
        `Error al consultar perfil en DynamoDB: ${error.message}`,
      );
    }
  }

  async saveMyProfile(user: AuthenticatedUser, dto: SaveProfileDto) {
    const dynamoDocClient = this.awsService.getDynamoDocClient();
    const userFolder = `users/${user.userId}/`;

    const existing = await this.getMyProfile(user);

    const userProfile = {
      ...existing,
      userId: user.userId,
      email: user.email,
      fullName: dto.fullName !== undefined ? dto.fullName : existing.fullName,
      specialty:
        dto.specialty !== undefined ? dto.specialty : existing.specialty,
      organization:
        dto.organization !== undefined
          ? dto.organization
          : existing.organization,
      preferredLanguage:
        dto.preferredLanguage !== undefined
          ? dto.preferredLanguage
          : existing.preferredLanguage,
      s3Bucket: this.bucketName,
      s3Folder: userFolder,
      updatedAt: new Date().toISOString(),
    };

    try {
      await dynamoDocClient.send(
        new PutCommand({
          TableName: this.tableName,
          Item: userProfile,
        }),
      );
      return {
        message: 'Perfil guardado correctamente en DynamoDB',
        userProfile,
      };
    } catch (error: any) {
      throw new BadRequestException(
        `Error al guardar perfil en DynamoDB: ${error.message}`,
      );
    }
  }
}
