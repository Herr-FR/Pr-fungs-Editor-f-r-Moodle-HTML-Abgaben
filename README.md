# Prüfungs-Editor für Moodle-HTML-Abgaben

Erstelle Prüfungen, Klassenarbeiten und Kurztests als **eigenständige HTML-Datei**, die in Moodle als Aktivität „Datei“ liegt und die Lösung per Klick als Abgabe in eine Moodle-Aufgabe schreibt – **ohne KI, ohne Installation**.

**Editor im Browser (GitHub Pages):** https://herr-fr.github.io/Pr-fungs-Editor-f-r-Moodle-HTML-Abgaben/

## Was die Prüfungsseite kann

- Zeit- und Fokussperre: Vollbild, Tab-/Fensterwechsel wird abgedeckt und protokolliert, solange die Zeit läuft
- Zusatzzeit während des Tests: Lehrkraft schreibt `[ZUSATZZEIT:10]` in die Beschreibung der Moodle-Aufgabe
- Automatische Abgabe bei Zeitende, Antworten werden zwischengespeichert, Neuladen setzt den Timer nicht zurück
- Abgabe als Text (HTML oder Markdown) und optional als PDF in die Moodle-Aufgabe
- Varianten A/B, AFB-Kontrolle (30/50/20), IHK- oder 15-Punkte-Raster
- Export: Schüler-HTML, Lehrerexemplar (Erwartungshorizont, Notenschlüssel), Druckversion

## Inhalt des Repos

| Pfad | Inhalt |
|---|---|
| `index.html` | Der Editor (eine Datei, läuft offline, auch als GitHub Page) |
| `editor/` | Quelltext des Editors und Build-Skript (`python3 editor/build_editor.py`) |
| `beispiele/` | Beispiel „Kurztest Networking Basics“ (Variante A/B als HTML, Lehrerexemplare, Druckversion) |
| `docs/Moodle_Einrichtung.md` | Einrichtung in Moodle, Funktionsweise der Übertragung, Grenzen |
| `skill/` | KI-Skill `moodle-html-pruefungen-erstellen` (Vorlagen, Build-Skripte, Tests mit Mock-Moodle) |

## Schnellstart

1. Editor öffnen (Link oben), Prüfung eingeben oder „Beispiel laden“.
2. Projekt als `.json` speichern, Schüler-HTML exportieren.
3. In Moodle als Aktivität „Datei“ (Anzeige „Öffnen“) hochladen, Aufgaben-ID im Editor eintragen. Details: `docs/Moodle_Einrichtung.md`.

## Wichtige Grenzen

- Die Übertragung nutzt Moodle-Formulare, keine offizielle API. Sie wurde nur gegen einen Mock-Server getestet. **Bitte vor dem Einsatz mit einem Testkonto in der eigenen Moodle-Version prüfen.**
- Ein Browser kann das Wechseln nicht verhindern, nur abdecken und protokollieren.

## Lizenz

[CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.de): Nutzung und Weitergabe mit Namensnennung, **keine kommerzielle Nutzung, keine Bearbeitung**. Siehe `LICENSE`.
