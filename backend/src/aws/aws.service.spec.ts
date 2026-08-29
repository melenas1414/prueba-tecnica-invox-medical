import assert from 'node:assert';
import { test, describe, beforeEach } from 'node:test';
import { AwsService } from './aws.service';

describe('AwsService', () => {
  let awsService: AwsService;

  beforeEach(() => {
    awsService = new AwsService();
    awsService.onModuleInit();
  });

  test('getCognitoClient should return initialized CognitoIdentityProviderClient', () => {
    const client = awsService.getCognitoClient();
    assert.ok(client);
  });

  test('getDynamoDocClient should return initialized DynamoDBDocumentClient', () => {
    const client = awsService.getDynamoDocClient();
    assert.ok(client);
  });

  test('getS3Client should return initialized S3Client', () => {
    const client = awsService.getS3Client();
    assert.ok(client);
  });
});
