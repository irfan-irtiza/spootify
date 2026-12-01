#!/bin/bash
set -e

echo "=== Building Real Signed Spootify Android APK ==="

WORK_DIR="/tmp/spootify-apk-build"
rm -rf "$WORK_DIR"
mkdir -p "$WORK_DIR/src/com/irfan/spootify"
mkdir -p "$WORK_DIR/res/values"
mkdir -p "$WORK_DIR/res/drawable"
mkdir -p "$WORK_DIR/res/xml"
mkdir -p "$WORK_DIR/obj"
mkdir -p "$WORK_DIR/bin"

# 1. Generate Keystore if not exists
KEYSTORE="/opt/android-sdk/spootify.keystore"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -v \
    -keystore "$KEYSTORE" \
    -alias spootify \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -storepass "${SPOOTIFY_KEYSTORE_PASS:?Set SPOOTIFY_KEYSTORE_PASS}" \
    -keypass "${SPOOTIFY_KEYSTORE_PASS:?Set SPOOTIFY_KEYSTORE_PASS}" \
    -dname "CN=Spootify, OU=Music, O=irfan, L=Global, ST=Global, C=US"
fi

# 2. Copy launcher icon from public/pwa-192x192.png
cp /workspace/public/pwa-192x192.png "$WORK_DIR/res/drawable/icon.png" 2>/dev/null || cp /app/applet/public/pwa-192x192.png "$WORK_DIR/res/drawable/icon.png"

# 3. Create AndroidManifest.xml
cat << 'EOF' > "$WORK_DIR/AndroidManifest.xml"
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.irfan.spootify"
    android:versionCode="300"
    android:versionName="3.0.0">

    <uses-sdk android:minSdkVersion="21" android:targetSdkVersion="34" />

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />

    <application
        android:label="Spootify"
        android:icon="@drawable/icon"
        android:allowBackup="true"
        android:theme="@android:style/Theme.NoTitleBar"
        android:hardwareAccelerated="true"
        android:usesCleartextTraffic="true">

        <activity
            android:name=".MainActivity"
            android:label="Spootify"
            android:configChanges="orientation|screenSize|keyboardHidden|screenLayout"
            android:windowSoftInputMode="adjustResize"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
EOF

# 4. Create strings.xml
cat << 'EOF' > "$WORK_DIR/res/values/strings.xml"
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">Spootify</string>
</resources>
EOF

# 5. Create MainActivity.java with robust WebView, HTML5 Audio, MediaSession, WakeLock, and Back Button support
cat << 'EOF' > "$WORK_DIR/src/com/irfan/spootify/MainActivity.java"
package com.irfan.spootify;

import android.app.Activity;
import android.app.Dialog;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Message;
import android.os.PowerManager;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

public class MainActivity extends Activity {
    private WebView webView;
    private Dialog popupDialog;
    private PowerManager.WakeLock wakeLock;
    private static final String APP_URL = "https://ais-pre-oefu5qy672n24vo6cvtdl3-791327057079.asia-northeast1.run.app/?apk=1";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Spotify Dark System UI Bar
        try {
            Window window = getWindow();
            window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
            window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                window.setStatusBarColor(Color.parseColor("#121212"));
                window.setNavigationBarColor(Color.parseColor("#000000"));
            }
        } catch (Throwable ignored) {}

        // Keep CPU awake for background audio playback
        try {
            PowerManager powerManager = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (powerManager != null) {
                wakeLock = powerManager.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "Spootify::AudioWakeLock");
                wakeLock.setReferenceCounted(false);
                wakeLock.acquire(10 * 60 * 1000L); // 10 minutes sliding window
            }
        } catch (Throwable ignored) {}

        FrameLayout layout = new FrameLayout(this);
        layout.setBackgroundColor(Color.parseColor("#121212"));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#121212"));
        layout.addView(webView, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));

        setContentView(layout);
        setupWebView();

        if (savedInstanceState == null) {
            webView.loadUrl(APP_URL);
        } else {
            webView.restoreState(savedInstanceState);
        }
    }

    private void setupWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        settings.setSupportMultipleWindows(true);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        }

        String customUserAgent = settings.getUserAgentString() + " SpootifyAPK/3.0.0 Mobile";
        settings.setUserAgentString(customUserAgent);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url.startsWith("https://ais-") || 
                    url.contains("asia-northeast1.run.app") || 
                    url.contains("firebaseapp.com") || 
                    url.contains("web.app") || 
                    url.contains("accounts.google.com") || 
                    url.contains("google.com/accounts")) {
                    return false;
                }
                try {
                    Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    startActivity(intent);
                    return true;
                } catch (Exception e) {
                    return false;
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    return shouldOverrideUrlLoading(view, request.getUrl().toString());
                }
                return false;
            }

            @Override
            public void onReceivedError(WebView view, int errorCode, String description, String failingUrl) {
                showOfflineError(view);
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && request.isForMainFrame()) {
                    showOfflineError(view);
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    request.grant(request.getResources());
                }
            }

            @Override
            public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, Message resultMsg) {
                final WebView popWebView = new WebView(MainActivity.this);
                WebSettings popSettings = popWebView.getSettings();
                popSettings.setJavaScriptEnabled(true);
                popSettings.setDomStorageEnabled(true);
                popSettings.setUserAgentString(settings.getUserAgentString());

                popupDialog = new Dialog(MainActivity.this, android.R.style.Theme_Black_NoTitleBar_Fullscreen);
                popupDialog.setContentView(popWebView);
                popupDialog.show();

                popWebView.setWebChromeClient(new WebChromeClient() {
                    @Override
                    public void onCloseWindow(WebView window) {
                        if (popupDialog != null && popupDialog.isShowing()) {
                            popupDialog.dismiss();
                        }
                    }
                });

                popWebView.setWebViewClient(new WebViewClient() {
                    @Override
                    public boolean shouldOverrideUrlLoading(WebView v, String url) {
                        if (url.startsWith("https://ais-") || url.contains("run.app")) {
                            if (popupDialog != null && popupDialog.isShowing()) {
                                popupDialog.dismiss();
                            }
                            webView.loadUrl(url);
                            return true;
                        }
                        return false;
                    }
                });

                WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
                transport.setWebView(popWebView);
                resultMsg.sendToTarget();
                return true;
            }

            @Override
            public boolean onConsoleMessage(ConsoleMessage consoleMessage) {
                return true;
            }
        });
    }

    private void showOfflineError(WebView view) {
        String errorHtml = "<html><head><meta name='viewport' content='width=device-width, initial-scale=1.0'>" +
            "<style>body{background:#121212;color:white;font-family:sans-serif;display:flex;flex-direction:column;" +
            "align-items:center;justify-content:center;height:100vh;margin:0;text-align:center;padding:24px;}" +
            "h1{font-size:24px;font-weight:900;color:#1ed760;margin-bottom:8px;}" +
            "p{color:#b3b3b3;font-size:14px;line-height:1.5;max-width:320px;margin-bottom:24px;}" +
            "button{background:#1ed760;color:#000000;border:none;padding:12px 32px;border-radius:24px;" +
            "font-weight:bold;font-size:14px;cursor:pointer;box-shadow:0 4px 15px rgba(30,215,96,0.4);}</style></head>" +
            "<body><h1>Spootify</h1><p>Connecting to Spootify Hi-Fi Audio servers...</p>" +
            "<button onclick='location.reload()'>Reconnect</button></body></html>";
        view.loadDataWithBaseURL(null, errorHtml, "text/html", "UTF-8", null);
    }

    @Override
    public void onBackPressed() {
        if (popupDialog != null && popupDialog.isShowing()) {
            popupDialog.dismiss();
            return;
        }
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onPause() {
        super.onPause();
        // Do not pause webView timers so audio keeps playing in background
    }

    @Override
    protected void onDestroy() {
        if (wakeLock != null && wakeLock.isHeld()) {
            try { wakeLock.release(); } catch (Throwable ignored) {}
        }
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }
}
EOF

# 6. Run aapt to compile Android resources and create unaligned base APK
echo "==> Running aapt package..."
aapt package -f -m \
    -J "$WORK_DIR/src" \
    -M "$WORK_DIR/AndroidManifest.xml" \
    -S "$WORK_DIR/res" \
    -I /opt/android-sdk/android.jar

# 7. Compile Java source files with javac
echo "==> Compiling Java sources with javac..."
javac -source 1.8 -target 1.8 \
    -bootclasspath /opt/android-sdk/android.jar \
    -cp "/opt/android-sdk/android.jar:$WORK_DIR/src" \
    -d "$WORK_DIR/obj" \
    $(find "$WORK_DIR/src" -name "*.java")

# 8. Run official Google D8 compiler to generate classes.dex
echo "==> Running Google D8 dex compiler..."
java -cp /opt/android-sdk/r8.jar com.android.tools.r8.D8 \
    --lib /opt/android-sdk/android.jar \
    --release \
    --min-api 21 \
    --output "$WORK_DIR/bin" \
    $(find "$WORK_DIR/obj" -name "*.class")

# 9. Create raw APK with AndroidManifest.xml and resources
echo "==> Packaging base APK..."
aapt package -f \
    -M "$WORK_DIR/AndroidManifest.xml" \
    -S "$WORK_DIR/res" \
    -I /opt/android-sdk/android.jar \
    -F "$WORK_DIR/bin/unsigned.apk"

# 10. Add classes.dex into the APK
echo "==> Adding classes.dex..."
cd "$WORK_DIR/bin"
aapt add unsigned.apk classes.dex
cd -

# 11. Run zipalign 4
echo "==> Running zipalign..."
zipalign -v -p 4 "$WORK_DIR/bin/unsigned.apk" "$WORK_DIR/bin/aligned.apk"

# 12. Sign with apksigner (V1 + V2 + V3 Signature Schemes)
echo "==> Signing with apksigner..."
apksigner sign \
    --ks "$KEYSTORE" \
    --ks-key-alias spootify \
    --ks-pass "pass:${SPOOTIFY_KEYSTORE_PASS:?Set SPOOTIFY_KEYSTORE_PASS}" \
    --key-pass "pass:${SPOOTIFY_KEYSTORE_PASS:?Set SPOOTIFY_KEYSTORE_PASS}" \
    --out "$WORK_DIR/bin/Spootify.apk" \
    "$WORK_DIR/bin/aligned.apk"

# 13. Verify APK signature
echo "==> Verifying APK..."
apksigner verify -v "$WORK_DIR/bin/Spootify.apk"

# 14. Copy to public/ and dist/
APPLET_DIR="$PWD"
mkdir -p "$APPLET_DIR/public" "$APPLET_DIR/dist"
cp -f "$WORK_DIR/bin/Spootify.apk" "$APPLET_DIR/public/Spootify.apk"
cp -f "$WORK_DIR/bin/Spootify.apk" "$APPLET_DIR/public/spootify.apk"
cp -f "$WORK_DIR/bin/Spootify.apk" "$APPLET_DIR/dist/Spootify.apk" 2>/dev/null || true
cp -f "$WORK_DIR/bin/Spootify.apk" "$APPLET_DIR/dist/spootify.apk" 2>/dev/null || true

echo "=== APK Successfully Built and Verified ==="
ls -lh "$APPLET_DIR/public/Spootify.apk"
