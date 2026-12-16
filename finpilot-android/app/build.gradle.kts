plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

/* AdMob IDs: override with -PadmobAppId=... -PadmobBannerId=... or
   local.properties (admobAppId=..., admobBannerId=...). Defaults are Google's
   official test IDs, so no real ad is requested until you opt in. */
fun adProp(name: String, fallback: String): String =
    (project.findProperty(name) as String?)?.takeIf { it.isNotBlank() } ?: fallback

val admobAppId = adProp("admobAppId", "ca-app-pub-3940256099942544~3347511713")
val admobBannerId = adProp("admobBannerId", "ca-app-pub-3940256099942544/6300978111")

android {
    namespace = "com.finpilot.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.finpilot.app"
        minSdk = 24
        targetSdk = 36
        versionCode = 5
        versionName = "1.2.0"

        manifestPlaceholders["admobAppId"] = admobAppId
        buildConfigField("String", "ADMOB_BANNER_ID", "\"$admobBannerId\"")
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
    implementation("androidx.webkit:webkit:1.11.0")
    implementation("androidx.profileinstaller:profileinstaller:1.3.1")
    implementation("androidx.core:core-splashscreen:1.0.1")
    implementation("com.google.android.material:material:1.12.0")
    /* Ads: replace the test IDs with your own before release (see gradle.properties). */
    implementation("com.google.android.gms:play-services-ads:23.2.0")
    implementation("com.google.android.ump:user-messaging-platform:3.0.0")
}
