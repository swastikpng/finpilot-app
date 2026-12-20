# Build Report — FinPilot 1.4.0 (Google + Facebook + email sign-in, welcome/login screen)

- Date: 2026-12-20
- Source commit (binaries): `fc397a2a9ce68347c7b0fa885086378d7a4f5b76` (`Add Facebook + email sign-in on welcome screen; general OAuth bridge; bump to 1.4.0`)
- Previous code commit/report: `bfbe0bdc3eb0021dcbb271fe179f1f2362897d68` + docs `78dd9ad438fc4c52f3206c852570270eeeb15994` (1.3.0, `[skip ci]`)
- CI run: [50661274443](https://github.com/swastikpng/finpilot-app/actions/runs/50661274443) — **success on attempt 1** (created 2026-12-20T18:10:12Z, build job 18:10:19Z → 18:14:44Z)
- App identity: `com.finpilot.app`, versionName `1.4.0`, versionCode `7`, compileSdk/targetSdk `36`, minSdk `24`
- Signing: existing sideload keystore `keystore/finpilot-testing.jks` (public test key — replace with a private upload key before Play publishing). APKs verified with `apksigner`: APK Signature Scheme v2, RSA 2048, certificate `CN=FinPilot Testing, O=FinPilot, C=IN`, cert SHA-256 `0f3fddac7d3803be1cb93b13165780ca210a6cbd5ee808e6f0c03d7c4fe2bf38`.

## CI environment

GitHub Actions `ubuntu-latest` · Temurin JDK 17 · Node 20 · Android SDK platform 36 + build-tools 36.0.0 · Gradle 8.11.1 · Android Gradle Plugin 8.10.1 · Kotlin 1.9.24.
Web assets synced with `FINPILOT_AUTH_ORIGIN=https://*.supabase.co` (account build).

## Artifacts (run 50661274443)

| Artifact | Size (bytes) | Local copy (in `~/projects/finpilot-app/`) | SHA-256 |
|---|---|---|---|
| Release APK (production AdMob IDs + Google/Facebook/email sign-in) | 3,503,572 | `FinPilot-1.4.0-release.apk` | `c8bfb766090f16a96be374c3b1d2775e5064ddd971a8a2fd9b0e99e6f7e553b0` |
| Release AAB (production AdMob IDs + Google/Facebook/email sign-in) | 5,652,789 | `FinPilot-1.4.0-release.aab` | `4ffe9042df90969e3a81710f408b772e1c6155ea806ececa8e0c6848a1298dc4` |
| Debug APK (Google test ads) | 9,833,902 | `FinPilot-1.4.0-debug-testads.apk` | `066c18102577789de980c49cf0d53fa8f11c35e0435fa86d84225a18aff77c33` |

Previous deliverables (`FinPilot-1.3.0-*`, `FinPilot-1.2.0-*`, `FinPilot-1.1.0-*`, `FinPilot-debug.apk`, `artifacts-v120/`) were left untouched alongside the new 1.4.0 files.

## What's new in 1.4.0

- **Welcome/login screen** on first launch (only when no vault exists) now offers:
  - **Continue with Google** (OAuth 2.0 PKCE via Chrome Custom Tab + `finpilot://auth-callback`)
  - **Continue with Facebook** (same generic OAuth flow, `provider=facebook`)
  - **Continue with email** → inline form with **Sign in / Create account** segments (email, password, confirm password on sign-up; `/auth/v1/token?grant_type=password` or `/auth/v1/signup`)
  - **Use without account** (local-only)
  - After any sign-in: `Signed in as …` + **Continue** →PIN setup / **Use a different account**.
- **MainActivity OAuth bridge generalized**:
  - `@JavascriptInterface startOAuth(provider, url, redirectUri)` accepts only `provider` `google` or `facebook`, `redirectUri == finpilot://auth-callback`, an `https` URL with a host on path `/auth/v1/authorize`, and a query `provider` matching the argument. Opens the URL in a Chrome Custom Tab (`ACTION_VIEW` fallback; error `no_browser` if none).
  - `startGoogleAuth(url, redirectUri)` kept as a thin legacy wrapper for older cached web assets.
  - `finpilot://auth-callback` deep-link handling unchanged (exact scheme + host, singleTask, forwarded to `window.finpilotAuthCallback`).
  - Manifest comments updated (Google/Facebook sign-in); no permission or manifest behavior changes.
- **Auth module (`js/auth.js`)** generalized to providers:
  - `authStartOAuth(provider, context)` builds `/auth/v1/authorize?provider=…&redirect_to=finpilot://auth-callback…` with in-memory PKCE S256; `authStartGoogle` / `authStartFacebook` wrappers.
  - `/auth/v1/settings` preflight is provider-aware (`external.google`, `external.facebook`); a disabled provider gives a clear in-app message and never opens the browser.
  - Callback / token exchange / error messages are provider-aware (Google vs Facebook vs email); token exchange stores provider + providers list; account card labels ("Google account connected", "Facebook account connected", "Email account connected").
  - Account modal adds **Continue with Facebook** alongside Google; sign-in/sign-up email flow unchanged; password controls hidden for OAuth-only accounts (Google or Facebook) and kept for email accounts.
- **Welcome screen logic (`js/boot.js`, `index.html`, `styles.css`)**:
  - `welcomeSetBusy` disables/hides busy labels for Google/Facebook/email buttons; `welcomeOAuth(provider)` shows "Opening Google/Facebook sign-in…".
  - Email form opens/closes in place; validation (email format, password length, match), friendly error mapping ("Email or password is wrong."), sign-up confirmation note when Supabase requires email confirmation.
  - Privacy page copy updated to "Google/Facebook OAuth or email + password only (optional)".
- No Google SDK, Facebook SDK, `google-services.json`, client secret or app secret in the app. CSP unchanged (`connect-src https://*.supabase.co`, everything else locked down).
- Docs updated: `finpilot-app/README.md`, `SECURITY.md`, `finpilot-android/README.md`, `PRIVACY.md`, `DATA_SAFETY.md`, `STORE_LISTING.md`, `GOOGLE_AUTH_SETUP.md`, `ADMOB_VERIFICATION.md`, this report.

## Shared Supabase project probe (2026-12-20, live)

- `GET https://jqouhdxnnnlcbhjictcg.supabase.co/auth/v1/settings`: `external = { google: true, facebook: true, email: true }`, `mailer_autoconfirm = false`, `disable_signup = false`.
- **Google — probe PASSES:** `/auth/v1/authorize?provider=google&redirect_to=finpilot%3A%2F%2Fauth-callback…` → 302 to `https://accounts.google.com/o/oauth2/v2/auth` with client `1021971261414-2hnngbopnhev6p0q08lm1cns1ltd7isv.apps.googleusercontent.com` and `redirect_uri=https://jqouhdxnnnlcbhjictcg.supabase.co/auth/v1/callback` → 302 → `https://accounts.google.com/v3/signin/identifier?...` HTTP 200 `<title>Sign in - Google Accounts</title>`. No `invalid_client`, `redirect_uri_mismatch` or `oauth/error`. Real-device round trip still pending.
- **Facebook — probe FAILS (owner action needed):** `/auth/v1/authorize?provider=facebook&redirect_to=finpilot%3A%2F%2Fauth-callback…` → 302 to `https://www.facebook.com/dialog/oauth?client_id=1021971261414-2hnngbopnhev6p0q08lm1cns1ltd7isv.apps.googleusercontent.com…` (the Google client ID is configured as the Facebook App ID). Facebook returns its error page: "Invalid App ID" / "ऐप ID मान्य नहीं है". Until the Supabase Facebook provider gets a real Meta App ID + App Secret (and its redirect URI), Facebook sign-in cannot complete. See `GOOGLE_AUTH_SETUP.md` Part C.
- **Email — enabled; confirmation required:** `mailer_autoconfirm = false`. Existing confirmed users can sign in; new sign-ups must click the confirmation link before first sign-in (the welcome form shows "Account created. Confirm … from your inbox, then sign in."). Turn Confirm email off or add custom SMTP for production use.

## Checks performed on the downloaded artifacts

- ZIP integrity (`unzip -tq`) on all three: OK.
- `aapt2 dump badging` on release & debug APKs: package `com.finpilot.app`, versionCode `7`, versionName `1.4.0`, compileSdk/targetSdk `36`, launchable activity `com.finpilot.app.MainActivity`.
- Permission list identical to the 1.3.0 release APK (INTERNET, ACCESS_NETWORK_STATE, AD_ID, ACCESS_ADSERVICES_AD_ID/ATTRIBUTION/TOPICS, WAKE_LOCK, FOREGROUND_SERVICE, DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION).
- Release APK manifest (`aapt2 dump xmltree`): `MainActivity` `launchMode=2` (singleTask), intent filter with `VIEW`/`DEFAULT`/`BROWSABLE` + `<data scheme="finpilot" host="auth-callback">`; `com.google.android.gms.ads.APPLICATION_ID` = `ca-app-pub-1699479194961692~1440222408`; no test App ID.
- AdMob separation re-verified in 1.4.0:
  - Release APK/AAB dex contain production Banner unit ID `ca-app-pub-1699479194961692/6191829513` and only the SDK placeholder `ca-app-pub-0000000000000000~0000000000`; no test App ID or test unit ID anywhere.
  - Debug APK contains test App ID `ca-app-pub-3940256099942544~3347511713` (manifest) + four test unit IDs (`…/1033173712`, `…/2247696110`, `…/5224354917`, `…/6300978111`); production App ID and Banner unit ID absent.
- Release APK `classes.dex` contains `startOAuth`, `startGoogleAuth`, `finpilotAuthCallback`, `finpilot://auth-callback`, `no_browser`, `FinPilotBridge`; debug APK dex (4 dex files) contains the same. Debug dex also has `CustomTabsIntent`.
- AAB: `base/manifest/AndroidManifest.xml` has version `1.4.0`/code 7, production App ID, `finpilot`/`auth-callback`; test App ID absent. `base/dex/classes.dex` has `startOAuth`, `startGoogleAuth`, `finpilotAuthCallback`, `finpilot://auth-callback`, `no_browser` and production Banner unit ID; test IDs absent.
- `apksigner verify --print-certs`: release APK and debug APK both verify (v2 scheme, same `CN=FinPilot Testing` certificate as 1.3.0); release APK contains `APK Sig Block 42`.
- Bundled web assets in all three artifacts (`assets/www/index.html`, `js/auth.js`, `js/boot.js`, `styles.css`): welcome markup (`welcomeFacebook`, `welcomeEmailBtn`, `welcomeEmailForm`, `welGo`), CSP `connect-src https://*.supabase.co` + `frame-src 'none'`, `startOAuth`, `startGoogleAuth`, `authStartFacebook`, `grant_type=pkce`, `finpilotAuthCallback`, `welcomeOAuth`; no test ad IDs in release assets.

## Web/test verification (executed before push)

- `node --check js/*.js` on all 8 source files: clean.
- `node build-preview.cjs`: wrote `finpilot-preview.html`, 0 external references.
- `FINPILOT_AUTH_ORIGIN="https://*.supabase.co" node sync-web.cjs`: CSP injected (`connect-src https://*.supabase.co`); Android `assets/www` matches the web sources (only difference: injected CSP meta tag in `index.html`).
- Static id check: 0 duplicate ids; all static `$("…")` ids exist in HTML or are created dynamically by the auth modal. JS scan for `client_secret` / `GOCSPX` / Google client ID found none in app or Android source.
- Local Node VM test suites (stubbed DOM/fetch, no network; scripts kept in the temp workspace, not shipped):
  - `test_auth.cjs` — **ALL AUTH TESTS PASSED**: Google/Facebook disabled preflight (friendly error, bridge never called, PKCE cleared); unsupported provider rejected; Google/Facebook authorize URLs carry the right `provider`, `redirect_to=finpilot://auth-callback`, S256 challenge matching the in-memory verifier; PKCE token exchange posts `{auth_code, code_verifier}` and stores provider/refresh token/pending account pre-vault; pending account attaches on vault creation; modal path saves into `state.account`; Google/Facebook cancel, expired, `no_browser` and token-exchange failures map to provider-aware messages and clear state; browser fallback uses `sessionStorage` only and removes it; pre-vault sign-out calls `/logout`; legacy Google-only bridge rejects Facebook with "Update FinPilot…"; provider labels Google/Facebook/Email.
  - `test_welcome.cjs` — **ALL WELCOME/LOGIN SCREEN TESTS PASSED**: welcome shows Google + Facebook + email + local buttons, email form hidden; disabled Facebook shows inline error without browser; Facebook enabled opens bridge, callback shows signed-in card + hides OAuth/email/local buttons, account pending `facebook`; switch account clears pending and restores buttons; Google flow unchanged; email form open/close/back, validation errors, wrong password error keeps form open, successful sign-in saves pending `email`; Create account: password mismatch, confirmation-required note (stays in form, switches to sign-in, clears password), auto-confirm signup signs in; existing vault opens PIN unlock, never welcome; no-crypto warning passed to PIN setup.
  - `test_modal.cjs` — **ALL ACCOUNT MODAL TESTS PASSED**: modal renders Google + Facebook inline-SVG buttons + email form; Google flow saves account and updates card; Google-only account hides password controls; email/linked accounts keep password controls; Facebook flow opens `provider=facebook` bridge, callback saves account, card shows "Facebook account connected — session inside the encrypted vault", modal closes, toast shown; Facebook-only account hides password controls; email sign-in through modal saves `email` provider and closes; wrong password shows "Email or password is wrong." and keeps modal open.

## Not done / limitations

- **None of the sign-in flows is end-to-end tested on a real Android device.** Unit/logic tests cover PKCE, URL building, callback parsing, token exchange, UI wiring, and error paths with mocked network/DOM; the real browser → provider consent → deep link → app round trip must be tested on a phone.
- **Google:** Supabase + Google Cloud console setup now probes correctly (authorize redirect reaches Google's sign-in page). Remaining: install the APK and test, plus publish the OAuth consent screen (or add test users while in Testing).
- **Facebook:** blocked on Supabase configuration — the provider currently holds the Google client ID, so Facebook replies "Invalid App ID". The owner must create a Meta app, add `https://jqouhdxnnnlcbhjictcg.supabase.co/auth/v1/callback` to Valid OAuth Redirect URIs, and paste the Meta App ID + App Secret into Supabase (see `GOOGLE_AUTH_SETUP.md` Part C). Until then, **Continue with Facebook** opens the browser and ends on Facebook's error page.
- **Email:** works for existing confirmed accounts; `mailer_autoconfirm = false` means new sign-ups need inbox confirmation before signing in. Configure custom SMTP or turn Confirm email off for smoother onboarding.
- **Ads runtime remains device-unverified**: banner load/fill, UMP consent form and AdMob console requests/impressions still need a real-device test.
- Debug APK uses Google test ads; release builds use the public sideload keystore — replace with a private Play upload key before publishing.
- Local build was not possible here; the build ran on GitHub Actions. `aapt2`/`apksigner` verification ran locally on the downloaded artifacts.

See `GOOGLE_AUTH_SETUP.md` for provider setup + device test checklist, and `ADMOB_VERIFICATION.md` for the full AdMob integration verification checklist.
