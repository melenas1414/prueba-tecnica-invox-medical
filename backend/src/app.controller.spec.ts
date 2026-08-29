import assert from 'node:assert';
import { test, describe } from 'node:test';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  const appService = new AppService();
  const appController = new AppController(appService);

  test('getHello should return welcome string', () => {
    const result = appController.getHello();
    assert.strictEqual(typeof result, 'string');
    assert.strictEqual(result.includes('NestJS'), true);
  });
});
