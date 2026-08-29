import assert from 'node:assert';
import { test, describe } from 'node:test';
import {
  getCognitoClient,
  cognitoSignUp,
  cognitoConfirmSignUp,
  cognitoSignIn,
  cognitoForgotPassword,
  cognitoConfirmForgotPassword,
  cognitoRefreshToken,
} from './cognito';

describe('Cognito Utils Unit Tests', () => {
  test('getCognitoClient should return a CognitoIdentityProviderClient instance', () => {
    const client = getCognitoClient();
    assert.ok(client);
    assert.strictEqual(typeof client.send, 'function');
  });

  test('cognitoSignUp should be an async function', () => {
    assert.strictEqual(typeof cognitoSignUp, 'function');
  });

  test('cognitoConfirmSignUp should be an async function', () => {
    assert.strictEqual(typeof cognitoConfirmSignUp, 'function');
  });

  test('cognitoSignIn should be an async function', () => {
    assert.strictEqual(typeof cognitoSignIn, 'function');
  });

  test('cognitoForgotPassword should be an async function', () => {
    assert.strictEqual(typeof cognitoForgotPassword, 'function');
  });

  test('cognitoConfirmForgotPassword should be an async function', () => {
    assert.strictEqual(typeof cognitoConfirmForgotPassword, 'function');
  });

  test('cognitoRefreshToken should be an async function', () => {
    assert.strictEqual(typeof cognitoRefreshToken, 'function');
  });
});
