import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AwsModule } from './aws/aws.module';
import { AuthModule } from './auth/auth.module';
import { SpeechmaticsModule } from './speechmatics/speechmatics.module';
import { DictationModule } from './dictation/dictation.module';
import { TranscriptionModule } from './transcription/transcription.module';

@Module({
  imports: [AwsModule, AuthModule, SpeechmaticsModule, DictationModule, TranscriptionModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}


