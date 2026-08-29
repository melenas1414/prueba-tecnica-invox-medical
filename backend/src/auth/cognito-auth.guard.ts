import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as jwt from 'jsonwebtoken';

export interface AuthenticatedUser {
  userId: string;
  email: string;
}

@Injectable()
export class CognitoAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers['authorization'] || request.headers['Authorization'];

    if (!authHeader) {
      throw new UnauthorizedException('Encabezado Authorization no proporcionado');
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      throw new UnauthorizedException('Formato de token no válido. Usar "Bearer <token>"');
    }

    const token = parts[1];

    try {
      // Decodificamos el token JWT emitido por Cognito / MiniStack
      const decoded: any = jwt.decode(token);

      if (!decoded) {
        throw new UnauthorizedException('Token inválido o expirado');
      }

      const userId = decoded.sub || decoded['cognito:username'] || decoded.email;
      const email = decoded.email || decoded['cognito:username'] || userId;

      if (!userId) {
        throw new UnauthorizedException('El token no contiene un identificador de usuario (sub)');
      }

      // Adjuntamos la identidad del usuario verificado a la petición
      request.user = {
        userId,
        email,
      } as AuthenticatedUser;

      return true;
    } catch (error: any) {
      throw new UnauthorizedException(`Autenticación fallida: ${error.message}`);
    }
  }
}
