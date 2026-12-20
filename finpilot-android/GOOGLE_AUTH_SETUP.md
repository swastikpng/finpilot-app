# Google sign-in (Supabase Auth) — owner setup & verification

FinPilot's Google login is implemented fully in the app (v1.3.0):

- **Welcome/login screen** on first launch (before the vault exists) with
  **Continue with Google** and **Use without account**; the same Google button
  appears in **More → Account → Sign in**, next to the existing email form.
- OAuth 2.0 Authorization Code + **PKCE (S256)** in Chrome Custom Tabs.
  The WebView never navigates to Google; only the auth code exchange reaches
  Supabase. No Google SDK, `google-services.json` or client secret is in the
  app.
- Supabase returns to `finpilot://auth-callback?code=…`; Android forwards that
  deep link to the web app, which exchanges it at
  `POST /auth/v1/token?grant_type=pkce`.
- The refresh token is stored **inside the encrypted vault**; backups strip it.

## Current status of the shared project (checked 2026-12-20)

`GET https://jqouhdxnnnlcbhjictcg.supabase.co/auth/v1/settings` returned
`external.email = true`, **`external.google = false`**, and
`/auth/v1/authorize?provider=google` returned
`Unsupported provider: provider is not enabled`.

So the app is ready, but **Google login cannot complete until the project owner
enables the Google provider below**. No app rebuild is needed after the console
change: the app checks `/auth/v1/settings` at runtime and then opens Supabase's
authorize URL. Until then, tapping **Continue with Google** shows a clear in-app
message ("Google sign-in is not enabled on this auth server yet…"). Local-only
mode and email sign-in work regardless.

## Part A — Google Cloud Console (one time)

1. Go to <https://console.cloud.google.com/> and select (or create) a project.
2. **APIs & Services → OAuth consent screen**:
   - User type: **External** → **Create**.
   - App name: `FinPilot`, user support email and developer contact email: yours.
   - Scopes: the basic `openid`, `email`, `profile` scopes are enough (no
     sensitive/restricted scopes needed; no Google API access is requested).
   - While the publishing status is **Testing**, add every Google account that
     should be allowed to sign in under **Test users** (up to 100). For public
     use, publish the consent screen.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   - Application type: **Web application**.
   - Name: `FinPilot Supabase`.
   - **Authorized redirect URIs** — add exactly the callback URL that Supabase
     shows in its Google provider panel. For the shared project:
     `https://jqouhdxnnnlcbhjictcg.supabase.co/auth/v1/callback`
     (for another project: `https://<project-ref>.supabase.co/auth/v1/callback`).
   - Authorized JavaScript origins can stay empty.
   - Create, then copy the **Client ID** and **Client secret**.

## Part B — Supabase Dashboard (one time)

Project: <https://supabase.com/dashboard/project/jqouhdxnnnlcbhjictcg>

1. **Authentication → Providers → Google**: enable it, paste the **Client ID**
   and **Client Secret** from Part A, and save. (Keep the callback URL shown on
   this panel identical to the Google Cloud redirect URI.)
2. **Authentication → URL Configuration → Redirect URLs**: add

   ```
   finpilot://auth-callback
   ```

   This is required — Supabase only redirects to allow-listed URLs. Without it
   the browser lands on the Site URL instead of returning to the app. If you
   also use FinPilot in a normal web browser, add that hosted https page URL as
   a second redirect URL.
3. Keep **Site URL** set to a real https URL (used for email reset links).
4. If you use your own Supabase project inside the app
   (**Server settings → Use my own Supabase project**), repeat Part A/B for
   that project with its own callback URL; the app-side redirect URI stays
   `finpilot://auth-callback`.

## Part C — Verify on a real device

1. Fresh install (or erase all data) → welcome/login screen appears.
2. Tap **Continue with Google** → Chrome Custom Tab opens → choose a Google
   account → consent → browser returns to FinPilot.
3. The screen shows **✅ Signed in as you@gmail.com** → tap **Continue** →
   create a 4- or 6-digit PIN → the app opens.
4. **More → Account**: shows the Gmail address with "Google account connected —
   session inside the encrypted vault". **Manage** shows Verify connection and
   Sign out (no password controls for a Google-only account).
5. Lock the app, unlock with the PIN, then **More → Account → Verify
   connection** (refreshes the session).
6. Sign out → account card returns to "Local only"; vault data is untouched.
7. In-app path: **More → Account → Sign in → Continue with Google** works the
   same way while a vault already exists.
8. Direct deep-link smoke test (optional):

   ```bash
   adb shell am start -a android.intent.action.VIEW \
     -d "finpilot://auth-callback?code=test" com.finpilot.app
   ```

   The app should come to the foreground and show an error result
   (invalid/expired code); it must not crash or open a webpage inside the
   WebView.

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| In-app message "Google sign-in is not enabled on this auth server yet…" | Supabase → Authentication → Providers → Google is still disabled. Complete Part B. |
| Chrome shows `Unsupported provider: provider is not enabled` | The provider check was bypassed (e.g. settings endpoint unreachable or changed); enable Google in Supabase. |
| After Google consent the browser stays on Supabase/your Site URL, or shows a localhost URL | `finpilot://auth-callback` is missing from **Authentication → URL Configuration → Redirect URLs**. |
| Google shows `redirect_uri_mismatch` | The Authorized redirect URI in Google Cloud must be exactly `https://<project-ref>.supabase.co/auth/v1/callback` (no trailing slash, correct project ref). |
| Google shows `access_denied` | User cancelled, or the app's OAuth consent screen is in Testing and the account is not a Test user. |
| App returns to welcome screen saying "Sign-in expired — tap Continue with Google again." | Android/WebView killed the app while the browser was open, so the in-memory PKCE verifier was lost. Just start again. |
| Email sign-in fails while Google setup is pending | Unrelated; email works independently. Check the Email provider in Supabase. |

## Security notes

- PKCE verifier lives only in the web app's memory on Android (a browser
  fallback may use the tab's `sessionStorage` temporarily and deletes it after
  the exchange). Only the code + verifier pair can mint a session, so a
  hijacked `finpilot://` callback code is useless without the verifier.
- `MainActivity` accepts only `finpilot://auth-callback` deep links and only
  passes that URL to the local page; `startGoogleAuth` accepts only `https`
  URLs and the fixed redirect URI.
- `state.account` (including the refresh token and provider) is encrypted
  inside the AES-GCM vault and stripped from all backups/exports.
- The app never sends transactions, balances, budgets, notes, photos or vault
  keys to Supabase or Google.
