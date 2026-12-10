# <TITEL>: Moodle-Einrichtung (Vorlage, Namen/Zahlen anpassen)

Dateien (zwei gleichwertige Varianten, A mit Nordlicht Marketing GmbH, B mit Steuerkanzlei Weber & Partner):
- `<Prefix>_Moodle_A.html` und `..._B.html` (Schülerversionen mit Timer, Fokussperre, Zusatzzeit und Abgabe-Knopf)
- `<Prefix>_Lehrerexemplar_A.docx` und `..._B.docx` (Erwartungshorizont, Notenschlüssel, Qualitätscheck)

Aufbau je Variante: Teil A 6 Aufgaben (30 P., AFB I), Teil B **4 Aufgaben ohne Berechnung** (50 P., AFB II), Teil C **1 Aufgabe** (20 P., AFB III), zusammen 100 Punkte.

Jede Variante braucht eine **eigene Moodle-Aufgabe** mit eigener ID (je Datei `aufgabeId` setzen). Speicherschlüssel und PDF-Name sind je Variante getrennt.

Gewählte Einstellungen: Modus **ersetzen** (`modus:"ersetzen"`), Textformat **HTML** (`textformat:"html"`), PDF-Dateiabgabe **an** (`pdf:true`), Dauer **30 Minuten** (`DAUER_MIN`).

## 1. Aufgabe in Moodle anlegen
1. Aktivität **Aufgabe**, Abgabetypen **Texteingabe online** und **Dateiabgaben** (maximale Anzahl Dateien mindestens 1, Dateityp PDF oder leer, Maximalgröße mindestens 2 MB). Ohne Dateiabgaben wird das PDF still übersprungen.
2. Wortbegrenzung aus. **„Abgabetaste muss gedrückt werden“: Nein**, sonst bleibt die Abgabe ein Entwurf.
3. Fristen und Bewertung nach Bedarf (Bewertung 100 Punkte).
4. Die **ID** aus der Adresszeile (`view.php?id=…`) merken.

## 2. ID eintragen und HTML hochladen
1. HTML-Datei in einem Editor öffnen und im Block `window.MoodleAbgabe` die Zeile `aufgabeId:0,` auf die ID setzen (z. B. `aufgabeId:4711,`).
2. Datei im **selben Moodle** als Aktivität **Datei** hochladen, Anzeige **Öffnen** (nicht in Textseiten kopieren, nicht über „URL“ einbinden).

## 3. Testen (Pflicht)
Mit einem **Schüler-Testkonto** (am besten in einem frischen Browserprofil oder privaten Fenster) einmal komplett durchlaufen: starten, ausfüllen, abgeben, in der Aufgabe prüfen (Text, PDF, Zeile „Fensterwechsel“). Einmal den Tab wechseln und prüfen, dass der Test verdeckt wird.

## 4. So funktioniert die Sperre
- Start erst per Klick, dann Vollbild. Startzeit wird im Browser gespeichert; Neuladen setzt die Zeit nicht zurück, auch nach dem Schließen läuft sie weiter.
- Solange die Zeit läuft: Tab-/Fensterwechsel, Neuladen, Zurück, Kopieren, Einfügen und Kontextmenü sind gesperrt, „Fenster schließen“ löst eine Warnung aus.
- Verlassen die Lernenden trotzdem Fenster oder Vollbild (Esc, Alt+Tab), wird der Test sofort verdeckt, die Zeit läuft weiter, ein Zähler steigt und die Abgabe enthält eine Protokollzeile mit Uhrzeit.
- Bei Zeitablauf wird der Stand **automatisch abgegeben**; danach ist die Sperre gelöst.
- Einstellungen am Anfang des Skripts: `DAUER_MIN` (Dauer), `MAX_VERSTOESSE` (0 = nur protokollieren, z. B. 3 = nach 3 Verstößen automatisch abgeben), `KEY` (bei einem neuen Test ändern, sonst gilt „bereits abgegeben“ im selben Browser).

## 4a. Zusatzzeit während des Tests geben
1. In der Moodle-Aufgabe **Einstellungen → Beschreibung** den Text `[ZUSATZZEIT:10]` einfügen und speichern (Leerzeichen innerhalb der Klammern sind egal).
2. Die Testseiten fragen die Beschreibung alle 20 Sekunden ab (`ZUSATZ_POLL_S`, 0 = aus). Die Restzeit verlängert sich um insgesamt 10 Minuten, in der Zeitleiste steht „(+10 Min.)“ und für 30 Sekunden ein Hinweis.
3. Der Wert ist die **Gesamtzugabe**: von 10 auf 15 ändern gibt weitere 5 Minuten. Verkleinern wirkt nicht, bereits gewährte Zeit bleibt. Maximal 180 Minuten.
4. Gilt für alle Lernenden gleichzeitig (auch für Nachzügler, die später starten oder die Seite neu öffnen) und steht in jeder Abgabe („inkl. n Min. Zusatzzeit“). Nach Ablauf der Zeit oder nach der Abgabe wirkt eine Verlängerung nicht mehr. Vor dem Test das Feld leer lassen.
5. Voraussetzung: `aufgabeId` ist eingetragen und die Lernenden dürfen die Aufgabenseite öffnen. Die Zusatzzeit ist für die Lernenden in der Aufgabenbeschreibung ebenfalls lesbar.
6. Eine Einzel-Verlängerung (Nachteilsausgleich) geht so nicht; dafür `DAUER_MIN` in einer eigenen Kopie der Datei erhöhen.

## 5. Grenzen (ehrlich)
- **Ein Browser kann das Wechseln nicht technisch verhindern**, nur sperren, verdecken und protokollieren. Wer ein zweites Gerät nutzt, wird nicht erkannt. Das Protokoll in der Abgabe ist der Nachweis.
- Ohne Vollbild-Unterstützung (manche Tablets/Handys) greift nur die Erkennung von Tab- und Fensterwechseln. In der Moodle-App funktioniert die Seite voraussichtlich nicht; Browser verwenden.
- Der Zustand liegt im Browser (localStorage). Wer die Browserdaten löscht, kann Zeit und Stand zurücksetzen. Zum erneuten Testen als Lehrkraft: private Fenster nutzen.
- Das Verfahren nutzt die normale Bearbeitungsseite der Aufgabe, **keine offizielle Moodle-Schnittstelle**. Nach Moodle-Updates neu testen. Das automatische PDF nutzt interne Upload-Endpunkte; bei Fehler steht „PDF NICHT hochgeladen“.
- Getestet wurde nur gegen einen **Nachbau** (31 Prüfungen je Variante bestanden), **nicht gegen ein echtes Moodle**.
- Moodle bereinigt den Text beim Speichern; die Lösung steht als Text (und PDF), nicht als Formular. Lernende können ihre Abgabe in Moodle selbst ändern oder löschen.
- Das PDF hat ein schlichtes Layout ohne Logo. Sonderzeichen außerhalb von WinAnsi erscheinen als „?“.
- Das MMBbS-Logo ist nicht eingebaut (kein Original verfügbar); im Lehrerexemplar steht der Platzhalter `[LOGO MMBbS]`.
- Datenschutz: Lehrkräfte lesen die Abgaben; Lernende vorher über Protokollierung (Fensterwechsel) informieren.
