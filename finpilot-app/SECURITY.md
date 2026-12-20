# FinPilot — Data Safety Notes

This document is the honest version: what is protected, how, and what a local app
cannot protect against.

---

## 1. Threat model

| # | Scenario | What an attacker would get without protection | Defence in FinPilot |
|---|----------|-----------------------------------------------|---------------------|
| 1 | Phone lost, screen unlocked, app open | Full financial history | App opens locked; auto-lock after inactivity; locks when backgrounded; sensitive DOM wiped on lock |
| 2 | Someone opens `localStorage` in devtools, or a backup is extracted | Every amount, note, goal, receipt photo | Whole data blob is AES-256-GCM ciphertext; key derived from the PIN and never stored |
| 3 | Tampered backup file or pasted HTML in a note | Script execution, data theft, UI spoofing | All user text escaped before `innerHTML`; imported ids regenerated; categories/wallets/photos whitelisted; numbers clamped |
| 4 | Backup file shared or leaked | Complete money history in one file | Backups are encrypted with a user password (AES-256-GCM); plaintext CSV is opt-in with a warning |
| 5 | Ad SDK / analytics profiling | Spending behaviour tied to an identity | No analytics, fonts or CDNs; zero network by default; ads and optional Google/Facebook/email sign-in are the only network paths (see §4 and §7) |
| 6 | Stolen PIN guessed by hand | Access | 5 attempts, then exponential cooldown (30s → 5 min), counter survives restarts |
| 7 | Clipboard / screenshot snooping | Receipts and balances | Receipt photos are resized and re-encoded (no EXIF/GPS); `FLAG_SECURE` recommended in the wrapper |
| 8 | Auth provider/server compromised (optional sign-in) | Email address, name/avatar URL (Google/Facebook), IP, timestamps, password hash (email) | The auth server never receives financial data; OAuth uses PKCE with no client secret in the app; the refresh token is stored inside the encrypted vault; backups strip it |

## 2. What is implemented (web app)

- **Encryption at rest** — `AES-256-GCM`, random 12-byte IV per save, key is
  `PBKDF2-SHA256(PIN, 16-byte random salt, 210,000 iterations)`.
  The key lives in memory only and is wiped on lock.
- **PIN is never stored.** There is no PIN hash. A wrong PIN simply fails the
  GCM authentication tag, which is also why there is no "PIN hint" feature.
  The chosen PIN length (4 or 6) is stored in `finpilot_meta` so the lock screen
  knows when to submit; the digits themselves are not stored.
- **Two storage areas:**
  - `finpilot_vault` — ciphertext (everything financial, plus the optional
    account's refresh token)
  - `finpilot_meta` — salt, KDF params, attempt counter (no secret)
  - `finpilot_prefs` — theme, accent, currency, auto-lock (deliberately
    non-sensitive so the lock screen can be styled before unlock)
  - `finpilot_authcfg` — optional Supabase URL + **anon** key (public values,
    not secrets)
- **Auto-lock** — 1/2/5/15/30 min inactivity (default 2), plus lock after
  30 s in the background. On lock: flush pending writes, drop the key, clear
  the state object, wipe the rendered lists and charts.
- **Brute-force slow-down** — 5 wrong tries → cooldown; doubles each round.
  (The counter is in plain storage, so someone with file access can reset it —
  it stops a person holding the phone, not a forensic tool.)
- **XSS-safe rendering** — one `esc()` helper used for every note, tag, goal
  name, subscription name, category and id that reaches `innerHTML`.
  Imported ids are regenerated as 16 random hex characters, so nothing can break out of an
  inline `onclick`.
- **Strict import sanitizer** — field whitelist, control-character stripping,
  length caps, date validation, amount caps (≤ ₹1e9), photo must match
  `data:image/(png|jpeg|webp);base64`, unknown fields dropped.
- **Encrypted backups** — `.fpvault` file with its own salt/IV; restoring needs
  the same password. Old plaintext JSON backups are still importable but show a
  loud warning first.
- **CSV formula-injection guard** — cells starting with `= + - @` are prefixed.
- **Storage guard** — on `QuotaExceededError`, the oldest receipt photos are
  dropped instead of losing the transaction numbers.
- **Zero network by default** — no `fetch` runs unless the user configures an
  auth server and taps Sign in; no `XMLHttpRequest`, `sendBeacon`, `WebSocket`,
  `eval` or external URLs anywhere else. Ads live in the Android wrapper, not
  in the web app.
- **Optional Google / Facebook / email account (Supabase Auth)** — Google and
  Facebook use OAuth 2.0 Authorization Code + PKCE in the system browser
  (Chrome Custom Tabs on Android; redirect `finpilot://auth-callback`); only
  the code exchange `POST /auth/v1/token?grant_type=pkce` and `/logout` reach
  the auth server. The PKCE verifier lives in memory (browser fallback: the
  tab's `sessionStorage` only, deleted after exchange); no provider client
  secret is in the app. Email uses only `POST /auth/v1/signup`, `/token`,
  `/recover`, `/logout` and `PUT /auth/v1/user`; the body is email + password.
  No financial field exists in the auth module. The refresh token is stored in
  `state.account` **inside the vault**; the access token is memory only.
  Exports/imports force `account: null`, so a backup cannot carry a session to
  another device. The auth server URL/key are fixed defaults built into the
  app; Server settings only toggles sign-in off/on. Any legacy custom server
  config in storage is ignored and removed on load.

### Known limits (say this out loud, don't hide it)

- A **PIN is not a bank vault**. 4 digits = 10,000 combinations, 6 digits =
  1,000,000. PBKDF2 (210k rounds) makes each guess slow, but someone who has
  the vault file and a GPU can still brute-force a 4-digit PIN in seconds to
  minutes and a 6-digit PIN in minutes to hours. Choose **6 digits** for a
  stronger lock, and remember: a random attacker on the street cannot get the
  file at all.
- For backups, use a long password (10+ characters). The app now requires at
  least 8. A leaked backup is the realistic path to offline guessing.
- Root access, spyware with accessibility permissions, or a screen recorder can
  read what is on screen. No purely local app can prevent that.
- Optional sign-in reveals to the auth server: the email address, request IP
  and timing, and (for email accounts) a password hash (Supabase/GoTrue). With
  Google or Facebook, Supabase and that provider also see the basic profile
  (name, email, avatar URL) and OAuth metadata. It never reveals money data. If
  you do not want that metadata anywhere, keep the app local-only.
- If the PIN is forgotten, the data is unrecoverable **by design**. Export an
  encrypted backup before changing phones.

## 3. Android wrapper hardening

Use a `WebViewAssetLoader` so the app is served from
`https://appassets.androidplatform.net` (a secure context) instead of `file://`.
That enables a strict CSP and keeps `crypto.subtle` working.

```xml
<!-- AndroidManifest.xml -->
<application
    android:allowBackup="false"
    android:fullBackupContent="false"
    android:dataExtractionRules="@xml/data_extraction_rules"
    android:usesCleartextTraffic="false"
    android:networkSecurityConfig="@xml/network_security_config" ... >
```

```kotlin
// MainActivity.kt
window.setFlags(
    WindowManager.LayoutParams.FLAG_SECURE,
    WindowManager.LayoutParams.FLAG_SECURE
)

webView.settings.apply {
    javaScriptEnabled = true
    domStorageEnabled = true          // required for localStorage
    allowFileAccess = false
    allowContentAccess = false
    databaseEnabled = false
    geolocationEnabled = false
    setSaveFormData(false)
    setSavePassword(false)
    mediaPlaybackRequiresUserGesture = true
    mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
}
if (!BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(false)

val loader = WebViewAssetLoader.Builder()
    .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
    .build()
webView.webViewClient = object : WebViewClientCompat() {
    override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest) =
        loader.shouldInterceptRequest(r.url)
}
webView.loadUrl("https://appassets.androidplatform.net/assets/index.html")
```

CSP (only add this when served from the asset-loader origin — under `file://`
the `'self'` source does not match and the app would not load):

```html
<meta http-equiv="Content-Security-Policy"
      content="default-src 'none';
               script-src 'self' 'unsafe-inline';
               style-src 'self' 'unsafe-inline';
               img-src 'self' data:;
               connect-src 'none';
               base-uri 'none';
               form-action 'none'">
```

`'unsafe-inline'` is required because the UI uses inline handlers; the escaping
layer is what makes that acceptable. `connect-src 'none'` is the backstop: even
if something got injected, it could not send data out.

For the optional account build (Google + Facebook + email sign-in), widen only that one source:

```html
connect-src https://*.supabase.co;
```

`finpilot-android/sync-web.cjs` writes this from `FINPILOT_AUTH_ORIGIN`. Keep
`'none'` if you do not ship accounts — it is the strongest claim you can make.

## 4. AdMob: the real trade-off

Ads need `INTERNET` and an ad SDK that collects device identifiers. That is a
direct contradiction with "no data leaves the device", so decide per build:

| Build | INTERNET | Ads | Play Data Safety |
|-------|----------|-----|------------------|
| `private` | **No** | No | **No data collected, no data shared** |
| `ads` | Yes | AdMob, non-personalized by default | Device/other IDs collected & shared for advertising |

If you ship the ads build:

- Run the UMP consent flow; default to **non-personalized ads**:
  ```kotlin
  val extras = Bundle().apply { putString("npa", "1") }
  val request = AdRequest.Builder()
      .addNetworkExtrasBundle(AdMobAdapter::class.java, extras)
      .build()
  ```
- Never pass balances, notes, categories or any financial value into ad
  targeting or custom targeting.
- Publish a privacy policy URL (required by Play for any ad SDK).
- Consider a one-time "Remove ads" purchase instead of more ad placements —
  finance users pay to not be tracked.

## 5. Play Store Data Safety (suggested answers)

**private build**
- Does your app collect or share any user data? **No**
- Is all data encrypted in transit? *Not applicable — no network*
- Do you provide a way to request data deletion? **Yes — in-app "Erase everything"**
- Data handled only on device → does not count as collection.

**ads build**
- Collected: *Device or other IDs* (advertising), *App interactions* (ad delivery)
- Shared: same, for advertising
- Encrypted in transit: yes
- Purpose: advertising; optional
- Financial info: **not collected** (stays in the encrypted local vault)

**build with accounts (Google + Facebook + email)**
- Also collected: *Email address* (account management, authentication); with
  Google or Facebook, also name and profile picture URL via that provider's
  OAuth
- Email password is sent once to the auth server and stored there as a hash;
  the app does not store it. Google/Facebook passwords never touch FinPilot.
- Financial info: **not collected**
- Deletion: in-app sign-out + "Erase everything"; account deletion must be done
  in the Supabase dashboard (or add a delete-account endpoint)

## 6. Short privacy policy (adapt and host)

> FinPilot stores your financial records only on your device. The data is
> encrypted with a key derived from your PIN; the PIN itself is never stored.
> FinPilot does not sync your financial data to a server, and the local-only
> build makes no network requests at all. Backups are created only when you ask
> for them and are encrypted with a password you choose. You can erase all data
> at any time from Privacy → Erase everything. Because the data never leaves
> your device, we cannot recover it for you if the PIN is lost.
>
> [Optional account] You may sign in with Google, Facebook or an email address
> to identify your account. Google/Facebook sign-in runs in your browser
> through that provider's OAuth and shares only your basic profile (name,
> email, picture) with the auth server; email sign-in sends only the
> email/password exchange. Your transactions, notes, balances and photos are
> never uploaded. The session is stored inside the encrypted vault, and backups
> do not contain it.
>
> [Ads build only] The app shows ads through Google AdMob. AdMob may collect
> device identifiers to serve ads. You can opt out of personalized advertising
> in the consent screen or in your device settings. Your transactions, notes and
> balances are never shared with advertisers.

## 7. Optional Google + Facebook + email account: setup and boundaries

FinPilot ships with a shared Supabase project (`AUTH_DEFAULTS` in `js/auth.js`),
so email sign-in works with no setup. Google and Facebook sign-in additionally
need the project owner to enable the matching provider with real OAuth
credentials. Both default values are public by design. The auth server is
built into the app; **Server settings** only allows **Turn off account
sign-in**, which stores `{off:true}` in `finpilot_authcfg` and leaves a
strictly offline app (a legacy saved custom URL/key is ignored and removed;
no custom server can be entered).

Shared-project status (checked 2026-12-20): Google and email are enabled;
Google's authorize redirect reaches Google's real sign-in page (round trip
still pending a real-device test). Supabase's Facebook provider is enabled but
misconfigured — its client ID is the Google client ID, so Facebook replies
"Invalid App ID" until the owner pastes a real Meta App ID + App Secret. While
a provider is disabled the app shows a clear "not enabled" message from the
`/auth/v1/settings` preflight and never opens the browser.

Project-owner checklist (**Google**; full walkthrough in
`finpilot-android/GOOGLE_AUTH_SETUP.md`):

1. Google Cloud Console → OAuth consent screen (External; basic `openid`,
   `email`, `profile` scopes; add test users while in Testing).
2. Google Cloud Console → Credentials → OAuth client ID → **Web application**
   with Authorized redirect URI
   `https://<project-ref>.supabase.co/auth/v1/callback`
   (shared project: `https://jqouhdxnnnlcbhjictcg.supabase.co/auth/v1/callback`).
3. **Authentication → Providers → Google**: enable and paste the Client ID +
   Client Secret.
4. **Authentication → URL Configuration → Redirect URLs**: add
   `finpilot://auth-callback` (Android deep link). Add the hosted page URL too
   if the web fallback is used.

Project-owner checklist (**Facebook**):

1. developers.facebook.com → Create App → add the **Facebook Login** product.
2. **Facebook Login → Settings**: add
   `https://<project-ref>.supabase.co/auth/v1/callback` (shared project:
   `https://jqouhdxnnnlcbhjictcg.supabase.co/auth/v1/callback`) to Valid OAuth
   Redirect URIs; enable Client/Web OAuth Login.
3. **Authentication → Providers → Facebook**: enable and paste the Meta
   **App ID** and **App Secret** (not the Google client ID).
4. Keep `finpilot://auth-callback` in Supabase Redirect URLs. Switch the Meta
   app to Live when non-admin users should sign in.

Project-owner checklist (**email**):

1. **Authentication → Providers → Email**: turn **Confirm email** off so
   sign-up returns a session immediately. With it on (shared project:
   `mailer_autoconfirm = false`), the app tells the user to confirm the
   account from their inbox and then sign in; Supabase's free built-in mailer
   is rate-limited.
2. **Authentication → URL Configuration**: set a real Site URL if reset emails
   stay enabled. Reset links cannot open the app; the reliable path is the
   in-app **Change password** (`PUT /auth/v1/user` with the access token).
3. Add custom SMTP (Resend, Brevo, …) before shipping publicly if reset emails
   must reach arbitrary addresses.

What leaves the device (Google/Facebook): a browser navigation to
`GET /auth/v1/authorize?provider=google|facebook&redirect_to=finpilot://auth-callback`
with the PKCE challenge; then `POST /auth/v1/token?grant_type=pkce` with the
auth code + verifier, `/token?grant_type=refresh_token`, and `/logout`. The
provider handles the password/consent on its own site; FinPilot never sees it.

What leaves the device (email): `POST /auth/v1/signup`,
`/token?grant_type=password`, `/token?grant_type=refresh_token`, `/recover`,
`/logout`, and `PUT /auth/v1/user` for a password change — the body contains
only email, password or refresh token. `/auth/v1/settings` (GET) is read to
check whether the provider is enabled before opening the browser.

What never leaves: `state.txns`, budgets, goals, wallets, notes, photos, the
vault key, the PIN.

As the operator of the default Supabase project, the publisher can see the
email addresses (and Google/Facebook basic profile) and request metadata of
accounts created against it. Financial data is not there to see. Disclose this
in the privacy policy.

Hardening already in the client:

- Refresh token + provider labels are inside the AES-GCM vault; access token
  and the OAuth PKCE verifier are memory-only on Android (web fallback:
  tab `sessionStorage`, cleared after exchange).
- Android Google sign-in runs in a Chrome Custom Tab (never an embedded
  WebView). `MainActivity` accepts only `finpilot://auth-callback` deep links
  and `startGoogleAuth` accepts only https authorize URLs + the fixed redirect
  URI; the WebView still blocks all external navigation.
- Local lock clears the access token; sign-out erases the refresh token from
  the vault and calls `/logout`. Google-only accounts hide password controls.
- `sanitizeState()` drops `account`, so importing any file signs the account out.
- `exportEncrypted()` writes `account: null`.
- `wipeEverything()` also deletes `finpilot_authcfg`.
- The web app has no cloud-sync code. An account is an identity only; no
  financial byte is uploaded. A future "encrypted cloud backup" must upload the
  already-encrypted blob and keep the key client-side.
