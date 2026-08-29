/**
 * Handler del Lambda periódico (EventBridge) que comprueba todos los jobs
 * "running" en DynamoDB y procesa los que Speechmatics haya terminado.
 * Se ejecuta cada 2 minutos aunque el frontend esté cerrado.
 */
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { TranscriptionService } from './transcription/transcription.service';
import type { ScheduledEvent, Context } from 'aws-lambda';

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

export const jobCheckerHandler = async (
  _event: ScheduledEvent,
  _context: Context,
): Promise<{ checked: number; completed: number }> => {
  console.log('[JobCheckerLambda] EventBridge trigger recibido');
  const service = await getTranscriptionService();
  return service.checkPendingJobs();
};
