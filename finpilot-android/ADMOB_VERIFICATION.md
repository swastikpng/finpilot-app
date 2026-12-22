# AdMob Integration Verification Report — FinPilot 1.2.0

> Re-verified on the 1.5.0 binaries (CI run 50989515060 attempt 2, source `a2435ec`): production/test AdMob ID separation and production App ID + Banner unit ID checks still pass. Earlier 1.4.7 (CI run 50812714695), 1.4.6 (50803707040) and 1.4.5 (50779996705) binaries passed the same checks. See `BUILD_REPORT.md` for the 1.5.0 artifact checks.

- Date: 2026-12-20
- App: `com.finpilot.app` · versionName `1.2.0` · versionCode `5`
- Source commit (binaries): `b6a5ac1a5c9ea5db29d2bf22b6a06396e3157721` (Banner unit ID set) on top of `f5a15834b3824d8973890a9f5d297e947c013126` (AdMob integration)
- CI run: [50645944948](https://github.com/swastikpng/finpilot-app/actions/runs/50645944948) — success (attempt 2; attempt 1 hit Maven Central 429 rate-limit before compilation)

> Runtime status: **NOT device-tested yet.** Everything below marked
> "code verified" / "artifact verified" is confirmed statically from the
> source and the built APK/AAB. Ad loading, SDK initialisation, the UMP form
> and AdMob console requests/impressions must be confirmed on a real device
> before ads are considered "working".

## 1. Configuration

| Setting | Debug build | Release build |
|---|---|---|
| AdMob App ID | `ca-app-pub-3940256099942544~3347511713` (Google test) | `ca-app-pub-1699479194961692~1440222408` (production) |
| Banner unit | `ca-app-pub-3940256099942544/6300978111` (test) | `ca-app-pub-1699479194961692/6191829513` (production, created 2026-12-20 in AdMob console) |
| Interstitial unit | `ca-app-pub-3940256099942544/1033173712` (test) | *blank → disabled* |
| Rewarded unit | `ca-app-pub-3940256099942544/5224354917` (test) | *blank → disabled* |
| Native unit | `ca-app-pub-3940256099942544/2247696110` (test) | *blank → disabled* |
| `BuildConfig.ADS_TEST_MODE` | `true` | `false` |

- SDK: `com.google.android.gms:play-services-ads:23.2.0` + `com.google.android.ump:user-messaging-platform:3.0.0` — one declaration each, no duplicates.
- Test IDs live only in `app/build.gradle.kts` (debug build type); production values come only from `gradle.properties` (`admobAppId`, `admobBannerId`, `admobInterstitialId`, `admobRewardedId`, `admobNativeId`).
- Release build fails configuration if `admobAppId` is blank (`require` in `app/build.gradle.kts`), so a release can never silently fall back to a test App ID.
- The production Banner unit ID was supplied by the user from the AdMob console screenshot and is assumed to be a **Banner** ad unit. If it was created as a different format (Interstitial / Rewarded / Native), move it to the matching `admob*Id` property and leave `admobBannerId` blank (the format also has to be wired to a placement in code before it can be shown).
- Remaining production unit IDs (Interstitial, Rewarded, Native) are blank so those formats stay disabled (no requests). No IDs are ever invented.
- Non-personalised ads only: every request adds `npa=1` (banner in `MainActivity.kt`, optional formats in `AdManager.kt`).

## 2. Verification checklist

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Production App ID in merged `AndroidManifest.xml` | **PASS (artifact verified)** | Release APK binary manifest contains `ca-app-pub-1699479194961692~1440222408` under `com.google.android.gms.ads.APPLICATION_ID`; test App ID absent. Release AAB `base/manifest/AndroidManifest.xml` contains the production ID; test App ID absent. |
| 2 | SDK initializes successfully | **Code verified — DEVICE PENDING** | Single `MobileAds.initialize()` call in `initAds()`, only after `ConsentInformation.canRequestAds()` is true, wrapped in try/catch; failure only hides the ad container. Device confirmation pending. |
| 3 | Banner requests work | **Code verified + configured — DEVICE PENDING** | `loadBanner()` builds `AdView(AdSize.BANNER)` with `AdConfig.bannerUnitId`, non-personalised request, hides container on `onAdFailedToLoad`. Release APK/AAB `classes.dex` contains `ca-app-pub-1699479194961692/6191829513`; debug uses Google's test banner. Actual load/fill/impression on device and AdMob console confirmation pending. |
| 4 | Consent flow works correctly | **Code verified — DEVICE PENDING** | Existing UMP flow kept: `requestConsentInfoUpdate` → `loadAndShowConsentFormIfRequired` → `canRequestAds()` → `initAds()`; JS bridge `showPrivacyOptions()` preserved; try/catch added. Skipped entirely when no ad unit is configured. Device confirmation pending. |
| 5 | No duplicate initialization | **PASS (static)** | One `MobileAds.initialize` call site in the codebase; guarded by `adsInitialised` flag. |
| 6 | No crash when ads fail to load | **PASS (static)** | `onAdFailedToLoad` only logs and hides `adContainer`; try/catch around SDK init, consent calls, banner setup and all optional-format loaders. |
| 7 | Test and production separated | **PASS (artifact verified)** | Debug APK manifest has the test App ID (prod absent) and `classes3.dex` contains the four test unit IDs (prod Banner ID absent). Release APK/AAB manifest has the production App ID; no test App ID and no test unit ID appears anywhere in the release APK. Release `classes.dex` contains the production Banner unit ID plus the SDK's own placeholder `ca-app-pub-0000000000000000~0000000000`. |

## 3. Ad format support

| Format | Status | Where |
|---|---|---|
| Banner | Wired (attached below the WebView; shown only after `onAdLoaded`, hidden on failure); **production unit ID set for release**, test unit for debug | `MainActivity.kt` |
| Interstitial | Prepared: loader with error handling + `AdConfig.interstitialUnitId` gate (blank → disabled); **never shown automatically** | `AdManager.kt` |
| Rewarded | Prepared: loader with error handling + `AdConfig.rewardedUnitId` gate (blank → disabled); **never shown automatically** | `AdManager.kt` |
| Native | Prepared: `AdLoader` native loader + `AdConfig.nativeUnitId` gate (blank → disabled); no UI/placement added (design unchanged); caller owns the `NativeAd` lifecycle | `AdManager.kt` |

Rules enforced in code: a format is enabled only when its unit ID is non-blank; no ad is shown over financial forms/transactions; no interstitial/rewarded/native ad is shown automatically; all failures are swallowed after logging.

## 4. Enabling additional real ad formats

1. AdMob console → **Apps → FinPilot → Ad units → Add ad unit**, create the needed unit (Interstitial / Rewarded / Native or an additional Banner).
2. Copy each `ca-app-pub-1699479194961692/XXXXXXXXXX` ID into `finpilot-android/gradle.properties` (`admobInterstitialId`, `admobRewardedId`, `admobNativeId`, …). Leave formats you don't use blank.
3. Commit and push `main` — CI builds a new release APK/AAB with those units enabled.
4. Install the release build on a device and confirm the ads load; check AdMob console for requests.

## 5. Not verified here (needs physical device + AdMob account)

- Actual ad request / fill / display on device (test ads in debug, real ads in release). AdMob console notes newly created ad units can take up to an hour before they start serving.
- UMP consent form display and consent state (EEA/UK).
- AdMob console requests / impressions / revenue.
- Play Console data-safety declarations for Ads, and final format of the newly created unit in AdMob console (assumed Banner).

Do not claim ads are working until device testing confirms successful ad loading.

## 6. Files changed in this integration

- `finpilot-android/gradle.properties` — production App ID + production Banner unit ID; other production unit IDs blank
- `finpilot-android/app/build.gradle.kts` — per-build-type App ID/unit IDs, `ADS_TEST_MODE`, tests only in debug
- `finpilot-android/app/src/main/java/com/finpilot/app/MainActivity.kt` — error-safe consent/init/banner flow
- `finpilot-android/app/src/main/java/com/finpilot/app/AdConfig.kt` (new) — build-time ad config
- `finpilot-android/app/src/main/java/com/finpilot/app/AdManager.kt` (new) — optional format loaders
- `finpilot-android/app/src/main/AndroidManifest.xml` — comment update only (placeholder already used)
- `.github/workflows/build-apk.yml` — also builds/uploads debug APK (test ads)
- `finpilot-android/README.md` — AdMob setup docs updated
