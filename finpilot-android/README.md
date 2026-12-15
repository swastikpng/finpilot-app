# FinPilot Android wrapper

Native shell around the FinPilot web app. It exists for three reasons:

1. **A real app on Play** (in-app purchase / ads / installability).
2. **Hardening the web app cannot do by itself** — `FLAG_SECURE`, no backups,
   file access off, a strict CSP on a secure origin.
3. **File export that actually works** — encrypted backups and CSV are handed to
   Android's save dialog through a single JS bridge method.

## Build

Requirements: Android Studio (or JDK 17 + Android SDK 34 + Gradle 8.2).

> This project was written on a phone that has **no Android SDK and no Gradle**,
> so it has not been compiled yet. Open it in Android Studio, let it sync, and
> fix anything the IDE flags before shipping.

```bash
# 1. copy the current web app + CSP into assets
#    account build (email login allowed):
FINPILOT_AUTH_ORIGIN="https://*.supabase.co" node sync-web.cjs
#    or the strictly offline build:
# node sync-web.cjs

# 2. build
./gradlew assembleDebug        # or: Build > Build APK in Android Studio
```

There is no `gradlew` wrapper checked in; Android Studio will offer to create
one on first sync. CLI users can run `gradle wrapper --gradle-version 8.2`.

## Email login

FinPilot offers an optional email account through Supabase Auth (see
`../finpilot-app/README.md`). The checked-in assets allow
`connect-src https://*.supabase.co` so the account card works out of the box.
The auth exchange sends only email/password; financial data never leaves the
WebView. The refresh token is stored inside the encrypted vault.

For a strict no-network build, run `node sync-web.cjs` without
`FINPILOT_AUTH_ORIGIN`; the CSP blocks the auth call and users stay local-only.

## Before publishing

- [ ] Replace the sample AdMob app ID in `AndroidManifest.xml` and the banner
      unit ID in `MainActivity.kt`.
- [ ] Add the UMP consent flow (`com.google.android.ump:user-messaging-platform`)
      if you target the EEA/UK. Default is non-personalized ads (`npa=1`).
- [ ] Bump `compileSdk`/`targetSdk` to the Play requirement (35+ in 2026).
- [ ] Add a real adaptive launcher icon and a feature graphic.
- [ ] Host a privacy policy URL (see `PRIVACY.md`).
- [ ] Test on a real device: setup PIN, add a transaction, export a backup,
      restore it, lock/unlock, background the app, rotate, kill and relaunch.
- [ ] Decide about `INTERNET`: a "private" build without ads needs no network
      permission at all, which is the strongest data-safety claim you can make.
      An ads build must declare the SDK's data collection in Play Console.

## Security checklist (already in code)

- `allowBackup=false`, `fullBackupContent=false`, extraction rules exclude all
  domains.
- `FLAG_SECURE` — screenshots, screen recording and the recents thumbnail are
  blocked.
- Served from `https://appassets.androidplatform.net` via `WebViewAssetLoader`,
  so `crypto.subtle` and a strict CSP work; never `file://`.
- `allowFileAccess=false`, `allowContentAccess=false`, geolocation off, mixed
  content never allowed, multiple windows off, WebView debugging off in release.
- Navigation away from the local app is blocked.
- One JS bridge method (`saveFile`), name sanitised, payload capped at 8 MB,
  written through the Storage Access Framework (no storage permission).
- Receipt photos are picked via `GetContent` (`image/*`), then resized and
  re-encoded by the web app, so EXIF/GPS never reaches the vault.

## Files

```
app/src/main/assets/www/           synced web app (do not edit by hand)
app/src/main/java/.../MainActivity.kt   WebView + ads + bridge
sync-web.cjs                       re-sync assets and inject CSP
```

Re-run `node sync-web.cjs` after every change in `../finpilot-app`.
