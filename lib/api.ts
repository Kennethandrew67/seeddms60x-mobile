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
 * Step 1: POST username/password. Possible outcomes:
 *   - Server returns 302 with Set-Cookie → 2FA disabled, we have a session.
 *   - Server returns 302 to /out/out.TwoFactorChallenge.php?token=JWT → 2FA
 *     required; caller must show OTP screen and call verifyTotp(jwt, code).
 *   - Anything else → error.
 */
export type LoginResult =
  | { kind: "session"; user: StoredUser }
  | { kind: "needs2fa"; jwt: string };

export async function login(loginName: string, password: string): Promise<LoginResult> {
  const params = new URLSearchParams();
  params.append("login", loginName);
  params.append("pwd", password);

  const res = await http.post("/op/op.Login.php", params.toString(), {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    maxRedirects: 0,
    validateStatus: (s) => s === 302 || s === 200,
  });

  // 2FA branch — server redirects to TwoFactorChallenge with a JWT
  const location = res.headers["location"] as string | undefined;
  if (location && location.includes("TwoFactorChallenge.php")) {
    const m = location.match(/[?&]token=([^&]+)/);
    if (!m) throw new Error("2FA redirect tanpa token — server response tidak terduga.");
    const jwt = decodeURIComponent(m[1]);
    return { kind: "needs2fa", jwt };
  }

  // Plain login (no 2FA) — extract Set-Cookie
  const token = extractSessionCookie(res.headers["set-cookie"]);
  if (!token) {
    throw new Error("Login gagal — username/password salah atau server tidak mengirim sesi.");
  }
  const profile = await fetchProfileWithToken(token);
  await saveSession(token, profile);
  return { kind: "session", user: profile };
}

/**
 * Step 2 (only when needs2fa): POST the OTP code + JWT to TwoFactorChallenge.
 * Returns the session user on success.
 */
export async function verifyTotp(jwt: string, code: string): Promise<StoredUser> {
  const params = new URLSearchParams();
  params.append("token", jwt);
  params.append("twofactauth", code.trim());

  const res = await axios.post(`${apiBase}/op/op.TwoFactorChallenge.php`, params.toString(), {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    maxRedirects: 0,
    validateStatus: () => true,
  });

  if (res.status !== 302) {
    throw new Error(`Verifikasi 2FA gagal (HTTP ${res.status}).`);
  }
  const location = res.headers["location"] as string | undefined;
  if (location && location.includes("out.Login.php")) {
    // Server bounced us back to login → code rejected
    throw new Error("Kode OTP salah. Coba lagi.");
  }
  if (location && location.includes("TwoFactorChallenge.php")) {
    throw new Error("Kode OTP salah / kadaluwarsa. Coba lagi.");
  }
  const token = extractSessionCookie(res.headers["set-cookie"]);
  if (!token) {
    throw new Error("2FA berhasil tapi tidak menerima cookie sesi.");
  }
  const profile = await fetchProfileWithToken(token);
  await saveSession(token, profile);
  return profile;
}

function extractSessionCookie(setCookie: unknown): string | null {
  if (!Array.isArray(setCookie)) return null;
  const c = setCookie
    .map((s: string) => s.split(";")[0])
    .find((s: string) => s.startsWith("mydms_session="));
  return c ? c.replace("mydms_session=", "") : null;
}

async function fetchProfileWithToken(token: string): Promise<StoredUser> {
  const res = await axios.get(`${apiBase}/restapi/account`, {
    headers: { Cookie: `mydms_session=${token}` },
    validateStatus: () => true,
  });
  if (res.status !== 200 || !res.data) {
    // Fall back to minimal info — we still have a session, just no profile JSON.
    return { id: 0, login: "user", fullName: "Logged in", isAdmin: false };
  }
  const u = res.data;
  return {
    id: Number(u.id ?? 0),
    login: String(u.login ?? "user"),
    fullName: String(u.fullName ?? u.login ?? "User"),
    isAdmin: Boolean(u.isAdmin ?? u.role === 1),
  };
}

export async function logout(): Promise<void> {
  try {
    await http.get("/op/op.Logout.php", { maxRedirects: 0, validateStatus: () => true });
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
