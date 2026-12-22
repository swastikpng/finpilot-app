plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

/* AdMob configuration (see gradle.properties for production values).
 *
 * Test vs production are kept strictly separate:
 *  - debug   -> Google's official TEST App ID + TEST unit IDs (never live ads)
 *  - release -> production App ID from gradle.properties and ONLY the ad unit
 *               IDs configured there. A missing unit ID leaves that format
 *               disabled — no placeholder/test ID is ever used in release.
 */
fun adProp(name: String): String = (project.findProperty(name) as String?)?.trim().orEmpty()

val testAppId = "ca-app-pub-3940256099942544~3347511713"
val testBannerId = "ca-app-pub-3940256099942544/6300978111"
val testInterstitialId = "ca-app-pub-3940256099942544/1033173712"
val testRewardedId = "ca-app-pub-3940256099942544/5224354917"
val testNativeId = "ca-app-pub-3940256099942544/2247696110"

val productionAppId = adProp("admobAppId")
require(productionAppId.isNotBlank()) {
    "admobAppId must be set in gradle.properties (production AdMob App ID)"
}
val productionBannerId = adProp("admobBannerId")
val productionInterstitialId = adProp("admobInterstitialId")
val productionRewardedId = adProp("admobRewardedId")
val productionNativeId = adProp("admobNativeId")

android {
    namespace = "com.finpilot.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.finpilot.app"
        minSdk = 24
        targetSdk = 36
        versionCode = 15
        versionName = "1.5.0"
    }

    buildFeatures {
        buildConfig = true
    }

    signingConfigs {
        create("sideload") {
            storeFile = rootProject.file("keystore/finpilot-testing.jks")
            storePassword = System.getenv("FINPILOT_KEYSTORE_PASSWORD") ?: "finpilot123"
            keyAlias = System.getenv("FINPILOT_KEY_ALIAS") ?: "finpilot"
            keyPassword = System.getenv("FINPILOT_KEY_PASSWORD") ?: "finpilot123"
        }
    }

    buildTypes {
        debug {
            isDebuggable = true
            signingConfig = signingConfigs.getByName("sideload")
            // Test configuration: official Google test App ID + test unit IDs.
            manifestPlaceholders["admobAppId"] = testAppId
            buildConfigField("boolean", "ADS_TEST_MODE", "true")
            buildConfigField("String", "ADMOB_BANNER_ID", "\"$testBannerId\"")
            buildConfigField("String", "ADMOB_INTERSTITIAL_ID", "\"$testInterstitialId\"")
            buildConfigField("String", "ADMOB_REWARDED_ID", "\"$testRewardedId\"")
            buildConfigField("String", "ADMOB_NATIVE_ID", "\"$testNativeId\"")
        }
        release {
            isDebuggable = false
            isMinifyEnabled = true
            isShrinkResources = true
            signingConfig = signingConfigs.getByName("sideload")
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            // Production configuration: real App ID from gradle.properties and
            // only the ad unit IDs explicitly configured there (blank = off).
            manifestPlaceholders["admobAppId"] = productionAppId
            buildConfigField("boolean", "ADS_TEST_MODE", "false")
            buildConfigField("String", "ADMOB_BANNER_ID", "\"$productionBannerId\"")
            buildConfigField("String", "ADMOB_INTERSTITIAL_ID", "\"$productionInterstitialId\"")
            buildConfigField("String", "ADMOB_REWARDED_ID", "\"$productionRewardedId\"")
            buildConfigField("String", "ADMOB_NATIVE_ID", "\"$productionNativeId\"")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }

    lint {
        checkReleaseBuilds = false
        abortOnError = false
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.activity:activity-ktx:1.9.2")
    /* Chrome Custom Tabs for Google/Facebook OAuth (system browser, never in the WebView). */
    implementation("androidx.browser:browser:1.8.0")
    implementation("androidx.webkit:webkit:1.11.0")
    implementation("androidx.profileinstaller:profileinstaller:1.3.1")
    implementation("androidx.core:core-splashscreen:1.0.1")
    implementation("com.google.android.material:material:1.12.0")
    /* Ads: Google Mobile Ads SDK + UMP consent (single copy of each). */
    implementation("com.google.android.gms:play-services-ads:23.2.0")
    implementation("com.google.android.ump:user-messaging-platform:3.0.0")
}
