/**
 * Web app auth: JWT and user id in localStorage (used by api.ts for Authorization header).
 */

const TOKEN_KEY = "atlas_token";
const USER_ID_KEY = "atlas_user_id";

export type AuthSession = { token: string; userId: string };

export function getStoredAuth(): AuthSession | null {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const userId = localStorage.getItem(USER_ID_KEY);
    if (token && userId) return { token, userId };
  } catch (_) {}
  return null;
}

export function setSession(token: string, userId: string): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_ID_KEY, userId);
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_ID_KEY);
}
