/**
 * Handler del Lambda asíncrono para procesar transcripciones batch de Speechmatics.
 * Se invoca con InvocationType: 'Event' (fire-and-forget) desde el Lambda principal.
 * No tiene timeout limitante porque no está expuesto como endpoint HTTP.
 */
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { TranscriptionService } from './transcription/transcription.service';
import type { Context } from 'aws-lambda';

let transcriptionService: TranscriptionService | null = null;

async function getTranscriptionService(): Promise<TranscriptionService> {
  if (!transcriptionService) {
    const app = await NestFactory.createApplicationContext(AppModule, {
      logger: ['error', 'warn', 'log'],
    });
    transcriptionService = app.get(TranscriptionService);
  }
  return transcriptionService;
}

export interface TranscriptionProcessorEvent {
  userId: string;
  email: string;
  transcriptionId: string;
  s3Key: string;
  title?: string;
  language: string;
  speakerCount: number;
  speaker1Name?: string;
  speaker2Name?: string;
  speaker3Name?: string;
  speaker4Name?: string;
}

export const processorHandler = async (
  event: TranscriptionProcessorEvent,
  _context: Context,
): Promise<void> => {
  console.log('[TranscriptionProcessor] Iniciando procesamiento:', event.transcriptionId);

  try {
    const service = await getTranscriptionService();
    const user = { userId: event.userId, email: event.email };

    await service.processJobAsync(user, event);

    console.log('[TranscriptionProcessor] Job completado:', event.transcriptionId);
  } catch (err: any) {
    console.error('[TranscriptionProcessor] Error al procesar job:', err.message, err.stack);
    // El error queda registrado en CloudWatch. DynamoDB se actualizará con status "error"
    // desde dentro de processJobAsync si es posible.
  }
};
