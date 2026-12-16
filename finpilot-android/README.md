# FinPilot Android wrapper

Native shell around the FinPilot web app. It exists for three reasons:

1. **A real app on Play** (ads / installability / future in-app purchase).
2. **Hardening the web app cannot do by itself** — `FLAG_SECURE`, no backups,
   file access off, a strict CSP on a secure origin.
3. **File export that actually works** — encrypted backups and CSV are handed to
   Android's save dialog through a single JS bridge method.

Current release: **1.1.0** (versionCode 4), `compileSdk`/`targetSdk` **35**,
minSdk 24.

## Build

Requirements: JDK 17 + Android SDK 35 + Gradle 8.7 (Android Studio Ladybug or
newer works too).

```bash
# 1. copy the current web app + CSP into assets
#    account build (email login allowed):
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

Open `gradle.properties` and replace the defaults (Google test IDs):

```properties
admobAppId=ca-app-pub-XXXXXXXX~YYYYYYYY
admobBannerId=ca-app-pub-XXXXXXXX/ZZZZZZZZ
```

The manifest placeholder and `BuildConfig.ADMOB_BANNER_ID` pick these up. The
app uses a Google UMP consent form, requests ads only when
`ConsentInformation.canRequestAds()` is true, and always requests
**non-personalized** ads (`npa=1`). Replace the test IDs before shipping, or no
real revenue is generated.

## Email login

FinPilot offers an optional email account through Supabase Auth (see
`../finpilot-app/README.md`). The checked-in assets allow
`connect-src https://*.supabase.co` so the account card works out of the box.
The auth exchange sends only email/password; financial data never leaves the
WebView. The refresh token is stored inside the encrypted vault.

For a strict no-network build, run `node sync-web.cjs` without
`FINPILOT_AUTH_ORIGIN`; the CSP blocks the auth call and users stay local-only.

## Before publishing

- [ ] Create a private upload keystore (do not ship the public test key).
- [ ] Replace the test AdMob IDs (see above).
- [x] `compileSdk`/`targetSdk` 35 (Play requirement).
- [x] Release minification + resource shrinking.
- [x] Google UMP consent flow, non-personalized default.
- [x] `debuggable=false` for release builds.
- [ ] Add a 512×512 store icon and a feature graphic.
- [ ] Host a privacy policy URL (see `PRIVACY.md`).
- [ ] Complete Data safety / Ads / Content rating forms (`DATA_SAFETY.md`).
- [ ] Test on a real device: setup PIN, add a transaction, export a backup,
      restore it, lock/unlock, background the app, rotate, kill and relaunch.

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
- Navigation away from the local app is blocked.
- One JS bridge method (`saveFile`), name sanitised, payload capped at 8 MB,
  written through the Storage Access Framework (no storage permission).
- Receipt photos are picked via `GetContent` (`image/*`), then resized and
  re-encoded by the web app, so EXIF/GPS never reaches the vault.
- WebView is destroyed on exit; renderer crashes recover instead of killing the
  process.
- Android 15 edge-to-edge insets handled (status bar, nav bar, cutout, IME).

## Files

```
app/src/main/assets/www/                 synced web app (do not edit by hand)
app/src/main/java/.../MainActivity.kt    WebView + ads + consent + bridge
app/src/main/res/values{,-night}/        theme, splash, colours
keystore/finpilot-testing.jks            public sideload key (not for Play)
sync-web.cjs                             re-sync assets and inject CSP
DATA_SAFETY.md / STORE_LISTING.md        Play Console answers and listing kit
```

Re-run `node sync-web.cjs` after every change in `../finpilot-app`.
