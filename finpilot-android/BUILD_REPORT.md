# Build Report — FinPilot 1.4.2 (Facebook sign-in removed)

- Date: 2026-12-20
- Source commit (binaries): `15b99eaa5e6b4f09c94c40228da26545a20f34c4` (`Remove Facebook sign-in from web app and Android wrapper; bump to 1.4.2`)
- Previous release: `421f0312d90e5b0c3b6f9b2b2e9e3497089d9584` (code 1.4.1) + `de9e554` (docs)
- CI run: [50673588001](https://github.com/swastikpng/finpilot-app/actions/runs/50673588001) — **success on attempt 1** (created 2026-12-20T20:06:00Z, build job 20:06:06Z → 20:09:21Z; GitHub Actions cache restore/save emitted non-fatal warnings)
- App identity: `com.finpilot.app`, versionName `1.4.2`, versionCode `9`, compileSdk/targetSdk `36`, minSdk `24`
- Signing: existing sideload keystore `keystore/finpilot-testing.jks` (public test key — replace with a private upload key before Play publishing). APKs verified with `apksigner`: APK Signature Scheme v2, certificate `CN=FinPilot Testing, O=FinPilot, C=IN`, cert SHA-256 `0f3fddac7d3803be1cb93b13165780ca210a6cbd5ee808e6f0c03d7c4fe2bf38`.

## CI environment

GitHub Actions `ubuntu-latest` · Temurin JDK 17 · Node 20 · Android SDK platform 36 + build-tools 36.0.0 · Gradle 8.11.1 · Android Gradle Plugin 8.10.1 · Kotlin 1.9.24.
Web assets synced with `FINPILOT_AUTH_ORIGIN=https://*.supabase.co` (Google/email account build).

## Artifacts (run 50673588001)

| Artifact | Size (bytes) | Local copy (in `~/projects/finpilot-app/`) | SHA-256 |
|---|---|---|---|
| Release APK (production AdMob IDs + Google/email sign-in) | 3,502,268 | `FinPilot-1.4.2-release.apk` | `077aec1b77d9d05e4713913bd1e1de3d163bd464ef1f61e028bdbff82e4a5e42` |
| Release AAB (production AdMob IDs + Google/email sign-in) | 5,651,485 | `FinPilot-1.4.2-release.aab` | `1a7f5c203a852542500fab5afadd03e4160d2d7fbe159c826b70bc2b3c1444ab` |
| Debug APK (Google test ads) | 9,832,582 | `FinPilot-1.4.2-debug-testads.apk` | `23e1f3a2f182c7814c5e70a9adb2bd7f07dfe19ceaddb2b7eca05db096ee6bc4` |

Previous deliverables (`FinPilot-1.4.1-*`, `FinPilot-1.4.0-*`, `FinPilot-1.3.0-*`, `FinPilot-1.2.0-*`, `FinPilot-1.1.0-*`, `FinPilot-debug.apk`, `artifacts-v120/`) were left untouched alongside the new 1.4.2 files.

## What's new in 1.4.2

- **Facebook sign-in completely removed** from the web app and Android wrapper:
  - `finpilot-app/js/auth.js`: removed `FACEBOOK_ICON_SVG`, `authFacebookEnabled`, `authStartFacebook`, the Facebook branches of `authOauthName`/`authProviderLabel`, the `authFacebook` button and `onclick` handler, the `fb` entry in `setAuthBusy`, and all "Google + Facebook" / "Google/Facebook" comments and UI text. `authStartOAuth` now accepts only `google` and rejects any other provider as unsupported; `authOauthName()` returns `Google`; `authProviderLabel()` returns `Google` or `Email`.
  - `finpilot-app/js/boot.js`: removed `welcomeFacebook` from the busy/show/hide id lists and labels, removed the `welcomeOAuth` provider branching and `welcomeFacebook()` function, removed the welcome-screen click wiring, and updated the privacy text to "Google OAuth or email + password only".
  - `finpilot-app/index.html`: removed the "Continue with Facebook" welcome button; privacy/account texts now say Google or email only; removed the "or one you point it at" wording from the privacy page.
  - `finpilot-app/styles.css`: removed the `.btn.fb` rules.
  - `finpilot-android/.../MainActivity.kt`: `startOAuth` allowlist is now `google` only (`if (p != "google") return false`); comments updated (`startGoogleAuth` remains as the legacy alias for older cached assets).
  - `finpilot-android/app/src/main/AndroidManifest.xml`: comments updated.
- Version bump: `versionCode` 8 → **9**, `versionName` 1.4.1 → **1.4.2**.
- Server settings has **no "Use my own Supabase project" option** (removed in 1.4.1): only the built-in auth server status and Turn off / Turn on account sign-in; legacy custom configs are ignored and removed on load.
- Everything else from 1.4.0/1.4.1 remains: welcome/login screen with Continue with Google / Continue with email / Use without account; Google OAuth 2.0 PKCE in Chrome Custom Tabs + `finpilot://auth-callback` deep link; email sign-in/sign-up; no provider SDK or client secret in the app; production AdMob App ID + Banner unit in release, Google test IDs only in debug; single SDK/UMP with `npa=1`.
- Docs updated: `finpilot-app/README.md`, `SECURITY.md`, `AUDIT.md`; `finpilot-android/README.md`, `PRIVACY.md`, `DATA_SAFETY.md`, `STORE_LISTING.md`, `GOOGLE_AUTH_SETUP.md`, `ADMOB_VERIFICATION.md`, this report.

## Shared Supabase project status (checked 2026-12-20)

- `GET https://jqouhdxnnnlcbhjictcg.supabase.co/auth/v1/settings` (with the publishable key): `external = { google: true, email: true, facebook: false }`, `mailer_autoconfirm = false`.
- **Google:** enabled; the owner confirmed **Google sign-in works on a real Android device** (2026-12-20) after fixing the Supabase **Site URL** to `https://jqouhdxnnnlcbhjictcg.supabase.co` (the `.com` typo caused the localhost redirect) and adding `finpilot://auth-callback` to **Redirect URLs**. No APK rebuild is needed for console changes.
- **Facebook:** removed from the app and disabled in Supabase (`facebook: false`); no Meta setup needed.
- **Email:** enabled, confirmation required (`mailer_autoconfirm = false`); new sign-ups need the inbox confirmation link before first sign-in.

## Checks performed on the downloaded artifacts

- ZIP integrity (`unzip -tq`) on all three artifacts: OK.
- `aapt2 dump badging`: release & debug = `com.finpilot.app`, versionCode `9`, versionName `1.4.2`, compile/target SDK `36`; launchable `com.finpilot.app.MainActivity`.
- Permission list identical to 1.4.1 release: `INTERNET`, `ACCESS_NETWORK_STATE`, `AD_ID`, `ACCESS_ADSERVICES_AD_ID`, `ACCESS_ADSERVICES_ATTRIBUTION`, `ACCESS_ADSERVICES_TOPICS`, `WAKE_LOCK`, `FOREGROUND_SERVICE`, `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`.
- Release APK manifest: `MainActivity` `launchMode=2`; `VIEW`/`DEFAULT`/`BROWSABLE` intent filter with `<data scheme="finpilot" host="auth-callback">`; `com.google.android.gms.ads.APPLICATION_ID` = `ca-app-pub-1699479194961692~1440222408`; no test App ID. Release AAB manifest contains the production App ID and no test App ID.
- AdMob separation re-verified:
  - Release APK/AAB `classes.dex`: production Banner unit ID `ca-app-pub-1699479194961692/6191829513` + SDK placeholder `ca-app-pub-0000000000000000~0000000000`; no test IDs (`ca-app-pub-3940256099942544` absent).
  - Debug APK: test App ID `ca-app-pub-3940256099942544~3347511713` in the manifest + four test unit IDs in dex (`1033173712`, `2247696110`, `5224354917`, `6300978111`); production IDs absent.
- Bridge dex strings present in release: `startOAuth`, `startGoogleAuth`, `no_browser`, `finpilotAuthCallback`, `showPrivacyOptions`, `saveFile`.
- **Facebook removal verified on artifacts:** release APK, release AAB and debug APK each have **0 case-insensitive matches for `facebook`** across all extracted files (web assets, DEX, manifest, resources) and 0 matches for `welcomeFacebook`, `authFacebook`, `authStartFacebook`, `FACEBOOK_ICON_SVG`, `1877F2`, `Continue with Facebook`.
- Bundled web assets in release APK and release AAB are byte-identical to `finpilot-android/app/src/main/assets/www` in the source commit. They contain 0 matches for `Use my own Supabase`, `cfgCustom`, `cfgUrl`, `cfgKey`, `cfgSave`, `authSaveConfig`, `config-custom`, `Save my server`, and test ad IDs; expected markers are present (`built-in auth server is ready`, `Turn off account sign-in`, `Turn on account sign-in`, `Stay local-only`, `startOAuth`, `authStartOAuth`, `welcomeEmailBtn`, `Continue with Google`, `Continue with email`); CSP has `connect-src https://*.supabase.co` and `frame-src 'none'`.
- `apksigner verify --print-certs`: release and debug APK verify (v2 scheme, same `CN=FinPilot Testing` cert as 1.4.0/1.4.1).

## Web/test verification (executed before push)

- `node --check js/*.js` on all 8 source files: clean.
- `node build-preview.cjs`: wrote `finpilot-preview.html` (206.6 KB), 0 external references, no Facebook references.
- `FINPILOT_AUTH_ORIGIN="https://*.supabase.co" node sync-web.cjs`: CSP injected (`connect-src https://*.supabase.co`); Android `assets/www` matches web sources (only injected CSP meta tag differs in `index.html`).
- Local Node VM test suites (stubbed DOM/fetch, no network; scripts in temp workspace):
  - `test_auth.cjs` — **ALL AUTH TESTS PASSED** (Google PKCE only; `authStartFacebook`/`authFacebookEnabled`/`FACEBOOK_ICON_SVG` undefined; `authStartOAuth("facebook", …)` rejected as unsupported; disabled provider; callbacks/cancel/no_browser; legacy bridge fallback; Google/Email labels).
  - `test_welcome.cjs` — **ALL WELCOME/LOGIN SCREEN TESTS PASSED** (Google/email flows, validation/errors, sign-up confirmation note; no Facebook button or handler, `welcomeFacebook` undefined).
  - `test_modal.cjs` — **ALL ACCOUNT MODAL TESTS PASSED** (Google + email sign-in, callbacks, provider controls; modal HTML has no Facebook; Server settings checks retained: no `Use my own Supabase` / `cfgUrl` / `cfgKey` / `cfgSave` / `cfgCustom`; Turn off → Turn on works with built-in URL; legacy saved custom `{url, key}` ignored and deleted on `authLoad()`; `{off:true}` respected).

## Not done / limitations

- **Email sign-in/sign-up and AdMob runtime are still not end-to-end tested on a real Android device:** inline banner load/fill, UMP consent form and AdMob console requests/impressions still need a phone test. Do not treat ads as "working" until then.
- **Google sign-in** was confirmed working on a real Android device by the owner (2026-12-20); the other Google paths (refresh/verify connection, in-app sign-in while a vault exists, sign-out) are code-tested but not separately device-tested.
- **Email** new sign-ups require inbox confirmation while `mailer_autoconfirm = false`; Supabase's built-in mailer is rate-limited.
- Release builds use the public sideload keystore — replace with a private Play upload key before publishing.
- Local Gradle build was not possible in this environment; CI built the binaries and artifact verification ran locally on the downloaded files.

See `GOOGLE_AUTH_SETUP.md` for Google/email setup + device test checklist, and `ADMOB_VERIFICATION.md` for the AdMob verification checklist.
