# Keep the WebView JS bridge (R8 would otherwise strip/rename it).
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepclassmembers class com.finpilot.app.MainActivity$Bridge {
    public *;
}
-keepattributes JavascriptInterface

# WebView callbacks invoked reflectively by the framework.
-keep class * extends android.webkit.WebViewClient { *; }
-keep class * extends android.webkit.WebChromeClient { *; }

# Google Mobile Ads / UMP keep rules ship inside the AARs; silence optional
# mediation warnings that are irrelevant to a banner-only integration.
-dontwarn com.google.android.gms.ads.**
-dontwarn com.google.android.ump.**

# The JS bridge class itself (methods are annotated above).
-keep class com.finpilot.app.MainActivity$Bridge { *; }
