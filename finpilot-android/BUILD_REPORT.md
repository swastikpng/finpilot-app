# Build Report — FinPilot 1.4.7 (Vertical spacing fine-tune)

- Date: 2026-12-21
- Source commit (binaries): `d1cf0aaf1ecc4b9c3d51bc0e4dd038a620b385ba` (`Fine-tune vertical spacing: raise header slightly, lower nav tab content; bump to 1.4.7`)
- Previous release: `7710558` (code 1.4.6)
- CI run: [50812714695](https://github.com/swastikpng/finpilot-app/actions/runs/50812714695) — **success on attempt 1** (job `build`; non-fatal warnings only: Gradle cache restore responded 400, `actions/setup-java@v4` deprecation notice)
- App identity: `com.finpilot.app`, versionName `1.4.7`, versionCode `14`, compileSdk/targetSdk `36`, minSdk `24`
- Signing: existing sideload keystore `keystore/finpilot-testing.jks` (public test key — replace with a private upload key before Play publishing). `apksigner` on the release APK: APK Signature Scheme v2, certificate `CN=FinPilot Testing, O=FinPilot, C=IN`, cert SHA-256 `0f3fddac7d3803be1cb93b13165780ca210a6cbd5ee808e6f0c03d7c4fe2bf38`. Release AAB: `jarsigner -verify` exit 0 and `keytool -printcert -jarfile` show the same certificate.

## CI environment

GitHub Actions `ubuntu-latest` · Temurin JDK 17 · Node 20 · Android SDK platform 36 + build-tools 36.0.0 · Gradle 8.11.1 · Android Gradle Plugin 8.10.1 · Kotlin 1.9.24.
Web assets synced with `FINPILOT_AUTH_ORIGIN=https://*.supabase.co` (Google/email account build).

## Artifacts (run 50812714695)

| Artifact | Size (bytes) | Local copy (in `~/projects/finpilot-app/`) | SHA-256 |
|---|---|---|---|
| Release APK (production AdMob IDs + Google/email sign-in) | 3,511,588 | `FinPilot-1.4.7-release.apk` | `c8699c93247c1574d97e53c8464dc4898368f742809b400bf7961f651e84d2e5` |
| Release AAB (production AdMob IDs + Google/email sign-in) | 5,660,810 | `FinPilot-1.4.7-release.aab` | `7970a4d843c856d5831f23f79af3a349da865ceac1907f0c723e34f4485f74e6` |
| Debug APK (Google test ads) | 9,844,686 | `FinPilot-1.4.7-debug-testads.apk` | `922ef9e013c8a0e93c7526bf1640b47f70886982393bb63697cbf870cf185fe4` |

Copies were placed in the project working folder, the chat working folder and `/sdcard/Download/` (release APK + AAB + debug APK). Previous deliverables (`FinPilot-1.4.6-*`, `1.4.5`, `1.4.4`, `1.4.3`, `1.4.2`, `1.4.1`, `1.4.0`, `1.3.0`, `1.2.0`, `1.1.0`, `FinPilot-debug.apk`, `artifacts-v120/`) were left untouched.

## What's new in 1.4.7

Spacing-only fine-tune of the 1.4.6 standard mobile layout — **no colour, font, icon, section layout, navigation, auth, encryption, permission or AdMob behaviour change**.

- **Header slightly higher**: `header` padding `calc(4px + safe-area) 10px 6px` (was 7/7 px), `.top` min-height 40 px (was 42), header icon buttons 40 px (was 42), logo 30 px (was 32, ₹ font 14 px), title 17 px (was 17.5 px). Header height **50.7 px** on a 392 px viewport (was 56.7 px — 6 px higher), while still respecting the status bar / cutout via `env(safe-area-inset-top)`.
- **Navigation tabs slightly lower**: the docked full-width bar is unchanged (64 px + safe area, flush to the bottom edge, top divider, no floating gap); the tab icon+label group now sits lower inside the bar via `#nav .tab{padding:9px 2px 3px}` (was `padding:6px 2px`): icon starts at 9.3 px from the tab top (was 6.3 px). Tabs stay equal width (78.2 px each), the 58 px centre **+** button stays 9.2 px above the bar, the sliding active pill (78.2×52 px) stays aligned under the active tab, `min-height:52px` unchanged, content clearance 88 px + safe area unchanged.
- **Result**: a shorter header plus same content padding gives more vertical room between header and tabs; first card sits 10 px below the header (y=60.7 on a 392 px viewport vs 66.7 in 1.4.6).
- **Untouched**: `auth.js` (including 1.4.6's short-lived app-private PKCE verifier copy so Google sign-in survives WebView restarts), all JS files, colours/tokens, fonts, icons, responsive `max-width:360px` rule, safe-area handling, Android `MainActivity.kt`/`AdManager.kt`/`AdConfig.kt`/manifest, permissions, AdMob config, CSP logic, all inline `onclick` handlers, lock/welcome/PIN flow, and existing hooks (`#nav`, `.tab[data-page]`, `#navInd`, `#fabAdd`, `#menuBtn`, `#drawer`, `#drawerBackdrop`, `#darkBtn`, `[data-theme-set]`, `go()`, `moveNavInd()`, `renderAll()`, `syncNativeTheme()`). Facebook stays removed; Server settings still has no custom Supabase option.

## Login-first & lock behaviour (unchanged, re-verified on the 1.4.6 base and unchanged in 1.4.7)

- Fresh install / no vault → welcome/login screen first (`#welcomeScreen.open`): **Continue with Google**, **Continue with email**, **Use without account**.
- "Use without account" → PIN setup (`#lockScreen`); PIN setup → empty Home with guided empty states (no sample data).
- Reload with an existing vault → PIN lock screen; PIN unlocks to Home.
- Google native OAuth flow saves a 10-minute, validated, app-private PKCE verifier copy (`finpilot_auth_pkce_native_tmp`) that is deleted on every callback and cleaned up when stale, so a WebView recreation while the browser is open still completes the returning `finpilot://auth-callback` deep link.

## Checks performed on the downloaded artifacts

- ZIP integrity (`unzip -tq`) on release APK, release AAB and debug APK: OK.
- `aapt2 dump badging` (release APK): `com.finpilot.app`, versionCode `14`, versionName `1.4.7`, minSdk `24`, compile/target SDK `36`; launchable `com.finpilot.app.MainActivity`. Debug APK: same package, versionCode `14`, versionName `1.4.7`. AAB manifest contains version string `1.4.7` and `com.finpilot.app`.
- Permission list identical to 1.4.6 (9 permissions): `INTERNET`, `ACCESS_NETWORK_STATE`, `AD_ID`, `ACCESS_ADSERVICES_AD_ID`, `ACCESS_ADSERVICES_ATTRIBUTION`, `ACCESS_ADSERVICES_TOPICS`, `WAKE_LOCK`, `FOREGROUND_SERVICE`, `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`.
- AdMob separation re-verified:
  - Release APK manifest (`aapt2 dump xmltree`): production App ID `ca-app-pub-1699479194961692~1440222408`; no test App ID. Release AAB manifest: production App ID present; no test App ID.
  - Release APK `classes.dex` and AAB `base/dex/classes.dex`: production Banner unit `ca-app-pub-1699479194961692/6191829513` present; 0 occurrences of test publisher ID `3940256099942544`.
  - Debug APK manifest: test App ID `ca-app-pub-3940256099942544~3347511713`; no production App ID. Debug dex (`classes3.dex`): the four test unit IDs (`6300978111`, `1033173712`, `5224354917`, `2247696110`) present; 0 occurrences of production publisher ID `1699479194961692` across all four dex files.
- Bridge dex strings present in release: `startOAuth`, `setDarkMode`, `showPrivacyOptions`, `saveFile`.
- **Facebook removal still verified on artifacts:** release APK `classes.dex`, release AAB `base/dex/classes.dex` and all four debug APK dex files have **0 case-insensitive matches for `facebook`**.
- Bundled web assets: release APK `assets/www` and release AAB `base/assets/www` — `styles.css`, `js/*.js` and other files byte-identical to the source (only `index.html` differs by the injected CSP meta tag); `styles.css` in both APK and AAB identical to `finpilot-app/styles.css`. CSP present in `index.html` with `default-src 'none'`, `connect-src https://*.supabase.co`, `font-src 'none'`, `frame-src 'none'`.
- `apksigner verify --print-certs`: release and debug APKs verify (v2 scheme, `CN=FinPilot Testing, O=FinPilot, C=IN`, cert SHA-256 `0f3fddac7d3803be1cb93b13165780ca210a6cbd5ee808e6f0c03d7c4fe2bf38`). Release AAB verified with `jarsigner -verify` (exit 0) and the same certificate via `keytool -printcert -jarfile`.

## Web/test verification (executed before push)

- `node --check js/*.js` on all 8 source files: clean.
- `styles.css`: 964 lines, braces balanced (354/354), parentheses balanced (626/626).
- `node build-preview.cjs`: wrote `finpilot-preview.html` (251.6 KB, 0 external references).
- `FINPILOT_AUTH_ORIGIN="https://*.supabase.co" node sync-web.cjs`: CSP injected (`connect-src https://*.supabase.co`); Android `assets/www` matches web sources.
- Local Node VM test suites (stubbed DOM/fetch, no network; scripts in temp workspace):
  - `test_auth.cjs` — **ALL AUTH TESTS PASSED**
  - `test_welcome.cjs` — **ALL WELCOME/LOGIN SCREEN TESTS PASSED**
  - `test_modal.cjs` — **ALL ACCOUNT MODAL TESTS PASSED**
- Real Android WebView check (392×692 px viewport, local no-cache server with the real source files):
  - Header: 50.7 px tall (`padding: 4px 10px 6px`), 40×40 round buttons (menu x=10, lock, theme), 30×30 logo, 17 px title; first Home card at y=60.7 (10 px below header).
  - Bottom navigation: 392.7×64 px at y=628.7–692.7 (flush to bottom, radius 0, top divider); 4 tabs 78.2×52 px each, equal spacing (x = 8, 86.2, [FAB 64 px], 228.4, 306.5); tab padding `9px 2px 3px`, icon starts 9.3 px from tab top and label ends at 685.5; centre FAB 58×58 px at (167.4, 619.5), 9.2 px above the bar; active pill 78.2×52 px aligned under the active tab; content ends ~38 px above the bar at full scroll on Home.
  - All 8 pages (`home`, `transactions`, `budgets`, `goals`, `tools`, `insights`, `privacy`, `more`): `document.scrollWidth` 392 = viewport (0 horizontal overflow), indicator aligned on every page, secondary sections light More in the bar; on short Tools page content ends 257 px above the bar (natural page length, no extra blank space).
  - Dark theme unchanged: body `rgb(7, 11, 21)`, nav `rgba(13, 20, 36, 0.88)`, header `rgba(8, 12, 22, 0.82)`; light restored cleanly.
  - Drawer: 320×692.7 px, opens with 8 rows, closes cleanly.

## Not done / limitations

- **Google/email sign-in and AdMob runtime (banner load/fill, UMP form, console requests) are not end-to-end tested on a real Android device in this environment** — they must be tested on the phone before being called working. If Google shows "Access blocked" / `403 access_denied`, the OAuth consent screen is in Testing and the account is not a Test user (Google Cloud Console fix; no APK change).
- Visual pixel check via tooling screenshots was not possible in this environment (screenshots came back blank); UI verification used DOM geometry and computed styles in the real WebView instead.
- Release builds use the public sideload keystore — replace with a private Play upload key before publishing.
- Local Gradle build was not possible in this environment; CI built the binaries and artifact verification ran locally on the downloaded files.

See `GOOGLE_AUTH_SETUP.md` for Google/email setup + device test checklist, and `ADMOB_VERIFICATION.md` for the AdMob verification checklist.
