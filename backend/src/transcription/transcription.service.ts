import { Injectable, BadRequestException } from '@nestjs/common';
import { AwsService } from '../aws/aws.service';
import { PutCommand, QueryCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { InvokeCommand, LambdaClient } from '@aws-sdk/client-lambda';
import { AuthenticatedUser } from '../auth/cognito-auth.guard';
import type { TranscriptionProcessorEvent } from '../transcription-processor';

export interface CreateJobDto {
  transcriptionId?: string;
  s3Key: string;
  title?: string;
  language: string;
  speakerCount: number;
  speaker1Name?: string;
  speaker2Name?: string;
  speaker3Name?: string;
  speaker4Name?: string;
}

@Injectable()
export class TranscriptionService {
  private readonly transcriptionsTableName =
    process.env.TRANSCRIPTIONS_TABLE_NAME ||
    'nestjs-serverless-backend-transcriptions-dev';
  private readonly bucketName =
    process.env.USER_STORAGE_BUCKET_NAME ||
    'nestjs-serverless-backend-user-storage-dev';
  private readonly speechmaticsApiKey =
    process.env.SPEECHMATICS_API_KEY || '';
  private readonly speechmaticsBatchUrl =
    'https://asr.api.speechmatics.com/v2/jobs/';

  // Nombre de la función Lambda del procesador (definida en serverless.yml)
  private readonly processorFunctionName =
    process.env.TRANSCRIPTION_PROCESSOR_FUNCTION_NAME ||
    'nestjs-serverless-backend-dev-transcriptionProcessor';

  // URL pública base de la app para webhooks (opcional en producción)
  private readonly webhookBaseUrl =
    process.env.WEBHOOK_BASE_URL || '';

  // Clave secreta para autenticar peticiones del webhook de Speechmatics
  private readonly webhookSecret =
    process.env.SPEECHMATICS_WEBHOOK_SECRET || 'dev-webhook-secret';

  constructor(private readonly awsService: AwsService) {}

  // ─────────────────────────────────────────────────────────────────────────
  // 1. Presigned URL para subida directa desde el navegador a S3
  // ─────────────────────────────────────────────────────────────────────────
  async getUploadUrl(
    user: AuthenticatedUser,
    filename: string,
    mimeType: string,
  ) {
    const s3Client = this.awsService.getS3Client();
    const ext = filename.split('.').pop()?.toLowerCase() || 'bin';
    const transcriptionId = `trans_${Date.now()}`;
    const s3Key = `users/${user.userId}/transcripciones/${transcriptionId}.${ext}`;

    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: s3Key,
    });

    const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 600 });
    return { uploadUrl, s3Key, transcriptionId };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 2. Crear job: guarda en DynamoDB como "pending" e invoca Lambda asíncrono
  // ─────────────────────────────────────────────────────────────────────────
  async createJob(user: AuthenticatedUser, dto: CreateJobDto) {
    const dynamoDocClient = this.awsService.getDynamoDocClient();

    const transcriptionId = dto.transcriptionId || `trans_${Date.now()}`;
    const createdAt = new Date().toISOString();

    const entry = {
      userId: user.userId,
      createdAt,
      id: transcriptionId,
      type: 'manual_transcription',
      status: 'pending',
      title:
        dto.title ||
        `Transcripción ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      language: dto.language || 'es',
      speakerCount: dto.speakerCount || 1,
      speaker1Name: dto.speaker1Name || 'Hablante 1',
      speaker2Name: dto.speaker2Name || 'Hablante 2',
      speaker3Name: dto.speaker3Name || 'Hablante 3',
      speaker4Name: dto.speaker4Name || 'Hablante 4',
      s3AudioBucket: this.bucketName,
      s3AudioKey: dto.s3Key,
      speechmaticsJobId: '',
      blocks: [],
      completedAt: null,
    };

    // Guardar en DynamoDB primero (respuesta rápida al cliente)
    await dynamoDocClient.send(
      new PutCommand({
        TableName: this.transcriptionsTableName,
        Item: entry,
      }),
    );

    // Invocar Lambda procesador de forma asíncrona (fire-and-forget)
    const processorPayload: TranscriptionProcessorEvent = {
      userId: user.userId,
      email: user.email,
      transcriptionId,
      s3Key: dto.s3Key,
      title: entry.title,
      language: entry.language,
      speakerCount: entry.speakerCount,
      speaker1Name: entry.speaker1Name,
      speaker2Name: entry.speaker2Name,
      speaker3Name: entry.speaker3Name,
      speaker4Name: entry.speaker4Name,
    };

    // Invocar Lambda procesador asíncronamente
    try {
      if (process.env.IS_OFFLINE || !process.env.AWS_LAMBDA_FUNCTION_NAME) {
        console.log('[TranscriptionService] Modo local u offline: ejecutando processJobAsync en segundo plano.');
        setImmediate(() => {
          this.processJobAsync(user, processorPayload).catch((err) => {
            console.error('[TranscriptionService] Error en processJobAsync local:', err);
          });
        });
      } else {
        const endpoint = process.env.AWS_ENDPOINT_URL || 'http://localhost:4566';
        const region = process.env.AWS_REGION || 'us-east-1';
        const lambdaClient = new LambdaClient({
          region,
          endpoint,
          credentials: { accessKeyId: 'test', secretAccessKey: 'test' },
        });

        await lambdaClient.send(
          new InvokeCommand({
            FunctionName: this.processorFunctionName,
            InvocationType: 'Event',
            Payload: Buffer.from(JSON.stringify(processorPayload)),
          }),
        );
        console.log('[TranscriptionService] Lambda procesador invocado para:', transcriptionId);
      }
    } catch (err: any) {
      console.warn('[TranscriptionService] Invocación remota de Lambda no disponible. Ejecutando asíncronamente en proceso local:', err.message);
      setImmediate(() => {
        this.processJobAsync(user, processorPayload).catch((e) => {
          console.error('[TranscriptionService] Error en fallback de processJobAsync:', e);
        });
      });
    }

    return { transcriptionId, createdAt, status: 'pending' };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 3. Lógica pesada: descarga S3 + submit Speechmatics (ejecutado en el Lambda procesador)
  // ─────────────────────────────────────────────────────────────────────────
  async processJobAsync(
    user: Pick<AuthenticatedUser, 'userId' | 'email'>,
    payload: TranscriptionProcessorEvent,
  ) {
    const s3Client = this.awsService.getS3Client();
    const dynamoDocClient = this.awsService.getDynamoDocClient();

    const updateStatus = async (
      createdAt: string,
      status: string,
      extra: Record<string, any> = {},
    ) => {
      const setExpressions = ['#s = :status', ...Object.keys(extra).map((k) => `${k} = :${k}`)];
      const values: Record<string, any> = { ':status': status };
      for (const [k, v] of Object.entries(extra)) {
        values[`:${k}`] = v;
      }
      await dynamoDocClient.send(
        new UpdateCommand({
          TableName: this.transcriptionsTableName,
          Key: { userId: user.userId, createdAt },
          UpdateExpression: `SET ${setExpressions.join(', ')}`,
          ExpressionAttributeNames: { '#s': 'status' },
          ExpressionAttributeValues: values,
        }),
      );
    };

    // Buscar el createdAt exacto del item
    const queryResult = await dynamoDocClient.send(
      new QueryCommand({
        TableName: this.transcriptionsTableName,
        KeyConditionExpression: 'userId = :u',
        FilterExpression: 'id = :id',
        ExpressionAttributeValues: {
          ':u': user.userId,
          ':id': payload.transcriptionId,
        },
      }),
    );
    const item = queryResult.Items?.[0];
    if (!item) {
      throw new Error(`Item ${payload.transcriptionId} no encontrado en DynamoDB`);
    }
    const createdAt: string = item.createdAt;

    // Descargar audio de S3
    let audioBuffer: Buffer;
    try {
      const s3Res = await s3Client.send(
        new GetObjectCommand({ Bucket: this.bucketName, Key: payload.s3Key }),
      );
      const chunks: Uint8Array[] = [];
      for await (const chunk of s3Res.Body as AsyncIterable<Uint8Array>) {
        chunks.push(chunk);
      }
      audioBuffer = Buffer.concat(chunks);
      console.log(`[Processor] Audio descargado de S3: ${audioBuffer.byteLength} bytes`);
    } catch (err: any) {
      await updateStatus(createdAt, 'error');
      throw new Error(`Error descargando S3: ${err.message}`);
    }

    // Construir config Speechmatics
    const transcriptionConfig: Record<string, any> = {
      language: payload.language || 'es',
      operating_point: 'enhanced',
      diarization: payload.speakerCount > 1 ? 'speaker' : 'none',
    };

    const jobConfig: Record<string, any> = {
      type: 'transcription',
      transcription_config: transcriptionConfig,
    };

    // Si hay WEBHOOK_BASE_URL configurada, añadir notification_config para aviso directo
    if (this.webhookBaseUrl) {
      jobConfig.notification_config = [
        {
          url: `${this.webhookBaseUrl}/transcription/webhook`,
          auth_headers: { 'x-webhook-secret': this.webhookSecret },
          contents: ['transcript'],
        },
      ];
      console.log(`[Processor] Webhook configurado: ${this.webhookBaseUrl}/transcription/webhook`);
    }

    // Enviar a Speechmatics
    let speechmaticsJobId: string;
    try {
      const formData = new FormData();
      const filename = payload.s3Key.split('/').pop() || 'audio.bin';
      const ext = filename.split('.').pop()?.toLowerCase() || '';
      const mimeTypeMap: Record<string, string> = {
        mp3: 'audio/mpeg',
        wav: 'audio/wav',
        ogg: 'audio/ogg',
        m4a: 'audio/mp4',
        mp4: 'video/mp4',
        webm: 'audio/webm',
      };
      const mimeType = mimeTypeMap[ext] || 'audio/mpeg';

      const fileBlob = new Blob([new Uint8Array(audioBuffer)], { type: mimeType });
      formData.append('data_file', fileBlob, filename);
      formData.append('config', JSON.stringify(jobConfig));

      const response = await fetch(this.speechmaticsBatchUrl, {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.speechmaticsApiKey}` },
        body: formData,
      });

      const responseText = await response.text();
      console.log(`[Processor] Speechmatics status=${response.status} body=${responseText}`);

      if (!response.ok) {
        let userError = `Speechmatics ${response.status}: ${responseText}`;
        if (responseText.includes('invalid audio') || responseText.includes('Job rejected due to invalid audio')) {
          userError = 'El archivo de audio no tiene un formato válido o está dañado. Formatos soportados: MP3, WAV, M4A, OGG, MP4.';
        }
        await updateStatus(createdAt, 'error', { errorMessage: userError });
        throw new Error(userError);
      }

      speechmaticsJobId = JSON.parse(responseText).id;
    } catch (err: any) {
      const msg = err.message.includes('formato válido') ? err.message : `Error enviando a Speechmatics: ${err.message}`;
      await updateStatus(createdAt, 'error', { errorMessage: msg });
      throw new Error(msg);
    }

    // Actualizar DynamoDB con speechmaticsJobId y status "running"
    await updateStatus(createdAt, 'running', { speechmaticsJobId });
    console.log(`[Processor] Job creado en Speechmatics: ${speechmaticsJobId}`);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Guardar resultado de transcript en DynamoDB (usado por webhook y poller)
  // ─────────────────────────────────────────────────────────────────────────
  async saveTranscriptResult(
    userId: string,
    speechmaticsJobId: string,
    rawResults: any[],
  ): Promise<any[]> {
    const dynamoDocClient = this.awsService.getDynamoDocClient();

    // Agrupar por hablante
    const blocks: any[] = [];
    for (const item of rawResults) {
      const alt = item.alternatives?.[0];
      if (!alt?.content) continue;
      const speakerCode = alt.speaker || 'S1';
      const last = blocks[blocks.length - 1];
      if (last && last.speakerCode === speakerCode) {
        last.text += ' ' + alt.content;
      } else {
        blocks.push({
          id: `sm_batch_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
          speakerCode,
          speaker: speakerCode,
          text: alt.content,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit', minute: '2-digit', second: '2-digit',
          }),
        });
      }
    }

    // Actualizar DynamoDB
    try {
      const queryResult = await dynamoDocClient.send(
        new QueryCommand({
          TableName: this.transcriptionsTableName,
          KeyConditionExpression: 'userId = :u',
          FilterExpression: 'speechmaticsJobId = :jid',
          ExpressionAttributeValues: { ':u': userId, ':jid': speechmaticsJobId },
        }),
      );
      if (queryResult.Items?.[0]) {
        const { createdAt } = queryResult.Items[0];
        await dynamoDocClient.send(
          new UpdateCommand({
            TableName: this.transcriptionsTableName,
            Key: { userId, createdAt },
            UpdateExpression: 'SET #s = :done, blocks = :blocks, completedAt = :ca',
            ExpressionAttributeNames: { '#s': 'status' },
            ExpressionAttributeValues: {
              ':done': 'done',
              ':blocks': blocks,
              ':ca': new Date().toISOString(),
            },
          }),
        );
        console.log(`[saveTranscriptResult] Job ${speechmaticsJobId} guardado con ${blocks.length} bloques.`);
      }
    } catch (err: any) {
      console.warn(`[saveTranscriptResult] Error actualizando DynamoDB: ${err.message}`);
    }

    return blocks;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Poller periódico: comprueba jobs "running" y procesa los completados
  // ─────────────────────────────────────────────────────────────────────────
  async checkPendingJobs(): Promise<{ checked: number; completed: number }> {
    // Si WEBHOOK_BASE_URL está configurado y no se ha forzado ENABLE_JOB_CHECKER=true,
    // se omite el poller periódico para no saturar con peticiones innecesarias.
    const enableChecker = process.env.ENABLE_JOB_CHECKER === 'true';
    if (this.webhookBaseUrl && !enableChecker) {
      console.log('[JobChecker] Omitido: WEBHOOK_BASE_URL está activo y ENABLE_JOB_CHECKER no es true.');
      return { checked: 0, completed: 0 };
    }

    const dynamoDocClient = this.awsService.getDynamoDocClient();
    let checked = 0;
    let completed = 0;

    console.log('[JobChecker] Iniciando comprobación de jobs pendientes...');

    let lastKey: Record<string, any> | undefined;
    do {
      const scanResult = await dynamoDocClient.send(
        new (await import('@aws-sdk/lib-dynamodb')).ScanCommand({
          TableName: this.transcriptionsTableName,
          FilterExpression: '#s = :running AND attribute_exists(speechmaticsJobId)',
          ExpressionAttributeNames: { '#s': 'status' },
          ExpressionAttributeValues: { ':running': 'running' },
          ExclusiveStartKey: lastKey,
          Limit: 50,
        }),
      );

      for (const item of (scanResult.Items || [])) {
        if (!item.speechmaticsJobId) continue;
        checked++;

        try {
          const statusRes = await fetch(
            `${this.speechmaticsBatchUrl}${item.speechmaticsJobId}`,
            { headers: { Authorization: `Bearer ${this.speechmaticsApiKey}` } },
          );
          const statusData = await statusRes.json();
          const smStatus = statusData?.job?.status || statusData?.status;

          if (smStatus === 'done') {
            const transcriptRes = await fetch(
              `${this.speechmaticsBatchUrl}${item.speechmaticsJobId}/transcript?format=json-v2`,
              { headers: { Authorization: `Bearer ${this.speechmaticsApiKey}` } },
            );
            const transcriptData = await transcriptRes.json();
            await this.saveTranscriptResult(
              item.userId,
              item.speechmaticsJobId,
              transcriptData.results || [],
            );
            completed++;
          } else if (smStatus === 'rejected' || smStatus === 'deleted') {
            await dynamoDocClient.send(
              new UpdateCommand({
                TableName: this.transcriptionsTableName,
                Key: { userId: item.userId, createdAt: item.createdAt },
                UpdateExpression: 'SET #s = :err',
                ExpressionAttributeNames: { '#s': 'status' },
                ExpressionAttributeValues: { ':err': 'error' },
              }),
            );
          }
        } catch (err: any) {
          console.warn(`[JobChecker] Error comprobando job ${item.speechmaticsJobId}: ${err.message}`);
        }
      }

      lastKey = scanResult.LastEvaluatedKey as Record<string, any> | undefined;
    } while (lastKey);

    console.log(`[JobChecker] Completado: ${checked} comprobados, ${completed} finalizados.`);
    return { checked, completed };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Procesar payload del webhook público de Speechmatics
  // ─────────────────────────────────────────────────────────────────────────
  async processWebhookPayload(
    speechmaticsJobId: string,
    userId: string,
    rawResults: any[],
  ): Promise<void> {
    const dynamoDocClient = this.awsService.getDynamoDocClient();

    // Si no vino userId directo en la petición, buscamos en DynamoDB por speechmaticsJobId
    if (!userId) {
      const scanResult = await dynamoDocClient.send(
        new (await import('@aws-sdk/lib-dynamodb')).ScanCommand({
          TableName: this.transcriptionsTableName,
          FilterExpression: 'speechmaticsJobId = :jid',
          ExpressionAttributeValues: { ':jid': speechmaticsJobId },
        }),
      );
      userId = scanResult.Items?.[0]?.userId || '';
    }

    if (!userId) {
      console.warn(`[Webhook] No se encontró registro en DynamoDB para jobId=${speechmaticsJobId}`);
      return;
    }

    // Si no vinieron resultados directos en el webhook, los descargamos de Speechmatics
    let results = rawResults;
    if (!results || results.length === 0) {
      try {
        const transcriptRes = await fetch(
          `${this.speechmaticsBatchUrl}${speechmaticsJobId}/transcript?format=json-v2`,
          { headers: { Authorization: `Bearer ${this.speechmaticsApiKey}` } },
        );
        const transcriptData = await transcriptRes.json();
        results = transcriptData.results || [];
      } catch (err: any) {
        console.error(`[Webhook] Error obteniendo transcript para ${speechmaticsJobId}: ${err.message}`);
        return;
      }
    }

    await this.saveTranscriptResult(userId, speechmaticsJobId, results);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Consultar estado pendiente por transcriptionId (para polling del frontend)
  // ─────────────────────────────────────────────────────────────────────────


  // ─────────────────────────────────────────────────────────────────────────
  // Verificar y actualizar de forma manual/periódica las transcripciones del usuario
  // ─────────────────────────────────────────────────────────────────────────
  async verifyUserPendingJobs(user: AuthenticatedUser) {
    const dynamoDocClient = this.awsService.getDynamoDocClient();
    try {
      const queryResult = await dynamoDocClient.send(
        new QueryCommand({
          TableName: this.transcriptionsTableName,
          KeyConditionExpression: 'userId = :u',
          ExpressionAttributeValues: { ':u': user.userId },
          ScanIndexForward: false,
          Limit: 20,
        }),
      );

      const items = queryResult.Items || [];

      for (const item of items) {
        if (item.status === 'running' && item.speechmaticsJobId) {
          try {
            const statusRes = await fetch(
              `${this.speechmaticsBatchUrl}${item.speechmaticsJobId}`,
              { headers: { Authorization: `Bearer ${this.speechmaticsApiKey}` } },
            );
            const statusData = await statusRes.json();
            const smStatus = statusData?.job?.status || statusData?.status;

            if (smStatus === 'done') {
              const transcriptRes = await fetch(
                `${this.speechmaticsBatchUrl}${item.speechmaticsJobId}/transcript?format=json-v2`,
                { headers: { Authorization: `Bearer ${this.speechmaticsApiKey}` } },
              );
              const transcriptData = await transcriptRes.json();
              const blocks = await this.saveTranscriptResult(
                user.userId,
                item.speechmaticsJobId,
                transcriptData.results || [],
              );
              item.status = 'done';
              item.blocks = blocks;
            } else if (smStatus === 'rejected' || smStatus === 'deleted') {
              item.status = 'error';
            }
          } catch (e: any) {
            console.warn(`[verifyUserPendingJobs] Error verificando job ${item.speechmaticsJobId}: ${(e as any).message}`);
          }
        }
      }

      return items;
    } catch (err: any) {
      throw new BadRequestException(`Error al verificar transcripciones: ${err.message}`);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Consultar estado pendiente por transcriptionId (para polling del frontend)
  // ─────────────────────────────────────────────────────────────────────────
  async getPendingStatus(user: AuthenticatedUser, transcriptionId: string) {
    const dynamoDocClient = this.awsService.getDynamoDocClient();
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
        }),
      );
      const item = queryResult.Items?.[0];
      if (!item) {
        return { status: 'not_found' };
      }
      return {
        status: item.status,
        speechmaticsJobId: item.speechmaticsJobId || null,
        blocks: item.blocks || [],
        errorMessage: item.errorMessage || null,
      };
    } catch (err: any) {
      throw new BadRequestException(`Error al consultar estado: ${err.message}`);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 4. Consultar estado del job
  // ─────────────────────────────────────────────────────────────────────────
  async getJobStatus(_user: AuthenticatedUser, speechmaticsJobId: string) {
    try {
      const response = await fetch(
        `${this.speechmaticsBatchUrl}${speechmaticsJobId}`,
        { headers: { Authorization: `Bearer ${this.speechmaticsApiKey}` } },
      );
      const data = await response.json();
      const status = data?.job?.status || data?.status || 'unknown';
      return { speechmaticsJobId, status };
    } catch (err: any) {
      throw new BadRequestException(`Error al consultar estado: ${err.message}`);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 5. Obtener resultado y guardar en DynamoDB
  // ─────────────────────────────────────────────────────────────────────────
  async getJobResult(user: AuthenticatedUser, speechmaticsJobId: string) {
    const dynamoDocClient = this.awsService.getDynamoDocClient();

    let results: any[];
    try {
      const response = await fetch(
        `${this.speechmaticsBatchUrl}${speechmaticsJobId}/transcript?format=json-v2`,
        { headers: { Authorization: `Bearer ${this.speechmaticsApiKey}` } },
      );
      if (!response.ok) {
        throw new Error(`status ${response.status}`);
      }
      const data = await response.json();
      results = data.results || [];
    } catch (err: any) {
      throw new BadRequestException(`Error al obtener transcripción: ${err.message}`);
    }

    // Agrupar por hablante (igual que dictado en vivo)
    const blocks: any[] = [];
    for (const item of results) {
      const alt = item.alternatives?.[0];
      if (!alt?.content) continue;
      const speakerCode = alt.speaker || 'S1';
      const last = blocks[blocks.length - 1];
      if (last && last.speakerCode === speakerCode) {
        last.text += ' ' + alt.content;
      } else {
        blocks.push({
          id: `sm_batch_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
          speakerCode,
          speaker: speakerCode,
          text: alt.content,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
        });
      }
    }

    // Actualizar DynamoDB
    try {
      const queryResult = await dynamoDocClient.send(
        new QueryCommand({
          TableName: this.transcriptionsTableName,
          KeyConditionExpression: 'userId = :u',
          FilterExpression: 'speechmaticsJobId = :jid',
          ExpressionAttributeValues: { ':u': user.userId, ':jid': speechmaticsJobId },
        }),
      );
      if (queryResult.Items?.[0]) {
        const { createdAt } = queryResult.Items[0];
        await dynamoDocClient.send(
          new UpdateCommand({
            TableName: this.transcriptionsTableName,
            Key: { userId: user.userId, createdAt },
            UpdateExpression: 'SET #s = :done, blocks = :blocks, completedAt = :ca',
            ExpressionAttributeNames: { '#s': 'status' },
            ExpressionAttributeValues: {
              ':done': 'done',
              ':blocks': blocks,
              ':ca': new Date().toISOString(),
            },
          }),
        );
      }
    } catch (err: any) {
      console.warn(`No se pudo actualizar resultado en DynamoDB: ${err.message}`);
    }

    return { blocks };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 5. Historial completo de dictados y transcripciones del usuario
  // ─────────────────────────────────────────────────────────────────────────
  async getUserHistory(
    user: AuthenticatedUser,
    options?: {
      type?: string;
      status?: string;
      startDate?: string;
      endDate?: string;
      search?: string;
    },
  ) {
    const dynamoDocClient = this.awsService.getDynamoDocClient();
    try {
      let keyConditionExpression = 'userId = :u';
      const expressionAttributeValues: Record<string, any> = {
        ':u': user.userId,
      };

      if (options?.startDate && options?.endDate) {
        keyConditionExpression += ' AND createdAt BETWEEN :start AND :end';
        expressionAttributeValues[':start'] = options.startDate;
        expressionAttributeValues[':end'] = options.endDate;
      } else if (options?.startDate) {
        keyConditionExpression += ' AND createdAt >= :start';
        expressionAttributeValues[':start'] = options.startDate;
      }

      const result = await dynamoDocClient.send(
        new QueryCommand({
          TableName: this.transcriptionsTableName,
          KeyConditionExpression: keyConditionExpression,
          ExpressionAttributeValues: expressionAttributeValues,
          ScanIndexForward: false, // más recientes primero
        }),
      );

      let items = result.Items || [];

      // Filtrado en memoria por tipo, status o término de búsqueda
      if (options?.type && options.type !== 'all') {
        items = items.filter((item) => {
          if (options.type === 'dictation') return item.type === 'dictation' || item.id?.startsWith('dict_');
          if (options.type === 'manual') return item.type === 'manual_transcription' || item.id?.startsWith('trans_');
          return true;
        });
      }

      if (options?.status && options.status !== 'all') {
        items = items.filter((item) => item.status === options.status);
      }

      if (options?.search && options.search.trim()) {
        const query = options.search.toLowerCase().trim();
        items = items.filter((item) => {
          const titleMatch = item.title?.toLowerCase().includes(query);
          const blockMatch = item.blocks?.some((b: any) =>
            b.text?.toLowerCase().includes(query),
          );
          return titleMatch || blockMatch;
        });
      }

      return items;
    } catch (err: any) {
      throw new BadRequestException(
        `Error al obtener historial: ${err.message}`,
      );
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 6. Obtener URL firmada de descarga para el audio alojado en S3
  // ─────────────────────────────────────────────────────────────────────────
  async getAudioDownloadUrl(user: AuthenticatedUser, id: string) {
    const s3Client = this.awsService.getS3Client();
    const dynamoDocClient = this.awsService.getDynamoDocClient();

    try {
      const queryResult = await dynamoDocClient.send(
        new QueryCommand({
          TableName: this.transcriptionsTableName,
          KeyConditionExpression: 'userId = :u',
          ExpressionAttributeValues: {
            ':u': user.userId,
          },
        }),
      );

      const items = queryResult.Items || [];
      const item = items.find((i: any) => i.id === id || i.createdAt === id);
      if (!item) {
        throw new BadRequestException(`Sesión no encontrada (${id})`);
      }

      const s3Key = item.s3AudioKey;
      if (!s3Key) {
        throw new BadRequestException('Esta sesión no tiene un archivo de audio guardado');
      }

      const ext = s3Key.split('.').pop() || 'mp3';
      const filename = `${item.title || 'audio'}.${ext}`;

      const command = new GetObjectCommand({
        Bucket: item.s3AudioBucket || this.bucketName,
        Key: s3Key,
        ResponseContentDisposition: `attachment; filename="${filename}"`,
      });

      const downloadUrl = await getSignedUrl(s3Client, command, { expiresIn: 600 });
      return { downloadUrl, filename, s3Key };
    } catch (err: any) {
      throw new BadRequestException(`Error al generar URL de descarga: ${err.message}`);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 7. Limpiar todo el historial de reproducciones / sesiones del usuario
  // ─────────────────────────────────────────────────────────────────────────
  async clearUserHistory(user: AuthenticatedUser) {
    const dynamoDocClient = this.awsService.getDynamoDocClient();
    try {
      const queryResult = await dynamoDocClient.send(
        new QueryCommand({
          TableName: this.transcriptionsTableName,
          KeyConditionExpression: 'userId = :u',
          ExpressionAttributeValues: { ':u': user.userId },
        }),
      );

      const items = queryResult.Items || [];
      let deleted = 0;

      const { DeleteCommand } = await import('@aws-sdk/lib-dynamodb');

      for (const item of items) {
        if (item.userId && item.createdAt) {
          await dynamoDocClient.send(
            new DeleteCommand({
              TableName: this.transcriptionsTableName,
              Key: { userId: item.userId, createdAt: item.createdAt },
            }),
          );
          deleted++;
        }
      }

      console.log(`[ClearHistory] Se han eliminado ${deleted} sesiones del usuario ${user.userId}`);
      return { ok: true, deletedCount: deleted };
    } catch (err: any) {
      throw new BadRequestException(`Error al limpiar el historial: ${err.message}`);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // 8. Eliminar una sesión individual del historial
  // ─────────────────────────────────────────────────────────────────────────
  async deleteHistorySession(user: AuthenticatedUser, id: string) {
    const dynamoDocClient = this.awsService.getDynamoDocClient();
    try {
      const queryResult = await dynamoDocClient.send(
        new QueryCommand({
          TableName: this.transcriptionsTableName,
          KeyConditionExpression: 'userId = :u',
          ExpressionAttributeValues: {
            ':u': user.userId,
          },
        }),
      );

      const items = queryResult.Items || [];
      const item = items.find((i: any) => i.id === id || i.createdAt === id);

      if (!item) {
        console.warn(`[DeleteSession] No se encontró sesión ${id} para el usuario ${user.userId}. Total sesiones: ${items.length}`);
        throw new BadRequestException(`Sesión no encontrada (${id})`);
      }

      const { DeleteCommand } = await import('@aws-sdk/lib-dynamodb');
      await dynamoDocClient.send(
        new DeleteCommand({
          TableName: this.transcriptionsTableName,
          Key: {
            userId: user.userId,
            createdAt: item.createdAt,
          },
        }),
      );

      console.log(`[DeleteSession] Sesión ${id} (createdAt: ${item.createdAt}) eliminada correctamente para usuario ${user.userId}`);
      return { ok: true, message: 'Sesión eliminada correctamente' };
    } catch (err: any) {
      throw new BadRequestException(`Error al eliminar la sesión: ${err.message}`);
    }
  }
}
