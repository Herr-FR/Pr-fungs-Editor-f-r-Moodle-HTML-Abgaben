# Aufgabenformat (aufgaben.json)

Beispiel: `assets/beispiel_networking_basics.json` (zwei Varianten, 100 P., 30/50/20). Der Build bricht ab, wenn AFB-Anteile
nicht 30/50/20 ±5 % betragen oder die Summe nicht `meta.punkte` ist.

```json
{
 "meta": {
  "titel": "Kurztest: Thema", "dateiPrefix": "Kurztest_Thema", "untertitel": "Module 1–4 · Beruf",
  "dauerMin": 30, "punkte": 100, "keyPrefix": "thema-test-v1",
  "beruf": "…", "thema": "…", "hilfsmittel": "keine, sofern nicht anders vereinbart",
  "teile": {"A": "Teil A: Grundlagen", "B": "Teil B: Anwenden", "C": "Teil C: Entwickeln und begründen"},
  "situationKurz": {"A": "…"}, "zeitSchaetzung": "Richtwert: Teil A ca. … = ca. … Min."
 },
 "varianten": { "A": { "situation": "<HTML-Text der Handlungssituation>", "tasks": [ … ] } }
}
```

Aufgabe (`tasks[]`): `id` (A1, B2, C1: Buchstabe = Teil), `afb` ("I" | "II" | "III"), `op` (Operator, nur Lehrerexemplar), `title`,
`intro` (HTML, darf eine `<table class='cfg'>` enthalten), optional `note`, `parts[]`. `p` je Aufgabe wird aus den Teilen summiert.

Teil (`parts[]`), jeweils mit `p` (Punkte) und `sol` (Erwartung fürs Lehrerexemplar, mit Teilpunkten):
- `{"kind":"select","label":"Notebook","options":["bitte wählen","Endgerät","Zwischengerät"],"p":1,"sol":"Endgerät"}` Dropdown-Zuordnung
- `{"kind":"radio","label":"a)","text":"Frage","options":[…],"p":2,"sol":"richtige Option"}` Einfachauswahl
- `{"kind":"text","label":"1)","text":"","p":1,"sol":"…"}` eine Zeile
- `{"kind":"area","label":"a)","text":"Aufgabe (HTML)","rows":3,"p":4,"sol":"…"}` Freitext (rows = Höhe im Formular)

Die Antworten erscheinen in Moodle als `<h4>Aufgabe</h4>` + Zeilen `Label: Antwort`. Labels also kurz und eindeutig wählen.
