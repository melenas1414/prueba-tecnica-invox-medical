import { cognitoRefreshToken } from './cognito';

declare const navigateTo: any;

export function getSessionData() {
  if (typeof window === 'undefined') return null;
  const sessionStr = localStorage.getItem('invox-session');
  if (!sessionStr) return null;
  try {
    return JSON.parse(sessionStr);
  } catch {
    return null;
  }
}

export function handleLogoutAndRedirect() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('invox-session');
    window.dispatchEvent(new Event('invox-session-changed'));
  }
  if (typeof navigateTo === 'function') {
    navigateTo('/');
  }
}

/**
 * Petición HTTP autenticada con reintento automático mediante Refresh Token
 * si la respuesta devuelve 401 o 403.
 */
export async function fetchWithAuth<T = any>(
  url: string,
  options: RequestInit = {},
): Promise<Response> {
  const session = getSessionData();
  const token = session?.token || '';

  const headers = new Headers(options.headers || {});
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response = await fetch(url, { ...options, headers });

  // Si devuelve 401 Unauthorized o 403 Forbidden, intentamos refrescar el token
  if (response.status === 401 || response.status === 403) {
    const refreshToken = session?.refreshToken;
    if (refreshToken) {
      try {
        console.log('[Auth] Intento de regeneración de token tras respuesta ' + response.status);
        const newTokens = await cognitoRefreshToken(refreshToken);
        if (newTokens && newTokens.idToken) {
          // Guardamos el nuevo idToken en la sesión
          const updatedSession = {
            ...session,
            token: newTokens.idToken,
          };
          localStorage.setItem('invox-session', JSON.stringify(updatedSession));
          window.dispatchEvent(new Event('invox-session-changed'));

          // Reintentamos la petición original con el nuevo token
          const retryHeaders = new Headers(options.headers || {});
          retryHeaders.set('Authorization', `Bearer ${newTokens.idToken}`);
          response = await fetch(url, { ...options, headers: retryHeaders });

          // Si el reintento funciona, devolvemos la respuesta exitosa
          if (response.ok) {
            return response;
          }
        }
      } catch (refreshErr: any) {
        console.warn('⚠️ No se pudo regenerar el token:', refreshErr.message);
      }
    }

    // Si no había refreshToken o la regeneración falló, se cierra sesión
    handleLogoutAndRedirect();
  }

  return response;
}
