import axios, { AxiosInstance, AxiosResponse } from "axios";
import Constants from "expo-constants";
import { loadSession, saveSession, clearSession, StoredUser } from "./auth";

const apiBase = (Constants.expoConfig?.extra?.apiBase as string) || "https://eo.mantap.val.id";

/**
 * Axios client preconfigured to talk to the SeedDMS instance.
 * Sends the persisted session cookie on every request.
 */
const http: AxiosInstance = axios.create({
  baseURL: apiBase,
  timeout: 20_000,
  withCredentials: false, // we manage the cookie ourselves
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
 * POST to op.Login.php with login + pwd. SeedDMS responds 302 with a
 * Set-Cookie header carrying the new session id. We extract it and
 * persist via saveSession().
 */
export async function login(loginName: string, password: string): Promise<StoredUser> {
  const params = new URLSearchParams();
  params.append("login", loginName);
  params.append("pwd", password);

  // Don't follow redirects — we need to grab the Set-Cookie header.
  const res = await http.post("/op/op.Login.php", params.toString(), {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    maxRedirects: 0,
    validateStatus: (s) => s === 302 || s === 200,
  });

  const setCookie = res.headers["set-cookie"];
  if (!setCookie || !Array.isArray(setCookie)) {
    throw new Error("Login gagal — server tidak mengirim cookie sesi.");
  }
  const sessionCookie = setCookie
    .map((c) => c.split(";")[0])
    .find((c) => c.startsWith("mydms_session="));
  if (!sessionCookie) {
    throw new Error("Login gagal — username/password salah.");
  }
  const token = sessionCookie.replace("mydms_session=", "");

  // Fetch profile via /restapi/account so we know who we are.
  const profile = await fetchProfileWithToken(token);
  await saveSession(token, profile);
  return profile;
}

async function fetchProfileWithToken(token: string): Promise<StoredUser> {
  const res = await axios.get(`${apiBase}/restapi/account`, {
    headers: { Cookie: `mydms_session=${token}` },
    validateStatus: () => true,
  });
  if (res.status !== 200 || !res.data) {
    throw new Error("Tidak bisa membaca profil user setelah login.");
  }
  const u = res.data;
  return {
    id: Number(u.id),
    login: String(u.login),
    fullName: String(u.fullName ?? u.login),
    isAdmin: Boolean(u.isAdmin ?? u.role === 1),
  };
}

export async function logout(): Promise<void> {
  try {
    await http.get("/op/op.Logout.php", { maxRedirects: 0, validateStatus: () => true });
  } catch {
    // best-effort
  }
  await clearSession();
}

// ===== Letter endpoints (use REST API) =====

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
  // SeedDMS doesn't expose /restapi/letters; we hit the existing
  // out.LetterInbox.php?action=json fallback. If that doesn't exist,
  // see README — you'll need to expose an inbox JSON endpoint.
  const res = await http.get<LetterListItem[]>("/out/out.LetterInbox.php?format=json", {
    validateStatus: () => true,
  });
  if (res.status !== 200) {
    throw new Error(`Inbox fetch failed (HTTP ${res.status}). See README §API endpoints.`);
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

/**
 * URL for the inline preview iframe — mobile WebView loads this so we
 * reuse the server-side MIME-aware preview (PDF, Office→PDF, HTML).
 * Includes the session cookie via the WebView's source.headers.
 */
export function previewUrl(cid: number): string {
  return `${apiBase}/out/out.LetterPreview.php?cid=${cid}`;
}

export function previewCookieHeader(token: string): Record<string, string> {
  return { Cookie: `mydms_session=${token}` };
}

export { apiBase };
