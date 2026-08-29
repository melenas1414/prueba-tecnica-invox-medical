import assert from 'node:assert';
import { test, describe } from 'node:test';
import { TranscriptionController } from './transcription.controller';
import { AuthenticatedUser } from '../auth/cognito-auth.guard';
import { UnauthorizedException } from '@nestjs/common';

describe('TranscriptionController', () => {
  const mockUser: AuthenticatedUser = {
    userId: 'usr_trans_123',
    email: 'santiagogalan13@gmail.com',
  };

  const mockService: any = {
    getUploadUrl: async () => ({ uploadUrl: 'https://s3.amazonaws.com/put', s3Key: 'key', transcriptionId: 'trans_1' }),
    createJob: async () => ({ transcriptionId: 'trans_1', createdAt: '2026-08-29', status: 'pending' }),
    getUserHistory: async () => [{ id: 'trans_1', title: 'Session 1' }],
    getAudioDownloadUrl: async () => ({ downloadUrl: 'https://s3.amazonaws.com/get' }),
    clearUserHistory: async () => ({ ok: true, deletedCount: 5 }),
    deleteHistorySession: async () => ({ ok: true, message: 'Deleted' }),
    verifyUserPendingJobs: async () => [],
    getPendingStatus: async () => ({ status: 'running' }),
    processWebhookPayload: async () => {},
  };

  const controller = new TranscriptionController(mockService);

  test('webhook should reject invalid secret header', async () => {
    await assert.rejects(
      async () => controller.speechmaticsWebhook('wrong_secret', {}),
      UnauthorizedException,
    );
  });

  test('getUploadUrl should call service', async () => {
    const res = await controller.getUploadUrl(mockUser, 'mp3', 'audio/mpeg');
    assert.strictEqual(res.transcriptionId, 'trans_1');
  });

  test('getHistory should return items from service', async () => {
    const res = await controller.getHistory(mockUser);
    assert.strictEqual(res.length, 1);
    assert.strictEqual(res[0].id, 'trans_1');
  });

  test('clearAllHistory should return deletedCount', async () => {
    const res = await controller.clearAllHistory(mockUser);
    assert.strictEqual(res.ok, true);
    assert.strictEqual(res.deletedCount, 5);
  });

  test('deleteHistorySession should call service', async () => {
    const res = await controller.deleteHistorySession(mockUser, 'trans_1');
    assert.strictEqual(res.ok, true);
  });
});
