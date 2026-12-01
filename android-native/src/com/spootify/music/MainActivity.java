package com.spootify.music;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.util.Log;
import android.view.Display;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final String TAG = "SpootifyMainActivity";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        Thread.setDefaultUncaughtExceptionHandler((thread, throwable) ->
            Log.e(TAG, "Uncaught exception on thread: " + thread.getName(), throwable)
        );
        registerPlugin(MusicPlugin.class);
        super.onCreate(savedInstanceState);

        try {
            Display display;
            if (Build.VERSION.SDK_INT >= 30) {
                display = getDisplay();
            } else {
                display = getWindowManager().getDefaultDisplay();
            }
            if (display != null) {
                Display.Mode[] modes = display.getSupportedModes();
                Display.Mode highestMode = null;
                float maxRate = 60.0f;
                for (Display.Mode m : modes) {
                    if (m.getRefreshRate() > maxRate) {
                        highestMode = m;
                        maxRate = m.getRefreshRate();
                    }
                }
                if (highestMode != null) {
                    WindowManager.LayoutParams lp = getWindow().getAttributes();
                    lp.preferredDisplayModeId = highestMode.getModeId();
                    getWindow().setAttributes(lp);
                    Log.i(TAG, "Adapted native display refresh rate to: " + maxRate + "Hz");
                }
            }
        } catch (Exception e) {
            Log.w(TAG, "Display refresh rate adaptation notice: " + e.getMessage());
        }

        try {
            WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
            getWindow().setStatusBarColor(0);
            getWindow().setNavigationBarColor(0);
            if (Build.VERSION.SDK_INT >= 28) {
                getWindow().getAttributes().layoutInDisplayCutoutMode = 1;
            }
            if (Build.VERSION.SDK_INT >= 29) {
                getWindow().setNavigationBarContrastEnforced(false);
                getWindow().setStatusBarContrastEnforced(false);
            }
            WindowInsetsControllerCompat insetsController = WindowCompat.getInsetsController(
                getWindow(),
                getWindow().getDecorView()
            );
            if (insetsController != null) {
                insetsController.setAppearanceLightStatusBars(false);
                insetsController.setAppearanceLightNavigationBars(false);
            }
            ViewCompat.setOnApplyWindowInsetsListener(
                getWindow().getDecorView(),
                (v, insets) -> {
                    Insets sb = insets.getInsets(WindowInsetsCompat.Type.statusBars());
                    Insets cutout = insets.getInsets(WindowInsetsCompat.Type.displayCutout());
                    int topPx = Math.max(sb.top, cutout.top);
                    float density = getResources().getDisplayMetrics().density;
                    int topDp = Math.round(topPx / density);
                    if (getBridge() != null && getBridge().getWebView() != null) {
                        getBridge().getWebView().post(() ->
                            getBridge().getWebView().evaluateJavascript(
                                "document.documentElement.style.setProperty('--android-status-bar-height', '"
                                    + Math.max(topDp, 36)
                                    + "px');",
                                null
                            )
                        );
                    }
                    return insets;
                }
            );
        } catch (Exception e) {
            Log.w(TAG, "WindowInsets configuration notice: " + e.getMessage());
        }

        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                WebView webView = getBridge().getWebView();
                webView.setLayerType(2, null);
                webView.setOverScrollMode(2);
                webView.setVerticalScrollBarEnabled(false);
                webView.setHorizontalScrollBarEnabled(false);

                WebSettings settings = webView.getSettings();
                settings.setDomStorageEnabled(true);
                settings.setDatabaseEnabled(true);
                settings.setMediaPlaybackRequiresUserGesture(false);
                settings.setJavaScriptCanOpenWindowsAutomatically(true);
                settings.setJavaScriptEnabled(true);
                settings.setCacheMode(WebSettings.LOAD_DEFAULT);
                settings.setOffscreenPreRaster(true);
                settings.setMixedContentMode(0);

                CookieManager cookieManager = CookieManager.getInstance();
                cookieManager.setAcceptCookie(true);
                cookieManager.setAcceptThirdPartyCookies(webView, true);
            }
        } catch (Exception e) {
            Log.w(TAG, "WebView configuration notice: " + e.getMessage());
        }
    }

    @Override
    public void onPause() {
        super.onPause();
        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().onResume();
                getBridge().getWebView().resumeTimers();
            }
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onStop() {
        super.onStop();
        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().onResume();
                getBridge().getWebView().resumeTimers();
            }
        } catch (Exception ignored) {
        }
    }

    public void promptAllBackgroundPermissions() {
        if (isFinishing() || isDestroyed()) {
            return;
        }
        try {
            if (Build.VERSION.SDK_INT >= 33) {
                if (checkSelfPermission("android.permission.POST_NOTIFICATIONS") != 0) {
                    requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 1001);
                }
            }
        } catch (Exception e) {
            Log.w(TAG, "Notification permission request notice: " + e.getMessage());
        }

        try {
            PowerManager pm = (PowerManager) getSystemService("power");
            if (pm != null && !pm.isIgnoringBatteryOptimizations(getPackageName())) {
                Intent intent = new Intent("android.settings.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS");
                intent.setData(Uri.parse("package:" + getPackageName()));
                startActivity(intent);
            }
        } catch (Exception e) {
            try {
                Intent fallback = new Intent("android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS");
                startActivity(fallback);
            } catch (Exception ignored) {
            }
        }
    }
}
