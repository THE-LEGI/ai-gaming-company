package com.thelegi.endlessfactory;

import android.app.Activity;
import android.app.AlertDialog;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.FrameLayout;

/** Shows the game full screen: the newest downloaded version, or the one packed into the app. */
public class MainActivity extends Activity {
    // Both ways of loading use this address, so both see the same saved game.
    private static final String PAGE = "file:///android_asset/index.html";

    private WebView web;
    private GameUpdates updates;
    private long runningCode, offeredCode;
    private boolean checking, inFront, answerWanted;
    private AlertDialog searching;
    private int tries;
    private static final int[] RETRY_SECONDS = {3, 10, 20, 30, 60, 120};
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Runnable retry = this::lookForUpdate;

    /** What the game page may tell the app. Only pages signed by the owner are ever shown. */
    private final class Bridge {
        @JavascriptInterface public void started() { updates.started(); }
        @JavascriptInterface public void checkForUpdate() { runOnUiThread(() -> check(true)); }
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
        // Android 15 and newer draw apps under the status and navigation bar. The frame keeps the game clear of them.
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(0xFF171D27);
        frame.addView(web);
        if (Build.VERSION.SDK_INT >= 30) frame.setOnApplyWindowInsetsListener((v, insets) -> {
            Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return WindowInsets.CONSUMED;
        });
        setContentView(frame);
        GameFile game = updates.downloaded();
        if (game != null) show(game);
        else { runningCode = updates.builtInCode(); web.loadUrl(PAGE); }
    }

    private void show(GameFile game) {
        updates.starting();
        runningCode = game.code;
        web.loadDataWithBaseURL(PAGE, game.html, "text/html", "utf-8", null);
    }

    private void lookForUpdate() { if (updates.due()) check(false); }

    /** asked = the player pressed the button, so every outcome gets an answer. */
    private void check(boolean asked) {
        if (asked && !answerWanted) {
            answerWanted = true;
            searching = new AlertDialog.Builder(this).setMessage("Ich suche nach einem Update …").setCancelable(false).show();
        }
        if (checking) return;
        checking = true;
        main.removeCallbacks(retry);
        // A version that was put off is offered again when the player asks, not by itself.
        final long current = asked ? runningCode : Math.max(runningCode, offeredCode);
        new Thread(() -> {
            GameFile game = null;
            boolean failed = false;
            try { game = updates.fetchNewer(current); } catch (Exception e) { failed = true; }
            final GameFile found = game;
            final boolean offline = failed;
            runOnUiThread(() -> finished(found, offline));
        }).start();
    }

    private void finished(GameFile found, boolean failed) {
        checking = false;
        boolean answer = answerWanted;
        answerWanted = false;
        if (searching != null) { searching.dismiss(); searching = null; }
        if (isFinishing() || isDestroyed()) return;
        if (found != null) offer(found);
        else if (answer) tell(failed ? "Suche nicht möglich" : "Kein Update",
            failed ? "Ich erreiche GitHub nicht. Prüfe dein Internet und versuche es noch einmal." : "Du hast schon die neueste Version.");
        // Often the phone is just not online yet when the game opens.
        else if (failed && inFront && tries < RETRY_SECONDS.length) main.postDelayed(retry, RETRY_SECONDS[tries++] * 1000L);
    }

    private void tell(String title, String text) {
        new AlertDialog.Builder(this).setTitle(title).setMessage(text).setPositiveButton("OK", null).show();
    }

    private void offer(GameFile game) {
        offeredCode = game.code;
        new AlertDialog.Builder(this)
            .setTitle("Neue Version " + GameFile.number(game.version))
            .setMessage("Möchtest du sie benutzen? Dein Spielstand bleibt.")
            .setPositiveButton("Jetzt starten", (d, w) -> { if (updates.accept()) show(game); })   // leaving the old page makes it save
            .setNegativeButton("Beim nächsten Öffnen", (d, w) -> updates.accept())
            .setNeutralButton("Nicht jetzt", null)
            .show();
    }

    // Pausing tells the page it is hidden, which makes the game save; resuming credits the time away.
    @Override protected void onPause() { inFront = false; main.removeCallbacks(retry); web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); inFront = true; tries = 0; lookForUpdate(); }
    @Override protected void onDestroy() { if (searching != null) searching.dismiss(); web.destroy(); super.onDestroy(); }
}
