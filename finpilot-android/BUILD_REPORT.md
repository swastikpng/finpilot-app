# Build Report — FinPilot 1.2.0 (AdMob production integration)

- Date: 2026-12-20
- Source commit: `f5a15834b3824d8973890a9f5d297e947c013126` (`AdMob production integration: production App ID for release, separate test vs production ad config, optional format loaders, error-safe init/consent, debug+release CI builds`)
- CI run: [50629899226](https://github.com/swastikpng/finpilot-app/actions/runs/50629899226) — **success** (2026-12-20T13:15:00Z → 13:18:19Z, ~3m 13s)
- App identity: `com.finpilot.app`, versionName `1.2.0`, versionCode `5`, compileSdk/targetSdk `36`, minSdk `24`
- Signing: existing sideload keystore `keystore/finpilot-testing.jks` (public test key — replace with a private upload key before Play publishing)

## CI environment

GitHub Actions `ubuntu-latest` · Temurin JDK 17 · Node 20 · Android SDK platform 36 + build-tools 36.0.0 · Gradle 8.11.1 · Android Gradle Plugin 8.10.1 · Kotlin 1.9.24.
Web assets synced with `FINPILOT_AUTH_ORIGIN=https://*.supabase.co` (account build, unchanged).

## Artifacts

| Artifact | Size (bytes) | Local copy (in `~/projects/finpilot-app/`) | SHA-256 |
|---|---|---|---|
| Release APK | 3,493,312 | `FinPilot-1.2.0-release.apk` | `0c580a6fa28f53eec54c85a372776834d610ed928d37e610ba90a3d65b836600` |
| Release AAB | 5,640,911 | `FinPilot-1.2.0-release.aab` | `e887363825d45626ff7d71d214f8b2f052699eb9a3c79633b1f4f8f62fa153f6` |
| Debug APK (Google test ads) | 9,812,778 | `FinPilot-1.2.0-debug-testads.apk` | `19547bb33450fc2f36c580613b34a981bdc6893be7ef2e1ba9b80c8ed398d5af` |

Previous 1.1.0 artifacts were left untouched.

## Checks performed on the downloaded artifacts

- ZIP integrity (`testzip`) on all three: OK, no corrupt entries.
- Release APK manifest: package `com.finpilot.app`, versionName `1.2.0`, versionCode `5`; `com.google.android.gms.ads.APPLICATION_ID` = `ca-app-pub-1699479194961692~1440222408`; Google test App ID `ca-app-pub-3940256099942544~3347511713` absent.
- Release AAB manifest (`base/manifest/AndroidManifest.xml`): production App ID present, test App ID absent.
- Debug APK manifest: Google test App ID present, production App ID absent; the four official test unit IDs are present in `classes3.dex`.
- Release APK: no test App ID and no test ad unit ID anywhere (manifest / dex / resources); `classes.dex` only contains the Ads SDK's internal placeholder `ca-app-pub-0000000000000000~0000000000`.
- Permission set of the release APK is identical to the 1.1.0 release APK (no permissions added; the set is what the existing manifest + Ads SDK/UMP merge produce).
- Source: one `play-services-ads:23.2.0` dependency, one `user-messaging-platform:3.0.0` dependency, one `MobileAds.initialize` call site guarded by `adsInitialised`.
- Release build guard: configuration fails if `admobAppId` is blank, so a release cannot fall back to the test App ID.

## Not done / limitations

- No runtime device test was possible in this environment: SDK initialisation success, UMP consent form, banner load/fill, and optional format loaders are **not device-verified**. The debug APK (`FinPilot-1.2.0-debug-testads.apk`) is provided for that test with Google's official test ads.
- Release currently has the production App ID but **no production ad unit IDs** configured (none were provided), so the release build requests no ads until real Banner/Interstitial/Rewarded/Native unit IDs are added to `finpilot-android/gradle.properties`.
- The local machine was not used for the build (local SDK only has android-34 and Gradle 8.2); the build ran on GitHub Actions as before.

See `ADMOB_VERIFICATION.md` for the full AdMob integration verification checklist.
