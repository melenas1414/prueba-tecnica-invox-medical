import assert from 'node:assert';
import { test, describe } from 'node:test';
import { SpeechmaticsService } from './speechmatics.service';

describe('SpeechmaticsService', () => {
  const service = new SpeechmaticsService();

  test('getTemporaryToken should return valid websocket configuration object', async () => {
    const res = await service.getTemporaryToken();
    assert.ok(res);
    assert.strictEqual(res.endpoint, 'wss://eu.rt.speechmatics.com/v2');
    assert.strictEqual(typeof res.type, 'string');
  });
});
