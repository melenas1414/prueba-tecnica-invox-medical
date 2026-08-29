import assert from 'node:assert';
import { test, describe } from 'node:test';
import { getSessionData, handleLogoutAndRedirect, fetchWithAuth } from './fetchWithAuth';

describe('fetchWithAuth Utils Unit Tests', () => {
  test('getSessionData should return null when window or localStorage is empty', () => {
    const data = getSessionData();
    assert.strictEqual(data, null);
  });

  test('handleLogoutAndRedirect function should exist and execute cleanly', () => {
    assert.strictEqual(typeof handleLogoutAndRedirect, 'function');
    assert.doesNotThrow(() => handleLogoutAndRedirect());
  });

  test('fetchWithAuth should be an exported function', () => {
    assert.strictEqual(typeof fetchWithAuth, 'function');
  });
});
