# Prüfungs-Editor für Moodle-HTML-Abgaben

Freier Browser-Editor, mit dem Lehrkräfte Prüfungen und Kurztests als **eigenständige HTML-Datei** für Moodle bauen: mit Zeit- und Fokussperre, Zusatzzeit und automatischer Abgabe in eine Moodle-Aufgabe. Läuft komplett im Browser, **ohne KI und ohne Installation**.

**Editor im Browser (GitHub Pages):** https://herr-fr.github.io/Pr-fungs-Editor-f-r-Moodle-HTML-Abgaben/

## Was die Prüfungsseite kann

- Zeit- und Fokussperre: Vollbild, Tab-/Fensterwechsel wird abgedeckt und protokolliert, solange die Zeit läuft
- Zusatzzeit während des Tests: Lehrkraft schreibt `[ZUSATZZEIT:10]` in die Beschreibung der Moodle-Aufgabe
- Automatische Abgabe bei Zeitende, Antworten werden zwischengespeichert, Neuladen setzt den Timer nicht zurück
- Abgabe als Text (HTML oder Markdown) und optional als PDF in die Moodle-Aufgabe
- Varianten A/B, AFB-Kontrolle (30/50/20), IHK- oder 15-Punkte-Raster
- **Import vorhandener Prüfungen** als Word (.docx), PDF oder Markdown/Text: der Editor legt daraus Teile, Aufgaben, Teilaufgaben und Punkte an (siehe `beispiele/Beispiel_Import.*`). PDF-Import lädt einmalig pdf.js aus dem Internet, Word und Markdown laufen offline.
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

[GNU General Public License v3.0](LICENSE) (GPL-3.0). Du darfst das Projekt nutzen, verändern und weitergeben; abgeleitete Werke müssen ebenfalls unter der GPL-3.0 stehen.
