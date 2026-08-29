import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Headers,
  UnauthorizedException,
} from '@nestjs/common';
import { TranscriptionService, CreateJobDto } from './transcription.service';
import { CognitoAuthGuard, AuthenticatedUser } from '../auth/cognito-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

@Controller('transcription')
export class TranscriptionController {
  constructor(private readonly transcriptionService: TranscriptionService) {}

  /**
   * POST /transcription/webhook  (PÚBLICO — lo invoca Speechmatics al finalizar el job)
   * Autenticado mediante el header 'x-webhook-secret'.
   */
  @Post('webhook')
  async speechmaticsWebhook(
    @Headers('x-webhook-secret') secret: string,
    @Body() body: any,
  ) {
    const expectedSecret =
      process.env.SPEECHMATICS_WEBHOOK_SECRET || 'dev-webhook-secret';
    if (secret !== expectedSecret) {
      throw new UnauthorizedException('Clave de seguridad de webhook inválida');
    }

    const jobId: string = body?.job?.id || body?.id;
    const userId: string = body?.metadata?.userId || '';
    const rawResults: any[] = body?.results || [];

    console.log(
      `[Webhook] Notificación de Speechmatics recibida para jobId=${jobId}, results=${rawResults.length}`,
    );

    if (!jobId) {
      return { ok: false, error: 'jobId requerido en el payload' };
    }

    await this.transcriptionService.processWebhookPayload(jobId, userId, rawResults);
    return { ok: true };
  }





  /**
   * GET /transcription/verify-my-jobs
   * Consulta y actualiza el estado de las transcripciones del usuario autenticado.
   */
  @Get('verify-my-jobs')
  @UseGuards(CognitoAuthGuard)
  async verifyMyJobs(@CurrentUser() user: AuthenticatedUser) {
    return this.transcriptionService.verifyUserPendingJobs(user);
  }

  /**
   * GET /transcription/pending-status?transcriptionId=xxx
   * Permite al frontend saber cuándo el Lambda procesador creó el job en Speechmatics.
   */
  @Get('pending-status')
  @UseGuards(CognitoAuthGuard)
  async getPendingStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Query('transcriptionId') transcriptionId: string,
  ) {
    return this.transcriptionService.getPendingStatus(user, transcriptionId);
  }

  /**
   * POST /transcription/upload-url
   * Devuelve una presigned URL de S3 para que el navegador suba el audio directo.
   */
  @Post('upload-url')
  @UseGuards(CognitoAuthGuard)
  async getUploadUrl(
    @CurrentUser() user: AuthenticatedUser,
    @Body('filename') filename: string,
    @Body('mimeType') mimeType: string,
  ) {
    return this.transcriptionService.getUploadUrl(user, filename, mimeType);
  }

  /**
   * POST /transcription/job
   * Descarga el audio de S3 y crea un job batch en Speechmatics.
   */
  @Post('job')
  @UseGuards(CognitoAuthGuard)
  async createJob(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateJobDto,
  ) {
    return this.transcriptionService.createJob(user, dto);
  }

  /**
   * GET /transcription/job/:jobId/status
   * Consulta el estado del job en Speechmatics.
   */
  @Get('job/:jobId/status')
  @UseGuards(CognitoAuthGuard)
  async getJobStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('jobId') jobId: string,
  ) {
    return this.transcriptionService.getJobStatus(user, jobId);
  }

  /**
   * GET /transcription/job/:jobId/result
   * Obtiene el resultado, lo guarda en DynamoDB y lo devuelve al frontend.
   */
  @Get('job/:jobId/result')
  @UseGuards(CognitoAuthGuard)
  async getJobResult(
    @CurrentUser() user: AuthenticatedUser,
    @Param('jobId') jobId: string,
  ) {
    return this.transcriptionService.getJobResult(user, jobId);
  }

  /**
   * GET /transcription/history
   * Obtiene el historial completo de dictados y transcripciones del usuario.
   */
  @Get('history')
  @UseGuards(CognitoAuthGuard)
  async getHistory(
    @CurrentUser() user: AuthenticatedUser,
    @Query('type') type?: string,
    @Query('status') status?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('search') search?: string,
  ) {
    return this.transcriptionService.getUserHistory(user, {
      type,
      status,
      startDate,
      endDate,
      search,
    });
  }

  /**
   * GET /transcription/history/:id/download-audio
   * Genera una presigned URL de S3 para descargar el audio original subido.
   */
  @Get('history/:id/download-audio')
  @UseGuards(CognitoAuthGuard)
  async getAudioDownloadUrl(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.transcriptionService.getAudioDownloadUrl(user, id);
  }

  /**
   * POST /transcription/history/clear-all
   * Limpia todo el historial de sesiones/transcripciones del usuario.
   */
  @Post('history/clear-all')
  @UseGuards(CognitoAuthGuard)
  async clearAllHistory(@CurrentUser() user: AuthenticatedUser) {
    return this.transcriptionService.clearUserHistory(user);
  }

  /**
   * DELETE /transcription/history/:id
   * Elimina una sesión individual del historial del usuario por su ID.
   */
  @Delete('history/:id')
  @UseGuards(CognitoAuthGuard)
  async deleteHistorySession(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.transcriptionService.deleteHistorySession(user, id);
  }
}
