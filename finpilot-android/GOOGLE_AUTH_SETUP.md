# Google + Facebook + email sign-in (Supabase Auth) — owner setup & verification

FinPilot v1.4.0 ships optional account sign-in with three providers:

- **Welcome/login screen** on first launch (before the vault exists) with
  **Continue with Google**, **Continue with Facebook**, **Continue with email**
  (sign in / create account form) and **Use without account**.
- The same Google, Facebook and email options appear in **More → Account → Sign
  in** once a vault exists.
- Google and Facebook use OAuth 2.0 Authorization Code + **PKCE (S256)** in
  Chrome Custom Tabs. The WebView never navigates to either provider; only the
  auth code exchange reaches Supabase. No provider SDK, `google-services.json`,
  Facebook SDK or client secret is in the app.
- Supabase returns to `finpilot://auth-callback?code=…`; Android forwards that
  deep link to the web app, which exchanges it at
  `POST /auth/v1/token?grant_type=pkce`.
- The refresh token is stored **inside the encrypted vault**; backups strip it.
- **Turn off account sign-in** in Account → Server settings restores a
  zero-network local-only app.

## Current status of the shared project (checked 2026-12-20)

`GET https://jqouhdxnnnlcbhjictcg.supabase.co/auth/v1/settings` returns
`external.google = true`, `external.facebook = true`, `external.email = true`,
`mailer_autoconfirm = false` (email confirmation is on).

| Provider | Status | What was observed |
|---|---|---|
| Google | **Enabled; authorize probe passes** — real-device round trip pending | `/auth/v1/authorize?provider=google&redirect_to=finpilot://auth-callback…` → 302 to `accounts.google.com/o/oauth2/v2/auth` with client `1021971261414-2hnngbopnhev6p0q08lm1cns1ltd7isv.apps.googleusercontent.com` and `redirect_uri=https://jqouhdxnnnlcbhjictcg.supabase.co/auth/v1/callback`; following it lands on Google's real sign-in page (`Sign in - Google Accounts`, HTTP 200). No `invalid_client`, no `redirect_uri_mismatch`. |
| Facebook | **Misconfigured in Supabase — owner action needed** | `/auth/v1/authorize?provider=facebook…` → 302 to `facebook.com/dialog/oauth` whose `client_id` is the Google client ID `1021971261414-…apps.googleusercontent.com`. Facebook rejects it with "Invalid App ID". Supabase's Facebook provider needs a real Meta App ID + App Secret (Part C). |
| Email | **Enabled; confirmation required** | Email/password sign-in works for existing confirmed accounts. New sign-ups need the confirmation email before first sign-in because `mailer_autoconfirm = false`. The welcome screen shows "Account created. Confirm … from your inbox, then sign in." |

No app rebuild is needed after a console change: the app checks
`/auth/v1/settings` at runtime and shows a clear in-app message when a provider
is disabled instead of opening a broken page.

**Still pending:** the full on-device flow (app → Custom Tab → provider consent
/ email → deep link back → signed-in email shown → PIN → More → Account) has
not been run on a real Android device yet. Also re-check the Google OAuth
consent screen: if its publishing status is **Testing**, only listed Test users
can sign in (`access_denied` for everyone else).

## Part A — Google Cloud Console (configured for the shared project)

1. Go to <https://console.cloud.google.com/> and select the project that owns
   the Web OAuth client (for the shared project, the Firebase project that
   auto-created `1021971261414-2hnngbopnhev6p0q08lm1cns1ltd7isv…`; its name can
   be anything, e.g. "StudyGuru").
2. **APIs & Services → OAuth consent screen**:
   - User type: **External**.
   - App name: `FinPilot`, user support email and developer contact email: yours.
   - Scopes: the basic `openid`, `email`, `profile` scopes are enough (no
     sensitive/restricted scopes needed; no Google API access is requested).
   - While publishing status is **Testing**, add every Google account that
     should be allowed to sign in under **Test users** (up to 100). Publish the
     consent screen for public use.
3. **APIs & Services → Credentials → OAuth client ID** (Web application — the
   existing Firebase web client is fine):
   - **Authorized redirect URIs** — exactly one required for the shared project:
     `https://jqouhdxnnnlcbhjictcg.supabase.co/auth/v1/callback`
     (no trailing slash, no whitespace/newline; for another project:
     `https://<project-ref>.supabase.co/auth/v1/callback`).
   - Authorized JavaScript origins are not used by the Android flow.
   - Copy the **Client ID** and **Client Secret** into Supabase (Part B).

## Part B — Supabase Dashboard for Google (configured)

Project: <https://supabase.com/dashboard/project/jqouhdxnnnlcbhjictcg>

1. **Authentication → Providers → Google**: enabled with the Client ID and
   Client Secret from Part A.
2. **Authentication → URL Configuration → Redirect URLs**: must contain

   ```
   finpilot://auth-callback
   ```

   Supabase only redirects to allow-listed URLs; without this the browser lands
   on the Site URL instead of returning to the app. Add the hosted https page
   URL too if FinPilot is also used in a normal browser.
3. Keep **Site URL** set to a real https URL (used for email reset links).
4. If you use your own Supabase project inside the app (**Server settings → Use
   my own Supabase project**), repeat Parts A/B/C for that project with its own
   callback URL; the app-side redirect URI stays `finpilot://auth-callback`.

## Part C — Facebook Login (Meta) setup — **pending for the shared project**

The shared project currently has Facebook "enabled" but with the wrong client
ID (the Google client ID), so Facebook shows "Invalid App ID". Fix it with a
real Meta app:

1. Go to <https://developers.facebook.com/> → **Create App** (Consumer or
   Business type), name it e.g. `FinPilot`.
2. Add the **Facebook Login** product → **Settings**:
   - **Valid OAuth Redirect URIs**:
     `https://jqouhdxnnnlcbhjictcg.supabase.co/auth/v1/callback`
     (for another project: `https://<project-ref>.supabase.co/auth/v1/callback`).
   - Enable **Client OAuth Login** and **Web OAuth Login**.
3. Copy the **App ID** and **App Secret** from App settings → Basic.
4. In Supabase → **Authentication → Providers → Facebook**: enable and paste
   that **App ID** and **App Secret** (do not paste the Google client ID).
   Keep `finpilot://auth-callback` in Supabase's Redirect URLs.
5. While the Meta app is in Development mode only app admins/testers can sign
   in; switch it to **Live** for all users. Complete any Meta "Basic settings"
   / privacy-policy requirements it asks for.
6. Verify the authorize redirect now carries the Facebook App ID (numeric) as
   `client_id` and lands on a Facebook login/consent page instead of
   "Invalid App ID".

## Part D — Email provider (configured; confirmation on)

Supabase → **Authentication → Providers → Email** is enabled. With
`mailer_autoconfirm = false`:

- Existing confirmed users can sign in with email + password.
- New sign-ups receive a confirmation email; until confirmed, the app shows
  "Account created. Confirm … from your inbox, then sign in." and does not open
  a session.
- Turn **Confirm email** off for instant sign-up (then the app signs the new
  user in immediately), or add custom SMTP before publishing because
  Supabase's built-in mailer is rate-limited.
- Password reset links open the Site URL (a web page), not the app; the
  in-app **Change password** button works inside the app for signed-in email
  accounts.

## Part E — Verify on a real device

1. Install `FinPilot-1.4.0-release.apk` (or the debug test-ads APK). Fresh
   install (or erase all data) → welcome/login screen appears with Google,
   Facebook, email and "Use without account".
2. **Google:** tap **Continue with Google** → Chrome Custom Tab opens → choose
   a Google account → consent → browser returns to FinPilot → the welcome card
   shows **✅ Signed in as you@gmail.com** → tap **Continue** → create a 4- or
   6-digit PIN → the app opens.
3. **More → Account**: shows the Gmail address with "Google account connected —
   session inside the encrypted vault". **Manage** shows Verify connection and
   Sign out (no password controls for a Google-only account).
4. Lock the app, unlock with the PIN, then **More → Account → Verify
   connection** (refreshes the session). Sign out → account card returns to
   "Local only"; vault data is untouched.
5. In-app path: **More → Account → Sign in → Continue with Google** works the
   same way while a vault already exists.
6. **Facebook** (after Part C): repeat steps 2–4 with **Continue with Facebook**
   and a Facebook test account; the card should say "Facebook account
   connected" and the modal should hide password controls.
7. **Email (sign in):** on the welcome screen tap **Continue with email**, enter
   an existing confirmed email + password → signed-in card → Continue → PIN.
8. **Email (create account):** tap **Continue with email → Create account**,
   enter email + password twice. With Confirm email on, the app shows the
   confirmation note; after confirming in the inbox, sign in. With Confirm email
   off, the app signs in immediately.
9. **Local-only:** fresh install → **Use without account** → PIN setup; no
   network call is needed.
10. Direct deep-link smoke test (optional):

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
| In-app message "Google/Facebook sign-in is not enabled on this auth server yet…" | That provider is disabled in Supabase → Authentication → Providers. Enable it (Parts B/C). |
| Google Cloud / browser error "Invalid redirect: Cannot contain whitespace" | Remove leading/trailing spaces or newlines from the Authorized redirect URI; paste it cleanly and Save. |
| Google shows `redirect_uri_mismatch` | The Authorized redirect URI in Google Cloud must be exactly `https://<project-ref>.supabase.co/auth/v1/callback` (no trailing slash, correct project ref). |
| Google shows `invalid_client` | Supabase's Google provider has the wrong Client ID/Secret (or the wrong client type). Re-paste the Web client ID + secret from Google Cloud. |
| Google shows `access_denied` | User cancelled, or the OAuth consent screen is in Testing and the account is not a Test user. |
| Facebook shows "Invalid App ID" / app ID doesn't look valid | Supabase's Facebook provider still has the wrong client ID (currently the Google client ID). Complete Part C with a real Meta App ID + App Secret. |
| Facebook shows URL blocked / redirect URI error | Add `https://<project-ref>.supabase.co/auth/v1/callback` to the Meta app's Valid OAuth Redirect URIs (Part C). |
| Facebook works only for you during testing | The Meta app is in Development mode; add testers or switch it to Live. |
| After consent the browser stays on Supabase/your Site URL, or shows a localhost URL | `finpilot://auth-callback` is missing from **Authentication → URL Configuration → Redirect URLs**. |
| App returns to welcome screen saying "Sign-in expired — tap Continue with Google/Facebook again." | Android/WebView killed the app while the browser was open, so the in-memory PKCE verifier was lost. Just start again. |
| Email sign-up says "Confirm your email first — check your inbox." | Expected while Confirm email is on; click the link in the email, then sign in. |
| Email sign-in fails | Check the Email provider is enabled in Supabase and the account is confirmed; an unconfirmed account cannot sign in. |

## Security notes

- PKCE verifier lives only in the web app's memory on Android (a browser
  fallback may use the tab's `sessionStorage` temporarily and deletes it after
  the exchange). Only the code + verifier pair can mint a session, so a
  hijacked `finpilot://` callback code is useless without the verifier.
- `MainActivity` accepts only `finpilot://auth-callback` deep links and only
  passes that URL to the local page. `startOAuth(provider, url, redirectUri)`
  accepts only provider `google`/`facebook`, `https` URLs on path
  `/auth/v1/authorize` whose `provider` query matches, and the fixed redirect
  URI `finpilot://auth-callback` (it also keeps `startGoogleAuth` for older
  cached assets).
- `state.account` (including the refresh token and provider) is encrypted
  inside the AES-GCM vault and stripped from all backups/exports.
- The app never sends transactions, balances, budgets, notes, photos or vault
  keys to Supabase, Google or Facebook.
