package com.finpilot.app

import android.content.Context
import android.util.Log
import com.google.android.gms.ads.AdListener
import com.google.android.gms.ads.AdLoader
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.LoadAdError
import com.google.android.gms.ads.interstitial.InterstitialAd
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback
import com.google.android.gms.ads.nativead.NativeAd
import com.google.android.gms.ads.rewarded.RewardedAd
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback

/**
 * Prepared loaders for the optional ad formats (Interstitial, Rewarded, Native).
 *
 * Policy / safety rules baked in:
 *  - Every loader is a no-op when its Ad Unit ID is not configured
 *    ([AdConfig]), so no request is made for a format without a valid ID.
 *  - Loading never shows an ad. Callers decide when an ad may be shown and
 *    must never show one over a financial form or transaction action.
 *  - All failures are caught and logged; an ad failure can never crash the app.
 *
 * Banner ads are managed directly by MainActivity (attached below the WebView).
 */
object AdManager {
    private const val TAG = "FinPilotAds"

    /** True if at least one interstitial unit ID is configured. */
    val interstitialAvailable: Boolean get() = AdConfig.interstitialUnitId != null

    /** True if at least one rewarded unit ID is configured. */
    val rewardedAvailable: Boolean get() = AdConfig.rewardedUnitId != null

    /** True if at least one native unit ID is configured. */
    val nativeAvailable: Boolean get() = AdConfig.nativeUnitId != null

    private fun request(): AdRequest {
        // Match the banner: non-personalised ads only.
        val extras = android.os.Bundle().apply { putString("npa", "1") }
        return AdRequest.Builder()
            .addNetworkExtrasBundle(
                com.google.ads.mediation.admob.AdMobAdapter::class.java,
                extras
            )
            .build()
    }

    /** Loads an interstitial if a unit ID is configured. Never shows it. */
    fun loadInterstitial(
        context: Context,
        onLoaded: (InterstitialAd) -> Unit = {},
        onFailed: (String) -> Unit = {}
    ) {
        val unitId = AdConfig.interstitialUnitId ?: return
        try {
            InterstitialAd.load(
                context,
                unitId,
                request(),
                object : InterstitialAdLoadCallback() {
                    override fun onAdLoaded(ad: InterstitialAd) {
                        try {
                            onLoaded(ad)
                        } catch (t: Throwable) {
                            Log.w(TAG, "Interstitial callback failed", t)
                        }
                    }

                    override fun onAdFailedToLoad(error: LoadAdError) {
                        Log.w(TAG, "Interstitial failed to load: ${error.message}")
                        onFailed(error.message)
                    }
                }
            )
        } catch (t: Throwable) {
            Log.w(TAG, "Interstitial request failed", t)
            onFailed(t.message ?: "request failed")
        }
    }

    /** Loads a rewarded ad if a unit ID is configured. Never shows it. */
    fun loadRewarded(
        context: Context,
        onLoaded: (RewardedAd) -> Unit = {},
        onFailed: (String) -> Unit = {}
    ) {
        val unitId = AdConfig.rewardedUnitId ?: return
        try {
            RewardedAd.load(
                context,
                unitId,
                request(),
                object : RewardedAdLoadCallback() {
                    override fun onAdLoaded(ad: RewardedAd) {
                        try {
                            onLoaded(ad)
                        } catch (t: Throwable) {
                            Log.w(TAG, "Rewarded callback failed", t)
                        }
                    }

                    override fun onAdFailedToLoad(error: LoadAdError) {
                        Log.w(TAG, "Rewarded failed to load: ${error.message}")
                        onFailed(error.message)
                    }
                }
            )
        } catch (t: Throwable) {
            Log.w(TAG, "Rewarded request failed", t)
            onFailed(t.message ?: "request failed")
        }
    }

    /**
     * Loads a native ad if a unit ID is configured. Never shows it and adds no
     * UI by itself: the caller is responsible for placing it away from
     * financial forms/actions and for destroying the NativeAd when done.
     */
    fun loadNative(
        context: Context,
        onLoaded: (NativeAd) -> Unit,
        onFailed: (String) -> Unit = {}
    ) {
        val unitId = AdConfig.nativeUnitId ?: return
        try {
            val loader = AdLoader.Builder(context, unitId)
                .forNativeAd { nativeAd: NativeAd ->
                    try {
                        onLoaded(nativeAd)
                    } catch (t: Throwable) {
                        Log.w(TAG, "Native callback failed", t)
                    }
                }
                .withAdListener(object : AdListener() {
                    override fun onAdFailedToLoad(error: LoadAdError) {
                        Log.w(TAG, "Native failed to load: ${error.message}")
                        onFailed(error.message)
                    }
                })
                .build()
            loader.loadAd(request())
        } catch (t: Throwable) {
            Log.w(TAG, "Native request failed", t)
            onFailed(t.message ?: "request failed")
        }
    }
}
