# AdMob Integration Verification Report — FinPilot 1.2.0

- Date: 2026-12-20
- App: `com.finpilot.app` · versionName `1.2.0` · versionCode `5`
- Source commit: `b6a5ac1a5c9ea5db29d2bf22b6a06396e3157721` (`Set production Banner ad unit ID ca-app-pub-1699479194961692/6191829513 for release builds`)
- CI run: [50645944948](https://github.com/swastikpng/finpilot-app/actions/runs/50645944948) — success (attempt 2; attempt 1 hit a Maven Central `429 Too Many Requests` rate limit, infrastructure-only)

> Runtime status: **NOT device-tested yet.** Everything below marked
> "code verified" / "artifact verified" is confirmed statically from the
> source and the built APK/AAB. Ad loading, SDK initialisation, the UMP form
> and AdMob console requests/impressions must be confirmed on a real device
> before ads are considered "working".

## 1. Configuration

| Setting | Debug build | Release build |
|---|---|---|
| AdMob App ID | `ca-app-pub-3940256099942544~3347511713` (Google test) | `ca-app-pub-1699479194961692~1440222408` (production) |
| Banner unit | `ca-app-pub-3940256099942544/6300978111` (test) | `ca-app-pub-1699479194961692/6191829513` (production — created in AdMob console 2026-12-20) |
| Interstitial unit | `ca-app-pub-3940256099942544/1033173712` (test) | *blank → disabled* |
| Rewarded unit | `ca-app-pub-3940256099942544/5224354917` (test) | *blank → disabled* |
| Native unit | `ca-app-pub-3940256099942544/2247696110` (test) | *blank → disabled* |
| `BuildConfig.ADS_TEST_MODE` | `true` | `false` |

- SDK: `com.google.android.gms:play-services-ads:23.2.0` + `com.google.android.ump:user-messaging-platform:3.0.0` — one declaration each, no duplicates.
- Test IDs live only in `app/build.gradle.kts` (debug build type); production values come only from `gradle.properties` (`admobAppId`, `admobBannerId`, `admobInterstitialId`, `admobRewardedId`, `admobNativeId`).
- Release build fails configuration if `admobAppId` is blank (`require` in `app/build.gradle.kts`), so a release can never silently fall back to a test App ID.
- Production Banner unit ID is configured, so the release build's banner is enabled. No IDs were invented; Interstitial / Rewarded / Native stay disabled until their real unit IDs are added to `gradle.properties`.
- Non-personalised ads only: every request adds `npa=1` (banner in `MainActivity.kt`, optional formats in `AdManager.kt`).

## 2. Verification checklist

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Production App ID in merged `AndroidManifest.xml` | **PASS (artifact verified)** | Release APK binary manifest contains `ca-app-pub-1699479194961692~1440222408` under `com.google.android.gms.ads.APPLICATION_ID`; test App ID absent. Release AAB `base/manifest/AndroidManifest.xml` contains the production ID; test App ID absent. |
| 2 | SDK initializes successfully | **Code verified — DEVICE PENDING** | Single `MobileAds.initialize()` call in `initAds()`, only after `ConsentInformation.canRequestAds()` is true, wrapped in try/catch; failure only hides the ad container. Device confirmation pending. |
| 3 | Banner requests work | **Code verified — DEVICE PENDING** | `loadBanner()` builds `AdView(AdSize.BANNER)` with `AdConfig.bannerUnitId`, non-personalised request, hides container on `onAdFailedToLoad`. Release `classes.dex`/AAB dex contain `ca-app-pub-1699479194961692/6191829513` (production Banner unit); debug uses Google's test banner. Device confirmation pending. |
| 4 | Consent flow works correctly | **Code verified — DEVICE PENDING** | Existing UMP flow kept: `requestConsentInfoUpdate` → `loadAndShowConsentFormIfRequired` → `canRequestAds()` → `initAds()`; JS bridge `showPrivacyOptions()` preserved; try/catch added. Skipped entirely when no ad unit is configured. Device confirmation pending. |
| 5 | No duplicate initialization | **PASS (static)** | One `MobileAds.initialize` call site in the codebase; guarded by `adsInitialised` flag. |
| 6 | No crash when ads fail to load | **PASS (static)** | `onAdFailedToLoad` only logs and hides `adContainer`; try/catch around SDK init, consent calls, banner setup and all optional-format loaders. |
| 7 | Test and production separated | **PASS (artifact verified)** | Debug APK manifest has the test App ID (prod absent), `classes3.dex` contains the four test unit IDs, production Banner ID absent. Release APK/AAB manifest has the production App ID; no test App ID and no test unit ID appears anywhere in the release APK/AAB; release dex contains only the production Banner unit ID plus the SDK's own placeholder `ca-app-pub-0000000000000000~0000000000`. |

## 3. Ad format support

| Format | Status | Where |
|---|---|---|
| Banner | Wired (attached below the WebView; shown only after `onAdLoaded`, hidden on failure); production unit configured in release | `MainActivity.kt` |
| Interstitial | Prepared: loader with error handling + `AdConfig.interstitialUnitId` gate (blank in release → disabled); **never shown automatically** | `AdManager.kt` |
| Rewarded | Prepared: loader with error handling + `AdConfig.rewardedUnitId` gate (blank in release → disabled); **never shown automatically** | `AdManager.kt` |
| Native | Prepared: `AdLoader` native loader + `AdConfig.nativeUnitId` gate (blank in release → disabled); no UI/placement added (design unchanged); caller owns the `NativeAd` lifecycle | `AdManager.kt` |

Rules enforced in code: a format is enabled only when its unit ID is non-blank; no ad is shown over financial forms/transactions; no interstitial/rewarded/native ad is shown automatically; all failures are swallowed after logging.

## 4. How to enable real ads in release

1. ~~AdMob console → **Apps → FinPilot → Ad units → Add ad unit**, create a **Banner** unit.~~ Done: Banner unit `ca-app-pub-1699479194961692/6191829513` is set in `finpilot-android/gradle.properties`.
2. Optional other formats: create **Interstitial / Rewarded / Native** units in AdMob console and paste each `ca-app-pub-1699479194961692/XXXXXXXXXX` ID into `finpilot-android/gradle.properties` (`admobInterstitialId`, `admobRewardedId`, `admobNativeId`). Leave formats you don't use blank.
3. Commit and push `main` — CI builds a new release APK/AAB with those units enabled.
4. Install the release build on a device and confirm the banner loads; check AdMob console for requests. (New ad units can take up to an hour to start serving.)

## 5. Not verified here (needs physical device + AdMob account)

- Actual ad request / fill / display on device (test ads in debug, real ads in release).
- UMP consent form display and consent state (EEA/UK).
- AdMob console requests / impressions / revenue.
- Play Console data-safety declarations for Ads.

Do not claim ads are working until device testing confirms successful ad loading.

## 6. Files changed in this integration

- `finpilot-android/gradle.properties` — production App ID + production Banner unit ID (`ca-app-pub-1699479194961692/6191829513`); other production unit IDs blank
- `finpilot-android/app/build.gradle.kts` — per-build-type App ID/unit IDs, `ADS_TEST_MODE`, tests only in debug
- `finpilot-android/app/src/main/java/com/finpilot/app/MainActivity.kt` — error-safe consent/init/banner flow
- `finpilot-android/app/src/main/java/com/finpilot/app/AdConfig.kt` (new) — build-time ad config
- `finpilot-android/app/src/main/java/com/finpilot/app/AdManager.kt` (new) — optional format loaders
- `finpilot-android/app/src/main/AndroidManifest.xml` — comment update only (placeholder already used)
- `.github/workflows/build-apk.yml` — also builds/uploads debug APK (test ads)
- `finpilot-android/README.md` — AdMob setup docs updated
