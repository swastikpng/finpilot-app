# Build Report — FinPilot 1.2.0 (AdMob production integration + production Banner unit ID)

- Date: 2026-12-20
- Source commit (binaries): `b6a5ac1a5c9ea5db29d2bf22b6a06396e3157721` (`Set production Banner ad unit ID ca-app-pub-1699479194961692/6191829513 for release builds`)
- Previous code commit: `f5a15834b3824d8973890a9f5d297e947c013126` (AdMob production integration)
- Latest main docs commit: `044cd6e7c7bfbeb472c9b5b6c0907ecb58395f9c` (docs only, `[skip ci]`, no binary impact)
- CI run: [50645944948](https://github.com/swastikpng/finpilot-app/actions/runs/50645944948) — **success on attempt 2** (created 2026-12-20T15:47:05Z, completed 15:55:09Z; build job 15:51:27Z → 15:55:08Z)
  - Attempt 1 failed before compilation: Maven Central returned `429 Too Many Requests` while downloading dependencies (`com.google.dagger:dagger:2.28.3`, `org.bitbucket.b_c:jose4j:0.9.5`, …). Infrastructure/rate-limit issue, not a code problem — same workflow/workflow code as the successful run `50629899226`. Re-run (attempt 2) succeeded with no changes.
- App identity: `com.finpilot.app`, versionName `1.2.0`, versionCode `5`, compileSdk/targetSdk `36`, minSdk `24`
- Signing: existing sideload keystore `keystore/finpilot-testing.jks` (public test key — replace with a private upload key before Play publishing)

## CI environment

GitHub Actions `ubuntu-latest` · Temurin JDK 17 · Node 20 · Android SDK platform 36 + build-tools 36.0.0 · Gradle 8.11.1 · Android Gradle Plugin 8.10.1 · Kotlin 1.9.24.
Web assets synced with `FINPILOT_AUTH_ORIGIN=https://*.supabase.co` (account build, unchanged).

## Artifacts (run 50645944948)

| Artifact | Size (bytes) | Local copy (in `~/projects/finpilot-app/`) | SHA-256 |
|---|---|---|---|
| Release APK (production App ID + production Banner unit ID) | 3,493,288 | `FinPilot-1.2.0-release.apk` | `1b4e7b32065a1dc94c958a762ce8df3931d0fecca0572227138595ff70af6a4d` |
| Release AAB (production App ID + production Banner unit ID) | 5,640,900 | `FinPilot-1.2.0-release.aab` | `5d834ab2a7063865e0f7f9172634baf380630f6095abdae8193e7c1084c29195` |
| Debug APK (Google test ads) | 9,812,778 | `FinPilot-1.2.0-debug-testads.apk` | `19547bb33450fc2f36c580613b34a981bdc6893be7ef2e1ba9b80c8ed398d5af` |

The debug APK is byte-identical to the one from the previous run (`f5a1583`); the previous 1.1.0 artifacts and the run `50629899226` APK/AAB copies were replaced by these newer builds. Local copies overwritten in place with the new files.

## Checks performed on the downloaded artifacts

- ZIP integrity (`testzip`) on all three: OK, no corrupt entries.
- Release APK manifest: package `com.finpilot.app`, versionName `1.2.0`, versionCode `5`; `com.google.android.gms.ads.APPLICATION_ID` = `ca-app-pub-1699479194961692~1440222408`; Google test App ID `ca-app-pub-3940256099942544~3347511713` absent.
- Release APK `classes.dex` contains the production Banner unit ID `ca-app-pub-1699479194961692/6191829513` (compiled into `BuildConfig`/`AdConfig`); no test ad unit ID (`ca-app-pub-3940256099942544/...`) anywhere; the only other `ca-app-pub-` string is the Ads SDK's internal placeholder `ca-app-pub-0000000000000000~0000000000`.
- Release AAB manifest (`base/manifest/AndroidManifest.xml`): production App ID present, test App ID absent; `base/dex/classes.dex` contains the production Banner unit ID, no test IDs.
- Debug APK manifest: Google test App ID present, production App ID absent; the four official test unit IDs are present in `classes3.dex`; production Banner unit ID absent.
- Permission set of the release APK is identical to the 1.1.0 release APK (no permissions added or removed).

## Not done / limitations

- No runtime device test was possible in this environment: SDK initialisation success, UMP consent form, banner load/fill, and optional format loaders are **not device-verified**. The debug APK (`FinPilot-1.2.0-debug-testads.apk`) is provided for a test with Google's official test ads.
- Release now has the production App ID **and** one production Banner ad unit ID (`admobBannerId`), so the release banner path is enabled. Interstitial, Rewarded and Native production unit IDs are still blank/disabled (no requests for those formats). No unit ID was invented; the Banner ID came from the user's AdMob console screenshot and assumes the created unit is of type **Banner**.
- AdMob console notes new ad units can take up to an hour to start serving ads; first requests/impressions must be confirmed there and on a real device.
- The local machine was not used for the build (local SDK only has android-34 and Gradle 8.2); the build ran on GitHub Actions as before.

See `ADMOB_VERIFICATION.md` for the full AdMob integration verification checklist.
