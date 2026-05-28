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

// ===== Auth =====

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

  if (!body || typeof body !== "object") throw new Error(`Login gagal (HTTP ${res.status}).`);
  if (body.status === "error") throw new Error(body.message || "Login gagal.");
  if (body.status === "needs2fa") return { kind: "needs2fa", jwt: body.jwt, hasSecret: body.hasSecret };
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
  throw new Error("Login gagal — response tidak terduga.");
}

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

  if (!body || typeof body !== "object") throw new Error(`Verifikasi 2FA gagal (HTTP ${res.status}).`);
  if (body.status === "error" || body.status === "retry") throw new Error(body.message || "Kode OTP salah.");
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
  try { await http.get("/op/op.Logout.php", { validateStatus: () => true }); } catch {}
  await clearSession();
}

// ===== Inbox =====

export type LetterListItem = {
  id: number;
  assignment_id: number;
  agenda_no: string;
  subject: string;
  status: string;
  priority: string;
  category: string;
  category_color: string;
  type: string;
  type_color: string;
  role: string;
  instruction: string;
  assigned_at: string;
  due_at: string | null;
  assigner_name: string;
  sender_name: string;
  correspondence_date: string;
};

export async function fetchInbox(): Promise<LetterListItem[]> {
  const res = await http.get<LetterListItem[]>("/out/out.LetterInbox.php?format=json", {
    validateStatus: () => true,
  });
  if (res.status !== 200) throw new Error(`Inbox fetch failed (HTTP ${res.status}).`);
  return Array.isArray(res.data) ? res.data : [];
}

// ===== Letter detail =====

export type AllowedActions = {
  approve: boolean;
  reject: boolean;
  dispose: boolean;
  forward: boolean;
  complete: boolean;
  mark_read: boolean;
  submit: boolean;
  delete: boolean;
};

export type HistoryEntry = {
  id: number;
  actor_name: string;
  action: string;
  from_status: string;
  to_status: string;
  note: string;
  created_at: string;
};

export type AssignmentRow = {
  id: number;
  assignee_user_id: number;
  assignee_name: string;
  role: string;
  status: string;
  sequence: number;
  instruction: string;
  due_at: string | null;
};

export type LetterDetail = {
  id: number;
  agenda_no: string;
  reference_no: string;
  subject: string;
  body_excerpt: string;
  status: string;
  priority: string;
  category: string;
  category_color: string;
  type: string;
  type_color: string;
  correspondence_date: string;
  received_date: string | null;
  creation_mode: string;
  source_mode: string;
  sender_name: string;
  sender_user_id: number | null;
  sender_user_full: string | null;
  sender_unit_id: number | null;
  sender_unit_name: string | null;
  target_user_id: number | null;
  target_user_full: string | null;
  target_unit_id: number | null;
  target_unit_name: string | null;
  creator_name: string | null;
  document_id: number | null;
  mask_body: boolean;
  is_maker: boolean;
  my_role: string | null;
  my_assignment_id: number | null;
  actions: AllowedActions;
  assignments: AssignmentRow[];
  history: HistoryEntry[];
};

export async function fetchLetterDetail(cid: number): Promise<LetterDetail> {
  const res = await http.get<LetterDetail>(`/out/out.LetterDetail.php?cid=${cid}&format=json`, {
    validateStatus: () => true,
  });
  if (res.status !== 200) throw new Error(`Letter ${cid} fetch failed (HTTP ${res.status}).`);
  return res.data;
}

// ===== Actions =====

export type LetterAction =
  | "APPROVE"
  | "REJECT"
  | "RETURN_REVISION"
  | "DISPOSE"
  | "FORWARD"
  | "COMPLETE"
  | "MARK_READ"
  | "ARCHIVE";

export type ActionPayload = {
  cid: number;
  action: LetterAction;
  note?: string;
  target_user_id?: number | null;
  target_unit_id?: number | null;
  signature_text?: string;
  signature_image_b64?: string;
};

export async function performAction(p: ActionPayload): Promise<{ status: string; message: string }> {
  const params = new URLSearchParams();
  params.append("cid", String(p.cid));
  params.append("action", p.action);
  params.append("format", "json");
  if (p.note) params.append("note", p.note);
  if (p.target_user_id) params.append("target_user_id", String(p.target_user_id));
  if (p.target_unit_id) params.append("target_unit_id", String(p.target_unit_id));
  if (p.signature_text) params.append("signature_text", p.signature_text);
  if (p.signature_image_b64) params.append("signature_image_b64", p.signature_image_b64);

  const res = await http.post("/op/op.LetterAction.php", params.toString(), {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    validateStatus: () => true,
  });

  const body = res.data as { status: string; message?: string } | undefined;
  if (!body || typeof body !== "object") throw new Error(`Action gagal (HTTP ${res.status}).`);
  if (body.status === "error") throw new Error(body.message || "Action gagal.");
  return { status: body.status, message: body.message || "" };
}

// ===== Picker (user / unit) =====

export type PickerUser = { id: number; login: string; fullName: string; email: string };
export type PickerUnit = { id: number; name: string; code: string; type: string; parent_id: number | null };

export async function fetchUsers(): Promise<PickerUser[]> {
  const res = await http.get<PickerUser[]>("/out/out.MobilePicker.php?kind=user", { validateStatus: () => true });
  if (res.status !== 200) throw new Error(`User list failed (HTTP ${res.status}).`);
  return Array.isArray(res.data) ? res.data : [];
}

export async function fetchUnits(): Promise<PickerUnit[]> {
  const res = await http.get<PickerUnit[]>("/out/out.MobilePicker.php?kind=unit", { validateStatus: () => true });
  if (res.status !== 200) throw new Error(`Unit list failed (HTTP ${res.status}).`);
  return Array.isArray(res.data) ? res.data : [];
}

// ===== Preview =====

export function previewUrl(cid: number): string {
  return `${apiBase}/out/out.LetterPreview.php?cid=${cid}`;
}

export function previewCookieHeader(token: string): Record<string, string> {
  return { Cookie: `mydms_session=${token}` };
}

export { apiBase };
