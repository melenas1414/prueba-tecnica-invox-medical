import assert from 'node:assert';
import { test, describe } from 'node:test';
import { AppService } from './app.service';

describe('AppService', () => {
  const appService = new AppService();

  test('getHello should return welcome string', () => {
    const result = appService.getHello();
    assert.strictEqual(typeof result, 'string');
    assert.strictEqual(result, 'Hello World from NestJS on AWS Lambda!');
  });
});
