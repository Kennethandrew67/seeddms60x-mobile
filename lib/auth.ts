import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

/**
 * SeedDMS uses a PHP session cookie (mydms_session) as the auth token.
 * After op.Login.php returns Set-Cookie, we extract that cookie value
 * and persist it. On native we use the OS keychain via expo-secure-store;
 * on web we fall back to localStorage (SecureStore isn't implemented
 * for web).
 */
const KEY_TOKEN = "eo_session_cookie";
const KEY_USER  = "eo_session_user";

export type StoredUser = {
  id: number;
  login: string;
  fullName: string;
  isAdmin: boolean;
};

const isWeb = Platform.OS === "web";

async function storageSet(key: string, value: string): Promise<void> {
  if (isWeb) {
    try { window.localStorage.setItem(key, value); } catch {}
  } else {
    await SecureStore.setItemAsync(key, value);
  }
}

async function storageGet(key: string): Promise<string | null> {
  if (isWeb) {
    try { return window.localStorage.getItem(key); } catch { return null; }
  }
  return SecureStore.getItemAsync(key);
}

async function storageDelete(key: string): Promise<void> {
  if (isWeb) {
    try { window.localStorage.removeItem(key); } catch {}
  } else {
    await SecureStore.deleteItemAsync(key);
  }
}

export async function saveSession(token: string, user: StoredUser): Promise<void> {
  await storageSet(KEY_TOKEN, token);
  await storageSet(KEY_USER, JSON.stringify(user));
}

export async function loadSession(): Promise<{ token: string; user: StoredUser } | null> {
  const token = await storageGet(KEY_TOKEN);
  const userJson = await storageGet(KEY_USER);
  if (!token || !userJson) return null;
  try {
    return { token, user: JSON.parse(userJson) as StoredUser };
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  await storageDelete(KEY_TOKEN);
  await storageDelete(KEY_USER);
}
