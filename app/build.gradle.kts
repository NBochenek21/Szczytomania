import java.util.Properties

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.kotlin.serialization)
    // Czyta app/google-services.json – konfigurację projektu Firebase "szczytomania".
    alias(libs.plugins.google.services)
}

// Klucz MapTiler trzymamy w local.properties (poza repozytorium): MAPTILER_API_KEY=...
val localProperties = Properties().apply {
    val file = rootProject.file("local.properties")
    if (file.exists()) file.inputStream().use { load(it) }
}

android {
    namespace = "pl.szczytomania"
    compileSdk = 36

    defaultConfig {
        applicationId = "pl.szczytomania"
        minSdk = 26
        targetSdk = 36
        versionCode = 2
        versionName = "1.0.0"

        buildConfigField(
            "String",
            "MAPTILER_API_KEY",
            "\"${localProperties.getProperty("MAPTILER_API_KEY", "")}\"",
        )
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            // Plik APK do rozdania (zajęcia, testy na telefonach) – podpisany kluczem debug z Android Studio,
            // żeby dało się go zainstalować bez własnego klucza. Do Google Play potrzebny byłby osobny klucz.
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }
}

kotlin {
    compilerOptions {
        jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.activity.compose)
    implementation(libs.androidx.lifecycle.runtime.compose)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.kotlinx.serialization.json)

    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.ui.tooling.preview)
    debugImplementation(libs.androidx.compose.ui.tooling)

    implementation(libs.maplibre.android)
    implementation(libs.play.services.location)

    implementation(platform(libs.firebase.bom))
    implementation(libs.firebase.auth)
    implementation(libs.firebase.firestore)
    implementation(libs.firebase.storage)
    implementation(libs.firebase.messaging)

    // Aparat z podglądem na żywo w ramce ekranu zdobywania (CameraX).
    implementation(libs.androidx.camera.camera2)
    implementation(libs.androidx.camera.lifecycle)
    implementation(libs.androidx.camera.view)

    // Wysyłanie zdjęć w tle – także po zamknięciu aplikacji, gdy wróci zasięg.
    implementation(libs.androidx.work.runtime.ktx)

    testImplementation(libs.junit)
}
