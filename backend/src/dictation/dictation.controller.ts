import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { DictationService, SaveDictationDto } from './dictation.service';
import { CognitoAuthGuard, AuthenticatedUser } from '../auth/cognito-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

@Controller('dictation')
@UseGuards(CognitoAuthGuard)
export class DictationController {
  constructor(private readonly dictationService: DictationService) {}

  @Get()
  async getDictations(
    @CurrentUser() user: AuthenticatedUser,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.dictationService.getDictationSessions(user, startDate, endDate);
  }

  @Post()
  async saveDictation(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SaveDictationDto,
  ) {
    return this.dictationService.saveDictationSession(user, dto);
  }

  @Get(':id/audio-upload-url')
  async getAudioUploadUrl(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') transcriptionId: string,
    @Query('mimeType') mimeType: string = 'audio/webm',
  ) {
    return this.dictationService.getAudioUploadUrl(user, transcriptionId, mimeType);
  }
}
