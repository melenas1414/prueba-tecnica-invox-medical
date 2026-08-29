import {
  CognitoIdentityProviderClient,
  SignUpCommand,
  ConfirmSignUpCommand,
  InitiateAuthCommand,
  ForgotPasswordCommand,
  ConfirmForgotPasswordCommand,
  AuthFlowType,
} from '@aws-sdk/client-cognito-identity-provider';
import { fromCognitoIdentityPool } from '@aws-sdk/credential-provider-cognito-identity';

declare const useRuntimeConfig: any;

// Configuración dinámica de Cognito apuntando a MiniStack desde el cliente frontend
function getCognitoEnv() {
  let pubConfig: any = {};
  try {
    if (typeof useRuntimeConfig === 'function') {
      pubConfig = useRuntimeConfig().public || {};
    }
  } catch {
    pubConfig = {};
  }
  let metaEnv: any = {};
  try {
    metaEnv = eval('import.meta.env') || {};
  } catch {
    metaEnv = (typeof process !== 'undefined' ? process.env : {}) || {};
  }
  return {
    endpoint: pubConfig.awsEndpointUrl || metaEnv.VITE_AWS_ENDPOINT_URL || 'http://localhost:4566',
    userPoolId: pubConfig.cognitoUserPoolId || metaEnv.VITE_COGNITO_USER_POOL_ID || '',
    clientId: pubConfig.cognitoClientId || metaEnv.VITE_COGNITO_CLIENT_ID || '',
    identityPoolId: pubConfig.cognitoIdentityPoolId || metaEnv.VITE_COGNITO_IDENTITY_POOL_ID || '',
    region: pubConfig.awsRegion || metaEnv.VITE_AWS_REGION || 'us-east-1',
  };
}

export const getCognitoClient = () => {
  const env = getCognitoEnv();
  return new CognitoIdentityProviderClient({
    region: env.region,
    endpoint: env.endpoint,
    credentials: {
      accessKeyId: 'test',
      secretAccessKey: 'test',
    },
  });
};

export function getCognitoIdentityCredentials(idToken: string) {
  const env = getCognitoEnv();
  if (!env.userPoolId || !env.clientId || !env.identityPoolId) {
    throw new Error('Faltan configurar las variables VITE_COGNITO_USER_POOL_ID, VITE_COGNITO_CLIENT_ID y VITE_COGNITO_IDENTITY_POOL_ID');
  }

  const providerName = `cognito-idp.${env.region}.amazonaws.com/${env.userPoolId}`;
  const identityProviderOptions: any = {
    clientConfig: {
      region: env.region,
      endpoint: env.endpoint,
      credentials: {
        accessKeyId: 'test',
        secretAccessKey: 'test',
      },
    },
    identityPoolId: env.identityPoolId,
    logins: {
      [providerName]: idToken,
    },
  };
  const createIdentityCredentials = fromCognitoIdentityPool as any;
  return createIdentityCredentials(identityProviderOptions);
}

/**
 * 1. Registro directo en AWS Cognito desde Frontend
 */
export async function cognitoSignUp(email: string, password: string, fullName: string) {
  const env = getCognitoEnv();
  if (!env.clientId) {
    throw new Error('Falta configurar VITE_COGNITO_CLIENT_ID');
  }
  const client = getCognitoClient();
  const response = await client.send(
    new SignUpCommand({
      ClientId: env.clientId,
      Username: email,
      Password: password,
      UserAttributes: [
        { Name: 'email', Value: email },
        { Name: 'name', Value: fullName },
      ],
    }),
  );
  return {
    userSub: response.UserSub || email,
    codeDeliveryDetails: response.CodeDeliveryDetails,
  };
}

/**
 * 2. Confirmación directa de código en AWS Cognito desde Frontend
 */
export async function cognitoConfirmSignUp(email: string, code: string) {
  const env = getCognitoEnv();
  if (!env.clientId) {
    throw new Error('Falta configurar VITE_COGNITO_CLIENT_ID');
  }
  const client = getCognitoClient();
  await client.send(
    new ConfirmSignUpCommand({
      ClientId: env.clientId,
      Username: email,
      ConfirmationCode: code,
    }),
  );
  return true;
}

/**
 * 3. Inicio de sesión directo en AWS Cognito desde Frontend
 * Retorna los tokens de sesión (idToken, accessToken) emitidos directamente por Cognito.
 */
export async function cognitoSignIn(email: string, password: string) {
  const env = getCognitoEnv();
  if (!env.clientId) {
    throw new Error('Falta configurar VITE_COGNITO_CLIENT_ID');
  }
  const client = getCognitoClient();
  const response = await client.send(
    new InitiateAuthCommand({
      AuthFlow: AuthFlowType.USER_PASSWORD_AUTH,
      ClientId: env.clientId,
      AuthParameters: {
        USERNAME: email,
        PASSWORD: password,
      },
    }),
  );

  const result = response.AuthenticationResult;
  if (!result) {
    throw new Error('No se recibieron credenciales de Cognito');
  }

  return {
    idToken: result.IdToken,
    accessToken: result.AccessToken,
    refreshToken: result.RefreshToken,
  };
}

/**
 * 3b. Regenerar el token con REFRESH_TOKEN_AUTH
 */
export async function cognitoRefreshToken(refreshToken: string) {
  const env = getCognitoEnv();
  if (!env.clientId) {
    throw new Error('Falta configurar VITE_COGNITO_CLIENT_ID');
  }
  const client = getCognitoClient();
  const response = await client.send(
    new InitiateAuthCommand({
      AuthFlow: AuthFlowType.REFRESH_TOKEN_AUTH,
      ClientId: env.clientId,
      AuthParameters: {
        REFRESH_TOKEN: refreshToken,
      },
    }),
  );

  const result = response.AuthenticationResult;
  if (!result || !result.IdToken) {
    throw new Error('No se pudo regenerar el token de Cognito');
  }

  return {
    idToken: result.IdToken,
    accessToken: result.AccessToken,
  };
}

/**
 * 4. Solicita el código de restablecimiento de contraseña a Cognito
 * Nota: MiniStack no envía correos reales; el código de restablecimiento es fijo (654321)
 * porque Cognito no está enrutado a través de un relay SMTP en este entorno local.
 */
export async function cognitoForgotPassword(email: string) {
  const env = getCognitoEnv();
  if (!env.clientId) {
    throw new Error('Falta configurar VITE_COGNITO_CLIENT_ID');
  }
  const client = getCognitoClient();
  const response = await client.send(
    new ForgotPasswordCommand({
      ClientId: env.clientId,
      Username: email,
    }),
  );
  return { codeDeliveryDetails: response.CodeDeliveryDetails };
}

/**
 * 5. Confirma el restablecimiento de contraseña con el código recibido
 */
export async function cognitoConfirmForgotPassword(email: string, code: string, newPassword: string) {
  const env = getCognitoEnv();
  if (!env.clientId) {
    throw new Error('Falta configurar VITE_COGNITO_CLIENT_ID');
  }
  const client = getCognitoClient();
  await client.send(
    new ConfirmForgotPasswordCommand({
      ClientId: env.clientId,
      Username: email,
      ConfirmationCode: code,
      Password: newPassword,
    }),
  );
  return true;
}
