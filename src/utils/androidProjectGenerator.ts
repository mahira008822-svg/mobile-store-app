import type { ZipFileEntry } from "./zipBuilder.ts";

const JAVA_KEYWORDS = new Set([
  "abstract", "assert", "boolean", "break", "byte", "case", "catch", "char",
  "class", "const", "continue", "default", "do", "double", "else", "enum",
  "extends", "final", "finally", "float", "for", "goto", "if", "implements",
  "import", "instanceof", "int", "interface", "long", "native", "new",
  "package", "private", "protected", "public", "return", "short", "static",
  "strictfp", "super", "switch", "synchronized", "this", "throw", "throws",
  "transient", "try", "void", "volatile", "while", "true", "false", "null",
]);

export function sanitizePackageId(raw: string): string {
  const parts = raw
    .toLowerCase()
    .split(".")
    .map((part) => part.replace(/[^a-z0-9_]/g, ""))
    .filter(Boolean)
    .map((part) => {
      const prefixed = /^[a-z]/.test(part) ? part : `app_${part}`;
      return JAVA_KEYWORDS.has(prefixed) ? `${prefixed}_app` : prefixed;
    });

  if (parts.length < 2) {
    return `com.aiappmaker.${parts[0] || "myapp"}`;
  }
  return parts.join(".");
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export interface AndroidProjectOptions {
  appName: string;
  packageId: string;
  versionName: string;
  themeColor: string;
  htmlCode: string;
}

export function buildAndroidProjectFiles(
  options: AndroidProjectOptions
): ZipFileEntry[] {
  const cleanName = options.appName.trim() || "AI App Maker App";
  const cleanPackage = sanitizePackageId(options.packageId);
  const cleanVersion = options.versionName.trim() || "1.0.0";
  const cleanColor = /^#[0-9a-fA-F]{6}$/.test(options.themeColor.trim())
    ? options.themeColor.trim()
    : "#2563EB";
  const packagePath = cleanPackage.replace(/\./g, "/");

  const settingsGradle = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "${cleanName.replace(/"/g, "")}"
include ':app'
`;

  const rootBuildGradle = `plugins {
    id 'com.android.application' version '8.3.2' apply false
}
`;

  const gradleProperties = `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
android.nonTransitiveRClass=true
`;

  const appBuildGradle = `plugins {
    id 'com.android.application'
}

android {
    namespace '${cleanPackage}'
    compileSdk 34

    defaultConfig {
        applicationId '${cleanPackage}'
        minSdk 24
        targetSdk 34
        versionCode 1
        versionName '${cleanVersion.replace(/'/g, "")}'
    }

    buildTypes {
        release {
            minifyEnabled false
        }
    }

    compileOptions {
        sourceCompatibility JavaVersion.VERSION_17
        targetCompatibility JavaVersion.VERSION_17
    }
}

dependencies {
    implementation 'androidx.appcompat:appcompat:1.6.1'
}
`;

  const manifestXml = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <application
        android:allowBackup="true"
        android:icon="@drawable/ic_launcher"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/Theme.App"
        android:usesCleartextTraffic="true">
        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|screenSize|keyboardHidden"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>

</manifest>
`;

  const mainActivityJava = `package ${cleanPackage};

import android.annotation.SuppressLint;
import android.os.Bundle;
import android.view.KeyEvent;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.appcompat.app.AppCompatActivity;

public class MainActivity extends AppCompatActivity {
    private WebView webView;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setDatabaseEnabled(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);

        webView.setWebViewClient(new WebViewClient());
        webView.setWebChromeClient(new WebChromeClient());
        webView.loadUrl("file:///android_asset/index.html");

        setContentView(webView);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK && webView != null && webView.canGoBack()) {
            webView.goBack();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }
}
`;

  const stringsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">${escapeXml(cleanName)}</string>
</resources>
`;

  const stylesXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.App" parent="Theme.AppCompat.Light.NoActionBar">
        <item name="colorPrimary">${cleanColor}</item>
        <item name="colorPrimaryDark">${cleanColor}</item>
        <item name="android:statusBarColor">${cleanColor}</item>
    </style>
</resources>
`;

  const launcherIconXml = `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="${cleanColor}"
        android:pathData="M24,0 L84,0 Q108,0 108,24 L108,84 Q108,108 84,108 L24,108 Q0,108 0,84 L0,24 Q0,0 24,0 Z" />
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M54,28 L76,78 L66,78 L61,66 L47,66 L42,78 L32,78 Z M54,43 L49,57 L59,57 Z" />
</vector>
`;

  const githubWorkflowYml = `name: Build Android APK

on:
  workflow_dispatch:
  push:
    branches: [ main, master ]

jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout project
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Setup Android SDK
        uses: android-actions/setup-android@v3

      - name: Setup Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.7'

      - name: Build Debug APK
        run: gradle assembleDebug --no-daemon

      - name: Upload installable APK
        uses: actions/upload-artifact@v4
        with:
          name: ${cleanPackage}-apk
          path: app/build/outputs/apk/debug/app-debug.apk
`;

  const readmeTxt = `${cleanName} — Android APK Project
Package ID: ${cleanPackage}
Version: ${cleanVersion}

OPTION 1 (Without PC — Free Cloud APK via GitHub Actions):
1. Unzip this folder and upload the files to a GitHub repository.
2. Open the repository on GitHub -> tap "Actions" -> "Build Android APK" -> "Run workflow".
3. After ~90 seconds, download the "${cleanPackage}-apk" artifact and install app-debug.apk on your Android phone.

OPTION 2 (On PC / Android Studio):
1. Open this folder in Android Studio OR run: gradle assembleDebug
2. Find the APK at: app/build/outputs/apk/debug/app-debug.apk
3. For Google Play Store release bundle (.aab), run: gradle bundleRelease
`;

  return [
    { name: "settings.gradle", content: settingsGradle },
    { name: "build.gradle", content: rootBuildGradle },
    { name: "gradle.properties", content: gradleProperties },
    { name: "app/build.gradle", content: appBuildGradle },
    { name: "app/src/main/AndroidManifest.xml", content: manifestXml },
    { name: `app/src/main/java/${packagePath}/MainActivity.java`, content: mainActivityJava },
    { name: "app/src/main/res/values/strings.xml", content: stringsXml },
    { name: "app/src/main/res/values/styles.xml", content: stylesXml },
    { name: "app/src/main/res/drawable/ic_launcher.xml", content: launcherIconXml },
    { name: "app/src/main/assets/index.html", content: options.htmlCode },
    { name: ".github/workflows/build-apk.yml", content: githubWorkflowYml },
    { name: "README.txt", content: readmeTxt },
  ];
}
