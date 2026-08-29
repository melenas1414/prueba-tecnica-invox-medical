import assert from 'node:assert';
import { test, describe } from 'node:test';
import { DictationController } from './dictation.controller';
import { AuthenticatedUser } from '../auth/cognito-auth.guard';

describe('DictationController', () => {
  const mockUser: AuthenticatedUser = {
    userId: 'usr_dict_123',
    email: 'santiagogalan13@gmail.com',
  };

  const mockService: any = {
    getDictationSessions: async () => [{ id: 'dict_1' }],
    saveDictationSession: async () => ({ transcriptionId: 'dict_2' }),
    getAudioUploadUrl: async () => ({ uploadUrl: 'https://s3.amazonaws.com/put' }),
  };

  const controller = new DictationController(mockService);

  test('getDictations should return sessions array', async () => {
    const res = await controller.getDictations(mockUser);
    assert.strictEqual(res.length, 1);
    assert.strictEqual(res[0].id, 'dict_1');
  });

  test('saveDictation should call service and return result', async () => {
    const res = await controller.saveDictation(mockUser, { title: 'Test', language: 'es', blocks: [] });
    assert.strictEqual(res.transcriptionId, 'dict_2');
  });

  test('getAudioUploadUrl should call service', async () => {
    const res = await controller.getAudioUploadUrl(mockUser, 'dict_1', 'audio/webm');
    assert.strictEqual(res.uploadUrl, 'https://s3.amazonaws.com/put');
  });
});
