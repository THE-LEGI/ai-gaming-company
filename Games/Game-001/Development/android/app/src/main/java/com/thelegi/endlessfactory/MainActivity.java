package com.thelegi.endlessfactory;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebSettings;
import android.webkit.WebView;

/** Shows the game (the files of the web folder, packed into the app) full screen. */
public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        web.setBackgroundColor(0xFF171D27);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);  // the game is written in JavaScript
        settings.setDomStorageEnabled(true);  // the game saves into the app's own storage
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    // Pausing tells the page it is hidden, which makes the game save; resuming credits the time away.
    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
