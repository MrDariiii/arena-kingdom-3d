# 🏰 Arena Kingdom 3D

Ein Echtzeit-Strategie-Kartenspiel im Browser – komplett in JavaScript und Three.js, ohne externe Assets (alle 3D-Modelle und Sounds werden prozedural erzeugt).

**▶ Direkt spielen:** https://mrdariiii.github.io/arena-kingdom-3d/

## Features

- ⚔️ Echtzeit-Kämpfe gegen eine KI mit 3-Minuten-Timer, Verlängerung und Kronen-System
- 🧙 16 Karten mit detaillierten 3D-Charakteren (Ritter, Drache, Steingolem, Lanzenreiter u. v. m.)
- ⚡ Elixier-System mit doppeltem Elixier in der Schlussphase
- 🃏 Deck-Editor: Stelle dein eigenes 8-Karten-Deck zusammen
- ⬆️ Kartenlevel: Sammle Gold und Kartenkopien durch Siege und verbessere deine Karten
- 🌐 Online-Duelle gegen Freunde per Peer-to-Peer (Einladungscode, kein Server nötig)
- 🎵 Generative Hintergrundmusik und synthetisierte Soundeffekte
- 📱 Läuft auf Handy und Desktop (Touch- und Maussteuerung, Zoom und Kameraschwenk)

## Lokal spielen

Doppelklick auf `start-game.bat` (Windows, benötigt Python) – oder einen beliebigen
statischen Webserver im Projektordner starten und `index.html` öffnen.

## Technik

ES6-Module, Three.js (lokal in `js/vendor/`, MIT-Lizenz), WebAudio, WebRTC.
Die Spielsimulation läuft in einem Web Worker, damit Online-Matches auch bei
minimiertem Fenster weiterlaufen.
