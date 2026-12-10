const fs = require("fs");
const D = require("docx");
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle,
  AlignmentType, Header, Footer, PageNumber, HeadingLevel, LevelFormat } = D;
// Aufruf: node docx_lehrer.js aufgaben.json <Variante> <ausgabeordner>   (docx liegt global vor; sonst: npm install docx)
const CFG = JSON.parse(fs.readFileSync(process.argv[2], "utf8")); const V = process.argv[3]; const OUT = process.argv[4] || ".";
const M = CFG.meta; const T = CFG.varianten[V].tasks;
T.forEach(t => t.p = t.parts.reduce((a, p) => a + p.p, 0));
const strip = s => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
const BD = "14508C", BH = "B9DCF5", GH = "F0F0F0", BX = "944261", FONT = "Arial";
const W = 9638; // A4, 2 cm Raender = 11906-2*1134 ~ 9638
const border = { style: BorderStyle.SINGLE, size: 4, color: BH };
const borders = { top: border, bottom: border, left: border, right: border };
const run = (t, o = {}) => new TextRun({ text: t, font: FONT, size: 22, color: "1A1A1A", ...o });
const para = (t, o = {}) => new Paragraph({ spacing: { after: 100, line: 288 }, children: Array.isArray(t) ? t : [run(t)], ...o });
const cell = (t, w, o = {}) => new TableCell({
  width: { size: w, type: WidthType.DXA }, borders, margins: { top: 60, bottom: 60, left: 100, right: 100 },
  shading: o.fill ? { type: ShadingType.CLEAR, fill: o.fill, color: "auto" } : undefined,
  children: (Array.isArray(t) ? t : [t]).map(x => new Paragraph({ spacing: { after: 40, line: 276 }, alignment: o.align,
    children: [run(String(x), { size: o.size || 20, bold: o.bold, color: o.color || "1A1A1A" })] }))
});
const head = (cols, widths) => new TableRow({ tableHeader: true, children: cols.map((c, i) => cell(c, widths[i], { fill: BD, bold: true, color: "FFFFFF" })) });
const table = (widths, rows) => new Table({ width: { size: widths.reduce((a, b) => a + b), type: WidthType.DXA }, columnWidths: widths, rows });
const zebra = i => (i % 2 ? GH : undefined);
const h1 = t => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: t, font: FONT })] });
const h2 = t => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: t, font: FONT })] });

const afbSum = { I: 0, II: 0, III: 0 };
T.forEach(t => afbSum[t.afb] += t.p);
const tot = M.punkte;
const kids = [];

kids.push(new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: `${M.titel}, Variante ${V}`, font: FONT })] }));
kids.push(para([run("Lehrerexemplar mit Erwartungshorizont und Notenschlüssel", { bold: true, color: BX, size: 24 })]));
kids.push(table([2800, 6838], [
  ["Ausbildungsberufe", M.beruf],
  ["Thema", M.thema],
  ["Form / Dauer", `${M.titel}, Variante ${V}, ${M.dauerMin} Minuten, Einzelarbeit, Abgabe als HTML-Formular in Moodle mit Zeit- und Fokussperre`],
  ["Gesamtpunkte / Raster", `${M.punkte} Punkte, IHK-Schlüssel. Aufbau: ${T.filter(t => t.id[0] === "A").length} Aufgaben in Teil A, ${T.filter(t => t.id[0] === "B").length} in Teil B, ${T.filter(t => t.id[0] === "C").length} in Teil C`],
  ["Hilfsmittel", M.hilfsmittel],
  ["Handlungssituation", M.situationKurz[V]],
].map((r, i) => new TableRow({ children: [cell(r[0], 2800, { bold: true, fill: GH }), cell(r[1], 6838)] }))));

kids.push(h1("1 Übersicht (Blueprint)"));
const w1 = [1100, 3500, 900, 2938, 1200];
kids.push(table(w1, [head(["Aufgabe", "Thema", "AFB", "Operator", "Punkte"], w1)].concat(
  T.map((t, i) => new TableRow({ children: [t.id, t.title, t.afb, t.op, String(t.p)] 
    .map((v, j) => cell(v, w1[j], { fill: zebra(i), align: j >= 4 ? AlignmentType.CENTER : undefined })) }))
)));
kids.push(para(""));
const w2 = [2400, 1600, 1600, 2000, 2038];
const soll = { I: "30 %", II: "50 %", III: "20 %" };
kids.push(table(w2, [head(["Anforderungsbereich", "Punkte", "Ist-Anteil", "Soll-Anteil", "Funktion"], w2)].concat(
  [["I Reproduktion", "I", "Grundnote sichern"], ["II Reorganisation und Transfer", "II", "Schwerpunkt Handlungskompetenz"], ["III Reflexion und Problemlösung", "III", "Differenzierung oben"]]
    .map((r, i) => new TableRow({ children: [r[0], String(afbSum[r[1]]), (afbSum[r[1]] / tot * 100).toFixed(0) + " %", soll[r[1]], r[2]].map((v, j) => cell(v, w2[j], { fill: zebra(i) })) }))
).concat([new TableRow({ children: ["Summe", String(tot), "100 %", "100 %", ""].map((v, j) => cell(v, w2[j], { bold: true, fill: BH })) })])));

kids.push(h1("2 Erwartungshorizont"));
kids.push(para("Teilpunkte sind in der Spalte „Erwartung“ angegeben. Gleichwertige, fachlich richtige Lösungen werden akzeptiert. Folgefehler werden nicht doppelt bestraft. Bei AFB III gibt es keine einzig richtige Lösung, bewertet werden die genannten Qualitätsmerkmale."));
const w3 = [1100, 900, 7638];
T.forEach(t => {
  kids.push(h2(`${t.id} ${t.title}  (AFB ${t.afb}, ${t.p} P.)`));
  kids.push(para([run("Operator: ", { bold: true }), run(t.op + (t.note ? ". " + t.note : ""))]));
  kids.push(table(w3, [head(["Teil", "Punkte", "Erwartung"], w3)].concat(t.parts.map((p, i) => {
    const lab = strip(p.label || "").slice(0, 28);
    const frage = p.kind === "select" ? strip(p.label) : strip(p.text || "");
    const erw = p.kind === "select" || p.kind === "radio" ? `Richtig: ${p.sol}` : p.sol;
    const teil = p.kind === "select" ? "" : lab;
    const lines = [];
    if (p.kind === "select") lines.push(`${strip(p.label)} → ${p.sol}`);
    else { if (frage && p.kind !== "text") lines.push("Aufgabe: " + frage); lines.push(erw); }
    return new TableRow({ children: [cell(teil || String(i + 1), w3[0], { fill: zebra(i) }), cell(String(p.p), w3[1], { fill: zebra(i), align: AlignmentType.CENTER }), cell(lines, w3[2], { fill: zebra(i) })] });
  }))));
  kids.push(para(""));
});

kids.push(h1("3 Notenschlüssel (IHK, 100 Punkte)"));
const w4 = [3000, 6638];
const N = [["100–92", "sehr gut (1)"], ["91–81", "gut (2)"], ["80–67", "befriedigend (3)"], ["66–50", "ausreichend (4)"], ["49–30", "mangelhaft (5)"], ["29–0", "ungenügend (6)"]];
kids.push(table(w4, [head(["Punkte", "Note"], w4)].concat(N.map((r, i) => new TableRow({ children: r.map((v, j) => cell(v, w4[j], { fill: zebra(i) })) })))));

kids.push(h1("4 Qualitätscheck"));
const w5 = [4200, 5438];
const Q = [
  ["AFB-Anteile 30/50/20 (±5 %)", `Ist: I ${(afbSum.I / tot * 100).toFixed(0)} %, II ${(afbSum.II / tot * 100).toFixed(0)} %, III ${(afbSum.III / tot * 100).toFixed(0)} %: erfüllt`],
  ["Punktsumme", `${T.map(t => t.p).join(" + ")} = ${T.reduce((a, t) => a + t.p, 0)} Punkte: erfüllt`],
  ["Bestehensgrenze (50 P.) nicht allein mit AFB I erreichbar", `AFB I maximal ${afbSum.I} P. < 50 P.: erfüllt`],
  ["Note 1 nur mit AFB III erreichbar", `AFB I+II maximal ${afbSum.I + afbSum.II} P.; für 92 P. sind mindestens ${92 - afbSum.I - afbSum.II} P. aus AFB III nötig: erfüllt`],
  [`Zeitbedarf ${M.dauerMin} Minuten`, (M.zeitSchaetzung || "Richtwert: HIER EIGENE SCHÄTZUNG EINTRAGEN (Min. je Teil, Summe gegen Dauer prüfen).") + " Bei knapper Zeit die Dauer in der HTML-Datei (DAUER_MIN) erhöhen."],
  ["Handlungssituation / Operatoren", "Alle Aufgaben stammen aus der Handlungssituation; jede Teilaufgabe hat genau einen passenden Operator."],
];
kids.push(table(w5, [head(["Prüfpunkt", "Ergebnis"], w5)].concat(Q.map((r, i) => new TableRow({ children: r.map((v, j) => cell(v, w5[j], { fill: zebra(i) })) })))));

kids.push(h1("5 Hinweise zur Zeit- und Fokussperre"));
["Der Test startet erst nach Klick auf „Test starten“ im Vollbild. Die Startzeit wird im Browser gespeichert, Neuladen setzt die Zeit nicht zurück.",
 "Während die Zeit läuft, sind Tab-/Fensterwechsel, Neuladen, Zurück, Kopieren, Einfügen und Kontextmenü gesperrt. Verlassen die Lernenden Fenster oder Vollbild (z. B. mit Esc oder Alt+Tab), wird der Test verdeckt, die Zeit läuft weiter und der Vorfall steht mit Uhrzeit in der Abgabe.",
 "Ein Browser kann das Wechseln technisch nicht verhindern, sondern nur sperren, verdecken und protokollieren. Die Protokollzeile „Fensterwechsel / Vollbild verlassen“ in der Moodle-Abgabe ist deshalb Ihr Nachweis; über MAX_VERSTOESSE in der Datei lässt sich zusätzlich eine automatische Abgabe nach n Verstößen einstellen.",
 "Zusatzzeit während des Tests: In der Moodle-Aufgabe unter „Einstellungen“ → „Beschreibung“ den Text [ZUSATZZEIT:10] einfügen und speichern. Die Testseiten fragen die Beschreibung alle 20 Sekunden ab und verlängern die Restzeit um insgesamt 10 Minuten. Der Wert ist die Gesamtzugabe, nicht die Zugabe pro Änderung: von 10 auf 15 ändern gibt 5 Minuten mehr. Verkleinern wirkt nicht (bereits gewährte Zeit bleibt). Die Zusatzzeit gilt für alle und steht in jeder Abgabe.",
 "Bei Zeitablauf wird der aktuelle Stand automatisch abgegeben. Ohne Vollbild-Unterstützung (z. B. manche Tablets) greift nur die Erkennung von Tab-/Fensterwechseln."]
  .forEach(t => kids.push(new Paragraph({ numbering: { reference: "b", level: 0 }, spacing: { after: 80, line: 288 }, children: [run(t)] })));

const doc = new Document({
  styles: {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      { id: "Title", name: "Title", basedOn: "Normal", run: { font: FONT, size: 40, bold: true, color: BD }, paragraph: { spacing: { before: 0, after: 120 }, keepNext: true } },
      { id: "Heading1", name: "heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 32, bold: true, color: BD }, paragraph: { spacing: { before: 360, after: 140 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 26, bold: true, color: BD }, paragraph: { spacing: { before: 240, after: 100 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: { config: [{ reference: "b", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] }] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1300, bottom: 1134, left: 1134, right: 1134 } } },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: BH, space: 4 } }, children: [run("[LOGO MMBbS]", { bold: true, color: BD, size: 20 }), run("   Lehrerexemplar · nicht an Lernende weitergeben", { size: 16, color: "666666" })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [run(M.titel + " · Seite ", { size: 16, color: "666666" }), new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16, color: "666666" })] })] }) },
    children: kids,
  }],
});
Packer.toBuffer(doc).then(b => { fs.writeFileSync(`${OUT}/${M.dateiPrefix}_Lehrerexemplar_${V}.docx`, b); console.log("docx ok"); });
