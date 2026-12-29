---
title: "TASK-003 — Befunde (kurz, deutsch)"
tags: [endless-factory, befunde]
---
# TASK-003 — Mine und Fördertechnik: Befunde

Stand: **READY FOR REVIEW**, 2026-12-29. Nichts veröffentlicht, Spiel 8.1 unberührt, keine Kosten. Nichts auf einem Handy geprüft.

## Was jetzt da ist
- Mine Stufe 40–59 kommt aus dem neu gebauten Blender-Modell (006). Normale Ansicht und Innenansicht.
- Alle beweglichen Teile hängen an der einen Simulation: Förderkorb, Gegengewicht, zwei Seile mit Wicklungen auf der Trommel, Seilscheiben, Bremse, Riegel, Stößel, Schranke, Kippzylinder, Schläuche, Wagenklappe, Schieber, Band.
- Seile sind durchgehend verbunden: Trommel → Seilscheibe → Förderkorb / Gegengewicht. Geprüft: 0,00 px Abstand an allen Enden.
- Stufenwechsel 39↔40 und 59↔60 ohne Neustart der Simulation.
- Der freigegebene Ablauf (Erz, Stahl, Verladung) ist bitgenau gleich geblieben.

## Tests
- Neu: Mechanik 20/20, Bild 65/65. Alt: Physik 40, Welt 69, Mechanik-Seite 17, Simulation 8, Kamera 93 + 7, Verladung 65, Sichtprüfung — alle grün.
- Modell: Export 39/0, Vergleich Paket gegen echtes Rendering 14 Posen bestanden, Prüfer 27/0.

## Offen (Entscheidung nötig)
1. Datei ist 1,58 MB statt höchstens 1 MB.
2. Zeichnen der Mine bei 300 % kostet im Test-Browser mit erzwungenem Rastern 7,7–10,3 ms statt 4 ms (die im Programm gemessene Zeit pro Bild ist wie vorher: 2,8–2,9 ms).
3. Kupplung am Motor ist gebaut, aber vom Getriebegehäuse verdeckt.
4. Erzbrocken überlappen im Wagen; Schlauch 1 biegt sehr eng.
5. Stufen 1, 20, 60, 80 sehen weiter einfach aus (nicht Teil dieser Aufgabe).
6. Farben und Material sind vorläufig. Saubere Vorlagen: `handover/3d/mine_s3/reference/`.
Vollständige Liste: `KNOWN_ISSUES.md` K-030 bis K-045.
