# Build Report — FinPilot 1.4.3 (Premium UI redesign)

- Date: 2026-12-21
- Source commit (binaries): `758effb027dcea223cfdf8f36b0350140f05c204` (`Premium UI redesign for web app and Android wrapper; bump to 1.4.3`)
- Previous release: `15b99ea` (code 1.4.2) + `43262f4` (docs)
- CI run: [50725808557](https://github.com/swastikpng/finpilot-app/actions/runs/50725808557) — **success on attempt 1** (GitHub Actions cache restore/save emitted non-fatal warnings)
- App identity: `com.finpilot.app`, versionName `1.4.3`, versionCode `10`, compileSdk/targetSdk `36`, minSdk `24`
- Signing: existing sideload keystore `keystore/finpilot-testing.jks` (public test key — replace with a private upload key before Play publishing). `apksigner` on release and debug APKs: APK Signature Scheme v2, certificate `CN=FinPilot Testing, O=FinPilot, C=IN`, cert SHA-256 `0f3fddac7d3803be1cb93b13165780ca210a6cbd5ee808e6f0c03d7c4fe2bf38`.

## CI environment

GitHub Actions `ubuntu-latest` · Temurin JDK 17 · Node 20 · Android SDK platform 36 + build-tools 36.0.0 · Gradle 8.11.1 · Android Gradle Plugin 8.10.1 · Kotlin 1.9.24.
Web assets synced with `FINPILOT_AUTH_ORIGIN=https://*.supabase.co` (Google/email account build).

## Artifacts (run 50725808557)

| Artifact | Size (bytes) | Local copy (in `~/projects/finpilot-app/`) | SHA-256 |
|---|---|---|---|
| Release APK (production AdMob IDs + Google/email sign-in) | 3,507,184 | `FinPilot-1.4.3-release.apk` | `4662316c75063f92828d1a655257c8e2f4ba5f0bf29a31968c8d5856b682560b` |
| Release AAB (production AdMob IDs + Google/email sign-in) | 5,656,402 | `FinPilot-1.4.3-release.aab` | `36f5cd943c15fb67c6c79197298da9d19f9e7b1caed0e9caadeaf1dc6a98909b` |
| Debug APK (Google test ads) | 9,839,118 | `FinPilot-1.4.3-debug-testads.apk` | `75db7af05bc68ab90366ebdcbd063409d33771d593eb149a9e331d8a33602c12` |

Copies were also placed in the project working folder, `/sdcard/Download/` (release APK + AAB), and the chat working folder (`FinPilot-1.4.3-release.apk`, `FinPilot-1.4.3-release.aab`). Previous deliverables (`FinPilot-1.4.2-*`, `1.4.1`, `1.4.0`, `1.3.0`, `1.2.0`, `1.1.0`, `FinPilot-debug.apk`, `artifacts-v120/`) were left untouched.

## What's new in 1.4.3

Pure UI/visual redesign — **no feature, flow, data, auth, encryption or AdMob behaviour change**.

- **`finpilot-app/styles.css` rewritten** (845 lines): new design tokens; refined light/dark palette; accent-derived tints (`--primary-soft/-ink/-ring/-glow/-balance-glow`) via `color-mix()` with static fallbacks so the user's chosen accent recolours highlights, rings and glows; translucent blurred sticky header; pill bottom nav; gradient hero balance card and emerald safe-to-spend card; serif quote card; elevated cards and KPI tiles; segmented controls; soft chips; gradient primary buttons and FAB; grabber-style bottom sheet; centred pop dialogs; ambient lock/welcome backgrounds; glass welcome card; restyled PIN keypad (compacted so the full lock/setup screen fits a 693 px-tall viewport without scrolling); visible focus rings, reduced-motion support, safe-area insets, small-screen (≤360 px) tweaks.
- **`finpilot-app/js/insights.js`**: trend chart gradient and calendar heat cells now follow the selected accent colour (with readable text on light accents); share card keeps the brand indigo→violet palette.
- **Native shell colours**: `values/colors.xml` `app_bg` → `#f4f5fa`, `values-night/colors.xml` `app_bg` → `#070b15` (brand stays `#4f46e5`), so the Android window background matches the new UI in light and dark mode.
- **Version bump**: `versionCode` 9 → **10**, `versionName` 1.4.2 → **1.4.3**.
- **Untouched**: `index.html` markup (all ids and inline `onclick` handlers), `boot.js`, `auth.js`, `render.js`, `actions.js`, `tools.js`, `core.js`, Android `MainActivity.kt`/`AdManager.kt`/`AdConfig.kt`/manifest, permissions, AdMob config, CSP logic. Facebook stays removed; Server settings still has no custom Supabase option.

## Login-first behaviour (unchanged, re-verified)

- Fresh install / no vault → `showWelcome()` opens the **welcome/login screen first** (`#welcomeScreen.open`, app hidden): **Continue with Google**, **Continue with email** (sign in / create account), **Use without account**. The full app and its data are not reachable until the user signs in or chooses "Use without account" and creates a PIN (`#lockScreen`, "Create your PIN").
- Existing vault → `startUnlock()` shows the **PIN lock screen**; the correct PIN unlocks the full app.
- Verified live in the real Android WebView (see below): fresh state shows the welcome screen; email button reveals the email form; "Use without account" opens PIN setup; demo PIN opens the full app on Home with balance `₹30,550.00` and all 8 pages working; reload with an existing vault shows the PIN lock screen and unlocks normally.

## Checks performed on the downloaded artifacts

- ZIP integrity (`unzip -tq`) on all three artifacts: OK.
- `aapt2 dump badging`: release & debug = `com.finpilot.app`, versionCode `10`, versionName `1.4.3`, compile/target SDK `36`; launchable `com.finpilot.app.MainActivity`; AAB manifest contains production App ID and no test App ID.
- Permission list identical to 1.4.2 release: `INTERNET`, `ACCESS_NETWORK_STATE`, `AD_ID`, `ACCESS_ADSERVICES_AD_ID`, `ACCESS_ADSERVICES_ATTRIBUTION`, `ACCESS_ADSERVICES_TOPICS`, `WAKE_LOCK`, `FOREGROUND_SERVICE`, `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`.
- AdMob separation re-verified:
  - Release APK manifest + AAB manifest: production App ID `ca-app-pub-1699479194961692~1440222408`; no test App ID.
  - Release APK `classes*.dex`: production Banner unit `ca-app-pub-1699479194961692/6191829513`; 0 occurrences of test publisher ID `3940256099942544`.
  - Debug APK manifest: test App ID `ca-app-pub-3940256099942544~3347511713`; dex contains the four test unit IDs (`1033173712`, `2247696110`, `5224354917`, `6300978111`); 0 occurrences of production publisher ID `1699479194961692`.
- Bridge dex strings present in release: `startOAuth`, `setDarkMode`, `showPrivacyOptions`, `saveFile`.
- **Facebook removal still verified on artifacts:** release APK, release AAB and debug APK each have **0 case-insensitive matches for `facebook`** across all extracted files.
- Bundled web assets in release APK and release AAB are byte-identical to `finpilot-android/app/src/main/assets/www` in the source commit. They contain 0 matches for `Use my own Supabase`; expected markers are present (`Continue with Google`, `Use without account`, `welcomeEmailBtn`, `Turn off account sign-in`); CSP has `connect-src https://*.supabase.co` and `frame-src 'none'`.
- `apksigner verify --print-certs`: release and debug APKs verify (v2 scheme, `CN=FinPilot Testing, O=FinPilot, C=IN`, cert SHA-256 `0f3fddac7d3803be1cb93b13165780ca210a6cbd5ee808e6f0c03d7c4fe2bf38`).

## Web/test verification (executed before push)

- `node --check js/*.js` on all 8 source files: clean.
- `styles.css`: braces balanced (307/307), parentheses balanced (535/535), 845 lines.
- `node build-preview.cjs`: wrote `finpilot-preview.html` (229.6 KB), 0 external references.
- `FINPILOT_AUTH_ORIGIN="https://*.supabase.co" node sync-web.cjs`: CSP injected (`connect-src https://*.supabase.co`); Android `assets/www` matches web sources (only injected CSP meta tag differs in `index.html`).
- Local Node VM test suites (stubbed DOM/fetch, no network; scripts in temp workspace):
  - `test_auth.cjs` — **ALL AUTH TESTS PASSED**
  - `test_welcome.cjs` — **ALL WELCOME/LOGIN SCREEN TESTS PASSED**
  - `test_modal.cjs` — **ALL ACCOUNT MODAL TESTS PASSED**
- Real Android WebView check (392 px wide, served from localhost with the real `boot.js`/`styles.css`/`insights.js`):
  - Fresh state: `#welcomeScreen.open`, lock closed, app `display:none`; welcome card 340×210 px centred; Google, email and "Use without account" buttons all 307×46 px and visible; no horizontal overflow (`scrollWidth` 392 = `innerWidth` 392).
  - Email button: email form shown, Google button hidden, inputs and Go/Back visible within viewport.
  - "Use without account" → PIN setup: "Create your PIN", keypad 64 px round keys, 4 dots, full screen fits 693 px viewport (`scrollHeight` 693 = `clientHeight` 693, scrollTop 0), no horizontal overflow.
  - Demo PIN → app opens on `page-home`, balance `₹30,550.00`.
  - All 8 pages (`home`, `transactions`, `budgets`, `goals`, `tools`, `insights`, `privacy`, `more`) checked for elements poking outside the viewport: 0 offenders on every page; document `scrollWidth` 392 throughout.
  - Dark mode: body bg `rgb(7, 11, 21)`, card bg `rgb(13, 18, 40)`, text `rgb(241, 245, 251)`.
  - Accent switch (`#f59e0b`): `--primary`/`--primary-dark` update inline; derived `--primary-ink`, `--primary-soft`, `--balance-glow` resolve via `color-mix()`; restored to `#4f46e5` afterwards.
  - Bottom sheet: opens with 28 px top radius and grabber, 393 px wide, no internal horizontal overflow.
  - Existing-vault reload: `#lockScreen.open`, welcome closed, app hidden; PIN `1234` unlocks to `page-home` with balance `₹30,550.00`.

## Not done / limitations

- **Email sign-in/sign-up and AdMob runtime (banner load/fill, UMP form, console requests) are still not end-to-end tested on a real Android device** — they must be tested on the phone before being called working.
- **Google sign-in** was confirmed working on a real device by the owner on 2026-12-20 (v1.4.2); it was not re-tested on the 1.4.3 build (auth code is unchanged).
- Visual pixel check via tooling screenshots was not possible in this environment (screenshots came back blank); UI verification used DOM geometry and computed styles in the real WebView instead.
- Release builds use the public sideload keystore — replace with a private Play upload key before publishing.
- Local Gradle build was not possible in this environment; CI built the binaries and artifact verification ran locally on the downloaded files.

See `GOOGLE_AUTH_SETUP.md` for Google/email setup + device test checklist, and `ADMOB_VERIFICATION.md` for the AdMob verification checklist.
