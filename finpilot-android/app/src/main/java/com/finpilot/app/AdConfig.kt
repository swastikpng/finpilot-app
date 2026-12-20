package com.finpilot.app

/**
 * AdMob configuration resolved at build time (see app/build.gradle.kts).
 *
 * - Debug builds: Google's official test App ID + test unit IDs only.
 * - Release builds: production App ID from gradle.properties and only the ad
 *   unit IDs explicitly set there.
 *
 * A format is enabled only when its Ad Unit ID is non-blank. Nothing is
 * invented or defaulted: a missing ID simply disables that format, so no ad
 * request is made without a valid unit ID.
 */
object AdConfig {
    /** true = Google test ads only (debug); false = production (release). */
    val isTestMode: Boolean = BuildConfig.ADS_TEST_MODE

    val bannerUnitId: String? = BuildConfig.ADMOB_BANNER_ID.trim().takeIf { it.isNotEmpty() }
    val interstitialUnitId: String? = BuildConfig.ADMOB_INTERSTITIAL_ID.trim().takeIf { it.isNotEmpty() }
    val rewardedUnitId: String? = BuildConfig.ADMOB_REWARDED_ID.trim().takeIf { it.isNotEmpty() }
    val nativeUnitId: String? = BuildConfig.ADMOB_NATIVE_ID.trim().takeIf { it.isNotEmpty() }

    /** True when at least one ad format has a unit ID configured. */
    val hasAnyUnit: Boolean
        get() = bannerUnitId != null || interstitialUnitId != null ||
            rewardedUnitId != null || nativeUnitId != null
}
