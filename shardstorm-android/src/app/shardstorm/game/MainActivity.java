package app.shardstorm.game;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Vibrator;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Shardstorm for Android: one full-screen WebView running the web game.
 *
 * The game files ship in the APK under assets/game and are served from a
 * private https address, so the page gets a normal secure origin and works
 * with no internet at all. window.AndroidHost is the bridge the game's
 * js/host.js looks for: it stores the save in SharedPreferences, drives the
 * vibration motor and keeps the screen on during a run. The activity sends
 * back pause, resume and back.
 */
public class MainActivity extends Activity {

    // Reserved for apps to serve their own files; it never reaches the network.
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + ASSET_HOST + "/game/index.html";
    private static final String SAVE_KEY = "shardstorm-save-v1";
    private static final int SHELL = Color.rgb(0x07, 0x06, 0x1A);

    private WebView web;
    private SharedPreferences prefs;
    private Vibrator vibrator;
    private volatile boolean overlayOpen;
    // Safe-area insets in CSS pixels: top, right, bottom, left.
    private final float[] insets = new float[4];

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences("shardstorm", MODE_PRIVATE);
        vibrator = (Vibrator) getSystemService(VIBRATOR_SERVICE);
        drawIntoCutout();

        web = new WebView(this);
        web.setBackgroundColor(SHELL);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        // Long presses belong to the joystick, not text selection.
        web.setOnLongClickListener(new View.OnLongClickListener() {
            @Override
            public boolean onLongClick(View v) {
                return true;
            }
        });
        web.setLongClickable(false);
        web.setHapticFeedbackEnabled(false);
        web.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                readCutout(in);
                return v.onApplyWindowInsets(in);
            }
        });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);

        web.setWebViewClient(new GameClient());
        web.addJavascriptInterface(new Bridge(), "AndroidHost");
        setContentView(web);
        hideSystemBars();
        web.loadUrl(START_URL);
    }

    @Override
    protected void onResume() {
        super.onResume();
        hideSystemBars();
        web.onResume();
        send("resume");
    }

    @Override
    protected void onPause() {
        send("pause"); // the game pauses the run and saves right away
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    @Override
    public void onBackPressed() {
        // In a run or a sub-screen, back pauses or goes up a level instead of leaving.
        if (overlayOpen) {
            send("back");
            return;
        }
        super.onBackPressed();
    }

    private void send(String type) {
        if (web == null) return;
        web.evaluateJavascript("window.SS && SS.host && SS.host.receive({t: '" + type + "'});", null);
    }

    // Full-screen game: hide the status and navigation bars until the player swipes.
    @SuppressWarnings("deprecation")
    private void hideSystemBars() {
        if (web == null) return;
        web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    // Android 9+: use the whole screen, including beside a camera notch.
    // The APK compiles against an older SDK, so set the field by reflection.
    private void drawIntoCutout() {
        if (Build.VERSION.SDK_INT < 28) return;
        try {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            WindowManager.LayoutParams.class.getField("layoutInDisplayCutoutMode").setInt(lp, 1); // SHORT_EDGES
            getWindow().setAttributes(lp);
        } catch (Exception e) {
            // older or unusual builds simply keep the default
        }
    }

    // Tell the page how much of each edge a notch covers, so the HUD stays clear of it.
    private void readCutout(WindowInsets in) {
        if (Build.VERSION.SDK_INT < 28) return;
        try {
            Object cutout = WindowInsets.class.getMethod("getDisplayCutout").invoke(in);
            float d = getResources().getDisplayMetrics().density;
            float top = 0, right = 0, bottom = 0, left = 0;
            if (cutout != null) {
                Class<?> c = cutout.getClass();
                top = (Integer) c.getMethod("getSafeInsetTop").invoke(cutout) / d;
                right = (Integer) c.getMethod("getSafeInsetRight").invoke(cutout) / d;
                bottom = (Integer) c.getMethod("getSafeInsetBottom").invoke(cutout) / d;
                left = (Integer) c.getMethod("getSafeInsetLeft").invoke(cutout) / d;
            }
            insets[0] = top;
            insets[1] = right;
            insets[2] = bottom;
            insets[3] = left;
            pushInsets();
        } catch (Exception e) {
            // no cutout information: the page's own env() values stand
        }
    }

    private void pushInsets() {
        if (web == null) return;
        String js = String.format(Locale.US,
                "(function(s){s.setProperty('--st','max(env(safe-area-inset-top,0px),%.1fpx)');"
                        + "s.setProperty('--sr','max(env(safe-area-inset-right,0px),%.1fpx)');"
                        + "s.setProperty('--sb','max(env(safe-area-inset-bottom,0px),%.1fpx)');"
                        + "s.setProperty('--sl','max(env(safe-area-inset-left,0px),%.1fpx)');})(document.documentElement.style);",
                insets[0], insets[1], insets[2], insets[3]);
        web.evaluateJavascript(js, null);
    }

    /** Serves assets/ at https://appassets.androidplatform.net/ and keeps other links out of the app. */
    private final class GameClient extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if (!ASSET_HOST.equals(url.getHost())) return null;
            String path = url.getPath();
            if (path == null || path.contains("..")) return notFound();
            if (path.startsWith("/")) path = path.substring(1);
            try {
                InputStream in = getAssets().open(path);
                Map<String, String> headers = new HashMap<>();
                headers.put("Cache-Control", "no-cache");
                headers.put("Access-Control-Allow-Origin", "*");
                return new WebResourceResponse(mimeType(path), null, 200, "OK", headers, in);
            } catch (IOException e) {
                return notFound();
            }
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            pushInsets();
        }

        @Override
        @SuppressWarnings("deprecation")
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            Uri uri = Uri.parse(url);
            if (ASSET_HOST.equals(uri.getHost())) return false;
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));
            } catch (Exception e) {
                // no browser available; stay put
            }
            return true;
        }

        private WebResourceResponse notFound() {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found",
                    new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
        }

        private String mimeType(String path) {
            if (path.endsWith(".html")) return "text/html";
            if (path.endsWith(".js")) return "text/javascript";
            if (path.endsWith(".css")) return "text/css";
            if (path.endsWith(".png")) return "image/png";
            if (path.endsWith(".svg")) return "image/svg+xml";
            if (path.endsWith(".woff2")) return "font/woff2";
            if (path.endsWith(".json") || path.endsWith(".webmanifest")) return "application/json";
            return "application/octet-stream";
        }
    }

    /** Exposed to the page as window.AndroidHost. Called on a WebView background thread. */
    private final class Bridge {
        @JavascriptInterface
        public String loadSave() {
            return prefs.getString(SAVE_KEY, null);
        }

        @JavascriptInterface
        public void writeSave(String json) {
            prefs.edit().putString(SAVE_KEY, json).apply();
        }

        @JavascriptInterface
        public void setOverlay(boolean open) {
            overlayOpen = open;
        }

        @JavascriptInterface
        public void keepAwake(final boolean on) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        }

        @JavascriptInterface
        @SuppressWarnings("deprecation")
        public void haptic(String style) {
            if (vibrator == null || !vibrator.hasVibrator()) return;
            if (Build.VERSION.SDK_INT >= 29 && playPredefined(style)) return;
            if ("success".equals(style)) {
                vibrator.vibrate(new long[] {0, 18, 70, 18}, -1);
            } else if ("selection".equals(style)) {
                vibrator.vibrate(8);
            } else if ("light".equals(style)) {
                vibrator.vibrate(14);
            } else if ("medium".equals(style)) {
                vibrator.vibrate(24);
            } else {
                vibrator.vibrate(50);
            }
        }

        // Android 10+ has tuned "tick"/"click" effects that feel much better
        // than raw buzzes. Reach them by reflection: VibrationEffect.createPredefined(id).
        private boolean playPredefined(String style) {
            int id;
            if ("selection".equals(style)) id = 2;      // EFFECT_TICK
            else if ("light".equals(style)) id = 0;     // EFFECT_CLICK
            else if ("medium".equals(style)) id = 5;    // EFFECT_HEAVY_CLICK
            else if ("success".equals(style)) id = 1;   // EFFECT_DOUBLE_CLICK
            else return false;                          // heavy: a longer buzz reads better
            try {
                Class<?> effectClass = Class.forName("android.os.VibrationEffect");
                Object effect = effectClass.getMethod("createPredefined", int.class).invoke(null, id);
                Vibrator.class.getMethod("vibrate", effectClass).invoke(vibrator, effect);
                return true;
            } catch (Exception e) {
                return false;
            }
        }
    }
}
