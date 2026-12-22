# FinPilot Android wrapper

Native shell around the FinPilot web app. It exists for three reasons:

1. **A real app on Play** (ads / installability / future in-app purchase).
2. **Hardening the web app cannot do by itself** — `FLAG_SECURE`, no backups,
   file access off, a strict CSP on a secure origin.
3. **File export that actually works** — encrypted backups and CSV are handed to
   Android's save dialog through a single JS bridge method.

Current release: **1.5.0** (versionCode 15), `compileSdk`/`targetSdk` **36**,
minSdk 24. What's new in 1.5.0: real mobile layout/UX pass and demo removal —
dynamic viewport + keyboard-aware sheets, safe-area/status-bar handling,
no-overflow grids (2×2 wallets, wrapping goal actions), 44 px/40 px touch
targets, tightened ≤360 px spacing without changing the FinPilot palette or
dark theme, capped chart DPR, reduced-motion support and native edge-to-edge
backdrop synced to the in-app Light/Dark choice. All demo code and sample data
(`lockDemo`, `useDemoPin`, `seed`) are gone; new vaults start empty with guided
empty states while existing vaults still load untouched. 1.4.7 fine-tuned
header/nav spacing; 1.4.6 moved to the
standard mobile layout: compact top app bar (hamburger, logo, single-line
title, round ghost lock/theme buttons) and a full-width bottom navigation bar
docked flush to the bottom edge (64 px + safe area, top divider, raised
centre + button, sliding active pill, content clearance above the bar) instead of
the earlier floating rounded bar. Google sign-in also survives WebView
recreation since 1.4.6: a short-lived (10 min) app-private copy of the PKCE
verifier is stored on Android, validated against the `finpilot://auth-callback`
redirect and deleted on every callback, so a returning deep link still
completes after Android restarts the WebView. 1.4.5
trimmed layout spacing; 1.4.4 added the bottom navigation bar (Home,
Transactions, centre **+** add button, Insights, More) with icons, labels and
a sliding active pill; the slide-out menu (hamburger at top-left) with all
eight sections — Home, Transactions, Budgets, Goals, Tools, Insights,
Privacy, More — and a Light / Dark theme switch synced with the header button
and the More page setting; Explore shortcuts on the More page; page changes
scroll to the top and charts no longer stretch when the theme is toggled.
1.4.3 was a premium UI redesign (new light/dark palette and design tokens,
accent-adaptive highlights/charts, glass header, gradient hero cards, bottom
sheet, centred dialogs, restyled PIN keypad and welcome card; native window
background colours matched). No feature or flow changed — fresh installs
still open the welcome/login screen first (Google, email, or "Use without
account" → PIN setup), and an existing vault opens the
PIN lock screen. 1.4.2 removed Facebook sign-in completely — sign-in is Google
or email only. 1.4.1 removed the "Use my own Supabase project" option from
Server settings — the built-in auth server is fixed, and Server settings only
turns account sign-in off/on. 1.4.0 added the welcome/login screen with
**Continue with Google**, **Continue with email** (sign in or create account)
alongside "Use without account"; the same options appear in More → Account →
Sign in. Google runs Supabase OAuth PKCE via Chrome Custom Tabs +
`finpilot://auth-callback` deep link; no provider SDK or client secret is in
the app.

## Build

Requirements: JDK 17 + Android SDK 36 + Gradle 8.11.1 (CI uses these).

```bash
# 1. copy the current web app + CSP into assets
#    account build (Google + email sign-in allowed):
FINPILOT_AUTH_ORIGIN="https://*.supabase.co" node sync-web.cjs
#    or the strictly offline build:
# node sync-web.cjs

# 2. build a signed release APK + AAB
gradle :app:assembleRelease :app:bundleRelease
# outputs:
#   app/build/outputs/apk/release/app-release.apk
#   app/build/outputs/bundle/release/app-release.aab
```

There is no `gradlew` wrapper checked in; Android Studio creates one on first
sync, or run `gradle wrapper --gradle-version 8.7`.

CI (`.github/workflows/build-apk.yml`) runs the same steps on every push and
uploads both artifacts.

## Signing

`app/build.gradle.kts` signs with `keystore/finpilot-testing.jks` (a **public
sideload key**, password `finpilot123`). Override it for real releases:

```bash
export FINPILOT_KEYSTORE_PASSWORD=...
export FINPILOT_KEY_PASSWORD=...
export FINPILOT_KEY_ALIAS=...
```

Never publish with the public test key; create a private upload key for Play.

## Ads (AdMob)

Test and production configurations are separate:

- **debug** builds always use Google's official test App ID + test unit IDs
  (hardcoded in `app/build.gradle.kts`) — safe for development, no live ads.
- **release** builds use the production App ID and only the ad unit IDs set in
  `gradle.properties`:

```properties
admobAppId=ca-app-pub-1699479194961692~1440222408   # production App ID
admobBannerId=                                      # blank = disabled
admobInterstitialId=                                # blank = disabled
admobRewardedId=                                    # blank = disabled
admobNativeId=                                      # blank = disabled
```

Create real ad units in AdMob → Apps → FinPilot → Ad units and paste the
`ca-app-pub-.../...` IDs. A format is enabled only when its ID is non-blank; no
placeholder or test ID is ever requested in release. Supported formats: Banner
(attached below the WebView), Interstitial, Rewarded and Native
(`AdManager.kt`, loaders only — nothing is shown automatically, and never over
financial forms/transaction actions). The app uses a Google UMP consent form,
requests ads only when `ConsentInformation.canRequestAds()` is true, and always
requests **non-personalized** ads (`npa=1`).

See `ADMOB_VERIFICATION.md` for the integration checklist and `BUILD_REPORT.md`
for the latest build results.

## Google + email sign-in

FinPilot offers an optional Google or email account through Supabase Auth (see
`../finpilot-app/README.md`). The checked-in assets allow
`connect-src https://*.supabase.co` so sign-in works out of the box. Only the
sign-in exchange reaches the auth server; financial data never leaves the
WebView. The refresh token is stored inside the encrypted vault. Facebook
sign-in was removed in 1.4.2.

How the Android wrapper handles OAuth sign-in:

- First launch (no vault yet) shows the welcome/login screen: **Continue with
  Google**, **Continue with email**, or **Use without account** → PIN setup. A
  signed-in account is held in memory and sealed into the vault when the PIN is
  created.
- The Google button (welcome screen and More → Account) calls the
  `FinPilotBridge.startOAuth(provider, url, redirectUri)` JS bridge.
  `MainActivity` opens Supabase's authorize URL in a **Chrome Custom Tab** —
  Google blocks OAuth inside embedded WebViews, and the WebView still never
  navigates away from `appassets.androidplatform.net`.
- The web app generates an OAuth 2.0 PKCE verifier + S256 challenge; the
  verifier stays in memory. Supabase returns to
  `finpilot://auth-callback?code=…`, matched by an intent filter on
  `MainActivity` (`launchMode="singleTask"`). `onNewIntent` forwards only that
  exact scheme + host to `window.finpilotAuthCallback(url)`, which exchanges
  the code via `POST /auth/v1/token?grant_type=pkce`.
- No Google SDK, `google-services.json` or client secret is needed in the app.
- Current shared-project status (2026-12-20): **Google is enabled**, the Site
  URL is `https://jqouhdxnnnlcbhjictcg.supabase.co`, `finpilot://auth-callback`
  is in **Authentication → URL Configuration → Redirect URLs**, and the owner
  confirmed **Google sign-in works on a real Android device**. **Email is
  enabled** with Confirm email on, so new sign-ups need inbox confirmation
  before first sign-in. All sign-in also requires the Supabase provider to be
  enabled; a disabled provider shows a clear in-app message instead of a broken
  page. Local-only mode works regardless.

For a strict no-network build, run `node sync-web.cjs` without
`FINPILOT_AUTH_ORIGIN`; the CSP blocks the auth calls and users stay local-only.

## Before publishing

- [ ] Create a private upload keystore (do not ship the public test key).
- [x] Production App ID + Banner unit ID set in `gradle.properties`; other
      formats stay disabled until real unit IDs are added (a new unit can take
      up to an hour to serve).
- [x] Enable Google in Supabase, fix the Site URL, add
      `finpilot://auth-callback` to Redirect URLs (owner confirmed Google
      sign-in works on a real device, 2026-12-20; see `GOOGLE_AUTH_SETUP.md`).
- [ ] Check the Google OAuth consent screen: publish it (or add Test users once
      the app leaves Testing) so accounts other than test users are not denied.
- [ ] Decide on email confirmation: turn Confirm email off for instant sign-up
      or add custom SMTP (the shared project currently requires confirmation).
- [x] `compileSdk`/`targetSdk` 35 (Play requirement).
- [x] Release minification + resource shrinking.
- [x] Google UMP consent flow, non-personalized default.
- [x] `debuggable=false` for release builds.
- [ ] Add a 512×512 store icon and a feature graphic.
- [ ] Host a privacy policy URL (see `PRIVACY.md`).
- [ ] Complete Data safety / Ads / Content rating forms (`DATA_SAFETY.md`).
- [ ] Test on a real device: welcome screen → Continue with Google / email →
      browser → back to app; create account via email (confirmation
      note); "Use without account" → PIN setup; add a transaction; export a
      backup and restore it; lock/unlock; background the app; rotate; kill and
      relaunch; sign out/in with email.

## Security checklist (already in code)

- `allowBackup=false`, `fullBackupContent=false`, extraction rules exclude all
  domains.
- `FLAG_SECURE` — screenshots, screen recording and the recents thumbnail are
  blocked.
- Served from `https://appassets.androidplatform.net` via `WebViewAssetLoader`,
  so `crypto.subtle` and a strict CSP work; never `file://`.
- `allowFileAccess=false`, `allowContentAccess=false`, geolocation off, mixed
  content never allowed, multiple windows off, WebView debugging off in **all**
  builds.
- Navigation away from the local app is blocked; the only external screen is a
  Chrome Custom Tab opened for Google OAuth, and its
  `finpilot://auth-callback` return is validated (exact scheme + host) before
  reaching the web app.
- Narrow JS bridge (`FinPilotBridge`): `saveFile` (name sanitised, payload
  capped at 8 MB, written through the Storage Access Framework, no storage
  permission), `setDarkMode`, `showPrivacyOptions`, and `startOAuth` (provider
  allowlist `google` only, `https` authorize URL on
  `/auth/v1/authorize` with matching `provider` param, fixed redirect URI;
  `startGoogleAuth` is kept for older cached assets).
- Receipt photos are picked via `GetContent` (`image/*`), then resized and
  re-encoded by the web app, so EXIF/GPS never reaches the vault.
- WebView is destroyed on exit; renderer crashes recover instead of killing the
  process.
- Android 15 edge-to-edge insets handled (status bar, nav bar, cutout, IME).

## Files

```
app/src/main/assets/www/                 synced web app (do not edit by hand)
app/src/main/java/.../MainActivity.kt    WebView + ads + consent + bridge + OAuth deep link
app/src/main/res/values{,-night}/        theme, splash, colours
keystore/finpilot-testing.jks            public sideload key (not for Play)
sync-web.cjs                             re-sync assets and inject CSP
DATA_SAFETY.md / STORE_LISTING.md        Play Console answers and listing kit
```

Re-run `node sync-web.cjs` after every change in `../finpilot-app`.
