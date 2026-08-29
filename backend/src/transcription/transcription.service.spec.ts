import assert from 'node:assert';
import { test, describe } from 'node:test';
import { TranscriptionService } from './transcription.service';
import { AuthenticatedUser } from '../auth/cognito-auth.guard';
import { AwsService } from '../aws/aws.service';

describe('TranscriptionService', () => {
  const mockUser: AuthenticatedUser = {
    userId: 'usr_trans_123',
    email: 'santiagogalan13@gmail.com',
  };

  const realAws = new AwsService();
  realAws.onModuleInit();

  const mockAwsService: any = {
    getDynamoDocClient: () => ({
      send: async (cmd: any) => {
        if (cmd.constructor.name === 'PutCommand') return {};
        if (cmd.constructor.name === 'QueryCommand') {
          return {
            Items: [
              {
                id: 'trans_1001',
                title: 'Transcripción Médica 1',
                type: 'manual_transcription',
                status: 'done',
                createdAt: '2026-08-29T11:00:00Z',
                s3AudioKey: 'users/usr_trans_123/audio.mp3',
                blocks: [{ id: 'b1', text: 'Informe médico', speakerCode: 'S1' }],
              },
            ],
          };
        }
        if (cmd.constructor.name === 'DeleteCommand') return {};
        return {};
      },
    }),
    getS3Client: () => realAws.getS3Client(),
  };

  const service = new TranscriptionService(mockAwsService);

  test('getUploadUrl should return presigned upload url and key', async () => {
    const res = await service.getUploadUrl(mockUser, 'mp3', 'audio/mpeg');
    assert.strictEqual(typeof res.uploadUrl, 'string');
    assert.strictEqual(res.s3Key.includes('users/usr_trans_123/transcripciones/'), true);
  });

  test('getUserHistory should return user history array', async () => {
    const items = await service.getUserHistory(mockUser);
    assert.strictEqual(items.length, 1);
    assert.strictEqual(items[0].id, 'trans_1001');
  });

  test('deleteHistorySession should find item and delete it from DynamoDB', async () => {
    const res = await service.deleteHistorySession(mockUser, 'trans_1001');
    assert.strictEqual(res.ok, true);
  });

  test('clearUserHistory should delete all items for user', async () => {
    const res = await service.clearUserHistory(mockUser);
    assert.strictEqual(res.ok, true);
    assert.strictEqual(typeof res.deletedCount, 'number');
  });
});
