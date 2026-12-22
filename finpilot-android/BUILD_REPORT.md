# Build Report — FinPilot 1.5.0 (Mobile layout/UX pass + demo removal)

- Date: 2026-12-22
- Source commit (binaries): `a2435ecacfe18ab824eba753d96dff381d484465` (`Release 1.5.0: mobile responsive layout, remove demo data/PIN, theme backdrop sync`)
- Previous release: 1.4.7 (source `d1cf0aa`, versionCode 14)
- CI run: [50989515060](https://github.com/swastikpng/finpilot-app/actions/runs/50989515060) — **success on attempt 2** (job `build`, 4m38s). Attempt 1 failed in Gradle dependency resolution with Maven Central `429 Too Many Requests` (`auto-value-annotations`, `error_prone_annotations`, `dagger`, `jose4j`, etc.); the failed job was rerun without any source change and passed. Non-fatal warnings only: Gradle cache restore 400/save failures from the GitHub cache service, Node 20 and `actions/setup-java@v4` deprecation notices.
- App identity: `com.finpilot.app`, versionName `1.5.0`, versionCode `15`, compileSdk/targetSdk `36`, minSdk `24`
- Signing: existing sideload keystore `keystore/finpilot-testing.jks` (public test key — replace with a private upload key before Play publishing). `apksigner` on the release and debug APKs: APK Signature Scheme v2, certificate `CN=FinPilot Testing, O=FinPilot, C=IN`, cert SHA-256 `0f3fddac7d3803be1cb93b13165780ca210a6cbd5ee808e6f0c03d7c4fe2bf38`. Release AAB: `jarsigner -verify` exit 0 and `keytool -printcert -jarfile` show the same certificate.

## CI environment

GitHub Actions `ubuntu-latest` · Temurin JDK 17 · Node 20 · Android SDK platform 36 + build-tools 36.0.0 · Gradle 8.11.1 · Android Gradle Plugin 8.10.1 · Kotlin 1.9.24.
Web assets synced with `FINPILOT_AUTH_ORIGIN=https://*.supabase.co` (Google/email account build).

## Artifacts (run 50989515060)

| Artifact | Size (bytes) | Local copy (in `~/projects/finpilot-app/`) | SHA-256 |
|---|---|---|---|
| Release APK (production AdMob IDs + Google/email sign-in) | 3,511,960 | `FinPilot-1.5.0-release.apk` | `93a7f378ee0d85fec0f92f9a9467b63fb90f66fa0d0d9e17be971585fce66b23` |
| Release AAB (production AdMob IDs + Google/email sign-in) | 5,661,247 | `FinPilot-1.5.0-release.aab` | `db883c1d9f9e282c126b1775a059142a086d31493fa411f06f58fa696bae11ee` |
| Debug APK (Google test ads) | 9,845,370 | `FinPilot-1.5.0-debug-testads.apk` | `820a61cd7b11556a39a072b6c51c9a0756df20f1c5c3c62754e64bb6cc0790c4` |

Copies were placed in the project working folder (`~/projects/finance-parser/`), the chat working folder (`~/projects/finpilot-app/`) and `/sdcard/Download/` (release APK + AAB + debug APK). Previous deliverables (`FinPilot-1.4.7-*`, `1.4.6`, `1.4.5`, `1.4.4`, `1.4.3`, `1.4.2`, `1.4.1`, `1.4.0`, `1.3.0`, `1.2.0`, `1.1.0`, `FinPilot-debug.apk`, `artifacts-v120/`) were left untouched.

## What's new in 1.5.0

### Responsive mobile layout / UX (320–480 px+)

- **Viewport & keyboard**: viewport meta adds `interactive-widget=resizes-content`; full-height surfaces use `dvh` with `vh`/`svh` fallbacks and existing manifest `adjustResize` + `configChanges` handling. Sheets are capped at `92dvh` (`88dvh` on short screens) with internal scrolling, `overscroll-behavior:contain`, scroll padding and bottom safe-area spacing; the focused field scrolls into view above the keyboard and the Save button stays reachable by scrolling.
- **Safe areas & edge-to-edge**: header/status-bar, bottom navigation and sheet padding respect `env(safe-area-inset-*)`; main bottom padding clears the docked nav plus safe area; toast is raised above the nav bar. Native `Bridge.setDarkMode(dark)` now also sets the root, WebView and ad-container backgrounds to `#070b15` (dark) / `#f4f5fa` (light) alongside system bar icon appearance, so Android 15 edge-to-edge padding matches the in-app Light/Dark switch.
- **No overflow at any width**: `overflow-x:clip` on the app container, `min-width:0` on grid/flex children and cards, 2×2 wallet grid instead of a horizontal scroller, wrapping `.goal-actions`, compact ≤379 px / ≤360 px spacing. Layout checks at **320 / 360 / 393 / 412 / 480 px** across all 8 pages show `scrollWidth == innerWidth` and zero overflowing elements.
- **Touch targets & controls**: 44 px header icon buttons, 40 px filter/segment chips, tool tabs, sheet close button and swatches, 36 px mini buttons, 50×30 switches; no visible interactive target below 36 px. Bottom nav stays docked and fixed (62 px at 320 px, 64 px otherwise + safe area), tabs are 52 px high with unclipped icons/labels, centre **+** FAB and sliding active pill align with the active tab on every page.
- **Performance / motion**: chart canvas DPR capped at 2.5, reduced-motion media query honored, no new animations; drawer width `min(86vw, 320px)` with lighter backdrop blur; text inputs use a 46 px comfortable height; 16 px input font prevents iOS/WebView zoom.
- **Visual polish**: FinPilot palette, logo, icon set, typography scale, card hierarchy/radius/shadows and light/dark themes preserved.

### Demo functionality & sample data removed

- Deleted `#lockDemo`, `useDemoPin()`, its click binding and the `seed()` sample dataset (transactions, budgets, goals, recurring bills, subscriptions, wallet balances).
- New vaults are created from `emptyState()` (empty transactions/budgets/goals/recurring/subscriptions and zero wallets). Existing vaults are untouched; legacy import sanitisation is unchanged.
- Guided empty states added across Home, Transactions (no records vs no filter matches), Budgets, Goals, Insights (smart insights, personality, month-over-month, forecast), 50/30/20 rule, safe-to-spend and upcoming/recent lists.
- Zero-data metrics no longer invent values: no-spend streak returns 0, personality shows "🌱 Just Getting Started", health score is 0 with grade `—` and a guidance message, and top-category/insight cards explain what to add first.
- All existing IDs, inline handlers, auth/encryption/flows, AdMob integration and navigation hooks are preserved; `auth.js`, `actions.js`, `tools.js` and `secure.js` are untouched in this release.

## Login-first & lock behaviour (re-verified)

- Fresh install / no vault → welcome/login screen first (`#welcomeScreen.open`): **Continue with Google**, **Continue with email**, **Use without account**.
- "Use without account" → PIN setup (`#lockScreen`, 4 or 6 digits, no demo option) → empty Home with guided empty states.
- Reload with an existing vault → PIN lock screen; correct PIN unlocks to Home with data persisted.
- Google native OAuth PKCE flow and 10-minute app-private verifier copy from 1.4.6 unchanged.

## Checks performed on the downloaded artifacts

- ZIP integrity (`unzip -tq`) on release APK, release AAB and debug APK: OK (`No errors detected`).
- `aapt2 dump badging` (release APK): `com.finpilot.app`, versionCode `15`, versionName `1.5.0`, minSdkVersion `24`, compile/target SDK `36`; launchable `com.finpilot.app.MainActivity`. Debug APK: same package, versionCode `15`, versionName `1.5.0`.
- `bundletool dump manifest` on release AAB: `package="com.finpilot.app"`, `android:versionCode="15"`, `android:versionName="1.5.0"`, `minSdkVersion="24"`, `targetSdkVersion="36"`.
- Permission list unchanged (9 permissions): `INTERNET`, `ACCESS_NETWORK_STATE`, `AD_ID`, `ACCESS_ADSERVICES_AD_ID`, `ACCESS_ADSERVICES_ATTRIBUTION`, `ACCESS_ADSERVICES_TOPICS`, `WAKE_LOCK`, `FOREGROUND_SERVICE`, `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`.
- AdMob separation re-verified:
  - Release APK manifest (`aapt2 dump xmltree`): production App ID `ca-app-pub-1699479194961692~1440222408`; no test App ID. Release AAB manifest: production App ID present; no test App ID.
  - Release APK `classes.dex` and AAB `base/dex/classes.dex`: production Banner unit `ca-app-pub-1699479194961692/6191829513` present (1 match); **0 occurrences** of test publisher ID `3940256099942544` anywhere in the extracted release APK or AAB base contents.
  - Debug APK manifest: test App ID `ca-app-pub-3940256099942544~3347511713`; no production App ID. Debug `classes3.dex`: the four test unit IDs (`6300978111`, `1033173712`, `5224354917`, `2247696110`) present; **0 occurrences** of production publisher ID `1699479194961692` across the extracted debug APK.
- Bridge dex strings present in release APK and AAB `classes.dex`: `startGoogleAuth`, `setDarkMode`, `showPrivacyOptions`, `saveFile`.
- **Facebook absent**: 0 case-insensitive matches for `facebook` across extracted release APK, release AAB base and debug APK.
- Bundled web assets: release APK `assets/www` and release AAB `base/assets/www` contain `index.html`, `styles.css` and all 8 `js/*.js` files. `styles.css` and `js/*` are byte-identical to `finpilot-app` source; `index.html` differs only by the injected CSP meta tag (`default-src 'none'` … `connect-src https://*.supabase.co` … `font-src 'none'`, `frame-src 'none'`). APK and AAB bundled web assets are identical to each other.
- `apksigner verify --print-certs`: release and debug APKs verify (v2 scheme, `CN=FinPilot Testing, O=FinPilot, C=IN`, cert SHA-256 `0f3fddac7d3803be1cb93b13165780ca210a6cbd5ee808e6f0c03d7c4fe2bf38`). Release AAB verified with `jarsigner -verify` (exit 0) and the same certificate via `keytool -printcert -jarfile`.

## Web / UI verification (executed on the final sources before push)

- `node --check js/*.js` on all 8 source files: clean.
- `node build-preview.cjs`: wrote `finpilot-preview.html` (251.9 KB, 0 external references).
- `FINPILOT_AUTH_ORIGIN="https://*.supabase.co" node sync-web.cjs`: CSP injected (`connect-src https://*.supabase.co`); Android `assets/www` matches web sources.
- Source grep for `lockDemo`, `useDemoPin`, `seed(` and `demo` in HTML/CSS/JS/Kotlin: 0 matches.
- Local Node VM test suites (stubbed DOM/fetch, no network; scripts in temp workspace), rerun after the final edit:
  - `test_auth.cjs` — **ALL AUTH TESTS PASSED**
  - `test_welcome.cjs` — **ALL WELCOME/LOGIN SCREEN TESTS PASSED**
  - `test_modal.cjs` — **ALL ACCOUNT MODAL TESTS PASSED**
- Built-in Android WebView browser tab checks against the real source files served locally (not the packaged APK):
  - Fresh flow at 392×692 px: welcome → "Use without account" → Create PIN 1234 → Confirm → empty Home (`txns 0`, budgets 0, goals 0, streak 0, safe-to-spend guidance, recent empty, upcoming empty); no `#lockDemo`; vault created.
  - Populated flow: added expense ₹250.50 (Food/UPI/work,team) via FAB and income ₹35,000 (Salary/Bank); set Food 4000 + Bills 3000 budgets; updated 50/30/20 rule; added a goal (long name, target 50000, saved 1000) → +₹500 = 1500 → deleted with confirm; completed challenge (+25 XP, dated 2026-12-22); drawer/theme/nav working; Insights nav pill aligned; reload → PIN lock → 1234 → all data persisted.
  - Layout stress harness (synthetic long lists/goals/budgets) in iframes at 320 / 360 / 393 / 412 / 480 px, all 8 pages: `scrollWidth == innerWidth`, zero overflowing or badly positioned elements, last card clears nav by 46–48 px, header ~52.7 px, nav 62 px at 320 / 64 px otherwise, tabs 52 px with no clipped labels, no visible target under 36 px, wallet grid 2 columns, drawer 88vw capped at 320 px with 8 rows (scrolls only at 320/360).
  - Sheet/modal at 320×480: top 38.4 px, height 441.6 px (92dvh), scrollable; focus on date input scrolls it into view; inputs 46 px, segment/template chips 40 px, close 40×40; confirm dialog fits inside viewport.
  - Light/dark with stub native bridge: dark body background `rgb(7, 11, 21)`, bridge called with `true`; toggling light calls `false`, background `rgb(244, 245, 250)`; toast bottom 412 px sits above nav top 418 px.
  - DOM-to-PNG screenshot of populated Home at 392×692 captured for visual review (temp workspace only).

## Not done / limitations

- **Google/email sign-in and AdMob runtime (banner load/fill, UMP form, console requests) are not end-to-end tested on a real Android device in this environment** — they must be tested on the phone before being called working. The packaged 1.5.0 APK/AAB was verified statically (manifest, dex/resources, signature, bundled assets), not installed and exercised on a physical device here. If Google shows "Access blocked" / `403 access_denied`, the OAuth consent screen is in Testing and the account is not a Test user (Google Cloud Console fix; no APK change).
- Layout/flow checks ran in the built-in Android WebView browser tab against the real source files (injected synthetic stress data only for the harness); Android system bars, keyboard insets, rotation and process-death behaviour still need a final pass on a physical device.
- Release builds use the public sideload keystore — replace with a private Play upload key before publishing.
- Local Gradle build was not possible in this environment (no Android SDK/Gradle); CI built the binaries and artifact verification ran locally on the downloaded files.

See `GOOGLE_AUTH_SETUP.md` for Google/email setup + device test checklist, and `ADMOB_VERIFICATION.md` for the AdMob verification checklist.
