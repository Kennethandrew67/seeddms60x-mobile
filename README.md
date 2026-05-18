# E-Office Mandiri Taspen — Mobile App

React Native (Expo) companion app for the [SeedDMS-based E-Office web app](https://eo.mantap.val.id).
Same Mandiri brand palette (navy `#003D7A` + gold `#FFAB00`), same data — phone-shaped.

> **Status:** v0.1 starter. Login + Inbox + Letter detail with PDF/Office preview via WebView. Letter create, dispositions, file upload, push notifications **not yet implemented** — see [Roadmap](#roadmap).

## What's in the box

| Screen | Path | Status |
|---|---|---|
| Login | `app/(auth)/login.tsx` | ✅ talks to `op.Login.php`, persists session cookie in OS keychain |
| Inbox | `app/(tabs)/index.tsx` | ✅ pull-to-refresh, status badges, urgent-strip, tap → detail |
| Account | `app/(tabs)/account.tsx` | ✅ shows current user + logout |
| Letter detail | `app/letter/[cid].tsx` | ✅ metadata header + WebView previewing the existing `out.LetterPreview.php` (so PDF/Office/HTML all just work) |
| Letter create | TBD | ❌ |
| Disposition / approve / reject | TBD | ❌ |
| Push notifications | TBD | ❌ |

## Tech stack

- **Expo SDK 54** + React Native 0.81 + React 19
- **TypeScript** throughout
- **expo-router** — file-based routing (Next.js style)
- **expo-secure-store** — auth token in iOS Keychain / Android Keystore
- **react-native-webview** — render the existing server-side letter previews so we don't reimplement PDF/Office rendering on device
- **axios** — HTTP

## Setup

```bash
# 1. Clone + install
git clone <your-fork-url> seeddms60x-mobile
cd seeddms60x-mobile
npm install

# 2. Tell it where the backend lives. Use your LAN IP, NOT localhost,
#    so a physical phone can reach it. Default: https://eo.mantap.val.id
EO_API_BASE=https://eo.mantap.val.id npx expo start
```

When `expo start` is running:
- Press `w` to open in web browser (fastest dev loop, limited APIs)
- Press `a` to open Android emulator (needs Android Studio + AVD)
- Press `i` to open iOS simulator (needs Xcode, macOS only)
- Scan the QR code with **Expo Go** app on a physical phone (easiest)

## API endpoints we depend on

The mobile app talks to the existing SeedDMS server. Required endpoints:

| Endpoint | Method | Purpose | Status |
|---|---|---|---|
| `/op/op.Login.php` | POST `login=&pwd=` | Auth — returns `mydms_session` cookie | ✅ exists |
| `/restapi/account` | GET | Current user profile (id, login, fullName, isAdmin) | ⚠️ verify |
| `/op/op.Logout.php` | GET | Invalidate session | ✅ exists |
| `/out/out.LetterInbox.php?format=json` | GET | Inbox letter list | **❌ missing — needs `format=json` support** |
| `/out/out.LetterDetail.php?cid=N&format=json` | GET | Single letter | **❌ missing — needs `format=json` support** |
| `/out/out.LetterPreview.php?cid=N` | GET | Inline preview (PDF/Office/HTML) | ✅ MIME-aware since commit `ba26c74` |

**Action required on backend** (web app side):
1. Add a `format=json` branch to `out/out.LetterInbox.php` returning `[{id, agenda_no, subject, status, priority, sender_name, correspondence_date}]`.
2. Same for `out/out.LetterDetail.php` — single object including `body_excerpt`, `document_id`, `source_mode`.
3. Confirm `/restapi/account` returns the user shape we expect — otherwise tweak `fetchProfileWithToken()` in `lib/api.ts`.

Until those JSON endpoints exist, the Inbox + Detail screens will show "Gagal Memuat" with an explanation.

## Project structure

```
app/
  _layout.tsx              # root stack — gates auth, redirects unauthed → login
  (auth)/
    _layout.tsx
    login.tsx
  (tabs)/
    _layout.tsx            # bottom tab bar (Inbox + Akun)
    index.tsx              # Inbox
    account.tsx
  letter/
    [cid].tsx              # Letter detail w/ WebView preview
lib/
  api.ts                   # axios client + endpoint wrappers
  auth.ts                  # SecureStore wrapper for session cookie
  theme.ts                 # Mandiri brand tokens
app.config.ts              # Expo config (reads EO_API_BASE from env)
```

## Roadmap

- [ ] Letter create flow (upload mode + template-picker mode)
- [ ] Disposition / approve / reject actions
- [ ] Inline file upload from camera roll
- [ ] Push notifications via Expo Notifications + a backend job that listens to new assignments
- [ ] Offline-cache inbox via TanStack Query + AsyncStorage
- [ ] Biometric unlock (Face ID / fingerprint) using `expo-local-authentication`
- [ ] Dark mode
- [ ] SSO login (OAuth flow back to the web SSO endpoint, then capture redirect token)
- [ ] 2FA TOTP entry screen mirroring `out.TwoFactorChallenge.php`

## License

Same as the parent SeedDMS project (GPL-2.0).
