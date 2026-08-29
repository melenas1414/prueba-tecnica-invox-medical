import assert from 'node:assert';
import { test, describe } from 'node:test';
import { SpeechmaticsController } from './speechmatics.controller';

describe('SpeechmaticsController', () => {
  const mockService: any = {
    getTemporaryToken: async () => ({
      token: 'sm_tok_123',
      endpoint: 'wss://eu.rt.speechmatics.com/v2',
      type: 'temporary_jwt',
    }),
  };

  const controller = new SpeechmaticsController(mockService);

  test('getToken should return speechmatics token response', async () => {
    const res = await controller.getToken();
    assert.strictEqual(res.token, 'sm_tok_123');
    assert.strictEqual(res.endpoint, 'wss://eu.rt.speechmatics.com/v2');
  });
});
