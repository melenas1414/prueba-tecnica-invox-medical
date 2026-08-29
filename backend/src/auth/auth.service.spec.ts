import assert from 'node:assert';
import { test, describe } from 'node:test';
import { AuthService } from './auth.service';
import { AuthenticatedUser } from './cognito-auth.guard';

describe('AuthService', () => {
  const mockUser: AuthenticatedUser = {
    userId: 'test_user_123',
    email: 'santiagogalan13@gmail.com',
  };

  const mockAwsService: any = {
    getDynamoDocClient: () => ({
      send: async (command: any) => {
        if (command.constructor.name === 'GetCommand') {
          return { Item: null };
        }
        if (command.constructor.name === 'PutCommand') {
          return {};
        }
        return {};
      },
    }),
  };

  const authService = new AuthService(mockAwsService);

  test('getMyProfile should return default profile if item is not found', async () => {
    const profile = await authService.getMyProfile(mockUser);
    assert.strictEqual(profile.userId, 'test_user_123');
    assert.strictEqual(profile.email, 'santiagogalan13@gmail.com');
    assert.strictEqual(profile.s3Folder, 'users/test_user_123/');
  });

  test('saveMyProfile should update user profile in DynamoDB', async () => {
    const res = await authService.saveMyProfile(mockUser, {
      fullName: 'Santiago Galán',
      specialty: 'Cardiología',
    });
    assert.strictEqual(res.userProfile.fullName, 'Santiago Galán');
    assert.strictEqual(res.userProfile.specialty, 'Cardiología');
  });
});
