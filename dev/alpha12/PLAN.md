# Endless Factory · Alpha 12

Ziel ist eine durchgängige Android-Testwelt. Ein vorhandenes Dorf bleibt erhalten. Neue Spieler können das erste Sägewerk planen, die Stahlproduktion erreichen, Bewohner kennenlernen und gemeinsam eine Expedition abschließen. Die Welt bleibt beim Neustart erhalten.

## Arbeitsweise

Dieser Plan auf `coordination/alpha12` beschreibt die Reihenfolge. Den tatsächlichen Arbeitsstand führen die Entwickler wie bisher in ihren jeweiligen Aufgaben und Checkpoints. Keine automatische Ausführung. Zum Nachlesen genügt `git fetch origin coordination/alpha12 && git show FETCH_HEAD:dev/alpha12/PLAN.md`. Den Planungszweig nicht in die Spielzweige übernehmen.

- Laufende Arbeit zuerst beenden. Im eigenen Bereich die erste freie Aufgabe übernehmen, danach die nächste mit erfüllten Voraussetzungen. Bei Blockade den Grund melden und unabhängige Arbeiten vorziehen. Bereits belegte Aufgaben überspringen.
- Nur die zugeteilten Dateien sowie den eigenen Aufgabenstand und Checkpoint ändern. Integration auf gesondertem Zweig durch Claude 1. Keine direkte Änderung an main, Produktionsspiel, Signierung, Updatekanal oder Workflows. Kein PR, Release, kostenpflichtiger Dienst oder ZIP.
- Ausgaben im Bericht auf Commit, Ergebnis, Nachweis, offene Fehler und benötigte Entscheidung beschränken. Lange Logs ins jeweilige Testverzeichnis. Fehlgeschlagene, übersprungene oder nicht zugeordnete Tests kennzeichnen. Integration nur mit geprüften, festgehaltenen Commits. Eine technische Probe ist keine Freigabe.
- Pfade unter Games/Game-001/Prototypes/Visual-001. Gemeinsame Dateien gehören Claude 1. Schnittstellenänderungen als Vorschlag im eigenen Ordner dokumentieren. Keine neuen Spielsysteme bis zur gemeinsamen Spielprobe.

## 1 · Integration und Bedienung

Eigener Zweig von 11D f76d88c. Zuständig für alpha10, gemeinsamen Renderer, Build, Register, dev/test-map.json und gemeinsame Tests.

| ID | Braucht | Fertig wenn |
|---|---|---|
| I1 | frei | Android-Dorfmenü aus d0a5fb3 in die regulären Quellen übertragen. Direkte Zielaktion, fünf frühe Bereiche, Bewohner auf Wunsch und Haushaltsansicht per Hausklick. Alte und neue Spielstände prüfen. |
| I2 | frei | 10G.3 eee4943 integrieren. shoreCheck an jeder tatsächlichen Platzierung, gültige Ersatzansicht für ungeeignete Ufer. Alte Welten weder verschieben noch neu auswürfeln. Testzuordnung nachziehen. |
| I3 | I1 I2 | Spielbare 11D.1 für Android 4. Startzeiten und längste Pause getrennt messen. Prüfen, dass ein kurzer Tipp nur einmal wirkt und Laden, Wischen und der Wechsel zum Stahlwerk funktionieren. |
| I4 | I3 W2 G2 | Dorfzeichnungen und geprüfte Leistungsänderungen integrieren. Pro Standort sichtbare richtige Variante oder dokumentierter Ersatz. Android 5. |
| I5 | I4 W4 W5 | 11B.1 d7c4041 mit echten Bewohnern, Wegen, Versorgung, Abwesenheit und Rückkehr verbinden. Eine Karte, eine Uhr, eine Buchführung. Android 6. |
| I6 | I5 G4 G5 | Bodennebel an reale Gebiete anbinden, keine zweite Weltkarte oder zweite Kachelverwaltung. Android 7. Geprüfte gemeinsame Version mit vollständiger Regression für Alpha 12 bereitstellen. |

## 2 · Wirtschaft und Weltlogik

Laufendes 10G.4 auf feature/alpha10g4-performance fortsetzen. Eigene Module in tools/economy, settlements, settlement-world, trade, world-expansion und exploration. 11B.1 erst auf gesondertem Arbeitszweig dazunehmen.

| ID | Braucht | Fertig wenn |
|---|---|---|
| W1 | frei | Ladezeit, längste Pause, Speichern und laufende Wirtschaft an vergleichbaren Ständen messen und den größten reproduzierbaren Engpass benennen. |
| W2 | W1 | Engpass beheben. Gleiche Buchungen und Fortschritte nachweisen. 121 Länder auf Stahl, Unabhängigkeit und Konflikte prüfen. Keine Balanceänderung. |
| W3 | frei | Stabile Gebiets-IDs, Nachbarn und echte Wege für Expeditionen anbieten. Landregister bleibt für Besitz und Zugang maßgeblich. Keine erneute Entdeckung gekaufter Gebiete. |
| W4 | W3 | Ausrüstung und Proviant mit realen Beständen verbinden. Erreichbare Bezugsquelle für notwendige Ausrüstung, keine doppelte Abbuchung. Bei ungeklärten Preisen Vorschläge vorlegen. |
| W5 | W4 | Abwesende Arbeitskräfte im Haushalt genau einmal abziehen und zurückgeben. Keine allein bleibenden Kinder. Rückfrage, Abbruch, Offline-Rückkehr und erneutes Laden testen. |
| W6 | I5 | Route bis Stahl und erste Reise über verschiedene Regionen, knappe Vorräte und Gemütlich-Modus prüfen. Kein selbstständiges Geldausgeben durch Expeditionen. |

## 3 · Dorf und Erkundungsgrafik

Zuerst eigener Zweig vom geprüften 11H-A-Stand. Nur tools/village-art. Für G4 und G5 separater Zweig von 5754345, nur tools/exploration-art. Gemeinsamen Renderer unangetastet lassen.

| ID | Braucht | Fertig wenn |
|---|---|---|
| G1 | frei | Fußweg und Fass der Fischerhütte so verlegen, dass die Laufspur trocken bleibt. Uferseite, Wasserrad und Gebäudezugang prüfen. Maße mit eee4943 vergleichen. |
| G2 | G1 | Alle 15 Dorfgebäude mit echten Platzierungsdaten prüfen. Türen, Figuren, höhere Dächer, Straßen, Geländekanten, Nachtlicht und Schatten dokumentieren. Keine Verkleinerung der Figuren als Ausweg. |
| G3 | G2 | Langsame Einzelbilder mit und ohne Dorfzeichnung vergleichen. Nur belegte Ursachen im eigenen Modul beheben. Vorher und nachher dieselbe Szene verwenden. |
| G4 | frei | Nebelvariante D als bodennahe, örtlich unterschiedlich dichte, etwas dunklere graue Schicht. Entdeckte Flächen bleiben klar. Unbekannte Waren und Gebäude werden nicht verraten. |
| G5 | G4 W3 | Echte Gebietsgrenzen und Bewegungsrouten einlesen. Grenzfälle an Bäumen, Hallen, Brücken, Höhen und Personen bei Tag und Nacht prüfen. Reduzierte Bewegung berücksichtigen. |
| G6 | I6 | Auf der spielbaren Seite Bildfehler über alle Regionen und Zoomstufen melden. Echte Vergleichsbilder, höchstens ein kleiner Eckbuchstabe. |

## 4 · Android und unabhängige Prüfung

ChatGPT arbeitet getrennt in dev/alpha12 und im Android-Testbereich alpha10p. Keine automatische Veröffentlichung.

| ID | Braucht | Fertig wenn |
|---|---|---|
| A1 | frei | Mit dem Host aus APK 3 lokal auf 11D wechseln. Baustelle, Wohnorte, Uhr, Identität, Offline-Neustart und Rückkehr prüfen. |
| A2 | I3 A1 | Test gegen den echten 11D.1-Kandidaten wiederholen, einschließlich Dorfmenü vor und nach dem Stahlwerk. Signatur, Download und alte Spielstände prüfen. Android 4 zur Handyprobe bereitstellen. |
| A3 | I4 A2 | Android 5 mit Dörfern, Uferfällen und Leistungs-Vergleich. Keine mobilen Messwerte aus Desktopmessungen ableiten. |
| A4 | I5 A3 | Android 6 während Hinweg, Rückfrage und Heimkehr schließen und neu starten. Verluste, doppelte Vorräte oder Berichte blockieren die Freigabe. |
| A5 | I6 A4 | Android 7 mit Nebel, Zoom, freier Kamera, Rückkehr und Lichtwechsel prüfen. Bestehende Gebiete müssen wiedererkennbar bleiben. |
| A6 | A5 W6 G6 | Alpha 12 prüfen. Vollständiger Testlauf auf dem finalen Stand, Fehlerliste und Handyprobe mit neuem und bestehendem Spielstand. Offene Abweichungen vor einer Freigabe ausweisen. |

## Grenzen

Android 4–7 sind Prüfpunkte. Ein gemeinsamer Kandidat darf mehrere abdecken. Der Spieler muss keine Zwischenversion installieren. Der erste Handystand soll früh verfügbar sein. Skilltree, neue Industrien, weitere Biome, freies Terraforming und Monetarisierung bleiben im Rückstand.

## Reihenfolge lokal prüfen

`node dev/alpha12/ready.mjs` zeigt alle Aufgaben ohne Voraussetzungen. Als Argumente werden die bereits bestätigten IDs mitgegeben, etwa `node dev/alpha12/ready.mjs A1 I1 I2`. Das Werkzeug speichert keine Zustände und vergibt keine Aufträge. Vor dem Start mit dem Aufgabenstand im jeweiligen Arbeitszweig abgleichen.
