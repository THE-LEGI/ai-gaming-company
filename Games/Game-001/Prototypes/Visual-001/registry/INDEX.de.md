# Objektverzeichnis (erzeugt)

Erzeugt von `tools/registry/build.js` aus `registry/`. Nicht von Hand ändern. Nummern gelten je System (Buchstabe = System); die ID ist die Identität, die Nummer nur die Kurzform für Bilder. Beschreibungen (Funktion, Verhalten) werden nur englisch gepflegt: siehe `INDEX.en.md`.

## S · Gelände, Straßen, Wasser, Pflanzen (`site`)

| Nr. | ID | Name | Art | gehört zu | Anzahl | Status |
|---|---|---|---|---|---|---|
| S-001 | `world` | Spielwelt | Baugruppe |  |  | angenähert |
| S-002 | `site.works` | Werksgelände | Baugruppe | Spielwelt |  | offen |
| S-003 | `site.terrain` | Gelände (Höhenfeld) | Teiletyp | Werksgelände |  | offen |
| S-004 | `site.yard` | Werkshof (Pflaster) | Teiletyp | Werksgelände |  | offen |
| S-005 | `site.pad` | Betonplatte unter Maschinen (7 Stück) | Teiletyp | Werksgelände |  | offen |
| S-006 | `site.road.main` | Durchgangsstraße | Exemplar | Werksgelände |  | offen |
| S-007 | `site.road.bay` | Ladebucht (Fahrspur) | Exemplar | Werksgelände |  | offen |
| S-008 | `site.road.branch` | Nebenstraße zur Brücke | Exemplar | Werksgelände |  | offen |
| S-009 | `site.road.service` | Schotterweg in den Hof | Exemplar | Werksgelände |  | offen |
| S-010 | `site.bridge` | Brücke | Baugruppe | Werksgelände |  | offen |
| S-011 | `site.bridge.deck` | Brückenplatte mit Geländer | Teiletyp | Brücke |  | offen |
| S-012 | `site.bridge.pier` | Brückenpfeiler | Teiletyp | Brücke |  | offen |
| S-013 | `site.river` | Fluss | Baugruppe | Werksgelände |  | offen |
| S-014 | `site.river.water` | Wasseroberfläche | Material | Fluss |  | offen |
| S-015 | `site.river.bed` | Flussbett und Ufer | Teiletyp | Fluss |  | offen |
| S-016 | `site.river.rock` | Stein im Fluss | Teiletyp | Fluss |  | offen |
| S-017 | `site.drain.channel` | Entwässerungsrinne | Exemplar | Werksgelände |  | offen |
| S-018 | `site.drain.culvert` | Durchlass zum Fluss | Exemplar | Werksgelände |  | offen |
| S-019 | `site.drain.grate` | Ablaufrost (4 Stück) | Teiletyp | Werksgelände |  | offen |
| S-020 | `site.lowpoint` | Pfütze (Tiefpunkt) | Effekt | Werksgelände |  | offen |
| S-021 | `site.prop.lamp` | Hofleuchte (7 Stück) | Teiletyp | Werksgelände |  | offen |
| S-022 | `site.prop.signal` | Signalmast Ladebucht | Exemplar | Ladebucht |  | offen |
| S-023 | `site.prop.barrier` | Schranke Ladebucht | Exemplar | Ladebucht |  | offen |
| S-024 | `site.prop.gatehouse` | Pförtnerhaus | Exemplar | Werksgelände |  | offen |
| S-025 | `site.prop.mirror` | Verkehrsspiegel | Exemplar | Werksgelände |  | offen |
| S-026 | `site.prop.sign` | Schild LADEZONE | Exemplar | Werksgelände |  | offen |
| S-027 | `site.prop.wheelstop` | Radanschlag (2 Stück) | Teiletyp | Ladebucht |  | offen |
| S-028 | `site.prop.stopline` | Haltelinie | Exemplar | Ladebucht |  | offen |
| S-029 | `site.prop.cover` | Schachtdeckel (4 Stück) | Teiletyp | Werksgelände |  | offen |
| S-030 | `site.prop.valve` | Schieberkasten (2 Stück) | Teiletyp | Werksgelände |  | offen |
| S-031 | `site.prop.powerpole` | Strommast (6 Stück) | Teiletyp | Werksgelände |  | offen |
| S-032 | `site.prop.transformer` | Transformator | Exemplar | Werksgelände |  | offen |
| S-033 | `site.tree` | Baum (Kiefer, Fichte, Laubbaum) | Teiletyp | Werksgelände |  | offen |
| S-034 | `site.shrub` | Strauch | Teiletyp | Werksgelände |  | offen |
| S-035 | `site.tuft` | Grasbüschel, Blume | Teiletyp | Werksgelände |  | offen |
| S-036 | `site.reed` | Schilf | Teiletyp | Fluss |  | offen |
| S-037 | `site.rock` | Fels | Teiletyp | Werksgelände |  | offen |
| S-038 | `site.deadwood` | Totholz, Baumstumpf | Teiletyp | Werksgelände |  | offen |
| S-039 | `site.settlement.house` | Fernes Haus (9 Stück) | Teiletyp | Werksgelände |  | offen |
| S-040 | `site.settlement.field` | Feld (4 Stück) | Teiletyp | Werksgelände |  | offen |
| S-041 | `site.route` | Laufwege (Knoten und Kanten) | Hilfsgeometrie | Werksgelände |  | offen |
| S-042 | `site.sweep.truck` | Fahrbereich des Trägerfahrzeugs | Hilfsgeometrie | Werksgelände |  | offen |
| S-043 | `site.sweep.crane` | Schwenkbereich der Kranlast | Hilfsgeometrie | Werksgelände |  | offen |
| S-044 | `site.wildlife` | Tiere | Effekt | Werksgelände |  | offen |

## M · Mine Stufe 40 (Modell 006.1) (`mine.s3`)

| Nr. | ID | Name | Art | gehört zu | Anzahl | Status |
|---|---|---|---|---|---|---|
| M-001 | `mine.s3` | Mine Stufe 40 (Schachtanlage) | Baugruppe | Werksgelände | 778 | angenähert |
| M-002 | `mine.s3.asm.shaft` | Schacht und Schachtkragen | Baugruppe | Mine Stufe 40 (Schachtanlage) | 23 | angenähert |
| M-003 | `mine.s3.asm.headframe` | Fördergerüst | Baugruppe | Mine Stufe 40 (Schachtanlage) | 144 | angenähert |
| M-004 | `mine.s3.asm.deck` | Seilscheibenbühne | Baugruppe | Mine Stufe 40 (Schachtanlage) | 42 | angenähert |
| M-005 | `mine.s3.asm.sheaves` | Seilscheibenlagerung | Baugruppe | Mine Stufe 40 (Schachtanlage) | 11 | angenähert |
| M-006 | `mine.s3.asm.sheave1` | Seilscheibe 1 (Korbseil) | Baugruppe | Mine Stufe 40 (Schachtanlage) | 11 | angenähert |
| M-007 | `mine.s3.asm.sheave2` | Seilscheibe 2 (Gegengewichtsseil) | Baugruppe | Mine Stufe 40 (Schachtanlage) | 11 | angenähert |
| M-008 | `mine.s3.asm.stairs` | Treppe und Laufsteg | Baugruppe | Mine Stufe 40 (Schachtanlage) | 95 | angenähert |
| M-009 | `mine.s3.asm.guides` | Schachtführungen | Baugruppe | Mine Stufe 40 (Schachtanlage) | 13 | angenähert |
| M-010 | `mine.s3.asm.keps` | Aufsetzvorrichtung (Schachtfallen) | Baugruppe | Mine Stufe 40 (Schachtanlage) | 13 | angenähert |
| M-011 | `mine.s3.asm.bank` | Hängebank | Baugruppe | Mine Stufe 40 (Schachtanlage) | 32 | angenähert |
| M-012 | `mine.s3.asm.bankgate` | Schachtsperre | Baugruppe | Mine Stufe 40 (Schachtanlage) | 13 | angenähert |
| M-013 | `mine.s3.asm.ram` | Aufschieber (Lorenstoßer) | Baugruppe | Mine Stufe 40 (Schachtanlage) | 20 | angenähert |
| M-014 | `mine.s3.asm.house` | Maschinenhaus | Baugruppe | Mine Stufe 40 (Schachtanlage) | 15 | angenähert |
| M-015 | `mine.s3.asm.winder` | Fördermaschine | Baugruppe | Mine Stufe 40 (Schachtanlage) | 143 | angenähert |
| M-016 | `mine.s3.asm.power` | Stromversorgung | Baugruppe | Mine Stufe 40 (Schachtanlage) | 16 | angenähert |
| M-017 | `mine.s3.asm.tippler` | Kipper (Wipper) | Baugruppe | Mine Stufe 40 (Schachtanlage) | 27 | angenähert |
| M-018 | `mine.s3.asm.hydraulics` | Kipphydraulik | Baugruppe | Mine Stufe 40 (Schachtanlage) | 35 | angenähert |
| M-019 | `mine.s3.asm.hopper` | Bunker mit Trichterschieber | Baugruppe | Mine Stufe 40 (Schachtanlage) | 38 | angenähert |
| M-020 | `mine.s3.asm.lamps` | Arbeitsleuchten | Baugruppe | Mine Stufe 40 (Schachtanlage) | 3 | angenähert |
| M-021 | `mine.s3.asm.cage` | Förderkorb | Baugruppe | Mine Stufe 40 (Schachtanlage) | 32 | angenähert |
| M-022 | `mine.s3.asm.counter` | Gegengewicht | Baugruppe | Mine Stufe 40 (Schachtanlage) | 20 | angenähert |
| M-023 | `mine.s3.asm.tub` | Förderwagen (Lore) | Baugruppe | Mine Stufe 40 (Schachtanlage) | 21 | angenähert |
| M-024 | `mine.s3.asm.helpers` | Hilfsgeometrie des Modells | Baugruppe | Mine Stufe 40 (Schachtanlage) |  | angenähert |
| M-025 | `mine.s3.asm.proc` | Vom Spiel gezeichnete Teile der Mine | Baugruppe | Mine Stufe 40 (Schachtanlage) |  | angenähert |
| M-026 | `mine.s3.collar` | Schachtkragen | Teiletyp | Schacht und Schachtkragen | 5 | angenähert |
| M-027 | `mine.s3.pit_lining` | Schachtausbau | Teiletyp | Schacht und Schachtkragen | 5 | angenähert |
| M-028 | `mine.s3.collar_fence` | Schachtumwehrung | Teiletyp | Schacht und Schachtkragen | 13 | angenähert |
| M-029 | `mine.s3.headframe_leg` | Gerüststütze | Teiletyp | Fördergerüst | 4 | angenähert |
| M-030 | `mine.s3.leg_footing` | Stützenfundament | Teiletyp | Fördergerüst | 4 | angenähert |
| M-031 | `mine.s3.leg_base_plate` | Fußplatte | Teiletyp | Fördergerüst | 4 | angenähert |
| M-032 | `mine.s3.anchor_bolt` | Ankerschraube | Teiletyp | Fördergerüst | 24 | angenähert |
| M-033 | `mine.s3.leg_cap_plate` | Kopfplatte | Teiletyp | Fördergerüst | 4 | angenähert |
| M-034 | `mine.s3.leg_splice_plate` | Stoßlasche | Teiletyp | Fördergerüst | 3 | angenähert |
| M-035 | `mine.s3.splice_bolt` | Laschenschraube | Teiletyp | Fördergerüst | 24 | angenähert |
| M-036 | `mine.s3.ring_beam` | Riegel | Teiletyp | Fördergerüst | 19 | angenähert |
| M-037 | `mine.s3.gusset_plate` | Knotenblech | Teiletyp | Fördergerüst | 28 | angenähert |
| M-038 | `mine.s3.bracing` | Verband | Teiletyp | Fördergerüst | 22 | angenähert |
| M-039 | `mine.s3.portal_beam` | Portalriegel | Teiletyp | Fördergerüst | 1 | angenähert |
| M-040 | `mine.s3.backstay` | Strebe | Teiletyp | Fördergerüst | 2 | angenähert |
| M-041 | `mine.s3.backstay_footing` | Strebenfundament | Teiletyp | Fördergerüst | 2 | angenähert |
| M-042 | `mine.s3.backstay_base_plate` | Strebenfußplatte | Teiletyp | Fördergerüst | 2 | angenähert |
| M-043 | `mine.s3.backstay_tie` | Strebenriegel | Teiletyp | Fördergerüst | 1 | angenähert |
| M-044 | `mine.s3.deck` | Seilscheibenbühne | Teiletyp | Seilscheibenbühne | 4 | angenähert |
| M-045 | `mine.s3.deck_slot_trimmer` | Schlitzwechsel | Teiletyp | Seilscheibenbühne | 3 | angenähert |
| M-046 | `mine.s3.deck_grating` | Bühnenrost | Teiletyp | Seilscheibenbühne | 3 | angenähert |
| M-047 | `mine.s3.railing` | Geländer | Teiletyp | Seilscheibenbühne | 24 | angenähert |
| M-048 | `mine.s3.railing_kick_plate` | Fußleiste | Teiletyp | Seilscheibenbühne | 3 | angenähert |
| M-049 | `mine.s3.sheave_bearing_girder` | Lagerträger | Teiletyp | Seilscheibenlagerung | 6 | angenähert |
| M-050 | `mine.s3.sheave_bearing_block` | Lagerbock | Teiletyp | Seilscheibenlagerung | 2 | angenähert |
| M-051 | `mine.s3.sheave_bearing_cap` | Lagerdeckel | Teiletyp | Seilscheibenlagerung | 2 | angenähert |
| M-052 | `mine.s3.sheave_axle_fixed_both_wheels_run_loose_on_it` | Seilscheibenachse | Teiletyp | Seilscheibenlagerung | 1 | angenähert |
| M-053 | `mine.s3.sheave_1_rim` | Seilscheibe 1 Kranz | Teiletyp | Seilscheibe 1 (Korbseil) | 2 | angenähert |
| M-054 | `mine.s3.sheave_1_hub` | Seilscheibe 1 Nabe | Teiletyp | Seilscheibe 1 (Korbseil) | 2 | angenähert |
| M-055 | `mine.s3.sheave_1_spoke` | Seilscheibe 1 Speiche | Teiletyp | Seilscheibe 1 (Korbseil) | 6 | angenähert |
| M-056 | `mine.s3.sheave_1_mark_first_spoke_at_x_for_angle_0` | Seilscheibe 1 Marke | Teiletyp | Seilscheibe 1 (Korbseil) | 1 | angenähert |
| M-057 | `mine.s3.sheave_2_rim` | Seilscheibe 2 Kranz | Teiletyp | Seilscheibe 2 (Gegengewichtsseil) | 2 | angenähert |
| M-058 | `mine.s3.sheave_2_hub` | Seilscheibe 2 Nabe | Teiletyp | Seilscheibe 2 (Gegengewichtsseil) | 2 | angenähert |
| M-059 | `mine.s3.sheave_2_spoke` | Seilscheibe 2 Speiche | Teiletyp | Seilscheibe 2 (Gegengewichtsseil) | 6 | angenähert |
| M-060 | `mine.s3.sheave_2_mark_first_spoke_at_x_for_angle_0` | Seilscheibe 2 Marke | Teiletyp | Seilscheibe 2 (Gegengewichtsseil) | 1 | angenähert |
| M-061 | `mine.s3.lamp_post` | Leuchtenmast | Teiletyp | Seilscheibenbühne | 3 | angenähert |
| M-062 | `mine.s3.floodlight` | Scheinwerfer | Teiletyp | Seilscheibenbühne | 2 | angenähert |
| M-063 | `mine.s3.stair_stringer` | Treppenwange | Teiletyp | Treppe und Laufsteg | 4 | angenähert |
| M-064 | `mine.s3.stair_handrail` | Treppenhandlauf | Teiletyp | Treppe und Laufsteg | 49 | angenähert |
| M-065 | `mine.s3.stair_tread` | Treppenstufe | Teiletyp | Treppe und Laufsteg | 18 | angenähert |
| M-066 | `mine.s3.stair_footing` | Treppenfundament | Teiletyp | Treppe und Laufsteg | 7 | angenähert |
| M-067 | `mine.s3.stair_landing_grating` | Podestrost | Teiletyp | Treppe und Laufsteg | 1 | angenähert |
| M-068 | `mine.s3.stair_toe_board` | Treppenfußleiste | Teiletyp | Treppe und Laufsteg | 6 | angenähert |
| M-069 | `mine.s3.stair_column` | Podeststütze | Teiletyp | Treppe und Laufsteg | 4 | angenähert |
| M-070 | `mine.s3.gangway_grating` | Laufstegrost | Teiletyp | Treppe und Laufsteg | 1 | angenähert |
| M-071 | `mine.s3.gangway_column` | Laufstegstütze | Teiletyp | Treppe und Laufsteg | 2 | angenähert |
| M-072 | `mine.s3.gangway_knee_brace` | Laufsteg-Kopfband | Teiletyp | Treppe und Laufsteg | 2 | angenähert |
| M-073 | `mine.s3.gangway_column_tie` | Laufsteg-Riegel | Teiletyp | Treppe und Laufsteg | 1 | angenähert |
| M-074 | `mine.s3.cage_guide_rail` | Korbführung | Teiletyp | Schachtführungen | 2 | angenähert |
| M-075 | `mine.s3.guide_bracket` | Führungshalter | Teiletyp | Schachtführungen | 8 | angenähert |
| M-076 | `mine.s3.counterweight_guide_rail` | Gegengewichtsführung | Teiletyp | Schachtführungen | 2 | angenähert |
| M-077 | `mine.s3.bank_bunton` | Einstrich | Teiletyp | Schachtführungen | 1 | angenähert |
| M-078 | `mine.s3.keps_housing` | Fallengehäuse | Teiletyp | Aufsetzvorrichtung (Schachtfallen) | 7 | angenähert |
| M-079 | `mine.s3.keps_actuator` | Fallenantrieb | Teiletyp | Aufsetzvorrichtung (Schachtfallen) | 2 | angenähert |
| M-080 | `mine.s3.keps_bolt` | Schachtfalle (Riegel) | Teiletyp | Aufsetzvorrichtung (Schachtfallen) | 2 | angenähert |
| M-081 | `mine.s3.bank_floor` | Hängebankboden | Teiletyp | Hängebank | 2 | angenähert |
| M-082 | `mine.s3.bank_rail` | Hängebankgleis | Teiletyp | Hängebank | 2 | angenähert |
| M-083 | `mine.s3.bank_beam` | Hängebankträger | Teiletyp | Hängebank | 2 | angenähert |
| M-084 | `mine.s3.bank_column` | Hängebankstütze | Teiletyp | Hängebank | 1 | angenähert |
| M-085 | `mine.s3.footing` | Fundament | Teiletyp | Hängebank | 8 | angenähert |
| M-086 | `mine.s3.bank_railing` | Hängebankgeländer | Teiletyp | Hängebank | 10 | angenähert |
| M-087 | `mine.s3.bank_toe_board` | Hängebank-Fußleiste | Teiletyp | Hängebank | 2 | angenähert |
| M-088 | `mine.s3.bank_cross_beam` | Hängebank-Querträger | Teiletyp | Hängebank | 2 | angenähert |
| M-089 | `mine.s3.bank_knee_brace` | Hängebank-Kopfband | Teiletyp | Hängebank | 1 | angenähert |
| M-090 | `mine.s3.bank_trimmer` | Hängebank-Wechsel | Teiletyp | Hängebank | 1 | angenähert |
| M-091 | `mine.s3.bank_tie_to_the_tippler_post` | Zugband zum Kipperpfosten | Teiletyp | Hängebank | 1 | angenähert |
| M-092 | `mine.s3.bank_gate_hinge_post` | Schachtsperre Pfosten | Teiletyp | Schachtsperre | 1 | angenähert |
| M-093 | `mine.s3.bank_gate_latch` | Schachtsperre Riegelfalle | Teiletyp | Schachtsperre | 1 | angenähert |
| M-094 | `mine.s3.bank_gate` | Schachtsperre (Flügel) | Teiletyp | Schachtsperre | 11 | angenähert |
| M-095 | `mine.s3.tub_ram_barrel` | Aufschieber Zylinder | Teiletyp | Aufschieber (Lorenstoßer) | 2 | angenähert |
| M-096 | `mine.s3.tub_ram_barrel_flange` | Aufschieber Flansch | Teiletyp | Aufschieber (Lorenstoßer) | 1 | angenähert |
| M-097 | `mine.s3.tub_ram_saddle` | Aufschieber Sattel | Teiletyp | Aufschieber (Lorenstoßer) | 2 | angenähert |
| M-098 | `mine.s3.tub_ram_beam` | Aufschieber Träger | Teiletyp | Aufschieber (Lorenstoßer) | 1 | angenähert |
| M-099 | `mine.s3.tub_ram_post` | Aufschieber Stütze | Teiletyp | Aufschieber (Lorenstoßer) | 2 | angenähert |
| M-100 | `mine.s3.tub_ram_knee_brace` | Aufschieber Kopfband | Teiletyp | Aufschieber (Lorenstoßer) | 1 | angenähert |
| M-101 | `mine.s3.tub_ram_first_stage_tube` | Aufschieber Stufe 1 (Rohr) | Teiletyp | Aufschieber (Lorenstoßer) | 1 | angenähert |
| M-102 | `mine.s3.tub_ram_second_stage_rod` | Aufschieber Stufe 2 (Stange) | Teiletyp | Aufschieber (Lorenstoßer) | 1 | angenähert |
| M-103 | `mine.s3.tub_ram_head` | Aufschieber Kopf | Teiletyp | Aufschieber (Lorenstoßer) | 1 | angenähert |
| M-104 | `mine.s3.tub_ram_buffer` | Aufschieber Puffer | Teiletyp | Aufschieber (Lorenstoßer) | 1 | angenähert |
| M-105 | `mine.s3.tub_ram_pawl_pin` | Klinkenbolzen | Teiletyp | Aufschieber (Lorenstoßer) | 1 | angenähert |
| M-106 | `mine.s3.tub_ram_pawl` | Klinke | Teiletyp | Aufschieber (Lorenstoßer) | 4 | angenähert |
| M-107 | `mine.s3.tub_ram_pawl_finger` | Klinkenfinger | Teiletyp | Aufschieber (Lorenstoßer) | 2 | angenähert |
| M-108 | `mine.s3.engine_foundation` | Maschinenfundament | Teiletyp | Maschinenhaus | 1 | angenähert |
| M-109 | `mine.s3.engine_house_wall` | Maschinenhauswand | Teiletyp | Maschinenhaus | 2 | angenähert |
| M-110 | `mine.s3.engine_house_roof` | Maschinenhausdach | Teiletyp | Maschinenhaus | 1 | geprüft |
| M-111 | `mine.s3.engine_house_window` | Maschinenhausfenster | Teiletyp | Maschinenhaus | 1 | angenähert |
| M-112 | `mine.s3.lamp_glass_engine_house` | Leuchtenglas (Maschinenhaus) | Teiletyp | Maschinenhaus | 1 | angenähert |
| M-113 | `mine.s3.winding_motor` | Fördermotor | Teiletyp | Fördermaschine | 1 | angenähert |
| M-114 | `mine.s3.winding_motor_fan_cowl` | Lüfterhaube | Teiletyp | Fördermaschine | 1 | angenähert |
| M-115 | `mine.s3.motor_cooling_fin` | Kühlrippe | Teiletyp | Fördermaschine | 4 | angenähert |
| M-116 | `mine.s3.motor_base` | Motorsockel | Teiletyp | Fördermaschine | 1 | angenähert |
| M-117 | `mine.s3.motor_terminal_box` | Klemmenkasten | Teiletyp | Fördermaschine | 1 | angenähert |
| M-118 | `mine.s3.cable_gland` | Kabelverschraubung | Teiletyp | Stromversorgung | 1 | angenähert |
| M-119 | `mine.s3.power_conduit` | Leitungsrohr | Teiletyp | Stromversorgung | 5 | angenähert |
| M-120 | `mine.s3.switch_cabinet_motor_starter` | Schaltschrank | Teiletyp | Stromversorgung | 1 | angenähert |
| M-121 | `mine.s3.power_feed_mast` | Einspeisemast | Teiletyp | Stromversorgung | 1 | angenähert |
| M-122 | `mine.s3.power_feed_crossarm` | Traverse | Teiletyp | Stromversorgung | 1 | angenähert |
| M-123 | `mine.s3.insulator` | Isolator | Teiletyp | Stromversorgung | 3 | angenähert |
| M-124 | `mine.s3.wall_cable_gland` | Wanddurchführung | Teiletyp | Stromversorgung | 1 | angenähert |
| M-125 | `mine.s3.cable_tray` | Kabelpritsche | Teiletyp | Stromversorgung | 3 | angenähert |
| M-126 | `mine.s3.coupling_hub` | Kupplungsnabe | Teiletyp | Fördermaschine | 2 | angenähert |
| M-127 | `mine.s3.coupling_buffer_element` | Kupplungspuffer | Teiletyp | Fördermaschine | 1 | angenähert |
| M-128 | `mine.s3.coupling_lug_mark` | Kupplungsmarke | Teiletyp | Fördermaschine | 1 | angenähert |
| M-129 | `mine.s3.coupling_lug_1` | Kupplungsklaue 1 | Teiletyp | Fördermaschine | 1 | angenähert |
| M-130 | `mine.s3.coupling_lug_2` | Kupplungsklaue 2 | Teiletyp | Fördermaschine | 1 | angenähert |
| M-131 | `mine.s3.coupling_lug_3` | Kupplungsklaue 3 | Teiletyp | Fördermaschine | 1 | angenähert |
| M-132 | `mine.s3.coupling_lug_4` | Kupplungsklaue 4 | Teiletyp | Fördermaschine | 1 | angenähert |
| M-133 | `mine.s3.coupling_lug_5` | Kupplungsklaue 5 | Teiletyp | Fördermaschine | 1 | angenähert |
| M-134 | `mine.s3.gear_casing_input_bearing` | Getriebe-Eingangslager | Teiletyp | Fördermaschine | 1 | angenähert |
| M-135 | `mine.s3.gear_casing_two_stages_12_1` | Getriebegehäuse | Teiletyp | Fördermaschine | 1 | angenähert |
| M-136 | `mine.s3.gear_casing_base` | Getriebesockel | Teiletyp | Fördermaschine | 1 | angenähert |
| M-137 | `mine.s3.gear_casing_flange_split_line` | Getriebeflansch | Teiletyp | Fördermaschine | 1 | angenähert |
| M-138 | `mine.s3.gear_casing_bolt` | Getriebeschraube | Teiletyp | Fördermaschine | 6 | angenähert |
| M-139 | `mine.s3.gear_bearing_cap` | Getriebe-Lagerdeckel | Teiletyp | Fördermaschine | 1 | angenähert |
| M-140 | `mine.s3.gear_casing_sight_frame` | Schauglasrahmen | Teiletyp | Fördermaschine | 5 | angenähert |
| M-141 | `mine.s3.sight_glass_pane_the_game_draws_the_passing_teeth_here` | Schauglas | Teiletyp | Fördermaschine | 1 | angenähert |
| M-142 | `mine.s3.gear_casing_breather` | Entlüfter | Teiletyp | Fördermaschine | 1 | angenähert |
| M-143 | `mine.s3.drum_shaft_collar` | Wellenbund | Teiletyp | Fördermaschine | 1 | angenähert |
| M-144 | `mine.s3.winding_drum_flange` | Trommelflansch | Teiletyp | Fördermaschine | 3 | angenähert |
| M-145 | `mine.s3.winding_drum_barrel` | Trommelmantel | Teiletyp | Fördermaschine | 2 | angenähert |
| M-146 | `mine.s3.drum_flange_mark_first_rib_at_x_for_angle_0` | Trommelmarke | Teiletyp | Fördermaschine | 3 | angenähert |
| M-147 | `mine.s3.drum_lightening_hole` | Trommel-Aussparung | Teiletyp | Fördermaschine | 18 | angenähert |
| M-148 | `mine.s3.drum_flange_rib` | Trommelrippe | Teiletyp | Fördermaschine | 15 | angenähert |
| M-149 | `mine.s3.drum_flange_bolt` | Trommelschraube | Teiletyp | Fördermaschine | 36 | angenähert |
| M-150 | `mine.s3.drum_bearing_pedestal` | Trommellagerbock | Teiletyp | Fördermaschine | 1 | angenähert |
| M-151 | `mine.s3.drum_bearing_cap` | Trommellagerdeckel | Teiletyp | Fördermaschine | 1 | angenähert |
| M-152 | `mine.s3.drum_bearing_bolt` | Lagerschraube | Teiletyp | Fördermaschine | 2 | angenähert |
| M-153 | `mine.s3.drum_shaft` | Trommelwelle | Teiletyp | Fördermaschine | 2 | angenähert |
| M-154 | `mine.s3.brake_disc` | Bremsscheibe | Teiletyp | Fördermaschine | 1 | angenähert |
| M-155 | `mine.s3.brake_disc_hub` | Bremsscheibennabe | Teiletyp | Fördermaschine | 1 | angenähert |
| M-156 | `mine.s3.brake_disc_slot` | Bremsscheibenschlitz | Teiletyp | Fördermaschine | 8 | angenähert |
| M-157 | `mine.s3.brake_disc_mark_at_22_5_deg_for_angle_0` | Bremsscheibenmarke | Teiletyp | Fördermaschine | 1 | angenähert |
| M-158 | `mine.s3.brake_disc_hub_bolt` | Nabenschraube | Teiletyp | Fördermaschine | 6 | angenähert |
| M-159 | `mine.s3.brake_shoe` | Bremsbacke | Teiletyp | Fördermaschine | 2 | angenähert |
| M-160 | `mine.s3.brake_stand_shelf` | Bremsständer-Konsole | Teiletyp | Fördermaschine | 2 | angenähert |
| M-161 | `mine.s3.brake_stand` | Bremsständer | Teiletyp | Fördermaschine | 2 | angenähert |
| M-162 | `mine.s3.brake_spring_pot` | Federtopf | Teiletyp | Fördermaschine | 1 | angenähert |
| M-163 | `mine.s3.tippler_pivot_post` | Kipper-Lagerpfosten | Teiletyp | Kipper (Wipper) | 2 | angenähert |
| M-164 | `mine.s3.tippler_pivot_bearing_cap` | Kipper-Lagerdeckel | Teiletyp | Kipper (Wipper) | 2 | angenähert |
| M-165 | `mine.s3.tippler_pivot_shaft_stub_the_cradle_turns_on_the_two_stubs` | Kipper-Achsstummel | Teiletyp | Kipper (Wipper) | 2 | angenähert |
| M-166 | `mine.s3.tippler_cradle_side_beam` | Wiege Längsträger | Teiletyp | Kipper (Wipper) | 2 | angenähert |
| M-167 | `mine.s3.tippler_cradle_pivot_boss` | Wiege Lagerauge | Teiletyp | Kipper (Wipper) | 2 | angenähert |
| M-168 | `mine.s3.tippler_cradle_rail` | Wiege Schiene | Teiletyp | Kipper (Wipper) | 2 | angenähert |
| M-169 | `mine.s3.tippler_cradle_wheel_stop` | Wiege Radvorleger | Teiletyp | Kipper (Wipper) | 2 | angenähert |
| M-170 | `mine.s3.tippler_cradle_sleeper` | Wiege Schwelle | Teiletyp | Kipper (Wipper) | 3 | angenähert |
| M-171 | `mine.s3.tippler_cradle_end_beam` | Wiege Endträger | Teiletyp | Kipper (Wipper) | 1 | angenähert |
| M-172 | `mine.s3.tippler_cradle_eye_beam` | Wiege Augenträger | Teiletyp | Kipper (Wipper) | 1 | angenähert |
| M-173 | `mine.s3.tippler_cradle_eye_lug` | Wiege Augenlasche | Teiletyp | Kipper (Wipper) | 2 | angenähert |
| M-174 | `mine.s3.tippler_cradle_eye_pin` | Wiege Augenbolzen | Teiletyp | Kipper (Wipper) | 1 | angenähert |
| M-175 | `mine.s3.tippler_chute` | Kipprutsche | Teiletyp | Kipper (Wipper) | 3 | angenähert |
| M-176 | `mine.s3.chute_strut` | Rutschenstrebe | Teiletyp | Kipper (Wipper) | 2 | angenähert |
| M-177 | `mine.s3.loading_spoon` | Aufgabelöffel | Teiletyp | Bunker mit Trichterschieber | 3 | angenähert |
| M-178 | `mine.s3.loading_spoon_back_plate` | Löffelrückwand | Teiletyp | Bunker mit Trichterschieber | 1 | angenähert |
| M-179 | `mine.s3.cylinder_stand` | Zylinderbock | Teiletyp | Kipphydraulik | 4 | angenähert |
| M-180 | `mine.s3.cylinder_stand_boss` | Zylinderbock-Lagerauge | Teiletyp | Kipphydraulik | 2 | angenähert |
| M-181 | `mine.s3.cylinder_stand_tie` | Zylinderbock-Riegel | Teiletyp | Kipphydraulik | 4 | angenähert |
| M-182 | `mine.s3.cylinder_stand_footing` | Zylinderbock-Fundament | Teiletyp | Kipphydraulik | 1 | angenähert |
| M-183 | `mine.s3.tipping_cylinder_barrel` | Kippzylinder Rohr | Teiletyp | Kipphydraulik | 2 | angenähert |
| M-184 | `mine.s3.tipping_cylinder_gland` | Kippzylinder Stopfbuchse | Teiletyp | Kipphydraulik | 1 | angenähert |
| M-185 | `mine.s3.tipping_cylinder_trunnion_pin` | Kippzylinder Zapfen | Teiletyp | Kipphydraulik | 2 | angenähert |
| M-186 | `mine.s3.tipping_cylinder_port` | Kippzylinder Anschluss | Teiletyp | Kipphydraulik | 2 | angenähert |
| M-187 | `mine.s3.tipping_cylinder_rod` | Kippzylinder Kolbenstange | Teiletyp | Kipphydraulik | 1 | angenähert |
| M-188 | `mine.s3.tipping_cylinder_rod_eye` | Kippzylinder Stangenauge | Teiletyp | Kipphydraulik | 1 | angenähert |
| M-189 | `mine.s3.hydraulic_manifold` | Hydraulikverteiler | Teiletyp | Kipphydraulik | 1 | angenähert |
| M-190 | `mine.s3.hydraulic_manifold_bracket` | Verteilerkonsole | Teiletyp | Kipphydraulik | 1 | angenähert |
| M-191 | `mine.s3.hydraulic_fitting` | Hydraulikverschraubung | Teiletyp | Kipphydraulik | 2 | angenähert |
| M-192 | `mine.s3.hydraulic_tank` | Hydrauliktank | Teiletyp | Kipphydraulik | 1 | angenähert |
| M-193 | `mine.s3.hydraulic_pump_motor` | Pumpenmotor | Teiletyp | Kipphydraulik | 1 | angenähert |
| M-194 | `mine.s3.hydraulic_pump` | Hydraulikpumpe | Teiletyp | Kipphydraulik | 1 | angenähert |
| M-195 | `mine.s3.hydraulic_pipe` | Hydraulikrohr | Teiletyp | Kipphydraulik | 8 | angenähert |
| M-196 | `mine.s3.ore_hopper` | Erzbunker | Teiletyp | Bunker mit Trichterschieber | 4 | angenähert |
| M-197 | `mine.s3.hopper_column` | Bunkerstütze | Teiletyp | Bunker mit Trichterschieber | 4 | angenähert |
| M-198 | `mine.s3.hopper_support_ring` | Bunker-Tragring | Teiletyp | Bunker mit Trichterschieber | 4 | angenähert |
| M-199 | `mine.s3.hopper_rim` | Bunkerrand | Teiletyp | Bunker mit Trichterschieber | 4 | angenähert |
| M-200 | `mine.s3.gate_plate` | Trichterschieber (Platte) | Teiletyp | Bunker mit Trichterschieber | 1 | geprüft |
| M-201 | `mine.s3.gate_plate_tail` | Schieber-Verlängerung | Teiletyp | Bunker mit Trichterschieber | 1 | angenähert |
| M-202 | `mine.s3.gate_plate_clevis` | Schieber-Gabelkopf | Teiletyp | Bunker mit Trichterschieber | 1 | angenähert |
| M-203 | `mine.s3.gate_cylinder_rod` | Schieberzylinder Stange | Teiletyp | Bunker mit Trichterschieber | 1 | angenähert |
| M-204 | `mine.s3.gate_cylinder` | Schieberzylinder | Teiletyp | Bunker mit Trichterschieber | 2 | angenähert |
| M-205 | `mine.s3.hopper_guide_plate` | Bunker-Leitblech | Teiletyp | Bunker mit Trichterschieber | 1 | angenähert |
| M-206 | `mine.s3.gate_guide` | Schieberführung | Teiletyp | Bunker mit Trichterschieber | 5 | angenähert |
| M-207 | `mine.s3.gate_guide_beam` | Schieber-Führungsträger | Teiletyp | Bunker mit Trichterschieber | 1 | angenähert |
| M-208 | `mine.s3.gate_cylinder_post` | Schieberzylinder-Stütze | Teiletyp | Bunker mit Trichterschieber | 1 | angenähert |
| M-209 | `mine.s3.gate_cylinder_saddle` | Schieberzylinder-Sattel | Teiletyp | Bunker mit Trichterschieber | 1 | angenähert |
| M-210 | `mine.s3.lamp_bracket` | Leuchtenhalter | Teiletyp | Arbeitsleuchten | 1 | angenähert |
| M-211 | `mine.s3.lamp_glass_tippler` | Leuchtenglas (Kipper) | Teiletyp | Arbeitsleuchten | 1 | angenähert |
| M-212 | `mine.s3.cage_floor` | Korbboden | Teiletyp | Förderkorb | 4 | angenähert |
| M-213 | `mine.s3.cage_keps_chair` | Korb-Aufsetzklotz | Teiletyp | Förderkorb | 2 | angenähert |
| M-214 | `mine.s3.cage_rail` | Korbgleis | Teiletyp | Förderkorb | 2 | angenähert |
| M-215 | `mine.s3.cage_sill` | Korbschwelle | Teiletyp | Förderkorb | 2 | angenähert |
| M-216 | `mine.s3.cage_post` | Korbpfosten | Teiletyp | Förderkorb | 4 | angenähert |
| M-217 | `mine.s3.cage_side_rail` | Korb-Seitenholm | Teiletyp | Förderkorb | 2 | angenähert |
| M-218 | `mine.s3.cage_roof_frame` | Korb-Dachrahmen | Teiletyp | Förderkorb | 4 | angenähert |
| M-219 | `mine.s3.cage_guide_shoe` | Korb-Führungsschuh | Teiletyp | Förderkorb | 4 | angenähert |
| M-220 | `mine.s3.cage_safety_catch_housing` | Fangvorrichtung | Teiletyp | Förderkorb | 2 | angenähert |
| M-221 | `mine.s3.cage_brace` | Korbstrebe | Teiletyp | Förderkorb | 1 | angenähert |
| M-222 | `mine.s3.cage_roof` | Korbdach | Teiletyp | Förderkorb | 1 | angenähert |
| M-223 | `mine.s3.cage_drawbar` | Königsstange | Teiletyp | Förderkorb | 3 | angenähert |
| M-224 | `mine.s3.cage_drawbar_rope_socket` | Seileinband (Korb) | Teiletyp | Förderkorb | 1 | angenähert |
| M-225 | `mine.s3.counterweight_frame` | Gegengewichtsrahmen | Teiletyp | Gegengewicht | 6 | angenähert |
| M-226 | `mine.s3.counterweight_slab` | Gegengewichtsplatte | Teiletyp | Gegengewicht | 6 | angenähert |
| M-227 | `mine.s3.counterweight_rope_socket` | Seileinband (Gegengewicht) | Teiletyp | Gegengewicht | 2 | angenähert |
| M-228 | `mine.s3.counterweight_guide_shoe` | Gegengewicht-Führungsschuh | Teiletyp | Gegengewicht | 6 | angenähert |
| M-229 | `mine.s3.tub_floor` | Lorenboden | Teiletyp | Förderwagen (Lore) | 1 | angenähert |
| M-230 | `mine.s3.tub_body` | Lorenkasten | Teiletyp | Förderwagen (Lore) | 3 | angenähert |
| M-231 | `mine.s3.tub_coupling_pin_the_ram_pawl_hooks_behind_it` | Kuppelbolzen | Teiletyp | Förderwagen (Lore) | 1 | angenähert |
| M-232 | `mine.s3.tub_coupling_lug` | Kuppellasche | Teiletyp | Förderwagen (Lore) | 2 | angenähert |
| M-233 | `mine.s3.tub_sole_bar` | Lorenlangträger | Teiletyp | Förderwagen (Lore) | 2 | angenähert |
| M-234 | `mine.s3.tub_wheel` | Lorenrad | Teiletyp | Förderwagen (Lore) | 4 | angenähert |
| M-235 | `mine.s3.tub_wheel_arch` | Radkasten | Teiletyp | Förderwagen (Lore) | 4 | angenähert |
| M-236 | `mine.s3.tub_end_door` | Entladeklappe der Lore | Teiletyp | Förderwagen (Lore) | 1 | angenähert |
| M-237 | `mine.s3.sweep.sheave1` | Hüllraum: Seilscheibe 1 | Hilfsgeometrie | Hilfsgeometrie des Modells | 1 | angenähert |
| M-238 | `mine.s3.sweep.sheave2` | Hüllraum: Seilscheibe 2 | Hilfsgeometrie | Hilfsgeometrie des Modells | 1 | angenähert |
| M-239 | `mine.s3.sweep.keps_n` | Hüllraum: Schachtfalle -x | Hilfsgeometrie | Hilfsgeometrie des Modells | 1 | angenähert |
| M-240 | `mine.s3.sweep.keps_p` | Hüllraum: Schachtfalle +x | Hilfsgeometrie | Hilfsgeometrie des Modells | 1 | angenähert |
| M-241 | `mine.s3.sweep.bankgate` | Hüllraum: Schachtsperre | Hilfsgeometrie | Hilfsgeometrie des Modells | 2 | angenähert |
| M-242 | `mine.s3.sweep.coupling` | Hüllraum: Kupplung | Hilfsgeometrie | Hilfsgeometrie des Modells | 1 | angenähert |
| M-243 | `mine.s3.sweep.drum` | Hüllraum: Trommel | Hilfsgeometrie | Hilfsgeometrie des Modells | 1 | angenähert |
| M-244 | `mine.s3.sweep.brake_disc` | Hüllraum: Bremsscheibe | Hilfsgeometrie | Hilfsgeometrie des Modells | 2 | angenähert |
| M-245 | `mine.s3.sweep.shoe_n` | Hüllraum: Bremsbacke -x | Hilfsgeometrie | Hilfsgeometrie des Modells | 1 | angenähert |
| M-246 | `mine.s3.sweep.shoe_p` | Hüllraum: Bremsbacke +x | Hilfsgeometrie | Hilfsgeometrie des Modells | 1 | angenähert |
| M-247 | `mine.s3.sweep.gate` | Hüllraum: Trichterschieber | Hilfsgeometrie | Hilfsgeometrie des Modells | 2 | angenähert |
| M-248 | `mine.s3.sweep.cage` | Hüllraum: Förderkorb | Hilfsgeometrie | Hilfsgeometrie des Modells | 1 | angenähert |
| M-249 | `mine.s3.sweep.ram` | Hüllraum: Aufschieber | Hilfsgeometrie | Hilfsgeometrie des Modells | 2 | angenähert |
| M-250 | `mine.s3.sweep.counter` | Hüllraum: Gegengewicht | Hilfsgeometrie | Hilfsgeometrie des Modells | 1 | angenähert |
| M-251 | `mine.s3.sweep.bank` | Hüllraum: Lore und Aufschieber auf der Hängebank, Kippen | Hilfsgeometrie | Hilfsgeometrie des Modells | 2 | angenähert |
| M-252 | `mine.s3.sweep.cradle` | Hüllraum: Kipperwiege | Hilfsgeometrie | Hilfsgeometrie des Modells | 3 | angenähert |
| M-253 | `mine.s3.sweep.cylinder` | Hüllraum: Kippzylinder | Hilfsgeometrie | Hilfsgeometrie des Modells | 3 | angenähert |
| M-254 | `mine.s3.sweep.rope1a` | Hüllraum: Seil 1 Trommel bis Scheibe | Hilfsgeometrie | Hilfsgeometrie des Modells | 2 | angenähert |
| M-255 | `mine.s3.sweep.rope1v` | Hüllraum: Seil 1 hängend | Hilfsgeometrie | Hilfsgeometrie des Modells | 1 | angenähert |
| M-256 | `mine.s3.sweep.rope2a` | Hüllraum: Seil 2 Trommel bis Scheibe | Hilfsgeometrie | Hilfsgeometrie des Modells | 2 | angenähert |
| M-257 | `mine.s3.sweep.rope2v` | Hüllraum: Seil 2 hängend | Hilfsgeometrie | Hilfsgeometrie des Modells | 1 | angenähert |
| M-258 | `mine.s3.sweep.ore_flight` | Hüllraum: Erz im Flug und auf der Rutsche | Hilfsgeometrie | Hilfsgeometrie des Modells | 1 | angenähert |
| M-259 | `mine.s3.sweep.ore_hopper` | Hüllraum: Erz im Bunker | Hilfsgeometrie | Hilfsgeometrie des Modells | 1 | angenähert |
| M-260 | `mine.s3.sweep.ore_spoon` | Hüllraum: Brocken unter dem Schieber und auf dem Löffel | Hilfsgeometrie | Hilfsgeometrie des Modells | 1 | angenähert |
| M-261 | `mine.s3.sweep.belt` | Hüllraum: Band im Grundstück | Hilfsgeometrie | Hilfsgeometrie des Modells | 2 | angenähert |
| M-262 | `mine.s3.ground` | Bodenflächen (Schattenfänger) | Hilfsgeometrie | Hilfsgeometrie des Modells | 4 | angenähert |
| M-263 | `mine.s3.proc.rope1` | Förderseil 1 (Korbseil) | Exemplar | Vom Spiel gezeichnete Teile der Mine |  | offen |
| M-264 | `mine.s3.proc.rope2` | Förderseil 2 (Gegengewichtsseil) | Exemplar | Vom Spiel gezeichnete Teile der Mine |  | offen |
| M-265 | `mine.s3.proc.drum_wraps` | Seilwindungen auf der Trommel | Exemplar | Vom Spiel gezeichnete Teile der Mine |  | offen |
| M-266 | `mine.s3.proc.hose` | Hydraulikschlauch (2 Stück) | Teiletyp | Vom Spiel gezeichnete Teile der Mine |  | offen |
| M-267 | `mine.s3.proc.sight_teeth` | Zähne im Schauglas | Effekt | Vom Spiel gezeichnete Teile der Mine |  | offen |
| M-268 | `mine.s3.proc.ore_lump` | Erzbrocken (Ladung) | Exemplar | Vom Spiel gezeichnete Teile der Mine |  | offen |
| M-269 | `mine.s3.proc.belt_in_plot` | Bandabschnitt im Minengrundstück | Hilfsgeometrie | Vom Spiel gezeichnete Teile der Mine |  | offen |
| M-270 | `mine.s3.proc.lamp_light` | Lichtschein der Leuchten | Effekt | Vom Spiel gezeichnete Teile der Mine |  | offen |
| M-271 | `mine.s3.proc.ground_shadow` | Schlagschatten der Mine | Effekt | Vom Spiel gezeichnete Teile der Mine |  | offen |
| M-272 | `mine.s3.proc.snow_gloss` | Schnee- und Glanzmaske | Material | Vom Spiel gezeichnete Teile der Mine |  | offen |
| M-273 | `mine.s3.keps_housing_seat` | Auflage des Fallengehäuses | Teiletyp | Aufsetzvorrichtung (Schachtfallen) | 2 | angenähert |
| M-274 | `mine.s3.engine_house_wall_stud` | Wandstiel des Maschinenhauses | Teiletyp | Maschinenhaus | 7 | angenähert |
| M-275 | `mine.s3.engine_house_wall_post` | Wandpfosten des Maschinenhauses | Teiletyp | Maschinenhaus | 1 | angenähert |
| M-276 | `mine.s3.engine_house_wall_plate` | Wandrähm des Maschinenhauses | Teiletyp | Maschinenhaus | 1 | angenähert |
| M-277 | `mine.s3.engine_house_lamp_bracket` | Leuchtenhalter im Maschinenhaus | Teiletyp | Arbeitsleuchten | 1 | angenähert |
| M-278 | `mine.s3.loading_spoon_hanger` | Aufhängung des Aufgabelöffels | Teiletyp | Bunker mit Trichterschieber | 2 | angenähert |
| M-279 | `mine.s3.loading_spoon_bearer` | Tragleiste des Aufgabelöffels | Teiletyp | Bunker mit Trichterschieber | 1 | angenähert |
| M-280 | `mine.s3.tub_door_hinge_pin` | Scharnierbolzen der Entladeklappe | Teiletyp | Förderwagen (Lore) | 1 | angenähert |
| M-281 | `mine.s3.tub_door_hinge_lug` | Scharnierauge der Entladeklappe | Teiletyp | Förderwagen (Lore) | 2 | angenähert |

## P · Mine Stufen 1, 20, 60, 80 (vom Spiel gezeichnet) (`mine.proc`)

| Nr. | ID | Name | Art | gehört zu | Anzahl | Status |
|---|---|---|---|---|---|---|
| P-001 | `mine.proc` | Mine (gezeichnet, Stufen 1/20/60/80) | Baugruppe | Werksgelände |  | offen |
| P-002 | `mine.proc.house` | Maschinenhaus | Baugruppe | Mine (gezeichnet, Stufen 1/20/60/80) |  | offen |
| P-003 | `mine.proc.house.wall_far` | Maschinenhauswand hinten (2 Stück) | Teiletyp | Maschinenhaus |  | offen |
| P-004 | `mine.proc.house.wall_near` | Maschinenhauswand vorn (2 Stück) | Teiletyp | Maschinenhaus |  | offen |
| P-005 | `mine.proc.house.roof` | Maschinenhausdach | Teiletyp | Maschinenhaus |  | offen |
| P-006 | `mine.proc.house.window` | Maschinenhausfenster | Teiletyp | Maschinenhaus |  | offen |
| P-007 | `mine.proc.collar` | Schachtkragen mit Schacht | Teiletyp | Mine (gezeichnet, Stufen 1/20/60/80) |  | offen |
| P-008 | `mine.proc.collar.bars` | Gelbe Schachtschranken am Kragen | Teiletyp | Mine (gezeichnet, Stufen 1/20/60/80) |  | offen |
| P-009 | `mine.proc.platform` | Bedienbühne mit Treppe | Teiletyp | Mine (gezeichnet, Stufen 1/20/60/80) |  | offen |
| P-010 | `mine.proc.headframe` | Fördergerüst (Stützen, Bühne, Führungen) | Teiletyp | Mine (gezeichnet, Stufen 1/20/60/80) |  | offen |
| P-011 | `mine.proc.sheave` | Seilscheibe (2 Stück) | Teiletyp | Mine (gezeichnet, Stufen 1/20/60/80) |  | offen |
| P-012 | `mine.proc.rope` | Förderseil (2 Stück) | Teiletyp | Mine (gezeichnet, Stufen 1/20/60/80) |  | offen |
| P-013 | `mine.proc.drum` | Fördertrommel mit Seilwindungen | Teiletyp | Mine (gezeichnet, Stufen 1/20/60/80) |  | offen |
| P-014 | `mine.proc.motor` | Fördermotor, Kupplung, Getriebe mit Schauglas | Teiletyp | Mine (gezeichnet, Stufen 1/20/60/80) |  | offen |
| P-015 | `mine.proc.brake` | Bremse (Scheibe und Backen) | Teiletyp | Mine (gezeichnet, Stufen 1/20/60/80) |  | offen |
| P-016 | `mine.proc.counter` | Gegengewicht | Teiletyp | Mine (gezeichnet, Stufen 1/20/60/80) |  | offen |
| P-017 | `mine.proc.cage` | Förderkorb | Teiletyp | Mine (gezeichnet, Stufen 1/20/60/80) |  | offen |
| P-018 | `mine.proc.keps` | Schachtfallen (2 Stück) | Teiletyp | Mine (gezeichnet, Stufen 1/20/60/80) |  | offen |
| P-019 | `mine.proc.bank` | Hängebankboden | Teiletyp | Mine (gezeichnet, Stufen 1/20/60/80) |  | offen |
| P-020 | `mine.proc.ram` | Aufschieber | Teiletyp | Mine (gezeichnet, Stufen 1/20/60/80) |  | offen |
| P-021 | `mine.proc.bankgate` | Schachtsperre | Teiletyp | Mine (gezeichnet, Stufen 1/20/60/80) |  | offen |
| P-022 | `mine.proc.cradle` | Kipperwiege mit Zylinder und Schläuchen | Teiletyp | Mine (gezeichnet, Stufen 1/20/60/80) |  | offen |
| P-023 | `mine.proc.tub` | Förderwagen mit Entladeklappe | Teiletyp | Mine (gezeichnet, Stufen 1/20/60/80) |  | offen |
| P-024 | `mine.proc.chute` | Kipprutsche | Teiletyp | Mine (gezeichnet, Stufen 1/20/60/80) |  | offen |
| P-025 | `mine.proc.hopper` | Erzbunker | Teiletyp | Mine (gezeichnet, Stufen 1/20/60/80) |  | offen |
| P-026 | `mine.proc.gate` | Trichterschieber | Teiletyp | Mine (gezeichnet, Stufen 1/20/60/80) |  | offen |

## T · Erz, Band, Aufgabe (`transport`)

| Nr. | ID | Name | Art | gehört zu | Anzahl | Status |
|---|---|---|---|---|---|---|
| T-001 | `cargo.ore` | Erzbrocken | Exemplar | Spielwelt |  | offen |
| T-002 | `cargo.ingot` | Barren | Exemplar | Spielwelt |  | offen |
| T-003 | `belt.conveyor` | Förderband | Baugruppe | Werksgelände |  | offen |
| T-004 | `belt.strand` | Gurt (Ober- und Untertrum) | Teiletyp | Förderband |  | offen |
| T-005 | `belt.pulley.tail` | Umlenktrommel (Heck) | Exemplar | Förderband |  | offen |
| T-006 | `belt.pulley.head` | Antriebstrommel (Kopf) | Exemplar | Förderband |  | offen |
| T-007 | `belt.idler` | Tragrolle | Teiletyp | Förderband |  | offen |
| T-008 | `belt.leg` | Bandstütze (3 Stück) | Teiletyp | Förderband |  | offen |
| T-009 | `belt.motor` | Bandantrieb | Exemplar | Förderband |  | offen |
| T-010 | `belt.hood` | Abwurfhaube (Prallplatte, Rückplatte) | Teiletyp | Förderband |  | offen |
| T-011 | `furnace.hopper` | Aufgabebunker des Ofens | Teiletyp | Schmelzofen |  | offen |
| T-012 | `furnace.hopper.chute` | Zulaufrutsche zum Becherwerk | Teiletyp | Schmelzofen |  | offen |

## F · Schmelzofen und Becherwerk (`furnace`)

| Nr. | ID | Name | Art | gehört zu | Anzahl | Status |
|---|---|---|---|---|---|---|
| F-001 | `furnace` | Schmelzofen | Baugruppe | Werksgelände |  | offen |
| F-002 | `furnace.wall` | Ofenhauswand (4 Stück) | Teiletyp | Schmelzofen |  | offen |
| F-003 | `furnace.roof` | Ofenhausdach (2 Flächen, Traufe, First) | Teiletyp | Schmelzofen |  | offen |
| F-004 | `furnace.door` | Servicetür mit Stufe | Teiletyp | Schmelzofen |  | offen |
| F-005 | `furnace.gutter` | Dachrinne und Fallrohr | Teiletyp | Schmelzofen |  | offen |
| F-006 | `furnace.chimney` | Schornstein | Teiletyp | Schmelzofen |  | offen |
| F-007 | `furnace.fan` | Verbrennungsluftgebläse mit Kanal und Brennerleitung | Teiletyp | Schmelzofen |  | offen |
| F-008 | `furnace.arch` | Ofenbogen (Mund) | Teiletyp | Schmelzofen |  | offen |
| F-009 | `furnace.taphole` | Abstich mit Stopfenstange und Rinne | Teiletyp | Schmelzofen |  | offen |
| F-010 | `furnace.melt` | Schmelze in der Rinne | Effekt | Schmelzofen |  | offen |
| F-011 | `furnace.hatch` | Beschickungsluke | Teiletyp | Schmelzofen |  | offen |
| F-012 | `elev` | Becherwerk | Baugruppe | Schmelzofen |  | offen |
| F-013 | `elev.bucket` | Becher | Teiletyp | Becherwerk |  | offen |
| F-014 | `elev.sprocket` | Kettenrad (Kopf, Fuß) | Teiletyp | Becherwerk |  | offen |
| F-015 | `elev.motor` | Becherwerksantrieb | Exemplar | Becherwerk |  | offen |
| F-016 | `elev.chute` | Abwurfrutsche zur Luke mit Deckel | Teiletyp | Becherwerk |  | offen |

## C · Gießmaschine und Rollgang (`caster`)

| Nr. | ID | Name | Art | gehört zu | Anzahl | Status |
|---|---|---|---|---|---|---|
| C-001 | `caster` | Masselgießmaschine | Baugruppe | Werksgelände |  | offen |
| C-002 | `caster.mould` | Kokille (16 Stück) | Teiletyp | Masselgießmaschine |  | offen |
| C-003 | `caster.sprocket` | Kettenrad (Kopf, Fuß) | Teiletyp | Masselgießmaschine |  | offen |
| C-004 | `caster.frame` | Maschinengestell mit Grube | Teiletyp | Masselgießmaschine |  | offen |
| C-005 | `caster.motor` | Gießmaschinenantrieb | Exemplar | Masselgießmaschine |  | offen |
| C-006 | `caster.spray` | Sprühkühlung und Dampf | Effekt | Masselgießmaschine |  | offen |
| C-007 | `caster.slide` | Gleitblech zum Rollgang | Teiletyp | Masselgießmaschine |  | offen |
| C-008 | `table` | Rollgang | Baugruppe | Werksgelände |  | offen |
| C-009 | `table.roller` | Rolle | Teiletyp | Rollgang |  | offen |
| C-010 | `table.motor` | Rollgangsantrieb | Exemplar | Rollgang |  | offen |

## D · Lagerhalle, Kran, Ladebucht (`depot`)

| Nr. | ID | Name | Art | gehört zu | Anzahl | Status |
|---|---|---|---|---|---|---|
| D-001 | `depot` | Lagerhalle | Baugruppe | Werksgelände |  | offen |
| D-002 | `depot.floor` | Bodenplatte mit Lagergassen | Teiletyp | Lagerhalle |  | offen |
| D-003 | `depot.wall_far` | Hallenwand hinten (Innenseiten, 2 Stück) | Teiletyp | Lagerhalle |  | offen |
| D-004 | `depot.wall_near` | Hallenwand vorn (2 Stück) | Teiletyp | Lagerhalle |  | offen |
| D-005 | `depot.roof` | Hallendach | Teiletyp | Lagerhalle |  | offen |
| D-006 | `depot.door` | Servicetür | Teiletyp | Lagerhalle |  | offen |
| D-007 | `depot.portal` | Kranportal im Giebel | Teiletyp | Lagerhalle |  | offen |
| D-008 | `depot.column` | Hallenstütze auf Fundament | Teiletyp | Lagerhalle |  | offen |
| D-009 | `depot.stack` | Barrenstapel (16 Plätze, 4 Lagen) | Teiletyp | Lagerhalle |  | offen |
| D-010 | `runway` | Kranbahn | Baugruppe | Lagerhalle |  | offen |
| D-011 | `runway.girder` | Kranbahnträger mit Schiene (2 Stück) | Teiletyp | Kranbahn |  | offen |
| D-012 | `runway.column` | Kranbahnstütze | Teiletyp | Kranbahn |  | offen |
| D-013 | `crane` | Brückenkran | Baugruppe | Lagerhalle |  | offen |
| D-014 | `crane.bridge` | Kranbrücke (2 Träger, Kopfträger, Räder) | Teiletyp | Brückenkran |  | offen |
| D-015 | `crane.trolley` | Laufkatze mit Seiltrommel | Teiletyp | Brückenkran |  | offen |
| D-016 | `crane.rope` | Hubseil (4 Stück) | Teiletyp | Brückenkran |  | offen |
| D-017 | `crane.tongs` | Paketzange (Rahmen, 2 Backen, Arme, Zehen) | Teiletyp | Brückenkran |  | offen |
| D-018 | `bay` | Ladebucht | Baugruppe | Werksgelände |  | offen |

## K · Trägerfahrzeug (`truck`)

| Nr. | ID | Name | Art | gehört zu | Anzahl | Status |
|---|---|---|---|---|---|---|
| K-001 | `truck` | Trägerfahrzeug | Baugruppe | Spielwelt |  | offen |
| K-002 | `truck.frame` | Rahmen, Achsen, Blattfedern | Teiletyp | Trägerfahrzeug |  | offen |
| K-003 | `truck.wheel` | Rad (vorn, hinten) | Teiletyp | Trägerfahrzeug |  | offen |
| K-004 | `truck.cab` | Fahrerhaus mit Hitzeschild | Teiletyp | Trägerfahrzeug |  | offen |
| K-005 | `truck.bed` | Ladefläche mit markierten Stapelplätzen | Teiletyp | Trägerfahrzeug |  | offen |
| K-006 | `truck.stanchion` | Runge (7 Stück) | Teiletyp | Trägerfahrzeug |  | offen |
| K-007 | `truck.bar` | Sicherungsbügel mit Schuh und Steckbolzen (2 Stück) | Teiletyp | Trägerfahrzeug |  | offen |
| K-008 | `truck.lights` | Scheinwerfer, Bremslicht, Blinker | Effekt | Trägerfahrzeug |  | offen |
| K-009 | `truck.under` | Schatten, Reifenkontakt, Spritzwasser | Effekt | Trägerfahrzeug |  | offen |

## A · Arbeiter (`people`)

| Nr. | ID | Name | Art | gehört zu | Anzahl | Status |
|---|---|---|---|---|---|---|
| A-001 | `worker` | Arbeiter (Körper, Arme, Beine, Helm, Weste) | Teiletyp | Spielwelt |  | offen |
| A-002 | `worker.signaller` | Einweiser | Exemplar | Spielwelt |  | offen |
| A-003 | `worker.mechanic` | Schlosser | Exemplar | Spielwelt |  | offen |
| A-004 | `worker.yardman` | Hofarbeiter | Exemplar | Spielwelt |  | offen |

## E · Licht, Wetter, Effekte (`env`)

| Nr. | ID | Name | Art | gehört zu | Anzahl | Status |
|---|---|---|---|---|---|---|
| E-001 | `env` | Umwelt (Uhr, Sonne, Wetter) | Baugruppe | Spielwelt |  | offen |
| E-002 | `env.sun` | Sonnenlicht und Flächenhelligkeit | Effekt | Umwelt (Uhr, Sonne, Wetter) |  | offen |
| E-003 | `env.moon` | Mondlicht | Effekt | Umwelt (Uhr, Sonne, Wetter) |  | offen |
| E-004 | `env.shadow.static` | Schlagschatten fester Bauten (im Bodenbild) | Effekt | Umwelt (Uhr, Sonne, Wetter) |  | offen |
| E-005 | `env.shadow.contact` | Kontaktschatten | Effekt | Umwelt (Uhr, Sonne, Wetter) |  | offen |
| E-006 | `env.cloudshadow` | Wolkenschatten | Effekt | Umwelt (Uhr, Sonne, Wetter) |  | offen |
| E-007 | `env.rain` | Regen mit Spritzern und Ringen | Effekt | Umwelt (Uhr, Sonne, Wetter) |  | offen |
| E-008 | `env.snow` | Schneefall und Schneedecke | Effekt | Umwelt (Uhr, Sonne, Wetter) |  | offen |
| E-009 | `env.fog` | Nebel und Farbstimmung | Effekt | Umwelt (Uhr, Sonne, Wetter) |  | offen |
| E-010 | `env.wet` | Nässe der Oberflächen | Material | Umwelt (Uhr, Sonne, Wetter) |  | offen |
| E-011 | `env.lamp` | Lampenlicht (Lichtkegel, Arbeitslicht) | Effekt | Umwelt (Uhr, Sonne, Wetter) |  | offen |
| E-012 | `env.particles` | Rauch, Flammen, Funken, Staub, Dampf | Effekt | Umwelt (Uhr, Sonne, Wetter) |  | offen |
| E-013 | `env.glow` | Glühen heißer Teile | Effekt | Umwelt (Uhr, Sonne, Wetter) |  | offen |
| E-014 | `env.hazard` | Testgefahr (Erdbeben-Probe u. a.) | Effekt | Umwelt (Uhr, Sonne, Wetter) |  | offen |
| E-015 | `env.audio` | Ton | Effekt | Umwelt (Uhr, Sonne, Wetter) |  | offen |

## U · Kamera, Auswahl, Bedienelemente (`ui`)

| Nr. | ID | Name | Art | gehört zu | Anzahl | Status |
|---|---|---|---|---|---|---|
| U-001 | `cam` | Kamera | Baugruppe | Spielwelt |  | offen |
| U-002 | `cam.projection` | Projektion (Welt -> Bild) | Hilfsgeometrie | Kamera |  | offen |
| U-003 | `cam.reveal` | Innenansicht (Öffnungsgrad) | Hilfsgeometrie | Kamera |  | offen |
| U-004 | `cam.pick` | Auswahlflächen der Gebäude | Hilfsgeometrie | Kamera |  | offen |
| U-005 | `ctl.canvas` | Spielfläche (Gesten) | Bedienelement | Weltseite (Bedienoberfläche) |  | offen |
| U-006 | `ctl.zoom.plus` | Taste Vergrößern | Bedienelement | Weltseite (Bedienoberfläche) |  | offen |
| U-007 | `ctl.zoom.minus` | Taste Verkleinern | Bedienelement | Weltseite (Bedienoberfläche) |  | offen |
| U-008 | `ctl.zoom.home` | Taste Kamera zurücksetzen | Bedienelement | Weltseite (Bedienoberfläche) |  | offen |
| U-009 | `ctl.zoom.info` | Zoomanzeige | Bedienelement | Weltseite (Bedienoberfläche) |  | offen |
| U-010 | `ctl.hud.clock` | Uhr und Ort | Bedienelement | Weltseite (Bedienoberfläche) |  | offen |
| U-011 | `ctl.hud.weather` | Wetteranzeige | Bedienelement | Weltseite (Bedienoberfläche) |  | offen |
| U-012 | `ctl.banner` | Warnbanner | Bedienelement | Weltseite (Bedienoberfläche) |  | offen |
| U-013 | `ctl.bar.menu` | Taste Menü | Bedienelement | Weltseite (Bedienoberfläche) |  | offen |
| U-014 | `ctl.bar.watch` | Taste Nur schauen | Bedienelement | Weltseite (Bedienoberfläche) |  | offen |
| U-015 | `ctl.bar.sound` | Taste Ton | Bedienelement | Weltseite (Bedienoberfläche) |  | offen |
| U-016 | `ctl.sheet` | Menüblatt (Uhrzeit, Wetter, Landschaft, Stufe, Minenstufe, Tempo, Qualität, Ton, Ansicht, Testgefahr, Mehr, Diagnose) | Bedienelement | Weltseite (Bedienoberfläche) |  | offen |
| U-017 | `ui.world` | Weltseite (Bedienoberfläche) | Baugruppe | Spielwelt |  | offen |
| U-018 | `ctl.ids` | Prüf-Overlay Objektnamen (nur Test) | Bedienelement | Weltseite (Bedienoberfläche) |  | offen |
| U-019 | `ui.blueprint` | Mechanik-Vorschau (Bauplanansicht) | Baugruppe | Spielwelt |  | offen |
| U-020 | `ui.harness` | Bildschirm-Testseite | Baugruppe | Spielwelt |  | offen |
| U-021 | `ui.game` | Spielseite der Testversion | Baugruppe | Spielwelt |  | offen |
| U-022 | `cam.framing` | Bildausschnitte und Kamerabereich | Hilfsgeometrie | Kamera |  | offen |
| U-023 | `ctl.game.framing` | Einstellung Bildausschnitt (A Mittel, B Weiter) | Bedienelement | Spielseite der Testversion |  | offen |
| U-024 | `ctl.game.home` | Taste Zurück zur Fabrik | Bedienelement | Spielseite der Testversion |  | offen |
| U-025 | `ctl.game.explore` | Taste Umgebung erkunden (Vollbild) | Bedienelement | Spielseite der Testversion |  | offen |
| U-026 | `ctl.game.income` | Einkommens-Knopf | Bedienelement | Spielseite der Testversion |  | offen |
| U-027 | `ctl.game.income_now` | Zweite Zeile des Einkommens (jetzt) | Bedienelement | Spielseite der Testversion |  | offen |

## G · Sichtbarer Ausbau (`growth`)

| Nr. | ID | Name | Art | gehört zu | Anzahl | Status |
|---|---|---|---|---|---|---|
| G-001 | `growth` | Anbauten durch Käufe | Baugruppe | Spielwelt |  | offen |
| G-002 | `growth.ore_bay` | Erzlager am Bergwerk | Teiletyp | Anbauten durch Käufe |  | offen |
| G-003 | `growth.kiln` | Nebenofen | Teiletyp | Anbauten durch Käufe |  | offen |
| G-004 | `growth.goods` | Warenstapel am Lager | Teiletyp | Anbauten durch Käufe |  | offen |
| G-005 | `growth.beacon` | Tempo-Lampe | Teiletyp | Anbauten durch Käufe |  | offen |
| G-006 | `growth.ring` | Kaufring am Boden | Effekt | Anbauten durch Käufe |  | offen |
| G-007 | `growth.badge` | Schild mit Name und Anzahl | Bedienelement | Anbauten durch Käufe |  | offen |

## L · Ältere Prototyp-Ansicht (App-Rahmen) (`legacy`)

| Nr. | ID | Name | Art | gehört zu | Anzahl | Status |
|---|---|---|---|---|---|---|
| L-001 | `legacy` | Ältere Prototyp-Ansicht | Baugruppe | Spielwelt |  | offen |
| L-002 | `legacy.iso` | Projektion der älteren Ansicht | Hilfsgeometrie | Ältere Prototyp-Ansicht |  | offen |
| L-003 | `legacy.sim` | Vorführ-Simulation | Hilfsgeometrie | Ältere Prototyp-Ansicht |  | offen |
| L-004 | `legacy.env` | Landschaft (Boden, Fluss, Hof, Straße, Gleis, Felsen, Pflanzen) | Teiletyp | Ältere Prototyp-Ansicht |  | offen |
| L-005 | `legacy.mine` | Mine (5 Stufen, gezeichnet; Stufe 40 auch als Bild) | Teiletyp | Ältere Prototyp-Ansicht |  | offen |
| L-006 | `legacy.furnace` | Schmelzofen (5 Stufen) | Teiletyp | Ältere Prototyp-Ansicht |  | offen |
| L-007 | `legacy.depot` | Lager (5 Stufen, Rück- und Vorderbild) | Teiletyp | Ältere Prototyp-Ansicht |  | offen |
| L-008 | `legacy.belt` | Band und Kühlbett (Streifen mit Gütern) | Teiletyp | Ältere Prototyp-Ansicht |  | offen |
| L-009 | `legacy.goods` | Erz, Barren | Teiletyp | Ältere Prototyp-Ansicht |  | offen |
| L-010 | `legacy.yard` | Hof: Fahrzeug, Kran oder Handwagen, Arbeiter | Teiletyp | Ältere Prototyp-Ansicht |  | offen |
| L-011 | `legacy.fx` | Teilchen, Licht, Wetter | Effekt | Ältere Prototyp-Ansicht |  | offen |
| L-012 | `legacy.scaffold` | Baugerüst beim Umbau | Teiletyp | Ältere Prototyp-Ansicht |  | offen |
| L-013 | `legacy.ui.top` | Kopfzeile (Titel, Zahnrad, Wetter, Zähler Erz / Stahl / Geld) | Bedienelement | Ältere Prototyp-Ansicht |  | offen |
| L-014 | `ctl.legacy.cards` | Maschinenkarten mit Kaufen und Menge | Bedienelement | Ältere Prototyp-Ansicht |  | offen |
| L-015 | `ctl.legacy.nav` | Navigation und Testmenü | Bedienelement | Ältere Prototyp-Ansicht |  | offen |
| L-016 | `ctl.legacy.watch` | Nur-schauen-Modus, Hinweis, Zurück | Bedienelement | Ältere Prototyp-Ansicht |  | offen |
| L-017 | `ctl.legacy.toast` | Kurzmeldung | Bedienelement | Ältere Prototyp-Ansicht |  | offen |
| L-018 | `ctl.legacy.pick` | Gebäudeauswahl durch Antippen | Bedienelement | Ältere Prototyp-Ansicht |  | offen |
| L-019 | `legacy.embed` | Eingebettete Seiten (Welt, Mechanik) | Hilfsgeometrie | Ältere Prototyp-Ansicht |  | offen |
| L-020 | `legacy.perf` | Leistungsanzeige | Bedienelement | Ältere Prototyp-Ansicht |  | offen |

## W · Weites Land (Alpha 07) (`land`)

| Nr. | ID | Name | Art | gehört zu | Anzahl | Status |
|---|---|---|---|---|---|---|
| W-001 | `land` | Weites Land um das Werk | Baugruppe | Spielwelt |  | offen |
| W-002 | `land.plan` | Planregeln der Landschaft | Hilfsgeometrie | Weites Land um das Werk |  | offen |
| W-003 | `land.tiles` | Kachelspeicher des Landschaftsbilds | Hilfsgeometrie | Weites Land um das Werk |  | offen |
| W-004 | `land.overview` | Kleine Kopie der ganzen Landschaft | Hilfsgeometrie | Weites Land um das Werk |  | offen |
| W-005 | `land.order` | Tiefenordnung der Landschaft | Hilfsgeometrie | Weites Land um das Werk |  | offen |
| W-006 | `land.lake` | Waldsee | Baugruppe | Weites Land um das Werk |  | offen |
| W-007 | `land.lake.water` | Wasser von See und Bach | Material | Waldsee |  | offen |
| W-008 | `land.lake.reed` | Schilf und Rohrkolben am See | Teiletyp | Waldsee |  | offen |
| W-009 | `land.lake.lily` | Seerosen | Teiletyp | Waldsee |  | offen |
| W-010 | `land.lake.fish` | Ring eines springenden Fisches | Effekt | Waldsee |  | offen |
| W-011 | `land.brook` | Bach | Exemplar | Weites Land um das Werk |  | offen |
| W-012 | `land.footbridge` | Holzsteg über den Bach | Exemplar | Weites Land um das Werk |  | offen |
| W-013 | `land.jetty` | Bootssteg | Exemplar | Weites Land um das Werk |  | offen |
| W-014 | `land.rowboat` | Ruderboot | Exemplar | Weites Land um das Werk |  | offen |
| W-015 | `land.fisher` | Angler | Exemplar | Weites Land um das Werk |  | offen |
| W-016 | `land.cabin` | Blockhütte am See | Exemplar | Weites Land um das Werk |  | offen |
| W-017 | `land.campfire` | Lagerfeuer mit Sitzstämmen | Exemplar | Weites Land um das Werk |  | offen |
| W-018 | `land.lookout` | Aussichtsturm | Exemplar | Weites Land um das Werk |  | offen |
| W-019 | `land.deer` | Reh, Hirsch und Kitz | Teiletyp | Weites Land um das Werk |  | offen |
| W-020 | `land.fallen_tree` | Umgestürzter Baum | Exemplar | Weites Land um das Werk |  | offen |
| W-021 | `land.boulder` | Bemooste Felsgruppe | Teiletyp | Weites Land um das Werk |  | offen |
| W-022 | `land.road.village` | Dorfstraße (Schotter) | Exemplar | Dorf am Fluss |  | offen |
| W-023 | `land.road.farm` | Hofweg (Schotter) | Exemplar | Bauernhof |  | offen |
| W-024 | `land.road.holding` | Haltebucht an der Weststraße | Exemplar | Weites Land um das Werk |  | offen |
| W-025 | `land.path.lake` | Seeweg | Exemplar | Weites Land um das Werk |  | offen |
| W-026 | `land.path.wood` | Waldweg zur Lichtung | Exemplar | Weites Land um das Werk |  | offen |
| W-027 | `land.path.river` | Flussweg | Exemplar | Weites Land um das Werk |  | offen |
| W-028 | `land.path.bank` | Uferweg am Dorf | Exemplar | Dorf am Fluss |  | offen |
| W-029 | `land.path.church` | Kirchweg | Exemplar | Dorf am Fluss |  | offen |
| W-030 | `land.village` | Dorf am Fluss | Baugruppe | Weites Land um das Werk |  | offen |
| W-031 | `land.village.house` | Dorfhaus (vier Bauarten) | Teiletyp | Dorf am Fluss |  | offen |
| W-032 | `land.village.church` | Dorfkirche | Exemplar | Dorf am Fluss |  | offen |
| W-033 | `land.village.well` | Dorfbrunnen | Exemplar | Dorf am Fluss |  | offen |
| W-034 | `land.village.mailbox` | Briefkasten | Exemplar | Dorf am Fluss |  | offen |
| W-035 | `land.bench` | Ruhebank | Teiletyp | Weites Land um das Werk |  | offen |
| W-036 | `land.village.street_lamp` | Straßenlaterne im Dorf | Teiletyp | Dorf am Fluss |  | offen |
| W-037 | `land.signpost` | Wegweiser | Teiletyp | Weites Land um das Werk |  | offen |
| W-038 | `land.farm` | Bauernhof | Baugruppe | Weites Land um das Werk |  | offen |
| W-039 | `land.farm.house` | Bauernhaus | Exemplar | Bauernhof |  | offen |
| W-040 | `land.farm.barn` | Scheune | Exemplar | Bauernhof |  | offen |
| W-041 | `land.farm.tractor` | Traktor (geparkt) | Exemplar | Bauernhof |  | offen |
| W-042 | `land.farm.fence` | Weidezaun | Teiletyp | Bauernhof |  | offen |
| W-043 | `land.farm.sheep` | Schaf | Teiletyp | Bauernhof |  | offen |
| W-044 | `land.farm.haybale` | Heuballen | Teiletyp | Bauernhof |  | offen |
| W-045 | `land.farm.scarecrow` | Vogelscheuche | Exemplar | Bauernhof |  | offen |
| W-046 | `land.farm.orchard` | Obstgarten | Teiletyp | Bauernhof |  | offen |
| W-047 | `land.farm.field` | Feld am Hof | Teiletyp | Bauernhof |  | offen |
| W-048 | `land.windmill` | Windmühle | Baugruppe | Weites Land um das Werk |  | offen |
| W-049 | `land.windmill.sails` | Mühlenflügel | Teiletyp | Windmühle |  | offen |
| W-050 | `land.oak` | Einzelne Eiche | Teiletyp | Weites Land um das Werk |  | offen |
| W-051 | `land.birch` | Birke | Teiletyp | Weites Land um das Werk |  | offen |
| W-052 | `land.bush` | Blühender Strauch | Teiletyp | Weites Land um das Werk |  | offen |
| W-053 | `land.flower` | Blumenwiese | Teiletyp | Weites Land um das Werk |  | offen |
| W-054 | `land.duck` | Enten auf dem Fluss | Exemplar | Weites Land um das Werk |  | offen |
| W-055 | `land.birds` | Vogelschwarm | Teiletyp | Weites Land um das Werk |  | offen |
| W-056 | `land.van` | Lieferwagen | Exemplar | Weites Land um das Werk |  | offen |
| W-057 | `land.carrier_copy` | Trägerfahrzeug außerhalb der Simulation (Bildkopie) | Teiletyp | Weites Land um das Werk |  | offen |
| W-058 | `land.smoke` | Rauch aus Schornsteinen | Effekt | Weites Land um das Werk |  | offen |
| W-059 | `land.light` | Warmes Licht im Dunkeln | Effekt | Weites Land um das Werk |  | offen |
| W-060 | `land.powerline` | Leitungsseile der Überlandleitung | Teiletyp | Weites Land um das Werk |  | offen |

## B · Ausbau der Gebäude (Alpha 08A) (`looks`)

| Nr. | ID | Name | Art | gehört zu | Anzahl | Status |
|---|---|---|---|---|---|---|
| B-001 | `look` | Ausbau der Gebäude | Baugruppe | Spielwelt |  | offen |
| B-002 | `look.rules` | Regeln des Ausbaus | Hilfsgeometrie | Ausbau der Gebäude |  | offen |
| B-003 | `look.pace` | Gemeinsames Tempo der Anlage | Hilfsgeometrie | Ausbau der Gebäude |  | offen |
| B-004 | `look.conversion` | Umbau mit steigender Baulinie | Effekt | Ausbau der Gebäude |  | offen |
| B-005 | `look.scaffold` | Baugerüst mit Staub | Effekt | Ausbau der Gebäude |  | offen |
| B-006 | `look.sign` | Schild mit dem Namen des Ausbaus | Bedienelement | Ausbau der Gebäude |  | offen |
| B-007 | `look.mine` | Ausbau: Bergwerk | Baugruppe | Ausbau der Gebäude |  | offen |
| B-008 | `look.mine.stage1` | Bergwerk, Stufe 1: Holzgerüst | Teiletyp | Ausbau: Bergwerk |  | offen |
| B-009 | `look.mine.stage2` | Bergwerk, Stufe 2: Verstärktes Gerüst | Teiletyp | Ausbau: Bergwerk |  | offen |
| B-010 | `look.mine.stage3` | Bergwerk, Stufe 3: Stahlgerüst | Teiletyp | Ausbau: Bergwerk |  | offen |
| B-011 | `look.mine.stage4` | Bergwerk, Stufe 4: Geschützte Anlage | Teiletyp | Ausbau: Bergwerk |  | offen |
| B-012 | `look.mine.stage5` | Bergwerk, Stufe 5: Moderne Schachtanlage | Teiletyp | Ausbau: Bergwerk |  | offen |
| B-013 | `look.mine.drain` | Abflussrinne | Teiletyp | Ausbau: Bergwerk |  | offen |
| B-014 | `look.mine.fire_buckets` | Löscheimer | Teiletyp | Ausbau: Bergwerk |  | offen |
| B-015 | `look.mine.sign` | Warnschild | Teiletyp | Ausbau: Bergwerk |  | offen |
| B-016 | `look.mine.bell` | Signalglocke | Teiletyp | Ausbau: Bergwerk |  | offen |
| B-017 | `look.mine.lube` | Schmierstelle | Teiletyp | Ausbau: Bergwerk |  | offen |
| B-018 | `look.mine.fan` | Grubenlüfter | Teiletyp | Ausbau: Bergwerk |  | offen |
| B-019 | `look.mine.fan_duct` | Luftkanal | Teiletyp | Ausbau: Bergwerk |  | offen |
| B-020 | `look.mine.belt_guard` | Schutzgitter am Förderband | Teiletyp | Ausbau: Bergwerk |  | offen |
| B-021 | `look.mine.fire_point` | Feuerlöscher | Teiletyp | Ausbau: Bergwerk |  | offen |
| B-022 | `look.mine.lightning` | Blitzableiter | Teiletyp | Ausbau: Bergwerk |  | offen |
| B-023 | `look.mine.spray` | Sprühdüsen am Bunker | Teiletyp | Ausbau: Bergwerk |  | offen |
| B-024 | `look.mine.belt_walk` | Laufroste am Förderband | Teiletyp | Ausbau: Bergwerk |  | offen |
| B-025 | `look.mine.level` | Füllstandsanzeige | Teiletyp | Ausbau: Bergwerk |  | offen |
| B-026 | `look.mine.fan_silent` | Lüfter mit Schalldämpfer | Teiletyp | Ausbau: Bergwerk |  | offen |
| B-027 | `look.mine.belt_scale` | Bandwaage | Teiletyp | Ausbau: Bergwerk |  | offen |
| B-028 | `look.mine.camera` | Kamera am Kipper | Teiletyp | Ausbau: Bergwerk |  | offen |
| B-029 | `look.furnace` | Ausbau: Ofen | Baugruppe | Ausbau der Gebäude |  | offen |
| B-030 | `look.furnace.stage1` | Ofen, Stufe 1: Feldsteinofen | Teiletyp | Ausbau: Ofen |  | offen |
| B-031 | `look.furnace.stage2` | Ofen, Stufe 2: Ziegelofen | Teiletyp | Ausbau: Ofen |  | offen |
| B-032 | `look.furnace.stage3` | Ofen, Stufe 3: Ofenhalle mit Stahlrahmen | Teiletyp | Ausbau: Ofen |  | offen |
| B-033 | `look.furnace.stage4` | Ofen, Stufe 4: Hitzeschutz und Abgasanlage | Teiletyp | Ausbau: Ofen |  | offen |
| B-034 | `look.furnace.stage5` | Ofen, Stufe 5: Modernes Schmelzwerk | Teiletyp | Ausbau: Ofen |  | offen |
| B-035 | `look.furnace.shutters` | Fensterläden | Teiletyp | Ausbau: Ofen |  | offen |
| B-036 | `look.furnace.gutter` | Regenrinne | Teiletyp | Ausbau: Ofen |  | offen |
| B-037 | `look.furnace.water_barrel` | Wasserfass | Teiletyp | Ausbau: Ofen |  | offen |
| B-038 | `look.furnace.hatch_iron` | Eiserne Einfüllluke | Teiletyp | Ausbau: Ofen |  | offen |
| B-039 | `look.furnace.tool_rack` | Werkzeughalter | Teiletyp | Ausbau: Ofen |  | offen |
| B-040 | `look.furnace.stone_buttress` | Stützpfeiler | Teiletyp | Ausbau: Ofen |  | offen |
| B-041 | `look.furnace.corner_buttress` | Eckpfeiler | Teiletyp | Ausbau: Ofen |  | offen |
| B-042 | `look.furnace.buttresses` | Gemauerte Strebepfeiler | Teiletyp | Ausbau: Ofen |  | offen |
| B-043 | `look.furnace.wall_ties` | Maueranker | Teiletyp | Ausbau: Ofen |  | offen |
| B-044 | `look.furnace.spark_arrester` | Funkenfänger | Teiletyp | Ausbau: Ofen |  | offen |
| B-045 | `look.furnace.gauge_board` | Ofenthermometer | Teiletyp | Ausbau: Ofen |  | offen |
| B-046 | `look.furnace.air_fan_2` | Zweites Gebläse | Teiletyp | Ausbau: Ofen |  | offen |
| B-047 | `look.furnace.ridge_vent` | Dachlüfter | Teiletyp | Ausbau: Ofen |  | offen |
| B-048 | `look.furnace.gas_line` | Gasleitung | Teiletyp | Ausbau: Ofen |  | offen |
| B-049 | `look.furnace.chimney_ladder` | Kaminleiter mit Korb | Teiletyp | Ausbau: Ofen |  | offen |
| B-050 | `look.furnace.cooling_pipe` | Kühlwasserleitung | Teiletyp | Ausbau: Ofen |  | offen |
| B-051 | `look.furnace.roof_walkway` | Laufsteg auf dem Dach | Teiletyp | Ausbau: Ofen |  | offen |
| B-052 | `look.furnace.roof_ladder` | Dachleiter | Teiletyp | Ausbau: Ofen |  | offen |
| B-053 | `look.furnace.pit_light` | Arbeitslampe | Teiletyp | Ausbau: Ofen |  | offen |
| B-054 | `look.furnace.heat_shield_left` | Hitzeschild links | Teiletyp | Ausbau: Ofen |  | offen |
| B-055 | `look.furnace.heat_shield_right` | Hitzeschild rechts | Teiletyp | Ausbau: Ofen |  | offen |
| B-056 | `look.furnace.hood` | Abzugshaube | Teiletyp | Ausbau: Ofen |  | offen |
| B-057 | `look.furnace.temp_display` | Temperaturanzeige | Teiletyp | Ausbau: Ofen |  | offen |
| B-058 | `look.furnace.exhaust_duct` | Abgasrohr | Teiletyp | Ausbau: Ofen |  | offen |
| B-059 | `look.furnace.filter` | Abgasfilter mit Ventilator | Teiletyp | Ausbau: Ofen |  | offen |
| B-060 | `look.furnace.gallery` | Wartungsbühne mit Treppe | Teiletyp | Ausbau: Ofen |  | offen |
| B-061 | `look.furnace.duct_bridge` | Überstieg | Teiletyp | Ausbau: Ofen |  | offen |
| B-062 | `look.furnace.filter_2` | Zweite Filterkammer | Teiletyp | Ausbau: Ofen |  | offen |
| B-063 | `look.furnace.heat_curtain` | Hitzevorhang | Teiletyp | Ausbau: Ofen |  | offen |
| B-064 | `look.furnace.sensor_mast` | Messmast | Teiletyp | Ausbau: Ofen |  | offen |
| B-065 | `look.furnace.roof_monitor` | Lichtband mit Entlüftung | Teiletyp | Ausbau: Ofen |  | offen |
| B-066 | `look.furnace.roof_hatch` | Dachausstieg | Teiletyp | Ausbau: Ofen |  | offen |
| B-067 | `look.furnace.stack_platforms` | Kaminbühnen | Teiletyp | Ausbau: Ofen |  | offen |
| B-068 | `look.furnace.warning_light` | Warnleuchten | Teiletyp | Ausbau: Ofen |  | offen |
| B-069 | `look.furnace.big_door` | Großes Industrietor | Teiletyp | Ausbau: Ofen |  | offen |
| B-070 | `look.furnace.status_lights` | Statusleuchte | Teiletyp | Ausbau: Ofen |  | offen |
| B-071 | `look.furnace.cable_tray` | Kabeltrasse mit Schaltkasten | Teiletyp | Ausbau: Ofen |  | offen |
| B-072 | `look.furnace.control_room` | Leitstand | Teiletyp | Ausbau: Ofen |  | offen |
| B-073 | `look.depot` | Ausbau: Lager | Baugruppe | Ausbau der Gebäude |  | offen |
| B-074 | `look.depot.stage1` | Lager, Stufe 1: Holzschuppen | Teiletyp | Ausbau: Lager |  | offen |
| B-075 | `look.depot.stage2` | Lager, Stufe 2: Ziegellager | Teiletyp | Ausbau: Lager |  | offen |
| B-076 | `look.depot.stage3` | Lager, Stufe 3: Stahlhalle | Teiletyp | Ausbau: Lager |  | offen |
| B-077 | `look.depot.stage4` | Lager, Stufe 4: Lichtdachhalle | Teiletyp | Ausbau: Lager |  | offen |
| B-078 | `look.depot.stage5` | Lager, Stufe 5: Modernes Stahllager | Teiletyp | Ausbau: Lager |  | offen |
| B-079 | `look.depot.door_plank` | Brettertür | Teiletyp | Ausbau: Lager |  | offen |
| B-080 | `look.depot.gutter` | Regenrinne | Teiletyp | Ausbau: Lager |  | offen |
| B-081 | `look.depot.downpipe` | Fallrohr | Teiletyp | Ausbau: Lager |  | offen |
| B-082 | `look.depot.ridge_vent` | Firstlüfter aus Holz | Teiletyp | Ausbau: Lager |  | offen |
| B-083 | `look.depot.door_lamp` | Türlampe | Teiletyp | Ausbau: Lager |  | offen |
| B-084 | `look.depot.door_solid` | Beschlagene Tür | Teiletyp | Ausbau: Lager |  | offen |
| B-085 | `look.depot.loading_edge` | Kleine Ladekante | Teiletyp | Ausbau: Lager |  | offen |
| B-086 | `look.depot.post_guard_west` | Prallschutz am Tor (West) | Teiletyp | Ausbau: Lager |  | offen |
| B-087 | `look.depot.post_guard_east` | Prallschutz am Tor (Ost) | Teiletyp | Ausbau: Lager |  | offen |
| B-088 | `look.depot.canopy` | Vordach | Teiletyp | Ausbau: Lager |  | offen |
| B-089 | `look.depot.tool_board` | Werkzeugtafel | Teiletyp | Ausbau: Lager |  | offen |
| B-090 | `look.depot.scale_display` | Anzeige der Kranwaage | Teiletyp | Ausbau: Lager |  | offen |
| B-091 | `look.depot.door_sliding` | Stahlschiebetor | Teiletyp | Ausbau: Lager |  | offen |
| B-092 | `look.depot.ridge_vent_steel` | Durchgehender Firstlüfter | Teiletyp | Ausbau: Lager |  | offen |
| B-093 | `look.depot.dock_edge` | Verladekante an der Fahrspur | Teiletyp | Ausbau: Lager |  | offen |
| B-094 | `look.depot.dock_buffers` | Gummipuffer an der Verladekante | Teiletyp | Ausbau: Lager |  | offen |
| B-095 | `look.depot.conductor_bar` | Stromschiene des Krans | Teiletyp | Ausbau: Lager |  | offen |
| B-096 | `look.depot.vent_turbines` | Zwei Windlüfter | Teiletyp | Ausbau: Lager |  | offen |
| B-097 | `look.depot.roof_ladder` | Dachleiter | Teiletyp | Ausbau: Lager |  | offen |
| B-098 | `look.depot.loading_light` | Ladeleuchte über dem Krantor | Teiletyp | Ausbau: Lager |  | offen |
| B-099 | `look.depot.parts_shelf` | Regal für Ersatzteile | Teiletyp | Ausbau: Lager |  | offen |
| B-100 | `look.depot.floodlight_west` | Westlicher Flutstrahler | Teiletyp | Ausbau: Lager |  | offen |
| B-101 | `look.depot.floodlight_east` | Östlicher Flutstrahler | Teiletyp | Ausbau: Lager |  | offen |
| B-102 | `look.depot.hazard_marks` | Sicherheitsmarkierung am Kranbereich | Teiletyp | Ausbau: Lager |  | offen |
| B-103 | `look.depot.runway_braces_west` | Verstärkung der westlichen Kranbahn | Teiletyp | Ausbau: Lager |  | offen |
| B-104 | `look.depot.runway_braces_east` | Verstärkung der östlichen Kranbahn | Teiletyp | Ausbau: Lager |  | offen |
| B-105 | `look.depot.beam_stop_west` | Endpuffer der westlichen Kranbahn | Teiletyp | Ausbau: Lager |  | offen |
| B-106 | `look.depot.beam_stop_east` | Endpuffer der östlichen Kranbahn | Teiletyp | Ausbau: Lager |  | offen |
| B-107 | `look.depot.fire_point_door` | Feuerlöscher am Tor | Teiletyp | Ausbau: Lager |  | offen |
| B-108 | `look.depot.fire_point_hall` | Feuerlöscher in der Halle | Teiletyp | Ausbau: Lager |  | offen |
| B-109 | `look.depot.column_guard` | Anfahrschutz der Kranstütze | Teiletyp | Ausbau: Lager |  | offen |
| B-110 | `look.depot.crane_beacon` | Warnleuchte des Krans | Teiletyp | Ausbau: Lager |  | offen |
| B-111 | `look.depot.emergency_light` | Notleuchte neben der Tür | Teiletyp | Ausbau: Lager |  | offen |
| B-112 | `look.depot.door_sectional` | Sektionaltor | Teiletyp | Ausbau: Lager |  | offen |
| B-113 | `look.depot.control_stand` | Leitstand des Krans | Teiletyp | Ausbau: Lager |  | offen |
| B-114 | `look.depot.led_portal` | Lichtleiste am Krantor | Teiletyp | Ausbau: Lager |  | offen |
| B-115 | `look.depot.led_north` | Lichtleiste an der Nordwand | Teiletyp | Ausbau: Lager |  | offen |
| B-116 | `look.depot.led_west` | Lichtleiste an der Westwand | Teiletyp | Ausbau: Lager |  | offen |
| B-117 | `look.depot.solar` | Solarmodule | Teiletyp | Ausbau: Lager |  | offen |
| B-118 | `look.depot.exhaust_fan` | Abluftgebläse | Teiletyp | Ausbau: Lager |  | offen |

## R · Erzeugte Landschaften und regionale Zeichnungen (Alpha 08C) (`countries`)

| Nr. | ID | Name | Art | gehört zu | Anzahl | Status |
|---|---|---|---|---|---|---|
| R-001 | `country` | Erzeugte Landschaften | Baugruppe | Spielwelt |  | offen |
| R-002 | `country.choice` | Wahl der Landschaft mit Rückfall | Hilfsgeometrie | Erzeugte Landschaften |  | offen |
| R-003 | `country.generator` | Landschaftsgenerator | Hilfsgeometrie | Erzeugte Landschaften |  | offen |
| R-004 | `country.check` | Prüfung eines Plans | Hilfsgeometrie | Erzeugte Landschaften |  | offen |
| R-005 | `country.adapter` | Anschluss an die Zeichnung | Hilfsgeometrie | Erzeugte Landschaften |  | offen |
| R-006 | `country.terrain` | Gelände | Teiletyp | Erzeugte Landschaften |  | offen |
| R-007 | `country.river` | Fluss | Teiletyp | Erzeugte Landschaften |  | offen |
| R-008 | `country.lake` | See oder Teich | Teiletyp | Erzeugte Landschaften |  | offen |
| R-009 | `country.stream` | Bach, Kanal oder Wadi | Teiletyp | Erzeugte Landschaften |  | offen |
| R-010 | `country.road` | Straße | Teiletyp | Erzeugte Landschaften |  | offen |
| R-011 | `country.bridge` | Brücke, Steg oder Furt | Teiletyp | Erzeugte Landschaften |  | offen |
| R-012 | `country.path` | Weg | Teiletyp | Erzeugte Landschaften |  | offen |
| R-013 | `country.settlement` | Siedlung | Baugruppe | Erzeugte Landschaften |  | offen |
| R-014 | `country.field` | Feld | Teiletyp | Erzeugte Landschaften |  | offen |
| R-015 | `country.orchard` | Obstgarten | Teiletyp | Erzeugte Landschaften |  | offen |
| R-016 | `country.meadow` | Wiese | Teiletyp | Erzeugte Landschaften |  | offen |
| R-017 | `country.discovery` | Fundstück | Teiletyp | Erzeugte Landschaften |  | offen |
| R-018 | `country.menu` | Testlandschaft | Bedienelement | Erzeugte Landschaften |  | offen |
| R-019 | `regional` | Regionale Zeichnungen | Baugruppe | Erzeugte Landschaften |  | offen |
| R-020 | `regional.spruce` | Fichte | Teiletyp | Regionale Zeichnungen |  | offen |
| R-021 | `regional.fir` | Tanne | Teiletyp | Regionale Zeichnungen |  | offen |
| R-022 | `regional.larch` | Lärche | Teiletyp | Regionale Zeichnungen |  | offen |
| R-023 | `regional.pine` | Kiefer | Teiletyp | Regionale Zeichnungen |  | offen |
| R-024 | `regional.snag` | Toter Baum | Teiletyp | Regionale Zeichnungen |  | offen |
| R-025 | `regional.oak` | Eiche | Teiletyp | Regionale Zeichnungen |  | offen |
| R-026 | `regional.linden` | Linde | Teiletyp | Regionale Zeichnungen |  | offen |
| R-027 | `regional.rowan` | Vogelbeere | Teiletyp | Regionale Zeichnungen |  | offen |
| R-028 | `regional.apple` | Apfelbaum | Teiletyp | Regionale Zeichnungen |  | offen |
| R-029 | `regional.birch` | Birke | Teiletyp | Regionale Zeichnungen |  | offen |
| R-030 | `regional.willow` | Weide | Teiletyp | Regionale Zeichnungen |  | offen |
| R-031 | `regional.acacia` | Akazie | Teiletyp | Regionale Zeichnungen |  | offen |
| R-032 | `regional.olive` | Olivenbaum | Teiletyp | Regionale Zeichnungen |  | offen |
| R-033 | `regional.tamarisk` | Tamariske | Teiletyp | Regionale Zeichnungen |  | offen |
| R-034 | `regional.palm` | Dattelpalme | Teiletyp | Regionale Zeichnungen |  | offen |
| R-035 | `regional.great_oak` | Alte Eiche | Teiletyp | Regionale Zeichnungen |  | offen |
| R-036 | `regional.great_olive` | Alter Olivenbaum | Teiletyp | Regionale Zeichnungen |  | offen |
| R-037 | `regional.great_acacia` | Große Schirmakazie | Teiletyp | Regionale Zeichnungen |  | offen |
| R-038 | `regional.split_oak` | Gespaltene Eiche | Teiletyp | Regionale Zeichnungen |  | offen |
| R-039 | `regional.lightning_tree` | Vom Blitz getroffener Baum | Teiletyp | Regionale Zeichnungen |  | offen |
| R-040 | `regional.green_bush` | Grüner Busch | Teiletyp | Regionale Zeichnungen |  | offen |
| R-041 | `regional.dwarf_pine` | Latschenkiefer | Teiletyp | Regionale Zeichnungen |  | offen |
| R-042 | `regional.alpenrose` | Alpenrose | Teiletyp | Regionale Zeichnungen |  | offen |
| R-043 | `regional.bloom_bush` | Blühender Busch | Teiletyp | Regionale Zeichnungen |  | offen |
| R-044 | `regional.dry_bush` | Trockener Busch | Teiletyp | Regionale Zeichnungen |  | offen |
| R-045 | `regional.sage` | Wüstensalbei | Teiletyp | Regionale Zeichnungen |  | offen |
| R-046 | `regional.succulent` | Dickblattpflanze | Teiletyp | Regionale Zeichnungen |  | offen |
| R-047 | `regional.grass` | Gras | Teiletyp | Regionale Zeichnungen |  | offen |
| R-048 | `regional.dry_grass` | Trockenes Gras | Teiletyp | Regionale Zeichnungen |  | offen |
| R-049 | `regional.reed` | Schilf | Teiletyp | Regionale Zeichnungen |  | offen |
| R-050 | `regional.hedge` | Hecke | Teiletyp | Regionale Zeichnungen |  | offen |
| R-051 | `regional.chalet` | Berghaus | Teiletyp | Regionale Zeichnungen |  | offen |
| R-052 | `regional.log_hut` | Blockhütte | Teiletyp | Regionale Zeichnungen |  | offen |
| R-053 | `regional.stadel` | Heustadel | Teiletyp | Regionale Zeichnungen |  | offen |
| R-054 | `regional.brick_farm` | Backsteinhaus | Teiletyp | Regionale Zeichnungen |  | offen |
| R-055 | `regional.thatched` | Reetdachhaus | Teiletyp | Regionale Zeichnungen |  | offen |
| R-056 | `regional.canal_house` | Haus am Kanal | Teiletyp | Regionale Zeichnungen |  | offen |
| R-057 | `regional.low_barn` | Feldscheune | Teiletyp | Regionale Zeichnungen |  | offen |
| R-058 | `regional.adobe` | Lehmhaus | Teiletyp | Regionale Zeichnungen |  | offen |
| R-059 | `regional.adobe_store` | Lehmspeicher | Teiletyp | Regionale Zeichnungen |  | offen |
| R-060 | `regional.stone_hut` | Steinhütte | Teiletyp | Regionale Zeichnungen |  | offen |
| R-061 | `regional.adobe_chapel` | Lehmkapelle | Teiletyp | Regionale Zeichnungen |  | offen |
| R-062 | `regional.arid_well` | Brunnen im Trockengebiet | Teiletyp | Regionale Zeichnungen |  | offen |
| R-063 | `regional.stone_wall` | Trockenmauer | Teiletyp | Regionale Zeichnungen |  | offen |
| R-064 | `regional.stone` | Stein | Teiletyp | Regionale Zeichnungen |  | offen |
| R-065 | `regional.outcrop` | Felsgruppe | Teiletyp | Regionale Zeichnungen |  | offen |
| R-066 | `regional.log` | Liegender Stamm | Teiletyp | Regionale Zeichnungen |  | offen |
| R-067 | `regional.stump` | Baumstumpf | Teiletyp | Regionale Zeichnungen |  | offen |
| R-068 | `regional.cracked` | Rissiger Boden | Teiletyp | Regionale Zeichnungen |  | offen |
| R-069 | `regional.salt` | Salzkruste | Teiletyp | Regionale Zeichnungen |  | offen |
| R-070 | `regional.moss_ground` | Moosboden | Teiletyp | Regionale Zeichnungen |  | offen |
| R-071 | `regional.bloom_ground` | Blumenfleck | Teiletyp | Regionale Zeichnungen |  | offen |
| R-072 | `regional.soil` | Bodenfleck | Teiletyp | Regionale Zeichnungen |  | offen |
| R-073 | `regional.field_rim` | Feldrand | Teiletyp | Regionale Zeichnungen |  | offen |
| R-074 | `regional.spring` | Quelle | Teiletyp | Regionale Zeichnungen |  | offen |
| R-075 | `regional.adit` | Alter Stollen | Teiletyp | Regionale Zeichnungen |  | offen |
| R-076 | `regional.ore_cart` | Alte Erzlore | Teiletyp | Regionale Zeichnungen |  | offen |
| R-077 | `regional.field_railway` | Feldbahn | Teiletyp | Regionale Zeichnungen |  | offen |
| R-078 | `regional.winch` | Alte Winde | Teiletyp | Regionale Zeichnungen |  | offen |
| R-079 | `regional.boiler` | Dampfkessel | Teiletyp | Regionale Zeichnungen |  | offen |
| R-080 | `regional.pump_house` | Pumpenhaus | Teiletyp | Regionale Zeichnungen |  | offen |
| R-081 | `regional.stamp_mill` | Pochwerk | Teiletyp | Regionale Zeichnungen |  | offen |
| R-082 | `regional.dry_pump` | Trockene Pumpe | Teiletyp | Regionale Zeichnungen |  | offen |
| R-083 | `regional.erratic` | Findling | Teiletyp | Regionale Zeichnungen |  | offen |
| R-084 | `regional.needle` | Felsnadel | Teiletyp | Regionale Zeichnungen |  | offen |
| R-085 | `regional.folded` | Gefaltete Schichten | Teiletyp | Regionale Zeichnungen |  | offen |
| R-086 | `regional.terrace` | Kiesterrasse | Teiletyp | Regionale Zeichnungen |  | offen |
| R-087 | `regional.strata` | Rote Schichten | Teiletyp | Regionale Zeichnungen |  | offen |
| R-088 | `regional.balanced` | Wackelstein | Teiletyp | Regionale Zeichnungen |  | offen |
| R-089 | `regional.fossil` | Fossilienbank | Teiletyp | Regionale Zeichnungen |  | offen |
| R-090 | `regional.view_seat` | Aussichtsbank | Teiletyp | Regionale Zeichnungen |  | offen |
| R-091 | `regional.fishing_seat` | Angelplatz | Teiletyp | Regionale Zeichnungen |  | offen |
| R-092 | `regional.rail_fence` | Holzzaun | Teiletyp | Regionale Zeichnungen |  | offen |
| R-093 | `regional.ditch` | Graben | Teiletyp | Regionale Zeichnungen |  | offen |
| R-094 | `regional.crop` | Feldfrucht | Teiletyp | Regionale Zeichnungen |  | offen |
| R-095 | `regional.wind` | Wind in den Pflanzen | Effekt | Regionale Zeichnungen |  | offen |

## H · Ofen-Innenraum (`smelter`)

| Nr. | ID | Name | Art | gehört zu | Anzahl | Status |
|---|---|---|---|---|---|---|
| H-001 | `furnace.smelt` | Schachtofen im Ofenhaus | Baugruppe | Schmelzofen |  | offen |
| H-002 | `furnace.hall` | Innenraum der Ofenhalle | Baugruppe | Schmelzofen |  | offen |
| H-003 | `furnace.smelt.foundation` | Ofensockel | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-004 | `furnace.smelt.hearth` | Herd | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-005 | `furnace.smelt.shaft` | Ofenschacht mit Auskleidung | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-006 | `furnace.smelt.ash_door` | Aschetür | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-007 | `furnace.smelt.gauge` | Ofenthermometer am Mantel | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-008 | `furnace.smelt.cooling` | Kühlwasserring | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-009 | `furnace.smelt.sensors` | Temperaturfühler mit Kabel | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-010 | `furnace.smelt.grate` | Rost | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-011 | `furnace.smelt.bed` | Glutbett | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-012 | `furnace.smelt.flames` | Flammen | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-013 | `furnace.smelt.melt` | Flüssiges Metall in Herd und Vorherd | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-014 | `furnace.smelt.drops` | Metalltropfen | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-015 | `furnace.smelt.top_plate` | Deckplatte | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-016 | `furnace.smelt.funnel` | Einfülltrichter | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-017 | `furnace.smelt.flap` | Doppelklappe | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-018 | `furnace.smelt.flap_drive_0` | Klappenhebel mit Gewicht und Seil | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-019 | `furnace.smelt.flap_drive_1` | Klappenhebel mit Gewicht und Stange | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-020 | `furnace.smelt.flap_drive_2` | Druckluftzylinder der Klappe | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-021 | `furnace.smelt.flap_drive_3` | Hydraulikzylinder der Klappe | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-022 | `furnace.smelt.flap_drive_4` | Elektroantrieb der Klappe | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-023 | `furnace.smelt.chute` | Innere Rutsche | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-024 | `furnace.smelt.chute_posts` | Pfosten der Rutsche | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-025 | `furnace.smelt.chute_legs` | Stützen und Wandarme der Rutsche | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-026 | `furnace.smelt.forehearth_pier` | Unterbau des Vorherds | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-027 | `furnace.smelt.forehearth` | Vorherd | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-028 | `furnace.smelt.tap_block` | Abstichblock | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-029 | `furnace.smelt.stopper` | Stopfenstange | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-030 | `furnace.smelt.stopper_lever` | Stopfenhebel | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-031 | `furnace.smelt.stopper_post` | Lagerpfosten des Stopfenhebels | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-032 | `furnace.smelt.stopper_drive_0` | Gegengewicht und Handgriff | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-033 | `furnace.smelt.stopper_drive_1` | Handhebel mit Zugstange | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-034 | `furnace.smelt.stopper_drive_2` | Druckluftzylinder des Stopfens | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-035 | `furnace.smelt.stopper_drive_3` | Hydraulikzylinder mit Hitzeblech | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-036 | `furnace.smelt.stopper_drive_4` | Elektroantrieb des Stopfens | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-037 | `furnace.smelt.runner_trestle` | Bock der Gießrinne | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-038 | `furnace.smelt.runner` | Gießrinne | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-039 | `furnace.smelt.runner_covers` | Rinnenabdeckungen | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-040 | `furnace.smelt.runner_metal` | Metall in der Rinne | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-041 | `furnace.smelt.stream` | Gießstrahl | Teiletyp | Schachtofen im Ofenhaus |  | angenähert |
| H-042 | `furnace.hall.sand_bed` | Sandbett | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-043 | `furnace.hall.drain` | Bodenrinne | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-044 | `furnace.hall.marking` | Sicherheitsmarkierung | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-045 | `furnace.hall.wall_plate` | Mauerkrone | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-046 | `furnace.hall.rafters` | Dachbalken (Stümpfe) | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-047 | `furnace.hall.pillars` | Wandpfeiler | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-048 | `furnace.hall.chimney_base` | Kaminfundament | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-049 | `furnace.hall.chimney_foot` | Kaminfuß | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-050 | `furnace.hall.stack_foot` | Kaminfuß aus Stahl | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-051 | `furnace.hall.chimney_corbel` | Kragstein | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-052 | `furnace.hall.clean_out` | Rußklappe | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-053 | `furnace.hall.flue` | Abgasrohr zum Kamin | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-054 | `furnace.hall.flue_arm` | Rohrstütze | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-055 | `furnace.hall.recuperator` | Wärmetauscher | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-056 | `furnace.hall.recuperator_drum` | Wärmetauscher, isoliert | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-057 | `furnace.hall.preheat_pipes` | Leitungen zum Wärmetauscher | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-058 | `furnace.hall.bellows` | Blasebalg | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-059 | `furnace.hall.crank_stand` | Kurbelbock | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-060 | `furnace.hall.crank` | Kurbel mit Schubstange | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-061 | `furnace.hall.belt_fan` | Gebläse mit Riemenantrieb | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-062 | `furnace.hall.fan_motor` | Elektromotor auf Konsole | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-063 | `furnace.hall.drive_belt` | Flachriemen | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-064 | `furnace.hall.fan` | Elektrisches Gebläse | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-065 | `furnace.hall.fan_rack` | Gebläsegestell | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-066 | `furnace.hall.fan_2` | Zweites Gebläse | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-067 | `furnace.hall.fan_drop` | Fallrohr | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-068 | `furnace.hall.fan_cabin` | Gebläse in Schallschutzhaube | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-069 | `furnace.hall.air_filter` | Ansaugfilter | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-070 | `furnace.hall.blast_main` | Windleitung | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-071 | `furnace.hall.main_saddles` | Rohrsättel | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-072 | `furnace.hall.main_arm` | Rohrkonsole | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-073 | `furnace.hall.blast_ring` | Düsenring | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-074 | `furnace.hall.ring_arms` | Ringhalter | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-075 | `furnace.hall.tuyeres` | Winddüsen | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-076 | `furnace.hall.sights` | Schaulöcher | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-077 | `furnace.hall.damper` | Windklappe | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-078 | `furnace.hall.damper_slide` | Holzschieber | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-079 | `furnace.hall.damper_lever` | Klappenhebel mit Zugkette | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-080 | `furnace.hall.damper_cylinder` | Druckluftzylinder der Klappe | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-081 | `furnace.hall.damper_actuator` | Elektrischer Stellantrieb | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-082 | `furnace.hall.damper_servo` | Drehantrieb mit Stellungsanzeige | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-083 | `furnace.hall.duct_sensors` | Messköpfe | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-084 | `furnace.hall.charcoal` | Korb mit Holzkohle | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-085 | `furnace.hall.coke_bin` | Kokskasten | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-086 | `furnace.hall.shovel` | Schaufel | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-087 | `furnace.hall.coke_fork` | Koksgabel | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-088 | `furnace.hall.gas_station` | Gasregelstrecke | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-089 | `furnace.hall.gas_feed` | Gaszuleitung | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-090 | `furnace.hall.gas_riser` | Gasleitung zum Brennerring | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-091 | `furnace.hall.gas_ring` | Brennerring | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-092 | `furnace.hall.chalk_board` | Kreidetafel | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-093 | `furnace.hall.pressure_gauge` | Winddruckmesser | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-094 | `furnace.hall.gauge_line` | Messleitung | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-095 | `furnace.hall.tap_bell` | Abstichglocke | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-096 | `furnace.hall.desk` | Steuerpult | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-097 | `furnace.hall.gauge_board` | Instrumententafel | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-098 | `furnace.hall.switch_desk` | Schaltpult | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-099 | `furnace.hall.bar_board` | Leuchtbandtafel | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-100 | `furnace.hall.control_desk` | Leitpult | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-101 | `furnace.hall.screens` | Bildschirme | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-102 | `furnace.hall.switch_box` | Motorschalter | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-103 | `furnace.hall.cabinets` | Schaltschränke | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-104 | `furnace.hall.cable_run` | Kabelbahn | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-105 | `furnace.hall.smoke_hole` | Rauchöffnung | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-106 | `furnace.hall.louvre` | Lüftungsgitter | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-107 | `furnace.hall.wall_fan` | Wandlüfter | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-108 | `furnace.hall.vent_unit` | Geregelter Hallenlüfter | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-109 | `furnace.hall.oil_lamps` | Öllampen | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-110 | `furnace.hall.bulb_lamps` | Glühlampen | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-111 | `furnace.hall.factory_lamps` | Werkstattlampen | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-112 | `furnace.hall.tube_lamps` | Leuchtstoffröhren | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-113 | `furnace.hall.led_lamps` | LED-Strahler | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-114 | `furnace.hall.desk_lamp` | Hängelampe am Windrohr | Teiletyp | Innenraum der Ofenhalle |  | angenähert |
| H-115 | `furnace.gate.tube` | Einlaufrohr des Trichters | Teiletyp | Schmelzofen |  | angenähert |
| H-116 | `furnace.gate.slides` | Aufgabeschieber | Teiletyp | Schmelzofen |  | angenähert |
| H-117 | `furnace.gate.carriage` | Schlitten des Aufgabeschiebers | Teiletyp | Schmelzofen |  | angenähert |
| H-118 | `furnace.gate.cylinder` | Zylinder des Aufgabeschiebers mit Stange | Teiletyp | Schmelzofen |  | angenähert |
| H-119 | `furnace.gate.bracket` | Zylinderhalter | Teiletyp | Schmelzofen |  | angenähert |
| H-120 | `furnace.hatch_carrier` | Träger der Dachklappe | Teiletyp | Schmelzofen |  | angenähert |
| H-121 | `furnace.bay` | Öffnung in der Westwand mit Sturz und Leibungen | Teiletyp | Schmelzofen |  | angenähert |
| H-122 | `furnace.work_lights` | Zwei Arbeitsleuchten im Ofenhaus | Teiletyp | Schmelzofen |  | angenähert |

