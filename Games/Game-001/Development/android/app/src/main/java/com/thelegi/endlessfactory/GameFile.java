package com.thelegi.endlessfactory;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.Signature;
import java.security.cert.CertificateFactory;
import java.util.Arrays;

/**
 * One downloaded game version: the whole game as a single page, signed with the owner's key.
 * Layout: signature as hex, newline, then the signed part: name, version, needed app shell (one line each), page.
 * No Android code here, so tests/GameFileTest.java checks it on the build machine.
 */
final class GameFile {
    /** Raised when the app itself learns something new that a page may rely on. Pages that need more are ignored. */
    static final int SHELL = 1;
    static final int MAX_BYTES = 5 * 1024 * 1024;
    private static final String NAME = "endless-factory-game";

    final String version, html;
    final long code;

    private GameFile(String version, String html) { this.version = version; this.html = html; this.code = code(version); }

    /** "0.4" -> 4, "1.4" -> 1004. The same rule as versionCode in app/build.gradle. */
    static long code(String version) {
        if (!version.matches("\\d{1,3}\\.\\d{1,3}")) throw new IllegalArgumentException("bad version");
        String[] p = version.split("\\.");
        return Long.parseLong(p[0]) * 1000 + Long.parseLong(p[1]);
    }

    /** "0.5" -> "5", "1.4" stays: the number players see. */
    static String number(String version) { return version.startsWith("0.") ? version.substring(2) : version; }

    /** Returns the game only when the owner signed exactly these bytes. Throws for everything else. */
    static GameFile read(byte[] file, byte[] certificate) throws IOException, GeneralSecurityException {
        int end = indexOf(file, 0);
        if (end < 2 || end > 400 || end % 2 != 0) throw new IOException("no signature");
        byte[] sig = new byte[end / 2];
        for (int i = 0; i < sig.length; i++) {
            int hi = Character.digit(file[2 * i], 16), lo = Character.digit(file[2 * i + 1], 16);
            if (hi < 0 || lo < 0) throw new IOException("no signature");
            sig[i] = (byte) (hi * 16 + lo);
        }
        Signature check = Signature.getInstance("SHA256withECDSA");
        check.initVerify(CertificateFactory.getInstance("X.509").generateCertificate(new ByteArrayInputStream(certificate)).getPublicKey());
        check.update(file, end + 1, file.length - end - 1);
        if (!check.verify(sig)) throw new GeneralSecurityException("not signed by the owner");

        String[] part = new String(Arrays.copyOfRange(file, end + 1, file.length), StandardCharsets.UTF_8).split("\n", 4);
        if (part.length != 4 || !NAME.equals(part[0]) || !part[2].matches("\\d{1,4}")) throw new IOException("not a game file");
        if (Integer.parseInt(part[2]) > SHELL) throw new IOException("needs a newer app");
        try { return new GameFile(part[1], part[3]); }
        catch (IllegalArgumentException e) { throw new IOException("not a game file"); }
    }

    private static int indexOf(byte[] b, int from) {
        for (int i = from; i < b.length; i++) if (b[i] == '\n') return i;
        return -1;
    }

    static byte[] readAll(InputStream in) throws IOException {
        java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
        byte[] buffer = new byte[16384];
        int n;
        while ((n = in.read(buffer)) != -1) {
            if (out.size() + n > MAX_BYTES) throw new IOException("too large");
            out.write(buffer, 0, n);
        }
        return out.toByteArray();
    }
}
