import { Injectable, OnModuleInit } from '@nestjs/common';
import { CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { S3Client } from '@aws-sdk/client-s3';

@Injectable()
export class AwsService implements OnModuleInit {
  private cognitoClient: CognitoIdentityProviderClient;
  private dynamoDocClient: DynamoDBDocumentClient;
  private dynamoClient: DynamoDBClient;
  private s3Client: S3Client;

  onModuleInit() {
    const endpoint = process.env.AWS_ENDPOINT_URL || 'http://localhost:4566';
    const region = process.env.AWS_REGION || 'us-east-1';

    const clientConfig = {
      region,
      endpoint,
      credentials: {
        accessKeyId: 'test',
        secretAccessKey: 'test',
      },
      forcePathStyle: true,
    };

    this.cognitoClient = new CognitoIdentityProviderClient(clientConfig);
    this.dynamoClient = new DynamoDBClient(clientConfig);
    this.dynamoDocClient = DynamoDBDocumentClient.from(this.dynamoClient, {
      marshallOptions: { removeUndefinedValues: true },
    });
    this.s3Client = new S3Client({
      ...clientConfig,
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumCalculation: 'WHEN_REQUIRED',
    } as any);
  }

  getCognitoClient(): CognitoIdentityProviderClient {
    return this.cognitoClient;
  }

  getDynamoDocClient(): DynamoDBDocumentClient {
    return this.dynamoDocClient;
  }

  getS3Client(): S3Client {
    return this.s3Client;
  }
}
