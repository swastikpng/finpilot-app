# FinPilot — Audit & Upgrade Report (v1.0.0 → v1.2.0)

_Audit date: 16 December 2026, updated 20 December 2026 · Package: `com.finpilot.app` · Scope: web app + Android wrapper._

This report lists what was inspected, what was broken, what was changed, what
still cannot be done in this environment, and an honest score. No feature was
removed and the backend (Supabase Auth for optional email login) was not
replaced.

---

## v1.5.0 addendum (22 December 2026)

- **Real mobile layout/UX pass + demo removal**: see `finpilot-android/
  BUILD_REPORT.md` for the full artifact/verification record. Added `100dvh`
  fallbacks and `interactive-widget=resizes-content`, safe-area-aware main
  padding/sheets, `overflow-x:clip` with `min-width:0` children, 2×2 wallet
  grid, wrapping goal action buttons, 44 px header controls, 40 px chips/
  segments/swatches/close buttons, 50×30 switches, keyboard-friendly sheets,
  capped chart DPR, reduced-motion handling and a native edge-to-edge
  background that follows the in-app Light/Dark theme.
- **Demo functionality/data removed**: `#lockDemo`, `useDemoPin()`, `seed()`
  sample transactions/budgets/goals/bills/subscriptions and demo copy deleted.
  Fresh vaults start empty (`emptyState()`); existing vaults load unchanged;
  Home/Transactions/Budgets/Goals/Insights/Forecast/MoM/rule screens show
  guided empty states, and streak/personality no longer report bogus values
  with zero transactions.
- Version `1.5.0` (versionCode 15). All ids, handlers and auth/encryption flows
  preserved.

## v1.4.7 addendum (21 December 2026)

- **Spacing fine-tune only** (no colour, font, icon, behaviour or auth/API
  change): header padding `4px + safe-area 10px 6px`, `.top` min-height
  40 px, header icon buttons 40 px, logo 30 px, title 17 px → header height
  50.7 px on a 392 px viewport (was 56.7 px, i.e. 6 px higher, same status
  bar/safe-area handling). First card still starts 10 px below the header
  (y=60.7). The docked bottom bar stays 64 px + safe area flush to the bottom
  edge; the tab icon+label group now starts 9.3 px from the tab top
  (`#nav .tab{padding:9px 2px 3px}` vs 6 px centring before) so tabs sit 3 px
  lower inside the bar. Tabs remain equal width (78.2 px each), FAB 58 px
  raised 9.2 px above the bar, sliding pill aligned 78.2×52 px. All 8 pages
  still have `scrollWidth` 392 (0 horizontal overflow) and content ends
  ~38 px above the bar at full scroll; drawer 320 px / 8 rows, dark theme
  body `rgb(7,11,21)` and nav `rgba(13,20,36,.88)` unchanged.
- Version `1.4.7` (versionCode 14). See `../finpilot-android/BUILD_REPORT.md`.

## v1.4.6 addendum (21 December 2026)

- **Standard mobile layout**: header is now a compact top app bar (42 px
  round icon buttons for menu, lock and theme; 32 px logo; single-line
  "FinPilot" title; tagline hidden; total height 56.7 px on a 392 px
  viewport). The bottom navigation is now a full-width docked bar sitting
  flush on the bottom edge (64 px + safe area, top divider, no floating gap
  or rounded corners), height 64 px, with the identical 4 tabs + raised 58 px
  centre add button (9 px above the bar), the sliding active pill aligned
  under the active tab, and 37.9 px content clearance above the bar at full
  scroll. `main` bottom padding 88 px + safe area; toast raised to 84 px.
  All 8 pages: `scrollWidth` 392 = viewport (0 horizontal overflow), drawer
  320 px with 8 rows + Light/Dark switch, dark/light colors unchanged. Hooks
  and ids untouched (`#nav`, `#navInd`, `#fabAdd`, `#menuBtn`, `#drawer`,
  `#darkBtn`, `[data-theme-set]`, `go()`, `moveNavInd()`).
- **Google sign-in reliability**: `auth.js` keeps the PKCE verifier in memory
  as before, and on Android also writes a short-lived (10 minute) copy to
  app-private `localStorage` (`finpilot_auth_pkce_native_tmp`) that is
  validated (provider google, redirect `finpilot://auth-callback`, timestamp)
  and deleted on every callback plus cleaned up at boot when stale. If
  Android recreates the WebView while Chrome Custom Tabs is open, the
  returning deep link still redeems the code instead of failing with
  "Sign-in expired". Verified in VM tests and in the real WebView (authorize
  → reload → callback with a bogus code reaches Supabase's token endpoint and
  clears the copy). Web fallback still uses `sessionStorage` only.
- Version `1.4.6` (versionCode 13). See `../finpilot-android/BUILD_REPORT.md`.

## v1.4.5 addendum (21 December 2026)

- **Layout spacing tightened** (visual only): floating bottom navigation bar
  moved from 12 px to 6 px above the bottom edge (plus safe area); header
  padding reduced from 13/13 px to 8/9 px; main top padding 16 → 10 px;
  bottom content clearance 128 → 108 px so pages sit neatly above the bar.
  On the 392×692 WebView: header 58 px (button top 8 px), first card starts
  at 68 px, bar at y=621–687 px (5 px visible gap from the bottom edge), FAB
  top at 611 px, and at full scroll the content ends 40 px above the bar.
  All 8 pages still have 0 horizontal overflow (`scrollWidth` 392), light and
  dark themes are unchanged (`rgb(244,245,250)` / `rgb(7,11,21)`), the drawer
  opens/closes cleanly and chart heights stay 110/150 px after theme toggles.
  Version `1.4.5` (versionCode 12).
- See `../finpilot-android/BUILD_REPORT.md`.

## v1.4.4 addendum (21 December 2026)

- **Bottom navigation + slide-out menu**: the horizontal top tab strip was
  replaced by a floating bottom bar (Home, Transactions, centre **+** add
  button, Insights, More) with SVG icons, labels, a sliding active pill and
  safe-area spacing. A slide-out drawer opened from the new header hamburger
  lists all 8 sections (Home, Transactions, Budgets, Goals, Tools, Insights,
  Privacy, More) and a Light / Dark theme switch. The header theme button,
  drawer switch, More → Appearance toggle (`#setDark`) and `toggleDark()` stay
  in sync. `#nav`, `.tab[data-page]`, `go()`, `#fabAdd`, `#darkBtn`,
  `#setDark`, `renderAll()` and `syncNativeTheme()` hooks and all 8 pages are
  preserved; secondary sections stay reachable and highlight "More" in the
  bottom bar, with their own row active in the drawer.
- **More page**: added an Explore card with Budgets, Goals, Tools and Privacy
  shortcuts.
- **Fixes**: switching pages resets the scroll position to the top (window
  scroll included); chart canvases capture their logical height once in
  `insights.js` `setup()`, so repeated renders or theme toggles no longer
  compound their height. Light and dark themes verified in the real WebView.
  Version `1.4.4` (versionCode 11).
- See `../finpilot-android/BUILD_REPORT.md`.

## v1.4.3 addendum (21 December 2026)

- **Premium UI redesign** (no feature or behaviour change): `styles.css`
  rewritten with new design tokens, light/dark palette, accent-derived tints,
  translucent blurred header, pill nav, gradient hero cards, bottom sheet and
  centred dialogs, restyled PIN keypad/welcome card, dark-mode and small-screen
  polish. `insights.js` trend chart and calendar heat cells follow the selected
  accent colour. Native window background colours matched (`#f4f5fa` light,
  `#070b15` dark). Version `1.4.3` (versionCode 10).
- Login-first flow re-verified unchanged in the real WebView: fresh state opens
  the welcome/login screen first; "Use without account" leads to PIN setup, then
  the full app; an existing vault opens the PIN lock screen. See
  `../finpilot-android/BUILD_REPORT.md`.

## v1.4.2 addendum (20 December 2026)

- **Facebook sign-in removed** from the web app and Android wrapper: welcome
  screen button, account modal button, `FACEBOOK_ICON_SVG`,
  `authFacebookEnabled`, `authStartFacebook`, `authFacebook` handler, `.btn.fb`
  styles, provider labels and the `startOAuth` bridge allowlist (now `google`
  only). Supabase's Facebook provider is disabled.
- **Server settings simplified (1.4.1)**: the "Use my own Supabase project"
  option and custom URL/key form were removed; only the built-in auth server
  status and Turn off/Turn on account sign-in remain. Legacy stored custom
  configs are ignored and deleted on load.
- **Optional account sign-in (1.3.0–1.4.2)**: Google OAuth 2.0 Authorization
  Code + PKCE via Chrome Custom Tabs and the `finpilot://auth-callback` deep
  link; email/password through Supabase Auth. No provider SDK,
  `google-services.json` or client secret in the app. The owner confirmed
  Google sign-in works on a real Android device after fixing the Supabase Site
  URL and Redirect URLs. AdMob and email sign-in runtime are still
  device-unverified.
- **Welcome/login screen** on first launch with Continue with Google, Continue
  with email and Use without account.
- Auth/welcome/account-modal test suites updated: Facebook helpers/UI/buttons
  are absent and `authStartOAuth("facebook", …)` is rejected as unsupported.

---

## v1.2.0 addendum (20 December 2026)

### A. Bugs found and fixed in v1.2.0

| # | Severity | Bug | Fix |
|---|----------|-----|-----|
| 22 | **Critical** | `toISOString().slice(0,10)` was used for "today". In UTC+5:30 (and any timezone ahead of UTC) that returns **yesterday** between 00:00–05:30 local, shifting the default transaction date, "spent today", the no-spend streak, the 30-day trend, the calendar "today" ring, upcoming-bill dates and auto-added recurring bills by one day. | New local `dateKey()` helper; every user-facing date now uses local calendar days (7 call sites fixed). Regression-tested. |
| 23 | High | Transactions could not be edited — only deleted and re-entered. | Transaction detail → **Edit** reuses the add sheet and updates the record in place (no duplicate row, title/save-button change to "Update Transaction"). |
| 24 | High | Duplicate transactions were possible; an early fix hard-blocked legitimate repeats (two identical coffees). | Exact-match duplicate (type/amount/category/date/note) now asks **"Add it again?"** — Cancel keeps one, Yes saves. Nothing is saved before confirmation. |
| 25 | High | Android backup restore was impossible: `onShowFileChooser` always opened the **image** picker, so the `.fpvault`/JSON file could not be selected. | Accept-types inspected: image inputs keep `GetContent("image/*")`, everything else opens `OpenDocument("*/*")`. |
| 26 | Medium | Recurring bills existed only as seed data — no UI to add, edit or delete them. | New **Recurring bills** card (More tab): add (name/amount/type/category/day 1–28), delete with confirm, auto-entry now dated on the **scheduled day**, not the day the app happened to open. |
| 27 | Medium | Budgets could be set but never removed. | Per-budget ✕ with confirm; removal never touches transactions. |
| 28 | Medium | Dynamic record ids were interpolated into inline `onclick` strings (`openTx('…')`). Sanitisation already regenerated ids, but this was the only remaining "id breaks out of a JS string" pattern. | All dynamic data moved to `data-*` attributes with event delegation (transactions, goals, budgets, recurring); ids are 16 random hex chars from `crypto.getRandomValues`. |
| 29 | Medium | `uid()` used `Math.random()` (predictable, ~41-bit space). | CSPRNG via `crypto.getRandomValues` with a non-crypto fallback. |
| 30 | Medium | Modals had no focus management: focus was lost on open/close, no focus trap, close buttons were unlabelled. | Focus moves into the dialog, is restored on close, Tab cycles inside; `askConfirm` focuses **Cancel** first (destructive default avoided). |
| 31 | Low | No skip link; search input unlabelled; filter chips had no pressed state. | Skip link → `#mainContent`, `aria-label` on search, `aria-pressed` kept in sync on type/category/range chips, `aria-live` totals. |
| 32 | Low | Transaction list rendered every row on every keystroke (up to 20,000 records). | Paginated: 100 rows + "Show more", filtered totals shown in a live summary. |
| 33 | Low | Goal target was not clamped; `NaN` savings could poison a goal. | Target capped at 1e9, `parseFloat` validated, contribution amounts validated. |
| 34 | Low | Month filtering impossible — full history only. | "All time / This month / Last month" range chips combined with type, category and search. |

### B. Play compliance

- `compileSdk`/`targetSdk` raised **35 → 36** (Android 16), AGP 8.6.1 → **8.10.1**, Gradle 8.11.1, `versionCode` 5 / `versionName` 1.2.0; CI installs `platforms;android-36` + `build-tools;36.0.0`.
- **AdMob**: production App ID `ca-app-pub-1699479194961692~1440222408` and production Banner unit `ca-app-pub-1699479194961692/6191829513` come only from `gradle.properties`; debug builds use Google's official test IDs; release **fails configuration** if the App ID is blank; no test ID exists anywhere in the release APK/AAB (verified on the artifact). See `../finpilot-android/ADMOB_VERIFICATION.md`.

### C. Test report (v1.2.0)

| Test | Result |
|------|--------|
| `fp-test.cjs` — crypto, PIN, backup, sanitisation | 0 fail |
| `fp-test-plain.cjs` — plain mode | 0 fail |
| `fp-dom.cjs` — full DOM flow, 4-digit PIN | 0 fail, 0 page errors |
| `fp-dom6.cjs` — full DOM flow, 6-digit PIN | 0 fail, 0 page errors |
| `fp-auth.cjs` — email auth e2e vs mock Supabase | 0 fail, 0 page errors |
| **`fp-v12.cjs` — new v1.2.0 regression suite (local dates, edit, duplicate confirm, month filter + summary, clear filters, budget delete, recurring add/dated auto-entry/delete, a11y wiring)** | **31/31 pass, 0 page errors** |
| Static checks — 132 unique ids (0 duplicates), 20 inline handlers all defined, `node --check`, 0 external refs in preview | clean |
| GitHub Actions `assembleRelease` + `bundleRelease` (targetSdk 36) | success — see `../finpilot-android/BUILD_REPORT.md` |
| Install & launch on a physical device | **not tested** (no device/emulator) |

### D. Honest score: **86 / 100** (was 82)

Gained: a critical timezone correctness fix, full transaction edit, real
duplicate handling, backup restore on Android, recurring/budget management,
targetSdk 36 compliance, production AdMob configuration with artifact-level
verification, and a sixth regression suite. Still missing (hence not 100): no
on-device QA (install, rotation, process death, screens), no measured baseline
profile, no Google Sign-In (needs OAuth client + backend change), no Play
Console upload, and the sideload key is public.

---

## 1. Detected bugs (all fixed unless marked)

| # | Severity | Bug | Fix |
|---|----------|-----|-----|
| 1 | Critical | APK opened a blank/error page: WebView loaded `/assets/index.html` while the synced files live in `assets/www/index.html`. | Load `https://appassets.androidplatform.net/assets/www/index.html`. |
| 2 | Critical | Release build failed: `validateSigningRelease` looked for `app/keystore/finpilot-testing.jks`, the file is at the module root. | `rootProject.file("keystore/finpilot-testing.jks")`. |
| 3 | Critical | Gradle configuration failed: `settings.gradle.kts` used `FAIL_ON_PROJECT_REPOS` while the root build declared repositories. | Removed project-level repositories; plugin repos stay in `buildscript`. |
| 4 | Critical | Kotlin compile error: unresolved `settings.geolocationEnabled`. | Use the real API `settings.setGeolocationEnabled(false)`. |
| 5 | High | `targetSdk` 34; Play requires 35+ in 2026, and API 35 enforces edge-to-edge. | compileSdk/targetSdk 35 + edge-to-edge inset handling. |
| 6 | High | Release build was not minified or resource-shrunk. | R8 + `shrinkResources` with keep rules for the JS bridge. |
| 7 | High | WebView never destroyed → activity leak, renderer memory retained. | Remove JS interface, stop loading, detach and destroy in `onDestroy`. |
| 8 | High | Renderer crash (low memory) killed the app. | `onRenderProcessGone` recovers once by recreating, then closes cleanly. |
| 9 | High | AdMob initialized with no consent flow (EEA/UK compliance gap). | Google UMP consent flow; ads only when `canRequestAds()`. |
| 10 | Medium | Banner reserved blank space before load and after failures. | Container `GONE` until `onAdLoaded`, hidden again on failure. |
| 11 | Medium | Ad lifecycle not tied to activity lifecycle. | `pause()`/`resume()` in `onPause`/`onResume`, `destroy()` on teardown. |
| 12 | Medium | White flash + no Android 12 splash screen. | SplashScreen API theme + `installSplashScreen()`. |
| 13 | Medium | WebView debugging was disabled only in release builds. | Disabled in every build (vault is reachable from JS). |
| 14 | Medium | AdMob IDs hardcoded in source/manifest. | Build-configurable via `gradle.properties` / `-P`; defaults remain Google test IDs. |
| 15 | Medium | Test keystore password hardcoded in Gradle. | Env-var override (`FINPILOT_KEYSTORE_PASSWORD`, `FINPILOT_KEY_PASSWORD`, `FINPILOT_KEY_ALIAS`). |
| 16 | Low | Web UI had no visible keyboard focus, no reduced-motion support, small tap targets, missing ARIA on dialogs/toasts. | `:focus-visible`, `prefers-reduced-motion`, 36–44 px targets, `role="dialog"`, `aria-live`, `aria-label`s, Escape closes dialogs. |
| 17 | Low | Header icons were 36 px (below the comfortable 40–48 px range). | 40 px with accessible labels. |
| 18 | Low | Some small-screen layouts (≤360 px) could squeeze the 3-column rows/keypad. | Added a compact breakpoint. |
| 19 | Medium | Status/navigation bar icons followed the **system** theme, not the in-app dark toggle → invisible icons in mismatched themes. | JS bridge `setDarkMode` mirrors the app theme into `WindowInsetsController`. |
| 20 | Medium | No way to revisit ad-consent choices (UMP/Play requirement). | `showPrivacyOptions` bridge + "Ad privacy options" card on the Privacy tab. |
| 21 | Low | Renderer-crash recovery could loop forever after `recreate()`. | Recovery flag saved in `onSaveInstanceState`; second crash closes cleanly. |

## 2. Security review

**Already solid (verified in source):**

- AES-256-GCM vault; PBKDF2-SHA256, 210,000 rounds, random 16-byte salt; key and
  PIN are never stored; GCM tag verifies the PIN.
- Encrypted backups with a separate 8+ character password; imports sanitized;
  account/session stripped from exports and backups.
- Auto-lock, lock-on-hide, 5-try cooldown with backoff, panic wipe.
- `allowBackup=false` + extraction rules exclude every domain; `FLAG_SECURE`.
- Strict CSP (`default-src 'none'`; only `connect-src` to the auth origin),
  served from `https://appassets.androidplatform.net` (secure context).
- No file/content access, no geolocation, mixed content blocked, external
  navigation blocked, single audited JS bridge (`saveFile`, sanitized name,
  8 MB cap, SAF write, no storage permission).
- No secret keys in the client: only the Supabase **publishable/anon** key is
  used, hardcoded in `AUTH_DEFAULTS` (custom servers were removed from the UI).

**Remaining risks / accepted limits:**

- The sideload/test keystore is committed for reproducible CI builds. It must
  **not** be used as the Play upload key; generate a private upload key before
  publishing.
- AdMob SDK merges the `AD_ID` permission. Declare advertising ID use in Play
  Console (see `DATA_SAFETY.md`).
- No certificate pinning for Supabase. Pinning adds breakage risk on key
  rotation; HTTPS + Android network security config are used instead.
- A 4-digit PIN is brute-forceable offline by design; 6-digit + high-iteration
  PBKDF2 is offered and documented.

## 3. Backend / database

- The only backend is **Supabase Auth** for the optional email account. No
  financial data is stored server-side, so there are no user tables and no RLS
  policies to audit for financial rows.
- Endpoints used: `signup`, `token?grant_type=password`,
  `token?grant_type=refresh_token`, `recover`, `user` (PUT password), `logout`.
- Access token is memory-only; refresh token lives inside the encrypted vault;
  sign-out and local lock clear it.
- Offline: app works fully; auth calls fail with a readable error.
- **Google Sign-In is not implemented** (requires a Google OAuth client, the
  Supabase Google provider, and Custom Tabs). Implementing it would change the
  backend configuration, which this audit was told not to replace.

## 4. Features verified (web app test suites)

Dashboard, income/expense CRUD, budgets, goals, debt/future-self tools,
recurring bills, calendar, charts, health score, personality/mood/impulse
insights, anomaly detection, round-up jar, CSV/JSON export, encrypted
backup/restore, PIN setup/change, 4- and 6-digit locks, plain mode, email auth
(sign in/up, wrong password, refresh, verify, recover, change password, sign
out, backup strips account, off/on).

All six suites pass with **0 failures and 0 page errors** (see §7 and the v1.2.0 test table in the addendum).

## 5. Missing / not implemented (and why)

| Item | Status | Reason |
|------|--------|--------|
| Google Sign-In | Implemented in 1.3.0+ (was not implemented in 1.2.0) | Needs Google Cloud OAuth client + Supabase provider config + Custom Tabs; now done via Supabase OAuth PKCE — see the v1.4.2 addendum. |
| Cloud sync | Intentionally absent | Privacy-first design: an account is identity only. Encrypted-blob backup could be added later without uploading the key. |
| Interstitial / rewarded ads | Not added | Banner-only keeps ads non-intrusive; interstitials need frequency policy and extra consent review. |
| "Remove ads" purchase | Not implemented | Needs Play Billing products and a console account. |
| Baseline profile (measured) | Not generated | `profileinstaller` is wired, but a real baseline profile requires a device/emulator macrobenchmark run, unavailable here. |
| Localisation | English only | Out of scope; strings are centralised enough to localise later. |
| Play Store upload | Not done | Requires the owner's Play Console, upload key and review. |

## 6. Performance work

- R8 minification + resource shrinking for release (smaller DEX/APK).
- Renderer priority set to important while the app is foreground.
- Splash screen removes the cold-start white flash; theme background matches the
  web app in light and dark mode.
- WebView fully destroyed on exit; no retained activity.
- Ad view pauses when backgrounded and is destroyed with the activity.
- Renderer-crash recovery instead of a process kill.

Not measured here: cold-start ms, frame timings, memory high-water mark (no
device/emulator in this environment). No performance numbers are invented.

## 7. Testing report

| Test | Result |
|------|--------|
| `fp-test.cjs` — crypto, PIN, backup, sanitisation | 0 fail |
| `fp-test-plain.cjs` — plain mode | 0 fail |
| `fp-dom.cjs` — full DOM flow, 4-digit PIN | 0 fail, 0 page errors |
| `fp-dom6.cjs` — full DOM flow, 6-digit PIN | 0 fail, 0 page errors |
| `fp-auth.cjs` — email auth e2e vs mock Supabase | 0 fail, 0 page errors |
| Static checks — duplicate IDs, missing handlers, `node --check` | clean |
| GitHub Actions `assembleRelease` + `bundleRelease` | success (see release) |
| APK badging / signature / targetSdk verification | verified with `aapt2` / `apksigner` |
| Install & launch on a physical device | **not tested** (no device/emulator) |
| Rotation, process death, background/foreground | **not tested on device** |

## 8. Score

**86 / 100 for v1.2.0** (v1.1.0 scored 82 — see the addendum for what moved).
The app is a genuinely hardened local-first finance manager with a
reproducible signed release build, consent handling, correct local dates and
accessible UI. Points are held back for what cannot be verified or shipped
from this environment: no on-device QA (install, rotation, process death,
small/large screens), no measured baseline profile, no Google Sign-In, no Play
Console upload, and the test keystore being public (fine for sideloading, not
for Play).

> No app can be called "100% secure". The realistic goal is layered defence plus
> honest limits — that is what this build documents.

## 9. Reproduce

```bash
# web checks
cd finpilot-app
for f in js/*.js; do node --check "$f"; done
node build-preview.cjs

# android
cd ../finpilot-android
FINPILOT_AUTH_ORIGIN="https://*.supabase.co" node sync-web.cjs
gradle :app:assembleRelease :app:bundleRelease
```

CI does the same on every push to `main` (`.github/workflows/build-apk.yml`).
