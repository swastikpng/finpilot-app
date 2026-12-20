# Build Report — FinPilot 1.3.0 (Google sign-in + welcome/login screen)

- Date: 2026-12-20
- Source commit (binaries): `bfbe0bdc3eb0021dcbb271fe179f1f2362897d68` (`Add Google sign-in (Supabase OAuth PKCE, Custom Tabs) and welcome/login screen; bump to 1.3.0`)
- Previous code/report commit: `ebb510aa9c422b3435261d4d98453373c13b2e55` (1.2.0 docs, `[skip ci]`); last 1.2.0 binaries came from `b6a5ac1a5c9ea5db29d2bf22b6a06396e3157721`
- CI run: [50649781212](https://github.com/swastikpng/finpilot-app/actions/runs/50649781212) — **success on attempt 1** (created 2026-12-20T16:22:52Z, build job 16:22:59Z → 16:27:22Z, completed 16:27:23Z)
- App identity: `com.finpilot.app`, versionName `1.3.0`, versionCode `6`, compileSdk/targetSdk `36`, minSdk `24`
- Signing: existing sideload keystore `keystore/finpilot-testing.jks` (public test key — replace with a private upload key before Play publishing). APKs verified with `apksigner`: APK Signature Scheme v2, RSA 2048, certificate `CN=FinPilot Testing, O=FinPilot, C=IN`, cert SHA-256 `0f3fddac7d3803be1cb93b13165780ca210a6cbd5ee808e6f0c03d7c4fe2bf38`.

## CI environment

GitHub Actions `ubuntu-latest` · Temurin JDK 17 · Node 20 · Android SDK platform 36 + build-tools 36.0.0 · Gradle 8.11.1 · Android Gradle Plugin 8.10.1 · Kotlin 1.9.24.
Web assets synced with `FINPILOT_AUTH_ORIGIN=https://*.supabase.co` (account build). New dependency: `androidx.browser:browser:1.8.0` (Chrome Custom Tabs).

## Artifacts (run 50649781212)

| Artifact | Size (bytes) | Local copy (in `~/projects/finpilot-app/`) | SHA-256 |
|---|---|---|---|
| Release APK (production AdMob IDs + Google/email sign-in) | 3,501,136 | `FinPilot-1.3.0-release.apk` | `8f485a65bf1a0c8e2d92302b90d9da3948a42c6f844d213d62233b2210232607` |
| Release AAB (production AdMob IDs + Google/email sign-in) | 5,650,269 | `FinPilot-1.3.0-release.aab` | `32e44fc0298f0b4913c6611a20231c1bfc5102f094dbbc70e4ed933f1076c4bc` |
| Debug APK (Google test ads) | 9,830,898 | `FinPilot-1.3.0-debug-testads.apk` | `5168be6b458c738b8771ac233b200c7371eb36afc05380b538a73ea8ee1ef8f2` |

Previous deliverables (`FinPilot-1.2.0-*`, `FinPilot-1.1.0-*`, `FinPilot-debug.apk`, `artifacts-v120/`) were left untouched alongside the new 1.3.0 files.

## What's new in 1.3.0

- **Welcome/login screen** on first launch (only when no vault exists): **Continue with Google**, **Use without account**, or after sign-in **Continue** / **Use a different account** → existing PIN setup. Existing vaults still open straight on the PIN lock screen; returning users are not shown the welcome screen.
- **Google sign-in** (optional, also in More → Account → Sign in):
  - Web app generates OAuth 2.0 PKCE verifier/challenge (S256) in memory and calls `FinPilotBridge.startGoogleAuth(url, redirectUri)`.
  - `MainActivity` opens Supabase's `/auth/v1/authorize?provider=google…` URL in a **Chrome Custom Tab** (fallback `ACTION_VIEW`); Google blocks OAuth inside embedded WebViews, and the WebView still blocks all external navigation.
  - `MainActivity` is `launchMode="singleTask"` with a `VIEW`/`DEFAULT`/`BROWSABLE` intent filter for `finpilot://auth-callback`. `onCreate`/`onNewIntent` accept only that exact scheme + host and deliver the URL to `window.finpilotAuthCallback(url)` (queued until `onPageFinished`).
  - The web app exchanges the code at `POST /auth/v1/token?grant_type=pkce` with the in-memory verifier; the refresh token is stored inside the encrypted vault (`state.account`). A sign-in done on the welcome screen is held in memory (`authPendingAccount`) and sealed into the vault when the PIN is created.
  - Preflight `GET /auth/v1/settings` → if `external.google` is false the app shows a clear message and never opens the browser.
  - Browser fallback (non-Android): full-page redirect back to the page with `?code=`; verifier kept in the tab's `sessionStorage` for max 10 minutes and removed after exchange.
  - No Google SDK, `google-services.json`, or client secret in the app. Account modal hides Change password / Send password reset for Google-only accounts.
- Copy updated across welcome screen, account modal, privacy page, README/SECURITY/PRIVACY docs to "Google or email sign-in".

## Checks performed on the downloaded artifacts

- ZIP integrity (`testzip`) on all three: OK, no corrupt entries.
- `aapt2 dump badging` on release APK: package `com.finpilot.app`, versionCode `6`, versionName `1.3.0`, minSdk `24`, targetSdk `36`, launchable activity `com.finpilot.app.MainActivity`.
- Release & debug APK permission list is identical to the 1.2.0 release APK (no permission added/removed: INTERNET, ACCESS_NETWORK_STATE, AD_ID, ACCESS_ADSERVICES_AD_ID/ATTRIBUTION/TOPICS, WAKE_LOCK, FOREGROUND_SERVICE, DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION).
- Release APK manifest (`aapt2 dump xmltree`): `MainActivity` has `launchMode=2` (singleTask), second intent-filter with `android.intent.action.VIEW` + `DEFAULT` + `BROWSABLE` + `<data scheme="finpilot" host="auth-callback">`; `com.google.android.gms.ads.APPLICATION_ID` = `ca-app-pub-1699479194961692~1440222408`.
- AdMob separation re-verified in 1.3.0: release APK/AAB contain production App ID + production Banner unit ID `ca-app-pub-1699479194961692/6191829513`, no test App ID and no test unit ID anywhere; only other `ca-app-pub-` string is the Ads SDK placeholder `ca-app-pub-0000000000000000~0000000000`. Debug APK contains the test App ID + four test unit IDs; production App ID and Banner unit ID absent.
- Release APK `classes.dex` contains `startGoogleAuth`, `finpilotAuthCallback`, `finpilot://auth-callback`, `no_browser`, `FinPilotBridge`, and the bundled `androidx.browser` Custom Tabs classes (`androidx.browser.customtabs.extra.SHARE_STATE`, `CustomTabsClient`, etc. — class names are R8-obfuscated in release, constants remain). Debug APK dex contains the same + `CustomTabsIntent`.
- AAB: `base/manifest/AndroidManifest.xml` has the production App ID, `finpilot`/`auth-callback` scheme/host and `1.3.0`; `base/dex/classes.dex` has the production Banner unit ID, `startGoogleAuth`, `finpilotAuthCallback`; test IDs absent.
- `apksigner verify --print-certs`: release APK and debug APK both verify (v2 scheme, same `CN=FinPilot Testing` certificate as 1.2.0); release APK has APK Sig Block magic `APK Sig Block 42`.
- Bundled web assets in all three artifacts (`assets/www/index.html`, `js/auth.js`, `js/boot.js`): welcome screen markup (`welcomeScreen`, `Continue with Google`), CSP `connect-src https://*.supabase.co` + `frame-src 'none'`, `startGoogleAuth`, `grant_type=pkce`, `finpilot://auth-callback`, `finpilotAuthCallback`, `welcomeGoogle`, `authResumeFromLocation`.

## Web/test verification (executed before push)

- `node --check js/*.js` on all 8 source files: clean.
- `node build-preview.cjs`: wrote `finpilot-preview.html` (201.6 KB), 0 external references.
- `FINPILOT_AUTH_ORIGIN="https://*.supabase.co" node sync-web.cjs`: CSP injected (`connect-src https://*.supabase.co`), Android `assets/www` matches the web sources (only expected difference: injected CSP meta tag in `index.html`).
- Static HTML/JS id check: 0 duplicate ids in `index.html`; every `$("…")` static id used by `boot.js`/`auth.js` exists in the HTML or is created dynamically by the auth modal.
- Local Node VM test suites (stubbed DOM/fetch, no network; scripts kept in the temp workspace, not shipped):
  - `test_auth.cjs` — **ALL AUTH TESTS PASSED**: disabled-provider preflight gives friendly error and never calls the bridge; enabled flow builds the correct Supabase authorize URL with `provider=google`, `redirect_to=finpilot://auth-callback`, S256 challenge matching the verifier; callback posts `{auth_code, code_verifier}` to `/auth/v1/token?grant_type=pkce` with the publishable key and stores a pending account (`google`, name, refresh token) without touching storage pre-vault; pending account attaches when the vault is created; modal path saves to `state.account`; cancel (`access_denied`), expired callback, `no_browser`, and token-exchange failures are mapped to clear messages and clear PKCE state; browser fallback uses `sessionStorage` only and removes it after exchange; pre-vault sign-out clears pending state and calls `/logout`.
  - `test_welcome.cjs` — **ALL WELCOME/LOGIN SCREEN TESTS PASSED**: first run shows welcome (not PIN setup), app hidden; disabled Google shows inline error without opening browser; enabled Google opens bridge, callback updates UI to signed-in + Continue + Use a different account; Use a different account clears pending and restores login; Continue closes welcome and opens PIN setup with pending kept; local-only path opens PIN setup without account; existing vault boots to PIN unlock and never shows welcome; no-crypto first run passes the warning to PIN setup.
  - `test_modal.cjs` — **ALL ACCOUNT MODAL TESTS PASSED**: sign-in modal renders inline-SVG Google button + email form; click opens bridge once; callback saves account into vault state, closes modal, refreshes account card (Google connected) and toasts; Google-only account hides Change password / Reset; legacy email account and linked google+email account keep password controls.
- Supabase probe (2026-12-20): `GET https://jqouhdxnnnlcbhjictcg.supabase.co/auth/v1/settings` → `external.google = false`, `external.email = true`; `/auth/v1/authorize?provider=google…` → HTTP 400 `Unsupported provider: provider is not enabled`. CORS preflight + GET `/auth/v1/settings` works with the publishable key from origin `https://appassets.androidplatform.net`.

## Not done / limitations

- **Google login is NOT end-to-end tested**: no Android device/emulator and no Google OAuth credentials are available in this environment. Unit/logic tests cover PKCE, callback parsing, token exchange and UI wiring with mocked network/DOM; the real browser → Google consent → deep link → app round trip must be tested on a device.
- **Owner console setup still pending**: the shared Supabase project has the Google provider disabled. To make Google sign-in work, the owner must (full steps in `GOOGLE_AUTH_SETUP.md` / `../finpilot-app/README.md`):
  1. Google Cloud Console → OAuth consent screen (External) → create a **Web application** OAuth client with Authorized redirect URI `https://jqouhdxnnnlcbhjictcg.supabase.co/auth/v1/callback`.
  2. Supabase → Authentication → Providers → Google: enable + paste Client ID/Secret.
  3. Supabase → Authentication → URL Configuration → Redirect URLs: add `finpilot://auth-callback`.
  Until then, tapping **Continue with Google** shows "Google sign-in is not enabled on this auth server yet…". No app rebuild is needed after the console change. Email sign-in and local-only mode are unaffected.
- **Ads runtime remains device-unverified** (unchanged from 1.2.0): banner load/fill, UMP consent form and AdMob console requests/impressions still need a real-device test.
- Debug APK uses Google test ads and is signed with the same public testing keystore; release builds use the public sideload keystore — replace with a private Play upload key before publishing.
- Local build was not possible here (local SDK/android-34 and Gradle 8.2); the build ran on GitHub Actions as before. `aapt2`/`apksigner` verification ran locally on the downloaded artifacts.

See `GOOGLE_AUTH_SETUP.md` for the Google/Supabase setup and device test checklist, and `ADMOB_VERIFICATION.md` for the full AdMob integration verification checklist.
