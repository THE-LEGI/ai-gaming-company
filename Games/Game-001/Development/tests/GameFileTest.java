package com.thelegi.endlessfactory;

import java.nio.charset.StandardCharsets;
import java.nio.file.*;

/** Run by tests/gamefile.sh: args = certificate, good file, file signed with another key, file that needs a newer app. */
public class GameFileTest {
    interface Call { Object run() throws Exception; }
    static void refused(String what, Call c) {
        try { c.run(); } catch (Exception e) { return; }
        throw new AssertionError("accepted: " + what);
    }
    static void check(boolean ok, String what) { if (!ok) throw new AssertionError(what); }

    public static void main(String[] a) throws Exception {
        byte[] cert = Files.readAllBytes(Path.of(a[0])), good = Files.readAllBytes(Path.of(a[1]));
        GameFile g = GameFile.read(good, cert);
        check(g.version.equals(a[4]), "version");
        check(g.html.startsWith("<!DOCTYPE html>") && g.html.trim().endsWith("</html>") && g.html.contains("Verfügbar"), "page complete");
        check(GameFile.code("0.4") == 4 && GameFile.code("1.4") == 1004, "codes");
        byte[] changed = good.clone();
        changed[changed.length - 20] ^= 1;
        refused("one changed byte", () -> GameFile.read(changed, cert));
        refused("cut off", () -> GameFile.read(java.util.Arrays.copyOf(good, good.length - 1), cert));
        refused("other key", () -> GameFile.read(Files.readAllBytes(Path.of(a[2])), cert));
        refused("needs a newer app", () -> GameFile.read(Files.readAllBytes(Path.of(a[3])), cert));
        refused("empty", () -> GameFile.read(new byte[0], cert));
        refused("web page instead of a game", () -> GameFile.read("<html>\nNot found".getBytes(StandardCharsets.UTF_8), cert));
        System.out.println("game file test passed");
    }
}
