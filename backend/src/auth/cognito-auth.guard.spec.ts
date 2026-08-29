import assert from 'node:assert';
import { test, describe, beforeEach } from 'node:test';
import { CognitoAuthGuard } from './cognito-auth.guard';
import { UnauthorizedException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';

describe('CognitoAuthGuard', () => {
  let guard: CognitoAuthGuard;

  beforeEach(() => {
    guard = new CognitoAuthGuard();
  });

  function createMockContext(headers: Record<string, string>) {
    const req: any = { headers };
    return {
      switchToHttp: () => ({
        getRequest: () => req,
      }),
      req,
    } as any;
  }

  test('should throw UnauthorizedException when no authorization header is provided', () => {
    const ctx = createMockContext({});
    assert.throws(() => guard.canActivate(ctx), UnauthorizedException);
  });

  test('should throw UnauthorizedException when bearer format is invalid', () => {
    const ctx = createMockContext({ authorization: 'Basic 12345' });
    assert.throws(() => guard.canActivate(ctx), UnauthorizedException);
  });

  test('should validate JWT token and attach user to request', () => {
    const token = jwt.sign(
      { sub: 'usr_789', email: 'santiagogalan13@gmail.com' },
      'secret',
    );
    const mockCtx = createMockContext({ authorization: `Bearer ${token}` });
    const result = guard.canActivate(mockCtx);

    assert.strictEqual(result, true);
    assert.strictEqual(mockCtx.req.user.userId, 'usr_789');
    assert.strictEqual(mockCtx.req.user.email, 'santiagogalan13@gmail.com');
  });
});
