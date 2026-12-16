# FinPilot — Audit & Upgrade Report (v1.0.0 → v1.1.0)

_Audit date: 16 December 2026 · Package: `com.finpilot.app` · Scope: web app + Android wrapper._

This report lists what was inspected, what was broken, what was changed, what
still cannot be done in this environment, and an honest score. No feature was
removed and the backend (Supabase Auth for optional email login) was not
replaced.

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
  used, and `service_role` keys are rejected by the config validator.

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
out, backup strips account, off/on, custom server, `service_role` refusal).

All five suites pass with **0 failures and 0 page errors** (see §7).

## 5. Missing / not implemented (and why)

| Item | Status | Reason |
|------|--------|--------|
| Google Sign-In | Not implemented | Needs Google Cloud OAuth client + Supabase provider config + Custom Tabs; changes backend settings. |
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

**82 / 100.** The app is a genuinely hardened local-first finance manager with a
reproducible signed release build, consent handling and accessible UI. Points
are held back for what cannot be verified or shipped from this environment: no
on-device QA (install, rotation, process death, small/large screens), no measured
baseline profile, no Google Sign-In, no Play Console upload, and the test
keystore being public (fine for sideloading, not for Play).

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
