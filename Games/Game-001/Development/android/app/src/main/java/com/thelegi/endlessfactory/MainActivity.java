package com.thelegi.endlessfactory;

import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;

/** Shows the game full screen: the newest downloaded version, or the one packed into the app. */
public class MainActivity extends Activity {
    // Both ways of loading use this address, so both see the same saved game.
    private static final String PAGE = "file:///android_asset/index.html";

    private WebView web;
    private GameUpdates updates;
    private long runningCode;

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
        if (!updates.due()) return;
        final long current = runningCode;
        new Thread(() -> {
            GameFile game = updates.fetchNewer(current);
            if (game != null) runOnUiThread(() -> offer(game));
        }).start();
    }

    private void offer(GameFile game) {
        if (isFinishing() || isDestroyed()) return;
        new AlertDialog.Builder(this)
            .setTitle("Neue Version " + game.version)
            .setMessage("Das Update ist schon geladen. Dein Spielstand bleibt.")
            .setPositiveButton("Jetzt starten", (d, w) -> show(game))   // leaving the old page makes it save
            .setNegativeButton("Beim nächsten Öffnen", null)
            .show();
    }

    // Pausing tells the page it is hidden, which makes the game save; resuming credits the time away.
    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); lookForUpdate(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
