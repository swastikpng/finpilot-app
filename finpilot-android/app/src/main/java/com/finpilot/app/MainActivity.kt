package com.finpilot.app

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.util.Base64
import android.util.Log
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebChromeClient.FileChooserParams
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.widget.FrameLayout
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.browser.customtabs.CustomTabsIntent
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewClientCompat
import com.google.android.gms.ads.AdListener
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.AdSize
import com.google.android.gms.ads.AdView
import com.google.android.gms.ads.LoadAdError
import com.google.android.gms.ads.MobileAds
import com.google.android.ump.ConsentInformation
import com.google.android.ump.ConsentRequestParameters
import com.google.android.ump.UserMessagingPlatform
import org.json.JSONObject
import java.io.OutputStream

/**
 * FinPilot Android shell.
 *
 * Security choices:
 *  - FLAG_SECURE: no screenshots, no recent-apps thumbnail, no screen recording.
 *  - allowBackup=false + extraction rules: the vault is not copied by Android.
 *  - The app is served from https://appassets.androidplatform.net (a secure
 *    origin) via WebViewAssetLoader, never from file://.
 *  - File and content access are disabled; navigation away is blocked.
 *  - Only one JS bridge method exists (save an exported file through SAF).
 *
 * v1.1.0: edge-to-edge (Android 15 / API 35), UMP consent, non-personalised
 * ads, renderer-crash recovery, proper WebView teardown, ad lifecycle.
 */
class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var root: View
    private lateinit var adContainer: FrameLayout
    private var adView: AdView? = null
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingExportBytes: ByteArray? = null
    private var rendererRecovered = false
    private var adsInitialised = false
    private var pageReady = false
    private var pendingAuthCallback: String? = null

    private val createDocument =
        registerForActivityResult(ActivityResultContracts.CreateDocument("*/*")) { uri: Uri? ->
            val bytes = pendingExportBytes
            pendingExportBytes = null
            if (uri != null && bytes != null) {
                try {
                    contentResolver.openOutputStream(uri)?.use { out: OutputStream -> out.write(bytes) }
                } catch (_: Exception) {
                }
            }
        }

    private val openDocument =
        registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri: Uri? ->
            filePathCallback?.onReceiveValue(if (uri != null) arrayOf(uri) else null)
            filePathCallback = null
        }

    private val pickImage =
        registerForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
            filePathCallback?.onReceiveValue(if (uri != null) arrayOf(uri) else null)
            filePathCallback = null
        }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        window.setFlags(
            WindowManager.LayoutParams.FLAG_SECURE,
            WindowManager.LayoutParams.FLAG_SECURE
        )

        setContentView(R.layout.activity_main)
        root = findViewById(R.id.root)
        webView = findViewById(R.id.webView)
        adContainer = findViewById(R.id.adContainer)
        rendererRecovered = savedInstanceState?.getBoolean(KEY_RENDERER_RECOVERED) ?: false
        captureAuthRedirect(intent)

        applyWindowInsets()
        setupWebView()
        setupAdsWithConsent()

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) webView.goBack() else finish()
            }
        })
    }

    /**
     * targetSdk 35 enforces edge-to-edge: pad the root by the system bars,
     * cutout and keyboard so nothing sits under the status/navigation bars.
     */
    private fun applyWindowInsets() {
        ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
            val bars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            val ime = insets.getInsets(WindowInsetsCompat.Type.ime())
            view.setPadding(bars.left, bars.top, bars.right, maxOf(bars.bottom, ime.bottom))
            insets
        }
    }

    private fun setupWebView() {
        val settings: WebSettings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true          // localStorage = encrypted vault
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        settings.databaseEnabled = false
        settings.setSaveFormData(false)
        settings.setSavePassword(false)
        settings.setSupportMultipleWindows(false)
        settings.mediaPlaybackRequiresUserGesture = true
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        settings.setGeolocationEnabled(false)
        settings.textZoom = 100

        // Keep debugging off in every build: the vault is reachable from JS.
        WebView.setWebContentsDebuggingEnabled(false)
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
            webView.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false)
        }

        webView.addJavascriptInterface(Bridge(), "FinPilotBridge")

        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                view: WebView?,
                callback: ValueCallback<Array<Uri>>?,
                params: FileChooserParams?
            ): Boolean {
                filePathCallback?.onReceiveValue(null)
                filePathCallback = callback
                val accepts = params?.acceptTypes?.joinToString(" ") ?: ""
                return try {
                    if (accepts.contains("image/")) {
                        pickImage.launch("image/*")
                    } else {
                        /* Backup restore (.fpvault/JSON) is not an image. The old
                           code always opened the image picker, so restore was
                           impossible on Android. Open the document picker instead. */
                        openDocument.launch(arrayOf("*/*"))
                    }
                    true
                } catch (_: ActivityNotFoundException) {
                    filePathCallback = null
                    false
                }
            }

            override fun onPermissionRequest(request: PermissionRequest?) {
                request?.deny()
            }
        }

        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.webViewClient = object : WebViewClientCompat() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? = loader.shouldInterceptRequest(request.url)

            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                // The app is a single local document; never follow external links.
                // Google sign-in opens in a Custom Tab through Bridge.startOAuth.
                return true
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                if (url != null && url.startsWith(APP_URL)) {
                    pageReady = true
                    flushPendingAuthCallback()
                }
            }

            override fun onRenderProcessGone(
                view: WebView,
                detail: RenderProcessGoneDetail
            ): Boolean {
                // The renderer died (usually low memory). Never let the app crash:
                // rebuild the WebView once, then fall back to closing cleanly.
                if (!rendererRecovered && !isFinishing) {
                    rendererRecovered = true
                    runOnUiThread { recreate() }
                } else {
                    runOnUiThread { finish() }
                }
                return true
            }
        }

        webView.loadUrl(APP_URL)
    }

    /* ---------------------------------------------------- OAuth sign-in */

    private fun openAuthTab(uri: Uri) {
        runOnUiThread {
            if (isFinishing || isDestroyed) return@runOnUiThread
            try {
                val intent = CustomTabsIntent.Builder()
                    .setShowTitle(true)
                    .build()
                    .intent
                intent.data = uri
                startActivity(intent)
            } catch (_: Exception) {
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, uri))
                } catch (_: Exception) {
                    deliverAuthError("no_browser")
                }
            }
        }
    }

    /**
     * OAuth redirects return as finpilot://auth-callback?code=...
     * Only that exact scheme + host is accepted; the PKCE verifier that can
     * redeem the code never leaves the web app's memory.
     */
    private fun captureAuthRedirect(intent: Intent?) {
        val data = intent?.data ?: return
        if (intent.action != Intent.ACTION_VIEW) return
        if (AUTH_SCHEME.equals(data.scheme, ignoreCase = true) &&
            AUTH_HOST.equals(data.host, ignoreCase = true)
        ) {
            pendingAuthCallback = data.toString()
        }
    }

    private fun flushPendingAuthCallback() {
        val url = pendingAuthCallback ?: return
        if (!pageReady || isFinishing || isDestroyed) return
        pendingAuthCallback = null
        val js = "window.finpilotAuthCallback && window.finpilotAuthCallback(" +
            JSONObject.quote(url) + ");"
        webView.evaluateJavascript(js, null)
    }

    private fun deliverAuthError(code: String) {
        val url = "$AUTH_REDIRECT_URI?error=$code"
        if (!pageReady || isDestroyed) {
            pendingAuthCallback = url
            return
        }
        val js = "window.finpilotAuthCallback && window.finpilotAuthCallback(" +
            JSONObject.quote(url) + ");"
        webView.evaluateJavascript(js, null)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        captureAuthRedirect(intent)
        flushPendingAuthCallback()
    }

    /* ---------------------------------------------------------------- ads */

    private fun setupAdsWithConsent() {
        // No ad unit configured for this build type -> never touch ads/consent.
        if (!AdConfig.hasAnyUnit) {
            adContainer.visibility = View.GONE
            return
        }
        val params = ConsentRequestParameters.Builder()
            .setTagForUnderAgeOfConsent(false)
            .build()
        val consent: ConsentInformation = UserMessagingPlatform.getConsentInformation(this)

        try {
            consent.requestConsentInfoUpdate(
                this,
                params,
                {
                    try {
                        UserMessagingPlatform.loadAndShowConsentFormIfRequired(this) {
                            if (consent.canRequestAds()) initAds()
                        }
                    } catch (t: Throwable) {
                        Log.w(TAG, "Consent form failed", t)
                        if (consent.canRequestAds()) initAds()
                    }
                },
                {
                    // Consent update failed (offline first launch, for example).
                    if (consent.canRequestAds()) initAds()
                }
            )
        } catch (t: Throwable) {
            Log.w(TAG, "Consent update failed", t)
            if (consent.canRequestAds()) initAds()
        }
    }

    /** Initialises the SDK exactly once, only after UMP consent allows ads. */
    private fun initAds() {
        if (adsInitialised || isFinishing) return
        adsInitialised = true
        try {
            MobileAds.initialize(this) {
                try {
                    if (!isFinishing) loadBanner()
                } catch (t: Throwable) {
                    Log.w(TAG, "Banner setup failed", t)
                    adContainer.visibility = View.GONE
                }
            }
        } catch (t: Throwable) {
            Log.w(TAG, "MobileAds initialization failed", t)
            adContainer.visibility = View.GONE
        }
    }

    /** Loads the banner below the WebView, if a banner unit ID is configured. */
    private fun loadBanner() {
        val unitId = AdConfig.bannerUnitId
        if (unitId == null) {
            adContainer.visibility = View.GONE
            return
        }
        val banner = AdView(this)
        banner.setAdSize(AdSize.BANNER)
        banner.adUnitId = unitId
        banner.adListener = object : AdListener() {
            override fun onAdLoaded() {
                adContainer.visibility = View.VISIBLE
            }

            override fun onAdFailedToLoad(error: LoadAdError) {
                Log.w(TAG, "Banner failed to load: ${error.message}")
                adContainer.visibility = View.GONE
            }
        }
        // Non-personalised ads: no behaviour profiling for a finance app.
        val extras = Bundle().apply { putString("npa", "1") }
        val request = AdRequest.Builder()
            .addNetworkExtrasBundle(
                com.google.ads.mediation.admob.AdMobAdapter::class.java,
                extras
            )
            .build()
        banner.loadAd(request)
        adContainer.addView(banner)
        adView = banner
    }

    override fun onResume() {
        super.onResume()
        adView?.resume()
    }

    override fun onPause() {
        adView?.pause()
        super.onPause()
    }

    /** Narrow JS-callable surface: file export, system-bar theme, ad privacy, OAuth. */
    inner class Bridge {
        @JavascriptInterface
        fun saveFile(name: String, mime: String, base64: String): Boolean {
            val safeName = name.replace(Regex("[^A-Za-z0-9._-]"), "_").take(120)
            if (safeName.isEmpty()) return false
            val bytes = try {
                Base64.decode(base64, Base64.DEFAULT)
            } catch (_: Exception) {
                return false
            }
            if (bytes.isEmpty() || bytes.size > 8 * 1024 * 1024) return false
            pendingExportBytes = bytes
            runOnUiThread {
                try {
                    createDocument.launch(safeName)
                } catch (_: Exception) {
                    pendingExportBytes = null
                }
            }
            return true
        }

        /**
         * Opens Supabase's Google authorize URL in a Chrome Custom Tab.
         * OAuth providers block login inside embedded WebViews, and this WebView
         * never navigates away from the local app. The result comes back through
         * the finpilot://auth-callback deep link and window.finpilotAuthCallback.
         */
        @JavascriptInterface
        fun startOAuth(provider: String, url: String, redirectUri: String): Boolean {
            val p = provider.lowercase()
            if (p != "google") return false
            if (redirectUri != AUTH_REDIRECT_URI || url.length > 4096) return false
            val uri = try {
                Uri.parse(url)
            } catch (_: Exception) {
                return false
            }
            if (!"https".equals(uri.scheme, ignoreCase = true) || uri.host.isNullOrEmpty()) {
                return false
            }
            if (uri.path != "/auth/v1/authorize") return false
            if (uri.getQueryParameter("provider") != p) return false
            openAuthTab(uri)
            return true
        }

        /** Kept for older cached web assets; current code calls startOAuth. */
        @JavascriptInterface
        fun startGoogleAuth(url: String, redirectUri: String): Boolean =
            startOAuth("google", url, redirectUri)

        /**
         * Mirror the web app's theme into the system bar icon colours and the
         * native edge-to-edge backdrop. The in-app Light/Dark switch can differ
         * from the system theme, so the padding area behind the status/nav bars
         * must follow the app's own --bg (#f4f5fa / #070b15) to avoid stray
         * bright/dark strips when the WebView is at the top or bottom edge.
         */
        @JavascriptInterface
        fun setDarkMode(dark: Boolean) {
            runOnUiThread {
                try {
                    val controller = WindowCompat.getInsetsController(window, window.decorView)
                    controller.isAppearanceLightStatusBars = !dark
                    controller.isAppearanceLightNavigationBars = !dark
                    val bg = Color.parseColor(if (dark) "#070b15" else "#f4f5fa")
                    root.setBackgroundColor(bg)
                    webView.setBackgroundColor(bg)
                    adContainer.setBackgroundColor(bg)
                } catch (_: Exception) {
                }
            }
        }

        /** Play/UMP requirement: let the user revisit ad consent choices. */
        @JavascriptInterface
        fun showPrivacyOptions(): Boolean {
            return try {
                runOnUiThread {
                    try {
                        UserMessagingPlatform.showPrivacyOptionsForm(this@MainActivity) { }
                    } catch (_: Exception) {
                    }
                }
                true
            } catch (_: Exception) {
                false
            }
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        outState.putBoolean(KEY_RENDERER_RECOVERED, rendererRecovered)
        super.onSaveInstanceState(outState)
    }

    companion object {
        private const val TAG = "FinPilotAds"
        private const val KEY_RENDERER_RECOVERED = "renderer_recovered"
        private const val APP_URL = "https://appassets.androidplatform.net/assets/www/index.html"
        private const val AUTH_SCHEME = "finpilot"
        private const val AUTH_HOST = "auth-callback"
        private const val AUTH_REDIRECT_URI = "finpilot://auth-callback"
    }

    override fun onDestroy() {
        adView?.destroy()
        adView = null
        try {
            webView.removeJavascriptInterface("FinPilotBridge")
            webView.stopLoading()
            (webView.parent as? ViewGroup)?.removeView(webView)
            webView.destroy()
        } catch (_: Exception) {
        }
        super.onDestroy()
    }
}
