plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.finpilot.app"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.finpilot.app"
        minSdk = 24
        targetSdk = 34
        versionCode = 3
        versionName = "1.0.3"
    }

    buildFeatures {
        buildConfig = true
    }

    signingConfigs {
        create("sideload") {
            storeFile = rootProject.file("keystore/finpilot-testing.jks")
            storePassword = "finpilot123"
            keyAlias = "finpilot"
            keyPassword = "finpilot123"
        }
    }

    buildTypes {
        debug {
            signingConfig = signingConfigs.getByName("sideload")
        }
        release {
            signingConfig = signingConfigs.getByName("sideload")
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_1_8
        targetCompatibility = JavaVersion.VERSION_1_8
    }
    kotlinOptions {
        jvmTarget = "1.8"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.12.0")
    implementation("androidx.appcompat:appcompat:1.6.1")
    implementation("androidx.activity:activity-ktx:1.8.2")
    implementation("androidx.webkit:webkit:1.9.0")
    implementation("com.google.android.material:material:1.11.0")
    /* Ads: replace the test IDs below with your own before release. */
    implementation("com.google.android.gms:play-services-ads:22.6.0")
}
