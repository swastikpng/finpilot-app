# Build Report — FinPilot 1.4.4 (Bottom navigation + slide-out menu)

- Date: 2026-12-21
- Source commit (binaries): `7578e0b12dcfc2a9dda7996e6056148f5bde5da5` (`Bottom navigation tabs + slide-out menu with light/dark theme; bump to 1.4.4`)
- Previous release: `758effb` (code 1.4.3) + `e263bf0` (docs)
- CI run: [50729133871](https://github.com/swastikpng/finpilot-app/actions/runs/50729133871) — **success on attempt 1** (job `build`; non-fatal warnings only: Gradle cache restore responded 400, `actions/setup-java@v4` deprecation notice)
- App identity: `com.finpilot.app`, versionName `1.4.4`, versionCode `11`, compileSdk/targetSdk `36`, minSdk `24`
- Signing: existing sideload keystore `keystore/finpilot-testing.jks` (public test key — replace with a private upload key before Play publishing). `apksigner` on release and debug APKs: APK Signature Scheme v2, certificate `CN=FinPilot Testing, O=FinPilot, C=IN`, cert SHA-256 `0f3fddac7d3803be1cb93b13165780ca210a6cbd5ee808e6f0c03d7c4fe2bf38`. Release AAB: `jarsigner -verify` exit 0 and `keytool -printcert -jarfile` show the same certificate.

## CI environment

GitHub Actions `ubuntu-latest` · Temurin JDK 17 · Node 20 · Android SDK platform 36 + build-tools 36.0.0 · Gradle 8.11.1 · Android Gradle Plugin 8.10.1 · Kotlin 1.9.24.
Web assets synced with `FINPILOT_AUTH_ORIGIN=https://*.supabase.co` (Google/email account build).

## Artifacts (run 50729133871)

| Artifact | Size (bytes) | Local copy (in `~/projects/finpilot-app/`) | SHA-256 |
|---|---|---|---|
| Release APK (production AdMob IDs + Google/email sign-in) | 3,510,724 | `FinPilot-1.4.4-release.apk` | `9638fe4de6d08d15fa4d532872e2615f805edd751681b9b43245513e2ee8419f` |
| Release AAB (production AdMob IDs + Google/email sign-in) | 5,659,966 | `FinPilot-1.4.4-release.aab` | `9399fcd576591ac71334adf4769d95b8ab1698c66aa24f9c17a75d426a9307e4` |
| Debug APK (Google test ads) | 9,843,666 | `FinPilot-1.4.4-debug-testads.apk` | `fcf50a5474fd47149553b4ec39958cfd395a87d5d476683821caa43bf6ff87da` |

Copies were also placed in the project working folder, `/sdcard/Download/` (release APK + AAB), and the chat working folder (`FinPilot-1.4.4-release.apk`, `FinPilot-1.4.4-release.aab`). Previous deliverables (`FinPilot-1.4.3-*`, `1.4.2`, `1.4.1`, `1.4.0`, `1.3.0`, `1.2.0`, `1.1.0`, `FinPilot-debug.apk`, `artifacts-v120/`) were left untouched.

## What's new in 1.4.4

Navigation and theme update — **no feature, data, auth, encryption, permission or AdMob behaviour change**.

- **Bottom navigation bar** (`nav#nav` moved from the header to a floating bar fixed at the bottom, 369×66 px on a 392 px viewport, safe-area aware): Home, Transactions, centre raised gradient **+** add button (`#fabAdd`, still opens the Add Transaction sheet), Insights and More — SVG icons + labels for each tab, with a glass/blurred background and a sliding active pill (`#navInd`) that animates under the selected tab.
- **Slide-out menu drawer** opened from the new header hamburger (`#menuBtn`): `#drawer` slides in over a blurred backdrop with all 8 sections (Home, Transactions, Budgets, Goals, Tools, Insights, Privacy, More), each with its icon, plus a **Light / Dark** theme segmented switch and a short local-encryption note. Close via the X button, backdrop tap, Escape, or after choosing a section; body scroll locks while open; focus returns to the menu button on close; locking the app while the drawer is open closes it.
- **Theme controls in sync**: the drawer Light/Dark buttons, the header theme button (`#darkBtn`, icon + accessible label) and More → Appearance "Dark mode" (`#setDark`) all reflect and change the same theme; all light and dark tokens (bar, drawer, backdrop, cards, sheets, charts) update together.
- **Secondary sections**: Budgets, Goals, Tools and Privacy are in the drawer; while on one of them the bottom bar keeps **More** lit and the drawer highlights the exact section. The More page also gained an **Explore** card with shortcuts to Budgets, Goals, Tools and Privacy.
- **Fixes**: changing pages via the bottom bar or drawer now scrolls back to the top (the document is the scroller, not `main`); chart canvases capture their logical height once in `insights.js` `setup()`, so repeated renders/theme toggles no longer compound the chart height.
- **Version bump**: `versionCode` 10 → **11**, `versionName` 1.4.3 → **1.4.4**.
- **Untouched**: `auth.js`, `render.js`, `tools.js`, `secure.js`, Android `MainActivity.kt`/`AdManager.kt`/`AdConfig.kt`/manifest, permissions, AdMob config, CSP logic, all inline `onclick` handlers, the lock/welcome/PIN flow, and existing hooks (`#nav`, `.tab[data-page]`, `go()`, `#fabAdd`, `#darkBtn`, `#setDark`, `toggleDark()`, `renderAll()`, `syncNativeTheme()`). Facebook stays removed; Server settings still has no custom Supabase option.

## Login-first & lock behaviour (unchanged, re-verified on this build)

- Fresh install / no vault → `showWelcome()` opens the **welcome/login screen first** (`#welcomeScreen.open`, lock closed, app `display:none`): **Continue with Google**, **Continue with email**, **Use without account**.
- "Use without account" → PIN setup (`#lockScreen`, "Create your PIN"); demo PIN → full app on Home with balance `₹30,550.00`.
- Reload with an existing vault → **PIN lock screen** ("Enter PIN", welcome closed, app hidden); PIN `1234` via the keypad unlocks to Home with `₹30,550.00` and the bottom bar / indicator visible.
- Header lock button while the drawer is open → drawer and backdrop close, `drawer-open` body class cleared, `aria-expanded="false"`, app hidden behind the lock screen.

## Checks performed on the downloaded artifacts

- ZIP integrity (`unzip -tq`) on all three artifacts: OK.
- `aapt2 dump badging`: release & debug = `com.finpilot.app`, versionCode `11`, versionName `1.4.4`, minSdk `24`, compile/target SDK `36`; launchable `com.finpilot.app.MainActivity`.
- Permission list identical to the 1.4.3 release (9 permissions): `INTERNET`, `ACCESS_NETWORK_STATE`, `AD_ID`, `ACCESS_ADSERVICES_AD_ID`, `ACCESS_ADSERVICES_ATTRIBUTION`, `ACCESS_ADSERVICES_TOPICS`, `WAKE_LOCK`, `FOREGROUND_SERVICE`, `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`.
- AdMob separation re-verified:
  - Release APK manifest (`aapt2 dump xmltree`): production App ID `ca-app-pub-1699479194961692~1440222408`; no test App ID. Release AAB `base/manifest/AndroidManifest.xml`: production App ID present; no test App ID.
  - Release APK `classes.dex` and AAB `base/dex/classes.dex`: production Banner unit `ca-app-pub-1699479194961692/6191829513` present; 0 occurrences of test publisher ID `3940256099942544`.
  - Debug APK manifest: test App ID `ca-app-pub-3940256099942544~3347511713`; no production App ID. Debug dex contains the four test unit IDs (`6300978111`, `1033173712`, `5224354917`, `2247696110`); 0 occurrences of production publisher ID `1699479194961692`.
- Bridge dex strings present in release: `startOAuth`, `setDarkMode`, `showPrivacyOptions`, `saveFile`.
- **Facebook removal still verified on artifacts:** release APK, release AAB and debug APK each have **0 case-insensitive matches for `facebook`** across all extracted files.
- Bundled web assets in the release APK (`assets/www`) and release AAB (`base/assets/www`) are byte-identical to `finpilot-android/app/src/main/assets/www` in the source commit. CSP present in `index.html` with `default-src 'none'`, `connect-src https://*.supabase.co`, `frame-src 'none'`; 0 matches for `Use my own Supabase`; expected markers present (`Continue with Google` ×2, `Use without account` ×1, `welcomeEmailBtn`, `Turn off account sign-in` ×1); new nav assets present (`id="menuBtn"`, `id="navInd"`, `id="drawer"`, `data-theme-set="light"`/`"dark"`).
- `apksigner verify --print-certs`: release and debug APKs verify (v2 scheme, `CN=FinPilot Testing, O=FinPilot, C=IN`, cert SHA-256 `0f3fddac7d3803be1cb93b13165780ca210a6cbd5ee808e6f0c03d7c4fe2bf38`). Release AAB verified with `jarsigner -verify` (exit 0) and the same certificate via `keytool -printcert -jarfile`.

## Web/test verification (executed before push)

- `node --check js/*.js` on all 8 source files: clean.
- `styles.css`: 953 lines, braces balanced (350/350), parentheses balanced (614/614).
- `node build-preview.cjs`: wrote `finpilot-preview.html` (254,435 chars = 248.5 KB, 0 external references).
- `FINPILOT_AUTH_ORIGIN="https://*.supabase.co" node sync-web.cjs`: CSP injected (`connect-src https://*.supabase.co`); Android `assets/www` matches web sources (only the injected CSP meta tag differs in `index.html`).
- Local Node VM test suites (stubbed DOM/fetch, no network; scripts in temp workspace):
  - `test_auth.cjs` — **ALL AUTH TESTS PASSED**
  - `test_welcome.cjs` — **ALL WELCOME/LOGIN SCREEN TESTS PASSED**
  - `test_modal.cjs` — **ALL ACCOUNT MODAL TESTS PASSED**
- Real Android WebView check (392×692 px, served from localhost with the real `index.html`/`styles.css`/`js/*.js`):
  - Fresh state: `#welcomeScreen.open`, lock closed, app `display:none`; "Use without account" → "Create your PIN" → demo PIN → `page-home`, balance `₹30,550.00`.
  - Bottom navigation bar: 369×66 px at (12, 615) in the 692 px viewport (POSITION fixed), four tabs each 70.8 px wide with icon + label (label text fits without clipping: Transactions 54.5 px inside 70.8 px), centre FAB 58×58 px centred and raised above the bar top (FAB top 605 vs bar top 615); active pill 71×52 px animates to the selected tab (Home x=20, Insights x=230, More x=301; matches tab x=21/230/301 after transition); switching from a scrolled Home resets `scrollY` to 0.
  - Slide-out drawer: 320×693 px at x=0 over the blurred backdrop; 8 nav rows 291×46 px each with icon + label; Light/Dark buttons 138 px each; footer note visible; body scroll locked while open; closes on item tap, backdrop tap, Escape (focus returns to `#menuBtn`) and X button; aria attributes (`aria-hidden`, `aria-expanded`, `aria-pressed`) update correctly.
  - All 8 pages (`home`, `transactions`, `budgets`, `goals`, `tools`, `insights`, `privacy`, `more`) reachable from the drawer and the bottom bar; 0 elements poking outside the viewport and document `scrollWidth` 392 on every page; at full scroll on Home the content ends 64 px above the bar; Budgets/Goals/Tools/Privacy light **More** in the bottom bar while the drawer marks the exact section active; More → Explore grid shows 4 shortcuts 160×53 px in 2 columns.
  - Light theme: body background `rgb(244, 245, 250)`, bottom bar `rgba(255, 255, 255, 0.88)`, drawer background `rgb(255, 255, 255)`; Dark theme: body background `rgb(7, 11, 21)`, bottom bar `rgba(13, 20, 36, 0.88)`, drawer background `rgb(16, 24, 41)`. Theme switches from the drawer, header `#darkBtn` and More `#setDark` all stay in sync (drawer `aria-pressed`/`on` state, header icon + label, checkbox checked).
  - Add sheet: tapping the centre **+** opens the existing `#addModal` bottom sheet (637 px tall, top 55 px, z-index 50 above the bar's 30); `closeModal()` closes it normally.
  - Chart sizing: `gauge` stays 110 px and `trendChart` 150 px (Insights charts 150/190/170 px) after 7 consecutive theme toggles / re-renders — no height compounding after the `setup()` fix.
  - Existing-vault reload: PIN lock → keypad `1234` + ✓ unlocks to `page-home` with `₹30,550.00`; opening the drawer then tapping the header lock button locks the app and closes the drawer/backdrop cleanly.

## Not done / limitations

- **Email sign-in/sign-up and AdMob runtime (banner load/fill, UMP form, console requests) are still not end-to-end tested on a real Android device** — they must be tested on the phone before being called working.
- **Google sign-in** was confirmed working on a real device by the owner on 2026-12-20 (v1.4.2); it was not re-tested on the 1.4.4 build (auth code is unchanged).
- Visual pixel check via tooling screenshots was not possible in this environment (screenshots came back blank); UI verification used DOM geometry and computed styles in the real WebView instead.
- Release builds use the public sideload keystore — replace with a private Play upload key before publishing.
- Local Gradle build was not possible in this environment; CI built the binaries and artifact verification ran locally on the downloaded files.

See `GOOGLE_AUTH_SETUP.md` for Google/email setup + device test checklist, and `ADMOB_VERIFICATION.md` for the AdMob verification checklist.
