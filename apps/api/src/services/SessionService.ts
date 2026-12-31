import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';

export const SESSION_COOKIE_NAME = 'mysuru_sid';
export const SESSION_MAX_AGE_SECONDS = 7776000; // 90 days

/**
 * Handles cryptographic session token generation, SHA-256 hashing, and `mysuru_sid` cookie management.
 */
export class SessionService {
  /**
   * Generates a cryptographically random 32-byte URL-safe session token.
   *
   * @returns Raw session token string
   */
  public generateRawToken(): string {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Computes the SHA-256 hex digest of a raw session token for database storage.
   *
   * @param rawToken Raw session token from cookie or generator
   * @returns Lowercase SHA-256 hex digest
   */
  public async hashToken(rawToken: string): Promise<string> {
    const data = new TextEncoder().encode(rawToken);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Extracts the `mysuru_sid` cookie value from a Hono request context.
   *
   * @param c Hono request context
   * @returns Raw session token or `null` if absent
   */
  public extractCookie(c: Context): string | null {
    return getCookie(c, SESSION_COOKIE_NAME) ?? null;
  }

  /**
   * Attaches the `HttpOnly; SameSite=Lax` `mysuru_sid` cookie to the Hono response.
   *
   * @param c Hono request context
   * @param rawToken Raw session token to store in the client cookie
   * @param secure Whether to set the `Secure` attribute (true in production HTTPS)
   */
  public attachCookie(c: Context, rawToken: string, secure: boolean): void {
    setCookie(c, SESSION_COOKIE_NAME, rawToken, {
      httpOnly: true,
      secure,
      sameSite: 'Lax',
      path: '/',
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
  }

  /**
   * Clears the `mysuru_sid` cookie from the client.
   *
   * @param c Hono request context
   * @param secure Whether the `Secure` attribute should be set (true in production HTTPS)
   */
  public clearCookie(c: Context, secure: boolean): void {
    deleteCookie(c, SESSION_COOKIE_NAME, {
      httpOnly: true,
      secure,
      sameSite: 'Lax',
      path: '/',
    });
  }
}
