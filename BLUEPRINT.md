# ARENA KINGDOM 3D – MEGA-UPDATE BLUEPRINT

## Ziel

Das bestehende Spiel (3D-Echtzeit-Kartenschlacht, GitHub Pages) wird um ein komplettes
Meta-Progressionssystem erweitert: Kronen-Pass, Turniere, Truhen, Juwelen, Skins,
charakterspezifische Emotes und Karten-Evolutionen. Alle Inhalte sind Eigendesigns.
Alle bestehenden Systeme (Simulation, Online-Duell, Deck, Level, Speicherstand)
bleiben vollständig erhalten und kompatibel.

## Grundregeln

- Kein Server: Alles läuft clientseitig, Fortschritt in localStorage.
- Online-Protokoll bleibt abwärts-kompatibel erweiterbar: neue Felder (Skins, Evos)
  werden im hello/snap mitgesendet; fehlende Felder haben sichere Defaults.
- Ehrlichkeit: Clans/Clan-Truhen brauchen einen Server → stattdessen persönliche
  Truhen; im UI keine falschen Versprechen.
- Balance: Neue Boni bleiben moderat (Evo = +15 % Werte), damit Online-Duelle fair bleiben.

## 1. Währungen

| Währung | Symbol | Quellen | Verwendung |
|---|---|---|---|
| Gold | 🪙 | Siege, Truhen, Pass | Karten-Upgrades, Evolutionen |
| Juwelen | 💎 | Pass, Turniere, Truhen, 3-Kronen-Siege | Skins, Emotes, Truhen kaufen, Evolutionen |

Startwert: 100 Gold (bestehend) + 20 Juwelen (neu, einmalig beim Migrieren).

## 2. Kronen-Pass (Battle Pass)

- **XP-Quellen:** Sieg 40 XP · Unentschieden 20 XP · Niederlage 10 XP · +10 XP pro eigener Krone.
- **Stufen:** 20 Stufen à 40 XP (Gesamtziel 800 XP, ca. 15–20 Kämpfe).
- **Jede Stufe hat genau eine Belohnung**, per Klick abholbar (Zustand: gesperrt → abholbar → abgeholt).
- **Belohnungsplan:**
  1. 100 🪙 · 2. 10 💎 · 3. Holztruhe · 4. Emote „Drachenfeuer" · 5. 150 🪙
  6. Skin „Königlicher Goldritter" · 7. 15 💎 · 8. 10 Kartenkopien (zufällig) · 9. Goldtruhe
  10. Emote „Magie-Funken" · 11. 200 🪙 · 12. Skin „Frostdrache" · 13. 20 💎
  14. Goldtruhe · 15. Emote „Golem-Kraft" · 16. 300 🪙 · 17. Skin „Sternenmagier"
  18. 25 💎 · 19. Magietruhe · 20. 50 💎 + exklusives Emote „Flammenkrone"
- **UI:** Eigener Screen mit Fortschrittsbalken, Stufenliste, Abholen-Buttons, XP-Anzeige.
- **Speicher:** `save.passXp`, `save.passClaimed[]`.

## 3. Truhen

| Truhe | Quelle | Inhalt |
|---|---|---|
| Holztruhe 🪵 | 35 % Chance nach Sieg, Pass | 20–50 🪙, 3 Kartenkopien, 20 % Chance auf 2–5 💎 |
| Goldtruhe 🧰 | Pass, Laden (30 💎) | 60–120 🪙, 2×4 Kartenkopien, 5–10 💎 |
| Magietruhe ✨ | Turniersieg, Pass Stufe 19 | 150–250 🪙, 3×5 Kartenkopien, 15–25 💎 |

- Truhen landen im Inventar (`save.chests[]`) und werden per Klick mit
  Belohnungs-Anzeige geöffnet (Overlay mit allen Inhalten).
- Hinweis im UI: Clan-Truhen sind ohne Server nicht möglich; Truhen sind persönlich.

## 4. Turniere (Königspokal)

- **Format:** 8er-Turnierbaum, lokal: Spieler + 7 benannte KI-Gegner
  (Ritter Rolf, Lady Luna, Golem-Gerd, Drachen-Doro, Blitz-Bodo, Frost-Frieda, König Konrad).
- **3 Runden:** Viertelfinale → Halbfinale → Finale. Die KI wird pro Runde stärker
  (KI-Kartenlevel = eigenes Ø-Level + Rundennummer).
- **Belohnungen:** Viertelfinal-Aus 25 🪙 · Halbfinal-Aus 5 💎 + 50 🪙 ·
  Final-Aus 10 💎 + 100 🪙 · **Turniersieg 25 💎 + 300 🪙 + Magietruhe**.
- **UI:** Turnier-Screen mit Rundenanzeige, Gegnernamen, „Nächster Kampf"-Button;
  nach jedem Kampf zurück zum Turnierbaum. Aufgeben/Niederlage = ausgeschieden.
- Turnierstand ist eine Sitzungsgröße (Neustart = neues Turnier).

## 5. Skins (einzigartige Charakter-Designs)

Jeder Skin ändert die Farbpalette und Detail-Akzente des prozeduralen 3D-Modells:

| Skin | Karte | Design |
|---|---|---|
| Königlicher Goldritter | Ritter | Goldene Rüstung, roter Helmbusch, rotes Wappen |
| Frostdrache | Drache | Eisblauer Körper, helle Flügel, frostblaue Geschosse |
| Sternenmagier | Magier | Nachtblaue Robe, goldener Hut, goldene Orb-Magie |
| Schattenreiter | Lanzenreiter | Schwarzes Pferd, violette Rüstung |
| Lavagolem | Steingolem | Dunkler Fels, glühend orange Augen/Moos-Adern |
| Sturm-Berserkerin | Berserkerin | Stahlblaue Kleidung, weißblondes Haar |
| Waldkobolde | Kobold-Bande | Dunkelgrün mit Blatt-Tönen |
| Purpurschützin | Schützin | Violette Kapuze und Kleidung |

- Erwerb: Kronen-Pass (3 Stück) oder Laden (20–40 💎).
- Auswahl: Im Laden „Ausrüsten"; gespeichert in `save.skinSel[karte]`.
- Online: Ausgewählte Skins werden im hello mitgesendet und beim Gegner korrekt gerendert.
- Technik: `unitFactory.buildUnitModel(model, mine, skinId)` mit Farb-Override-Tabelle.

## 6. Evolutionen (EVO)

- Voraussetzung: Karte auf Maximallevel 5.
- Kosten: 2000 🪙 + 50 💎.
- Effekt: +15 % Leben & Schaden, +5 % Tempo (alle Karten, fair und einheitlich).
- Visuals: Goldener pulsierender Boden-Ring am Modell, goldene Funken-Partikel,
  EVO-Badge auf der Karte (UI) mit goldenem Rahmen.
- Online: Evo-Status wird im hello mitgesendet und vom Host bei Gast-Karten angewendet.
- Speicher: `save.cards[id].evo = true`.

## 7. Charakterspezifische Emotes

- Basis (kostenlos): 👍 😂 😭 😡
- Freischaltbar (Pass/Laden je 10 💎): Drachenfeuer 🐉🔥 · Ritter-Stolz 🗡️😤 ·
  Magie-Funken 🧙✨ · Golem-Kraft 🪨💪 · Kobold-Lache 👺🤣 · Volltreffer 🏹🎯 ·
  Frost-Grinsen ❄️😏 · Galopp 🐎💨 · Flammenkrone 👑🔥 (exklusiv Pass Stufe 20)
- UI: Emote-Knopf im Kampf öffnet ein Auswahl-Panel mit allen freigeschalteten Emotes.
- Online: Emote-ID wird übertragen; vs. KI antwortet die KI gelegentlich.

## 8. Juwelen-Laden

Eigener Screen mit drei Bereichen:
1. **Skins** – alle 8 Skins mit Vorschau-Icon, Kaufen/Ausrüsten.
2. **Emotes** – alle freischaltbaren Emotes.
3. **Truhen** – Goldtruhe für 30 💎.

## 9. Belohnungs-Anzeige nach dem Kampf

End-Overlay zeigt zusätzlich: +XP für den Pass (mit Stufen-Aufstieg-Hinweis),
+💎 bei 3-Kronen-Sieg, gefundene Truhe. Im Turniermodus führt der Weiter-Button
zurück zum Turnierbaum.

## 10. Datenmigration

`loadSave()` ergänzt fehlende Felder mit Defaults (gems=20, passXp=0, passClaimed=[],
chests=[], skinsOwned=[], skinSel={}, emotesOwned=Basis-4, cards[id].evo=false).
Bestehende Spielstände bleiben vollständig gültig.

## 11. Dateiplan

| Datei | Änderung |
|---|---|
| `js/progression.js` | NEU: Pass, XP, Truhen, Emote-Katalog, Laden-Logik |
| `js/skins.js` | NEU: Skin-Katalog, Besitz/Auswahl-Helfer |
| `js/saveSystem.js` | Migration der neuen Felder |
| `js/gameState.js` | XP/Truhen/Juwelen in grantRewards, Turnier-Zustand |
| `js/units.js` | Evo-Multiplikator, Skin/Evo am Einheiten-Objekt |
| `js/net.js` | hello: skins+evos+name; snap: sk/ev pro Einheit |
| `js/viewstate.js` | skin/evo durchreichen |
| `js/render/unitFactory.js` | Skin-Farbpaletten pro Modell |
| `js/render/unitsView.js` | Evo-Ring + Goldfunken |
| `js/ui.js` | Emote-Picker, erweitertes End-Overlay |
| `js/menus.js` | Screens: Pass, Laden, Turnier; Truhen-Öffnen-Overlay |
| `index.html` | Neue Screens, Buttons, CSS |

## 12. Testplan

1. Migration: alter Spielstand → neue Felder vorhanden, nichts verloren.
2. Pass: XP nach Sieg korrekt, Stufe abholbar, Belohnung ausgezahlt, persistiert.
3. Truhe: öffnen liefert Inhalte im erwarteten Rahmen, Inventar aktualisiert.
4. Turnier: 3 Runden durchspielbar, KI-Level steigt, Belohnungen je Ausscheidungsrunde.
5. Skins: Kauf, Ausrüsten, 3D-Farbwechsel, Online-Übertragung im hello/snap.
6. Evo: Kauf nur bei Level 5, Werte +15 %, Ring sichtbar, Online-Anwendung beim Host.
7. Emotes: Picker zeigt nur freigeschaltete, Übertragung online, KI-Antwort offline.
8. Regression: normaler KI-Kampf, Online-Protokoll, Deck-Editor unverändert funktionsfähig.
