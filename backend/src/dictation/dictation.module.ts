import { Module } from '@nestjs/common';
import { DictationController } from './dictation.controller';
import { DictationService } from './dictation.service';
import { AwsModule } from '../aws/aws.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AwsModule, AuthModule],
  controllers: [DictationController],
  providers: [DictationService],
})
export class DictationModule {}
