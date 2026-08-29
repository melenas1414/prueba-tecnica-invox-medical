import assert from 'node:assert';
import { test, describe } from 'node:test';

describe('JobCheckerLambda', () => {
  test('jobCheckerHandler function module exists and exports handler', async () => {
    const mod = await import('./transcription-job-checker');
    assert.strictEqual(typeof mod.jobCheckerHandler, 'function');
  });
});
