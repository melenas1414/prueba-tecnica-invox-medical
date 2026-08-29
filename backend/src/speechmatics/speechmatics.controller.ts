import { Controller, Get, UseGuards } from '@nestjs/common';
import { SpeechmaticsService } from './speechmatics.service';
import { CognitoAuthGuard } from '../auth/cognito-auth.guard';

@Controller('speechmatics')
export class SpeechmaticsController {
  constructor(private readonly speechmaticsService: SpeechmaticsService) {}

  @Get('token')
  @UseGuards(CognitoAuthGuard)
  async getToken() {
    return this.speechmaticsService.getTemporaryToken();
  }
}
