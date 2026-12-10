---
name: moodle-html-pruefungen-erstellen
description: Erstellt Prüfungen, Klassenarbeiten und Kurztests (AFB 30/50/20, IHK- oder 15-Punkte-Raster) als Moodle-HTML-Abgabe mit Zeit- und Fokussperre, Zusatzzeit, Auto-Abgabe, Varianten A/B, Lehrerexemplar (Word) und Druck-PDF. Nutzen bei Prüfung/Test für Moodle mit Abgabe im Formular.
---

# Moodle-HTML-Prüfungen erstellen

Baut aus einem Thema (oder hochgeladenem Unterrichtsmaterial) eine **kompetenzorientierte Prüfung in einer Handlungssituation**, die als einzelne HTML-Datei in Moodle läuft: Timer, Vollbild-Sperre, Fensterwechsel-Protokoll, Zusatzzeit durch die Lehrkraft, Auto-Abgabe bei Zeitende und Abgabe per Klick in eine Moodle-Aufgabe (Text und PDF). Dazu Lehrerexemplar mit Erwartungshorizont und optional eine Druckversion.

Dieser Skill ergänzt (und ersetzt nicht) die Skills `pruefung-creator` (Fragebogen, AFB-Logik, Raster) und `moodle-html-abgabe` (Abgabemodul). Die Vorlage hier enthält beides fertig verdrahtet. Gestaltung nach `mmbbs-corporate-design`, Word nach dem `docx`-Skill.

## Ablauf

1. **Fragebogen** (AskUserQuestion, höchstens 4 Fragen je Aufruf, was die Anfrage schon nennt nicht erneut fragen):
   - Runde 1: Prüfungsform (Klassenarbeit/Kurztest/…), Dauer in Minuten, Raster (IHK 100 P. oder 15-Punkte), Erwartungshorizont (Claude erstellt / wird geliefert).
   - Runde 2: Moodle-Modus (`ersetzen` = jede Abgabe ersetzt die alte; `anhaengen` = ergänzen), Textformat (HTML oder Markdown), automatisches PDF als Dateiabgabe (ja/nein), Ausbildungsberuf/Klasse, Thema bzw. Quellmaterial.
   - Zusätzlich klären, wenn nicht genannt: Anzahl der Aufgaben je Teil (A/B/C), Varianten (A/B), ob Berechnungsaufgaben erlaubt sind. Bei mehrdeutigen Wünschen („in B keine Berechnung“: Teil B oder Variante B?) die weiteste sichere Lesart umsetzen und sie in der Antwort nennen.
2. **Blueprint**: Teil A = AFB I (ca. 30 %), Teil B = AFB II (ca. 50 %), Teil C = AFB III (ca. 20 %), Toleranz ±5 Prozentpunkte. Je Teilaufgabe genau ein Operator. Bestehensgrenze (50 %) darf nicht allein mit AFB I erreichbar sein, Note 1 nur mit AFB-III-Punkten. Punkte und Zeit **rechnen**, nicht schätzen: bei 30 Min. und 100 P. ist es knapp, schnelle Formate (Zuordnung, Einfachauswahl) in AFB I nutzen und das ehrlich als knapp ausweisen.
3. **Handlungssituation**: glaubwürdiger fiktiver Betrieb und Auftrag, jede Aufgabe ergibt sich daraus. Mehrere Varianten: eigene Situation, gleiche Aufgabentypen und Schwierigkeit. Fiktive Namen, keine echten Firmen, keine erfundenen Fakten zum Fachinhalt (nur aus dem Material oder gesichertem Wissen).
4. **aufgaben.json schreiben** (Format: `references/aufgabenformat.md`, Beispiel: `assets/beispiel_networking_basics.json`). Zu jedem Teil gehört die Erwartung `sol` mit Teilpunkten. Bei AFB III Qualitätsmerkmale statt einer Musterlösung.
5. **Bauen**: 
   ```bash
   python3 scripts/build_pruefung.py aufgaben.json ausgabe/ [--print]
   NODE_PATH=$(npm root -g) node scripts/docx_lehrer.js aufgaben.json A ausgabe/    # je Variante
   ```
   Erzeugt `<Prefix>_Moodle_<V>.html`, optional `<Prefix>_<V>_Druckversion.pdf`, `<Prefix>_Lehrerexemplar_<V>.docx`. Das Build prüft AFB-Quote und Punktsumme (bricht sonst ab). Im Lehrerexemplar die Zeitschätzung (`meta.zeitSchaetzung`) ehrlich eintragen, das Logo ist ein Platzhalter `[LOGO MMBbS]`, solange kein Originallogo vorliegt (nie nachbauen). Docx danach rendern und ansehen (soffice → PDF → Bild).
6. **Testen (Pflicht)** gegen den Moodle-Nachbau, nie gegen echtes Moodle möglich:
   ```bash
   sed 's/const ZUSATZ_POLL_S=20;/const ZUSATZ_POLL_S=1;/' <html> > testcopy.html
   pkill -f mock_moodle.py; (HTMLPATH=$PWD/testcopy.html python3 scripts/mock_moodle.py &)
   V=A KEYN=<keyPrefix>-A python3 scripts/test_moodle.py     # 31 Prüfungen erwartet
   ```
   Jede Variante testen. Playwright-Sync: nie `time.sleep` (blockiert die Routen), nur `page.wait_for_timeout`. Vor jedem Lauf alten Mock beenden (`pkill`), sonst steht alter Zustand im Test. Screenshot von Start- und Testseite ansehen.
7. **Druckversion** nur auf Wunsch (`--print`), Seitenumbruch prüfen (Aufgaben bleiben zusammen, Teil C neue Seite, Auswertungstabelle am Ende).
8. **Ausliefern**: HTML(s), Lehrerexemplar(e), README (Vorlage `assets/README_vorlage.md`, Namen und Zahlen anpassen) mit `SendUserFile`. In der Antwort kurz: was gebaut wurde, Punkteverteilung, Test-Ergebnis, Grenzen, ein sinnvoller nächster Schritt (z. B. Variante B, Nachteilsausgleich, Druckversion).

## Was die HTML-Vorlage kann

- **Startseite** mit Regeln; die Zeit beginnt erst mit Klick, Startzeit liegt im Browser (localStorage), Neuladen und Schließen setzen sie nicht zurück; Antworten werden laufend gesichert.
- **Sperre solange die Zeit läuft**: Vollbild, Tab-/Fensterwechsel, Neuladen, Zurück, Kopieren, Einfügen, Kontextmenü, Schließen-Warnung. Bei Verstoß wird der Test **verdeckt**, die Zeit läuft weiter, ein Zähler steigt, der Vorfall steht mit Uhrzeit in der Moodle-Abgabe. `MAX_VERSTOESSE` (0 = nur protokollieren) erlaubt automatische Abgabe nach n Verstößen.
- **Zeitende** gibt automatisch ab; danach ist die Sperre gelöst. Ist die Abgabe nicht möglich, steht „NICHT abgegeben“, die Eingaben bleiben, Drucken/PDF-Sicherung ist angeboten.
- **Zusatzzeit**: Lehrkraft schreibt `[ZUSATZZEIT:10]` in die **Beschreibung der Moodle-Aufgabe**; die Seiten fragen sie alle `ZUSATZ_POLL_S` (20) Sekunden ab. Wert = Gesamtzugabe (10 → 15 gibt weitere 5 Minuten), Verkleinern wirkt nicht, maximal 180, gilt für alle (auch Nachzügler), steht in jeder Abgabe. Einzel-Verlängerung (Nachteilsausgleich) nur über eine eigene Kopie mit höherem `DAUER_MIN`.
- Einstellungen am Skriptanfang: `DAUER_MIN`, `MAX_VERSTOESSE`, `ZUSATZ_POLL_S`, `KEY` (Speicherschlüssel; je Variante getrennt, bei jedem neuen Test ändern).

## Grenzen, die immer genannt werden

- Ein Browser kann Wechseln **nicht verhindern**, nur sperren, verdecken und protokollieren; ein zweites Gerät wird nicht erkannt; ohne Vollbild-Unterstützung (manche Tablets) greift nur die Erkennung von Tab-/Fensterwechseln; Moodle-App voraussichtlich nicht.
- Zustand liegt im Browser; wer Browserdaten löscht, kann Zeit und Stand zurücksetzen.
- Nutzt die normale Bearbeitungsseite der Aufgabe, keine offizielle Moodle-Schnittstelle; automatisches PDF nutzt interne Upload-Endpunkte. **Gegen echtes Moodle nicht geprüft**, immer mit Schüler-Testkonto testen (Aufgabe: Texteingabe online + Dateiabgaben, „Abgabetaste muss gedrückt werden“ = Nein, HTML als Aktivität „Datei“ mit Anzeige „Öffnen“, `aufgabeId` eintragen, je Variante eigene Aufgabe).
- Datenschutz: Lehrkräfte lesen Abgaben; Lernende vorher über die Protokollierung informieren.
- Das PDF der Abgabe ist schlicht ohne Logo; Zeichen außerhalb WinAnsi erscheinen als „?“.
