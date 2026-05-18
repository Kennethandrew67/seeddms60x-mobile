import * as SecureStore from "expo-secure-store";

/**
 * SeedDMS uses a PHP session cookie (mydms_session) as the auth token.
 * After op.Login.php returns Set-Cookie, we extract that cookie value
 * and persist it in the OS keychain via expo-secure-store. All API
 * calls then send it back as Cookie header.
 *
 * We could move to a Bearer JWT pattern later (the restapi/ endpoints
 * already support it) — see lib/api.ts.
 */
const KEY_TOKEN = "eo_session_cookie";
const KEY_USER  = "eo_session_user";

export type StoredUser = {
  id: number;
  login: string;
  fullName: string;
  isAdmin: boolean;
};

export async function saveSession(token: string, user: StoredUser): Promise<void> {
  await SecureStore.setItemAsync(KEY_TOKEN, token);
  await SecureStore.setItemAsync(KEY_USER, JSON.stringify(user));
}

export async function loadSession(): Promise<{ token: string; user: StoredUser } | null> {
  const token = await SecureStore.getItemAsync(KEY_TOKEN);
  const userJson = await SecureStore.getItemAsync(KEY_USER);
  if (!token || !userJson) return null;
  try {
    return { token, user: JSON.parse(userJson) as StoredUser };
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY_TOKEN);
  await SecureStore.deleteItemAsync(KEY_USER);
}
