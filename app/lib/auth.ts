/**
 * API auth: JWT stored in memory and persisted to AsyncStorage.
 * Replaces Supabase client auth.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = '@atlas_token';
const USER_ID_KEY = '@atlas_user_id';

let token: string | null = null;
let userId: string | null = null;

export async function loadStoredAuth(): Promise<{ token: string; userId: string } | null> {
  try {
    const [t, u] = await Promise.all([
      AsyncStorage.getItem(TOKEN_KEY),
      AsyncStorage.getItem(USER_ID_KEY),
    ]);
    if (t && u) {
      token = t;
      userId = u;
      return { token: t, userId: u };
    }
  } catch (_) {}
  return null;
}

export function setSession(accessToken: string, id: string) {
  token = accessToken;
  userId = id;
  AsyncStorage.setItem(TOKEN_KEY, accessToken);
  AsyncStorage.setItem(USER_ID_KEY, id);
}

export function clearSession() {
  token = null;
  userId = null;
  AsyncStorage.multiRemove([TOKEN_KEY, USER_ID_KEY]);
}

export function getToken(): string | null {
  return token;
}

export function getUserId(): string | null {
  return userId;
}

export function isAuthenticated(): boolean {
  return !!token && !!userId;
}
