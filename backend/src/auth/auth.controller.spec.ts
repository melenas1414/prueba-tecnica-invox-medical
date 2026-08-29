import assert from 'node:assert';
import { test, describe } from 'node:test';
import { AuthController } from './auth.controller';
import { AuthenticatedUser } from './cognito-auth.guard';

describe('AuthController', () => {
  const mockUser: AuthenticatedUser = {
    userId: 'test_user_123',
    email: 'santiagogalan13@gmail.com',
  };

  const mockAuthService: any = {
    getMyProfile: async (user: AuthenticatedUser) => ({
      userId: user.userId,
      email: user.email,
      fullName: 'Santiago Galán',
    }),
    saveMyProfile: async (user: AuthenticatedUser, dto: any) => ({
      message: 'OK',
      userProfile: {
        userId: user.userId,
        email: user.email,
        ...dto,
      },
    }),
  };

  const authController = new AuthController(mockAuthService);

  test('getMyProfile should return user profile from service', async () => {
    const res = await authController.getMyProfile(mockUser);
    assert.strictEqual(res.userId, 'test_user_123');
    assert.strictEqual(res.fullName, 'Santiago Galán');
  });

  test('saveMyProfile should update and return profile', async () => {
    const res = await authController.saveMyProfile(mockUser, { fullName: 'Santiago' });
    assert.strictEqual(res.userProfile.fullName, 'Santiago');
  });
});
