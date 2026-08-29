import assert from 'node:assert';
import { test, describe } from 'node:test';
import { DictationService } from './dictation.service';
import { AuthenticatedUser } from '../auth/cognito-auth.guard';

describe('DictationService', () => {
  const mockUser: AuthenticatedUser = {
    userId: 'usr_dict_123',
    email: 'santiagogalan13@gmail.com',
  };

  const mockAwsService: any = {
    getDynamoDocClient: () => ({
      send: async (cmd: any) => {
        if (cmd.constructor.name === 'PutCommand') return {};
        if (cmd.constructor.name === 'QueryCommand') {
          return {
            Items: [
              {
                id: 'dict_1001',
                title: 'Consulta Médica Test',
                type: 'dictation',
                status: 'saved',
                createdAt: '2026-08-29T10:00:00Z',
              },
            ],
          };
        }
        return {};
      },
    }),
    getS3Client: () => ({}),
  };

  const service = new DictationService(mockAwsService);

  test('saveDictationSession should insert item in DynamoDB and return transcriptionId', async () => {
    const res = await service.saveDictationSession(mockUser, {
      title: 'Dictado de Prueba',
      language: 'es',
      blocks: [{ id: '1', speaker: 'Médico', text: 'Hola paciente', timestamp: '00:01' }],
    });
    assert.strictEqual(typeof res.transcriptionId, 'string');
    assert.strictEqual(res.transcriptionId.startsWith('dict_'), true);
  });

  test('getDictationSessions should return items list for current user', async () => {
    const items = await service.getDictationSessions(mockUser);
    assert.strictEqual(items.length, 1);
    assert.strictEqual(items[0].id, 'dict_1001');
  });
});
