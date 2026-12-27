package com.thelegi.endlessfactory;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.SystemClock;
import android.util.Log;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

import javax.net.ssl.HttpsURLConnection;

/** Keeps the newest game version on the phone. Without internet, or when anything is wrong, the game just stays as it is. */
final class GameUpdates {
    private static final String ADDRESS = "https://github.com/THE-LEGI/ai-gaming-company/releases/latest/download/EndlessFactory.game";
    private static final long PAUSE_MS = 10 * 60 * 1000;

    private final Context context;
    private volatile long lastCheck = -PAUSE_MS;

    GameUpdates(Context context) { this.context = context.getApplicationContext(); }

    private File file() { return new File(context.getFilesDir(), "game.update"); }
    private File offered() { return new File(context.getFilesDir(), "game.offered"); }
    private SharedPreferences prefs() { return context.getSharedPreferences("game", Context.MODE_PRIVATE); }

    private byte[] certificate() throws IOException {
        try (InputStream in = context.getAssets().open("release-cert.pem")) { return GameFile.readAll(in); }
    }

    /** The version packed into the installed app. */
    long builtInCode() {
        try { return GameFile.code(context.getPackageManager().getPackageInfo(context.getPackageName(), 0).versionName); }
        catch (Exception e) { return Long.MAX_VALUE; }
    }

    /** The downloaded game when it is newer than the built-in one and works, otherwise null. */
    GameFile downloaded() {
        if (!file().isFile()) return null;
        // "starting" is still set when this version was opened before and never got as far as showing the game.
        if (!prefs().getBoolean("starting", false)) {
            try (InputStream in = new FileInputStream(file())) {
                GameFile game = GameFile.read(GameFile.readAll(in), certificate());
                if (game.code > builtInCode()) return game;
            } catch (Exception ignored) { }
        }
        file().delete();
        prefs().edit().remove("starting").commit();
        return null;
    }

    /** The player said yes: this version is used from now on. Its signature is checked again at every start. */
    boolean accept() { return offered().isFile() && offered().renameTo(file()); }

    void starting() { prefs().edit().putBoolean("starting", true).commit(); }
    void started() { prefs().edit().remove("starting").commit(); }

    /** True when the last successful check is long enough ago. A failed check does not count. */
    boolean due() { return SystemClock.elapsedRealtime() - lastCheck >= PAUSE_MS; }

    /**
     * Loads the newest version when it is newer than currentCode, otherwise returns null.
     * It is only put aside: without accept() it is never started.
     * Throws when the check failed, for example without internet. Runs in the background.
     */
    GameFile fetchNewer(long currentCode) throws Exception {
        HttpsURLConnection h = null;
        File part = new File(context.getFilesDir(), "game.part");
        try {
            h = (HttpsURLConnection) new URL(ADDRESS).openConnection();
            h.setConnectTimeout(15000);
            h.setReadTimeout(20000);
            h.setRequestProperty("User-Agent", "EndlessFactory");
            if (h.getResponseCode() != HttpURLConnection.HTTP_OK) throw new IOException("HTTP " + h.getResponseCode());
            byte[] bytes;
            try (InputStream in = h.getInputStream()) { bytes = GameFile.readAll(in); }
            GameFile game = GameFile.read(bytes, certificate());
            if (game.code <= currentCode) { lastCheck = SystemClock.elapsedRealtime(); return null; }
            try (FileOutputStream out = new FileOutputStream(part)) { out.write(bytes); out.getFD().sync(); }
            if (!part.renameTo(offered())) throw new IOException("cannot store the update");
            lastCheck = SystemClock.elapsedRealtime();
            Log.i("EndlessFactory", "update stored: " + game.version);
            return game;
        } catch (Exception e) {
            Log.i("EndlessFactory", "update check failed: " + e);
            throw e;
        } finally {
            part.delete();
            if (h != null) h.disconnect();
        }
    }
}
