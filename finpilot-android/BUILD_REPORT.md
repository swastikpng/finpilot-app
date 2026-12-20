# Build Report — FinPilot 1.2.0 (AdMob production integration + production Banner unit)

- Date: 2026-12-20
- Source commit: `b6a5ac1a5c9ea5db29d2bf22b6a06396e3157721` (`Set production Banner ad unit ID ca-app-pub-1699479194961692/6191829513 for release builds`)
- CI run: [50645944948](https://github.com/swastikpng/finpilot-app/actions/runs/50645944948) — **success** (attempt 2; createdAt 2026-12-20T15:47:05Z → completed 15:55:09Z, build job 15:51:27Z → 15:55:08Z ≈ 3m 41s)
  - Attempt 1 failed in Gradle dependency resolution with `429 Too Many Requests` from Maven Central (`repo.maven.apache.org`) — an infrastructure/rate-limit failure, not a code failure. Attempt 2 succeeded with the same commit.
- App identity: `com.finpilot.app`, versionName `1.2.0`, versionCode `5`, compileSdk/targetSdk `36`, minSdk `24`
- Signing: existing sideload keystore `keystore/finpilot-testing.jks` (public test key — replace with a private upload key before Play publishing)

## CI environment

GitHub Actions `ubuntu-latest` · Temurin JDK 17 · Node 20 · Android SDK platform 36 + build-tools 36.0.0 · Gradle 8.11.1 · Android Gradle Plugin 8.10.1 · Kotlin 1.9.24.
Web assets synced with `FINPILOT_AUTH_ORIGIN=https://*.supabase.co` (account build, unchanged).

## Artifacts

| Artifact | Size (bytes) | Local copy (in `~/projects/finpilot-app/`) | SHA-256 |
|---|---|---|---|
| Release APK | 3,493,288 | `FinPilot-1.2.0-release.apk` | `1b4e7b32065a1dc94c958a762ce8df3931d0fecca0572227138595ff70af6a4d` |
| Release AAB | 5,640,900 | `FinPilot-1.2.0-release.aab` | `5d834ab2a7063865e0f7f9172634baf380630f6095abdae8193e7c1084c29195` |
| Debug APK (Google test ads) | 9,812,778 | `FinPilot-1.2.0-debug-testads.apk` | `19547bb33450fc2f36c580613b34a981bdc6893be7ef2e1ba9b80c8ed398d5af` |

Previous 1.1.0 artifacts were left untouched. (The debug APK is byte-identical to the previous debug build — same size and SHA-256 — because its config did not change.)

## Checks performed on the downloaded artifacts

- ZIP integrity (`testzip`) on all three: OK, no corrupt entries.
- Release APK manifest: package `com.finpilot.app`, versionName `1.2.0`, versionCode `5`; `com.google.android.gms.ads.APPLICATION_ID` = `ca-app-pub-1699479194961692~1440222408`; Google test App ID `ca-app-pub-3940256099942544~3347511713` absent.
- Release APK `classes.dex`: contains `ca-app-pub-1699479194961692/6191829513` (production Banner unit from `gradle.properties`, inlined into `AdConfig` by the release build); only other `ca-app-pub-*` string is the Ads SDK's internal placeholder `ca-app-pub-0000000000000000~0000000000`. No test unit ID (`ca-app-pub-3940256099942544/...`) anywhere in the APK.
- Release AAB manifest (`base/manifest/AndroidManifest.xml`): production App ID present, test App ID absent. `base/dex/classes.dex` contains the production Banner unit ID `ca-app-pub-1699479194961692/6191829513`; no test unit IDs.
- Debug APK manifest: Google test App ID present, production App ID absent; production Banner unit ID absent; the four official test unit IDs are present in `classes3.dex`.
- Permission set of the release APK is identical to the 1.1.0 release APK (no permissions added; the set is what the existing manifest + Ads SDK/UMP merge produce).
- Source: one `play-services-ads:23.2.0` dependency, one `user-messaging-platform:3.0.0` dependency, one `MobileAds.initialize` call site guarded by `adsInitialised`.
- Release build guard: configuration fails if `admobAppId` is blank, so a release cannot fall back to the test App ID.

## Not done / limitations

- No runtime device test was possible in this environment: SDK initialisation success, UMP consent form, banner load/fill, and optional format loaders are **not device-verified**. The debug APK (`FinPilot-1.2.0-debug-testads.apk`) is provided for that test with Google's official test ads.
- Release build now has the production App ID **and** the production Banner unit ID `ca-app-pub-1699479194961692/6191829513`, so the banner will request real (non-personalised) ads when the app is run on a device. Interstitial / Rewarded / Native unit IDs remain blank, so those formats stay disabled (no requests).
- Newly created AdMob ad units can take up to an hour before ads start serving; device test still required to confirm the banner actually loads.
- The local machine was not used for the build (local SDK only has android-34 and Gradle 8.2); the build ran on GitHub Actions as before.

See `ADMOB_VERIFICATION.md` for the full AdMob integration verification checklist.
