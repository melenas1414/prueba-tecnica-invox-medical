import { Injectable, BadRequestException } from '@nestjs/common';

@Injectable()
export class SpeechmaticsService {
  private masterApiKey = process.env.SPEECHMATICS_API_KEY || '';

  /**
   * Solicita o genera un token público temporal a la API de Gestión de Speechmatics
   * Endpoint WebSocket oficial según especificación: wss://eu.rt.speechmatics.com/v2
   */
  async getTemporaryToken() {
    try {
      if (this.masterApiKey && this.masterApiKey !== 'speechmatics_master_key_secret') {
        try {
          const response = await fetch('https://mp.speechmatics.com/v1/api_keys?type=rt', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${this.masterApiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ ttl: 60 }),
          });

          const rawBody = await response.text();
          console.log(`[Speechmatics] Management API status: ${response.status}`);
          console.log(`[Speechmatics] Management API raw response: ${rawBody}`);

          if (response.ok) {
            const data = JSON.parse(rawBody);
            const tempToken = data.key_value || data.key || data.jwt || data.token;
            console.log(`[Speechmatics] Detected token field: ${tempToken ? 'found' : 'NOT FOUND'}, keys: ${Object.keys(data).join(', ')}`);
            if (tempToken) {
              return {
                token: tempToken,
                endpoint: 'wss://eu.rt.speechmatics.com/v2',
                expiresIn: 3600,
                type: 'temporary_jwt',
              };
            }
          }
        } catch (fetchErr: any) {
          console.warn(`Speechmatics management API call warning: ${fetchErr.message}`);
        }

        // La API de gestión no devolvió un token válido - NO exponemos la masterApiKey al cliente
        console.error('[Speechmatics] Failed to extract temporary token from management API response.');
        throw new BadRequestException('No se pudo obtener un token temporal de Speechmatics. Comprueba la API key y vuelve a intentarlo.');
      }

      // En entorno de demostración sin clave
      const ephemeralToken = `sm_temp_jwt_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
      return {
        token: ephemeralToken,
        endpoint: 'wss://eu.rt.speechmatics.com/v2',
        expiresIn: 3600,
        type: 'ephemeral_public_token',
      };
    } catch (error: any) {
      throw new BadRequestException(`Error al obtener token de Speechmatics: ${error.message}`);
    }
  }
}
