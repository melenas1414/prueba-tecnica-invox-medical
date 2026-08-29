import { Module } from '@nestjs/common';
import { SpeechmaticsService } from './speechmatics.service';
import { SpeechmaticsController } from './speechmatics.controller';

@Module({
  controllers: [SpeechmaticsController],
  providers: [SpeechmaticsService],
  exports: [SpeechmaticsService],
})
export class SpeechmaticsModule {}
