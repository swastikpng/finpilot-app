# Build Report — FinPilot 1.4.1 (custom Supabase option removed from Server settings)

- Date: 2026-12-20
- Source commit (binaries): `421f0312d90e5b0c3b6f9b2b2e9e3497089d9584` (`Remove custom Supabase project option from Server settings; bump to 1.4.1`)
- Previous release: `fc397a2a9ce68347c7b0fa885086378d7a4f5b76` (code 1.4.0) + `0a3e5a0d832f728e49632f27b6f381125510e922` (docs)
- CI run: [50664099002](https://github.com/swastikpng/finpilot-app/actions/runs/50664099002) — **success on attempt 1** (created 2026-12-20T18:36:10Z, build job 18:36:17Z → 18:40:57Z)
- App identity: `com.finpilot.app`, versionName `1.4.1`, versionCode `8`, compileSdk/targetSdk `36`, minSdk `24`
- Signing: existing sideload keystore `keystore/finpilot-testing.jks` (public test key — replace with a private upload key before Play publishing). APKs verified with `apksigner`: APK Signature Scheme v2, RSA 2048, certificate `CN=FinPilot Testing, O=FinPilot, C=IN`, cert SHA-256 `0f3fddac7d3803be1cb93b13165780ca210a6cbd5ee808e6f0c03d7c4fe2bf38`.

## CI environment

GitHub Actions `ubuntu-latest` · Temurin JDK 17 · Node 20 · Android SDK platform 36 + build-tools 36.0.0 · Gradle 8.11.1 · Android Gradle Plugin 8.10.1 · Kotlin 1.9.24.
Web assets synced with `FINPILOT_AUTH_ORIGIN=https://*.supabase.co` (account build).

## Artifacts (run 50664099002)

| Artifact | Size (bytes) | Local copy (in `~/projects/finpilot-app/`) | SHA-256 |
|---|---|---|---|
| Release APK (production AdMob IDs + Google/Facebook/email sign-in) | 3,502,972 | `FinPilot-1.4.1-release.apk` | `afb7567c920e79b51f43b2bf3b60c02702e01671c6771cf90f97c88d34c4bf1a` |
| Release AAB (production AdMob IDs + Google/Facebook/email sign-in) | 5,652,210 | `FinPilot-1.4.1-release.aab` | `d1606999034c12d0237f2e62a4b80111263928653c827257bbea212871d888d6` |
| Debug APK (Google test ads) | 9,833,194 | `FinPilot-1.4.1-debug-testads.apk` | `cf30f246bd84eba2166766ef3ee33fd823d9abdb058e5646e3f11913ee67bf25` |

Previous deliverables (`FinPilot-1.4.0-*`, `FinPilot-1.3.0-*`, `FinPilot-1.2.0-*`, `FinPilot-1.1.0-*`, `FinPilot-debug.apk`, `artifacts-v120/`) were left untouched alongside the new 1.4.1 files.

## What's new in 1.4.1

- **Removed "Use my own Supabase project"** from Server settings (and the custom URL/key form behind it). Server settings now only shows the built-in auth server status plus:
  - when enabled: **Turn off account sign-in** / **Done**
  - when off: **Turn on account sign-in** / **Stay local-only**
- `js/auth.js`:
  - `authLoad()` ignores any previously saved custom `{url, key}` in `finpilot_authcfg` and removes it on load; `{off:true}` is still respected. Only `AUTH_DEFAULTS` (shared Supabase project) is ever used.
  - Removed `authNormalizeUrl`, `authSaveConfig`, the `cfgCustom` / `cfgUrl` / `cfgKey` / `cfgSave` / `cfgCancel` UI and `config-custom` view; removed `cfgSave` from `setAuthBusy`.
  - Error message when `/auth/v1/settings` returns 401/403 no longer says "check the auth server key in Server settings".
- Everything from 1.4.0 remains: welcome/login screen with Continue with Google / Facebook / email / Use without account; `startOAuth` bridge + legacy `startGoogleAuth`; OAuth PKCE in Chrome Custom Tabs + `finpilot://auth-callback`; no provider SDK or client secret in the app.
- Docs updated: `finpilot-app/README.md`, `SECURITY.md`, `AUDIT.md`; `finpilot-android/README.md`, `PRIVACY.md`, `DATA_SAFETY.md`, `STORE_LISTING.md`, `GOOGLE_AUTH_SETUP.md`, `ADMOB_VERIFICATION.md`, this report.

## Shared Supabase project status (checked 2026-12-20, unchanged)

- `GET https://jqouhdxnnnlcbhjictcg.supabase.co/auth/v1/settings`: `external = { google: true, facebook: true, email: true }`, `mailer_autoconfirm = false`.
- **Google probe passes:** authorize 302 → Google OAuth with client `1021971261414-2hnngbopnhev6p0q08lm1cns1ltd7isv.apps.googleusercontent.com` and redirect `https://jqouhdxnnnlcbhjictcg.supabase.co/auth/v1/callback` → real Google sign-in page (HTTP 200); no `invalid_client` / `redirect_uri_mismatch`. Real-device round trip pending.
- **Facebook probe fails:** Supabase's Facebook provider currently holds the Google client ID as its App ID, so Facebook shows "Invalid App ID". Owner must create a Meta app, add `https://jqouhdxnnnlcbhjictcg.supabase.co/auth/v1/callback` to Valid OAuth Redirect URIs, and paste the real Meta App ID + App Secret into Supabase (Part C in `GOOGLE_AUTH_SETUP.md`).
- **Email enabled, confirmation required:** `mailer_autoconfirm = false`; new sign-ups need the inbox confirmation link before first sign-in.

## Checks performed on the downloaded artifacts

- ZIP integrity (`unzip -tq`) on all three: OK.
- `aapt2 dump badging`: release & debug = `com.finpilot.app`, versionCode `8`, versionName `1.4.1`, compile/target SDK `36`; launchable `com.finpilot.app.MainActivity`.
- Permission list identical to 1.4.0/1.3.0 release (INTERNET, ACCESS_NETWORK_STATE, AD_ID, ACCESS_ADSERVICES_AD_ID/ATTRIBUTION/TOPICS, WAKE_LOCK, FOREGROUND_SERVICE, DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION).
- Release APK manifest: `MainActivity` `launchMode=2`, `VIEW`/`DEFAULT`/`BROWSABLE` filter with `<data scheme="finpilot" host="auth-callback">`; `com.google.android.gms.ads.APPLICATION_ID` = `ca-app-pub-1699479194961692~1440222408`; no test App ID.
- AdMob separation re-verified:
  - Release APK/AAB dex: production Banner unit ID `ca-app-pub-1699479194961692/6191829513` + SDK placeholder `ca-app-pub-0000000000000000~0000000000`; no test IDs.
  - Debug APK: test App ID `ca-app-pub-3940256099942544~3347511713` (manifest) + four test unit IDs (`1033173712`, `2247696110`, `5224354917`, `6300978111`); production IDs absent.
- bridge dex strings present in release/debug: `startOAuth`, `startGoogleAuth`, `no_browser`, `finpilotAuthCallback` (release/debug).
- Bundled web assets in release APK/AAB: 0 matches for `Use my own Supabase`, `cfgCustom`, `cfgUrl`, `cfgKey`, `cfgSave`, `authSaveConfig`, `config-custom`, `Save my server`; expected markers present (`built-in auth server is ready`, `Turn off account sign-in`, `Turn on account sign-in`, `Stay local-only`, `startOAuth`, `authStartFacebook`, `welcomeEmailBtn`); CSP `connect-src https://*.supabase.co` + `frame-src 'none'`; no test ad IDs in release assets.
- `apksigner verify --print-certs`: release and debug APK verify (v2 scheme, same `CN=FinPilot Testing` cert as 1.4.0).

## Web/test verification (executed before push)

- `node --check js/*.js` on all 8 source files: clean.
- `node build-preview.cjs`: wrote `finpilot-preview.html` (208.5 KB), 0 external references.
- `FINPILOT_AUTH_ORIGIN="https://*.supabase.co" node sync-web.cjs`: CSP injected; Android `assets/www` matches web sources (only injected CSP meta tag differs in `index.html`).
- Local Node VM test suites (stubbed DOM/fetch, no network; scripts in temp workspace):
  - `test_auth.cjs` — **ALL AUTH TESTS PASSED** (Google/Facebook PKCE, disabled providers, callbacks/cancel/no_browser, legacy bridge rejection, provider labels).
  - `test_welcome.cjs` — **ALL WELCOME/LOGIN SCREEN TESTS PASSED** (Google/Facebook/email flows, validation/errors, sign-up confirmation note).
  - `test_modal.cjs` — **ALL ACCOUNT MODAL TESTS PASSED**, including new Server settings checks: no `Use my own Supabase` / `cfgUrl` / `cfgKey` / `cfgSave` / `cfgCustom`; Turn off → Turn on works with built-in URL; legacy saved custom `{url, key}` is ignored and deleted on `authLoad()`; `{off:true}` still respected.

## Not done / limitations

- **None of the sign-in flows or AdMob runtime is end-to-end tested on a real Android device** (same as 1.4.0): real browser → provider consent → deep link → app round trip, email sign-in/sign-up, banner load/fill and UMP consent still need a phone test.
- **Facebook** remains blocked on Supabase config (Google client ID in the Facebook provider slot) until the owner pastes a real Meta App ID + App Secret (see `GOOGLE_AUTH_SETUP.md` Part C).
- **Email** new sign-ups require inbox confirmation while `mailer_autoconfirm = false`.
- Release builds use the public sideload keystore — replace with a private Play upload key before publishing.
- Local build was not possible here; build ran on GitHub Actions, verification ran locally on downloaded artifacts.

See `GOOGLE_AUTH_SETUP.md` for provider setup + device test checklist, and `ADMOB_VERIFICATION.md` for the AdMob verification checklist.
