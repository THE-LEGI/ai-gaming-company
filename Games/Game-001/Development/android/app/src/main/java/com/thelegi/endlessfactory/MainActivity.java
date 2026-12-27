package com.thelegi.endlessfactory;

import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;

/** Shows the game full screen: the newest downloaded version, or the one packed into the app. */
public class MainActivity extends Activity {
    // Both ways of loading use this address, so both see the same saved game.
    private static final String PAGE = "file:///android_asset/index.html";

    private WebView web;
    private GameUpdates updates;
    private long runningCode, offeredCode;
    private boolean checking, inFront;
    private int tries;
    private static final int[] RETRY_SECONDS = {3, 10, 20, 30, 60, 120};
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Runnable retry = this::lookForUpdate;

    /** What the game page may tell the app. Only pages signed by the owner are ever shown. */
    private final class Bridge {
        @JavascriptInterface public void started() { updates.started(); }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        updates = new GameUpdates(this);
        web = new WebView(this);
        web.setBackgroundColor(0xFF171D27);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);  // the game is written in JavaScript
        settings.setDomStorageEnabled(true);  // the game saves into the app's own storage
        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        setContentView(web);
        GameFile game = updates.downloaded();
        if (game != null) show(game);
        else { runningCode = updates.builtInCode(); web.loadUrl(PAGE); }
    }

    private void show(GameFile game) {
        updates.starting();
        runningCode = game.code;
        web.loadDataWithBaseURL(PAGE, game.html, "text/html", "utf-8", null);
    }

    private void lookForUpdate() {
        if (checking || !updates.due()) return;
        checking = true;
        final long current = Math.max(runningCode, offeredCode);
        new Thread(() -> {
            GameFile game = null;
            boolean failed = false;
            try { game = updates.fetchNewer(current); } catch (Exception e) { failed = true; }
            final GameFile found = game;
            final boolean again = failed;
            runOnUiThread(() -> {
                checking = false;
                if (found != null) offer(found);
                // Often the phone is just not online yet when the game opens.
                else if (again && inFront && tries < RETRY_SECONDS.length) main.postDelayed(retry, RETRY_SECONDS[tries++] * 1000L);
            });
        }).start();
    }

    private void offer(GameFile game) {
        if (isFinishing() || isDestroyed()) return;
        offeredCode = game.code;
        new AlertDialog.Builder(this)
            .setTitle("Neue Version " + game.version)
            .setMessage("Das Update ist schon geladen. Dein Spielstand bleibt.")
            .setPositiveButton("Jetzt starten", (d, w) -> show(game))   // leaving the old page makes it save
            .setNegativeButton("Beim nächsten Öffnen", null)
            .show();
    }

    // Pausing tells the page it is hidden, which makes the game save; resuming credits the time away.
    @Override protected void onPause() { inFront = false; main.removeCallbacks(retry); web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); inFront = true; tries = 0; lookForUpdate(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
