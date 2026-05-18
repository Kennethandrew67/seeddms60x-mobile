import axios, { AxiosInstance } from "axios";
import Constants from "expo-constants";
import { loadSession, saveSession, clearSession, StoredUser } from "./auth";

const apiBase = (Constants.expoConfig?.extra?.apiBase as string) || "https://eo.mantap.val.id";

const http: AxiosInstance = axios.create({
  baseURL: apiBase,
  timeout: 20_000,
  withCredentials: false,
});

http.interceptors.request.use(async (config) => {
  const sess = await loadSession();
  if (sess?.token) {
    config.headers = config.headers ?? {};
    config.headers["Cookie"] = `mydms_session=${sess.token}`;
  }
  return config;
});

/**
 * Step 1: POST username/password with format=json. The backend responds with
 * one of three shapes:
 *   {status:"ok",      token, user}       → done, persisted via saveSession()
 *   {status:"needs2fa",jwt, hasSecret}    → caller routes to 2FA screen
 *   {status:"error",   message}           → throw
 */
export type LoginResult =
  | { kind: "session"; user: StoredUser }
  | { kind: "needs2fa"; jwt: string; hasSecret: boolean };

export async function login(loginName: string, password: string): Promise<LoginResult> {
  const params = new URLSearchParams();
  params.append("login", loginName);
  params.append("pwd", password);
  params.append("format", "json");

  const res = await http.post("/op/op.Login.php", params.toString(), {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    validateStatus: () => true,
  });

  const body = res.data as
    | { status: "ok"; token: string; user: StoredUser }
    | { status: "needs2fa"; jwt: string; hasSecret: boolean }
    | { status: "error"; message: string }
    | undefined;

  if (!body || typeof body !== "object") {
    throw new Error(`Login gagal (HTTP ${res.status}).`);
  }
  if (body.status === "error") {
    throw new Error(body.message || "Login gagal.");
  }
  if (body.status === "needs2fa") {
    return { kind: "needs2fa", jwt: body.jwt, hasSecret: body.hasSecret };
  }
  if (body.status === "ok") {
    const u: StoredUser = {
      id: Number(body.user.id),
      login: String(body.user.login),
      fullName: String(body.user.fullName),
      isAdmin: Boolean(body.user.isAdmin),
    };
    await saveSession(body.token, u);
    return { kind: "session", user: u };
  }
  throw new Error("Login gagal — server response tidak terduga.");
}

/**
 * Step 2 (only when needs2fa): POST OTP + JWT to TwoFactorChallenge.
 * Returns the session user on success.
 */
export async function verifyTotp(jwt: string, code: string): Promise<StoredUser> {
  const params = new URLSearchParams();
  params.append("token", jwt);
  params.append("twofactauth", code.trim());
  params.append("format", "json");

  const res = await axios.post(`${apiBase}/op/op.TwoFactorChallenge.php`, params.toString(), {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    validateStatus: () => true,
  });

  const body = res.data as
    | { status: "ok"; token: string; user: StoredUser }
    | { status: "retry"; message: string; jwt: string }
    | { status: "error"; message: string }
    | undefined;

  if (!body || typeof body !== "object") {
    throw new Error(`Verifikasi 2FA gagal (HTTP ${res.status}).`);
  }
  if (body.status === "error" || body.status === "retry") {
    throw new Error(body.message || "Kode OTP salah.");
  }
  if (body.status === "ok") {
    const u: StoredUser = {
      id: Number(body.user.id),
      login: String(body.user.login),
      fullName: String(body.user.fullName),
      isAdmin: Boolean(body.user.isAdmin),
    };
    await saveSession(body.token, u);
    return u;
  }
  throw new Error("2FA berhasil tapi response tidak terduga.");
}

export async function logout(): Promise<void> {
  try {
    await http.get("/op/op.Logout.php", { validateStatus: () => true });
  } catch { /* best-effort */ }
  await clearSession();
}

// ===== Letter endpoints =====

export type LetterListItem = {
  id: number;
  agenda_no: string;
  subject: string;
  status: string;
  priority: string;
  sender_name: string;
  correspondence_date: string;
};

export async function fetchInbox(): Promise<LetterListItem[]> {
  const res = await http.get<LetterListItem[]>("/out/out.LetterInbox.php?format=json", {
    validateStatus: () => true,
  });
  if (res.status !== 200) {
    throw new Error(`Inbox fetch failed (HTTP ${res.status}). Backend belum expose format=json.`);
  }
  return Array.isArray(res.data) ? res.data : [];
}

export type LetterDetail = LetterListItem & {
  body_excerpt: string;
  document_id: number | null;
  source_mode: string;
};

export async function fetchLetterDetail(cid: number): Promise<LetterDetail> {
  const res = await http.get<LetterDetail>(`/out/out.LetterDetail.php?cid=${cid}&format=json`, {
    validateStatus: () => true,
  });
  if (res.status !== 200) {
    throw new Error(`Letter ${cid} fetch failed (HTTP ${res.status}).`);
  }
  return res.data;
}

export function previewUrl(cid: number): string {
  return `${apiBase}/out/out.LetterPreview.php?cid=${cid}`;
}

export function previewCookieHeader(token: string): Record<string, string> {
  return { Cookie: `mydms_session=${token}` };
}

export { apiBase };
