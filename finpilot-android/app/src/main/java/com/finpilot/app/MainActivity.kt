package com.finpilot.app

import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.util.Base64
import android.view.View
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebChromeClient.FileChooserParams
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.widget.FrameLayout
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewClientCompat
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.AdSize
import com.google.android.gms.ads.AdView
import com.google.android.gms.ads.MobileAds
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
 */
class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var adContainer: FrameLayout
    private var adView: AdView? = null
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingExportBytes: ByteArray? = null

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

    private val pickImage =
        registerForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
            filePathCallback?.onReceiveValue(if (uri != null) arrayOf(uri) else null)
            filePathCallback = null
        }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        window.setFlags(
            WindowManager.LayoutParams.FLAG_SECURE,
            WindowManager.LayoutParams.FLAG_SECURE
        )
        window.statusBarColor = Color.parseColor("#4f46e5")

        setContentView(R.layout.activity_main)
        webView = findViewById(R.id.webView)
        adContainer = findViewById(R.id.adContainer)

        setupWebView()
        setupAds()

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) webView.goBack() else finish()
            }
        })
    }

    private fun setupWebView() {
        val settings: WebSettings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true          // localStorage = encrypted vault
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        settings.databaseEnabled = false
        settings.geolocationEnabled = false
        settings.setSaveFormData(false)
        settings.setSavePassword(false)
        settings.setSupportMultipleWindows(false)
        settings.mediaPlaybackRequiresUserGesture = true
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        settings.textZoom = 100

        if (!BuildConfig.DEBUG) {
            WebView.setWebContentsDebuggingEnabled(false)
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
                return try {
                    pickImage.launch("image/*")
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
                return true
            }
        }

        webView.loadUrl("https://appassets.androidplatform.net/assets/index.html")
    }

    private fun setupAds() {
        // Test ad unit. Replace with your own before release.
        val adUnitId = "ca-app-pub-3940256099942544/6300978111"
        MobileAds.initialize(this) {
            val banner = AdView(this)
            banner.setAdSize(AdSize.BANNER)
            banner.adUnitId = adUnitId
            // Non-personalized ads: no behaviour profiling for a finance app.
            val extras = Bundle().apply { putString("npa", "1") }
            val request = AdRequest.Builder()
                .addNetworkExtrasBundle(com.google.ads.mediation.admob.AdMobAdapter::class.java, extras)
                .build()
            banner.loadAd(request)
            adContainer.addView(banner)
            adView = banner
        }
    }

    /** The only JS-callable surface. File name is sanitised, payload capped. */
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
    }

    override fun onDestroy() {
        adView?.destroy()
        adView = null
        super.onDestroy()
    }
}
