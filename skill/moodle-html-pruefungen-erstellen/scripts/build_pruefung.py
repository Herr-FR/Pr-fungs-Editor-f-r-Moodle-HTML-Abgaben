#!/usr/bin/env python3
"""Baut aus einer Aufgaben-JSON (siehe references/aufgabenformat.md) je Variante
  - <dateiPrefix>_Moodle_<V>.html   (Schüler-HTML mit Moodle-Abgabe, Zeit- und Fokussperre, Zusatzzeit)
  - <dateiPrefix>_<V>_Druckversion.pdf   (nur mit --print)
  - tasks_<V>.json   (Zwischendatei für docx_lehrer.js)
Aufruf: python3 build_pruefung.py aufgaben.json ausgabeordner [--print]
"""
import html, json, os, re, sys
E = html.escape
HERE = os.path.dirname(os.path.abspath(__file__)); ASSETS = os.path.join(HERE, "..", "assets")
src, out = sys.argv[1], sys.argv[2]
DO_PRINT = "--print" in sys.argv
os.makedirs(out, exist_ok=True)
CFG = json.load(open(src, encoding="utf-8")); M = CFG["meta"]; VARIANTEN = CFG["varianten"]
modul = open(os.path.join(ASSETS, "moodle-modul.html"), encoding="utf-8").read()
assert 'modus:"ersetzen"' in modul and 'textformat:"html"' in modul and "pdf:true" in modul
def widget(tid, i, p):
    k = p["kind"]
    name = f"{tid}_{i}"
    txt = f'<p class="tx">{p["text"]}</p>' if p.get("text") else ""
    if k == "select":
        opts = "".join(f'<option value="{"" if j == 0 else E(o)}">{E(o)}</option>' for j, o in enumerate(p["options"]))
        return (f'<div class="zeile teil" data-l="{E(p["label"])}"><span>{E(p["label"])}</span>'
                f'<select aria-label="{E(p["label"])}">{opts}</select></div>')
    if k == "radio":
        o = "".join(f'<label class="opt"><input type="radio" name="{name}" value="{E(x)}" data-v="{E(x)}"> {E(x)}</label>'
                    for x in p["options"])
        return f'<div class="teil" data-l="{E(p["label"])} {E(re.sub("<.*?>", "", p["text"]))}"><p class="tx"><span class="tl">{p["label"]}</span> {p["text"]}</p>{o}</div>'
    if k == "text":
        return (f'<div class="zeile teil" data-l="{E(p["label"])}"><span class="tl">{E(p["label"])}</span>'
                f'<input type="text" aria-label="{E(p["label"])}" autocomplete="off" style="flex:3 1 320px"></div>')
    lab = f'<span class="tl">{p["label"]}</span> ' if p["label"] else ""
    return (f'<div class="teil" data-l="{E(p["label"])}"><p class="tx">{lab}{p["text"]}</p>'
            f'<textarea rows="{p["rows"]}" aria-label="{E(p["label"] or "Antwort")}"></textarea></div>')


def box(t): return f'<span class="opt"><i></i>{E(t)}</span>'
def teil(tid, i, p):
    k = p["kind"]
    if k == "select":
        return f'<div class="teil row"><span class="lab">{E(p["label"])}</span><span class="opts">{"".join(box(o) for o in p["options"][1:])}</span></div>'
    if k == "radio":
        return f'<div class="teil"><p><b>{p["label"]}</b> {p["text"]}</p>' + "".join(f'<div class="rad"><i></i>{E(o)}</div>' for o in p["options"]) + '</div>'
    if k == "text":
        return f'<div class="teil row"><span class="lab"><b>{E(p["label"])}</b></span><span class="line"></span></div>'
    n = max(2, p["p"]) if p["p"] < 20 else 15
    lab = f'<b>{p["label"]}</b> ' if p["label"] else ""
    return f'<div class="teil"><p>{lab}{p["text"]} <span class="pp">({p["p"]} P.)</span></p><div class="lines" style="height:{n*8}mm"></div></div>'

def drucken(v, d):
    from playwright.sync_api import sync_playwright
    body, last = "", None
    for t in d["tasks"]:
        g = t["id"][0]
        if g != last:
            last = g; body += f'<h2 class="{"neu" if g == "C" else ""}">{M["teile"][g]}</h2>'
        body += (f'<section class="aufg"><header><h3>{t["id"]} {E(t["title"])}</h3><span class="pt">___ / {t["p"]} P.</span></header>'
                 f'<p class="intro">{t["intro"]}</p>' + "".join(teil(t["id"], i, x) for i, x in enumerate(t["parts"])) + '</section>')
    gruppen = {}
    for t in d["tasks"]: gruppen[t["afb"]] = gruppen.get(t["afb"], 0) + t["p"]
    auswertung = "".join(f'<tr><td>{M["teile"][k]}</td><td>{gruppen.get(a, 0)}</td><td></td></tr>' for k, a in (("A", "I"), ("B", "II"), ("C", "III")) if k in M["teile"])
    doc = f'''<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><style>
@page{{size:A4;margin:18mm 18mm 20mm 18mm}}
*{{box-sizing:border-box}}
body{{font-family:Roboto,Arial,sans-serif;font-size:10.5pt;line-height:1.25;color:#1A1A1A;margin:0}}
.kopf{{background:linear-gradient(120deg,#1E87C8,#14508C);color:#fff;padding:12px 16px;border-bottom:5px solid #B9DCF5;border-radius:4px;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
.kopf h1{{margin:0 0 3px;font-size:19pt}} .kopf p{{margin:0;font-size:9.5pt}}
.felder{{display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:10px;margin:12px 0}}
.felder div{{border-bottom:1.5px solid #14508C;padding-top:12px;font-size:8.5pt;color:#14508C;font-weight:700}}
.sit{{background:#FFFBF6;border:1.5px solid #944261;border-radius:6px;padding:8px 12px;margin:8px 0;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
.sit b.t{{color:#944261}}
.info{{background:#F0F0F0;border-radius:6px;padding:6px 12px;font-size:9.5pt;margin:8px 0;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
h2{{color:#14508C;font-size:14pt;margin:16px 0 6px;break-after:avoid}} h2.neu{{break-before:page}}
.aufg{{break-inside:avoid;border:1.5px solid #B9DCF5;border-radius:6px;margin:8px 0;padding:0 0 4px}}
.aufg header{{background:#F0F0F0;border-bottom:1.5px solid #B9DCF5;padding:5px 10px;display:flex;justify-content:space-between;break-after:avoid;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
.aufg h3{{margin:0;font-size:11pt;color:#14508C}} .pt{{font-weight:700;color:#14508C;white-space:nowrap}}
.aufg>p.intro{{margin:6px 10px}} .teil{{margin:6px 10px;break-inside:avoid}} .teil p{{margin:0 0 3px}}
.row{{display:flex;align-items:center;gap:10px;justify-content:space-between;border-bottom:.5px solid #ddd;padding:3px 0}}
.lab{{flex:1 1 40%}} .opts{{display:flex;gap:14px;flex-wrap:wrap}}
.opt{{white-space:nowrap}} i{{display:inline-block;width:3.2mm;height:3.2mm;border:1.2px solid #14508C;margin-right:5px;vertical-align:-1px}}
.rad{{margin:2px 0 2px 14px}}
.line{{flex:3 1 60%;border-bottom:1px solid #888;height:7mm}}
.lines{{background-image:repeating-linear-gradient(to bottom,transparent 0,transparent calc(8mm - 1px),#9aa 8mm);background-size:100% 8mm;margin-top:1mm}}
.pp{{color:#14508C;font-size:9pt}}
table.cfg{{border-collapse:collapse;width:100%;margin:4px 0}} table.cfg th{{background:#14508C;color:#fff;text-align:left;padding:3px 7px;-webkit-print-color-adjust:exact;print-color-adjust:exact}} table.cfg td{{border:1px solid #B9DCF5;padding:3px 7px}}
table.erg{{border-collapse:collapse;width:100%;margin-top:14px;break-inside:avoid}} table.erg td,table.erg th{{border:1px solid #14508C;padding:6px 8px;height:9mm}} table.erg th{{background:#14508C;color:#fff;text-align:left;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style></head><body>
<div class="kopf"><h1>{E(M["titel"])} – Variante {v}</h1><p>{E(M["untertitel"])} · {M["dauerMin"]} Minuten · {M["punkte"]} Punkte</p></div>
<div class="felder"><div>Name</div><div>Klasse</div><div>Datum</div><div>Punkte / Note</div></div>
<div class="info"><b>Hinweise:</b> Bearbeitungszeit {M["dauerMin"]} Minuten. Hilfsmittel: {E(M["hilfsmittel"])}. Schreibe leserlich in die vorgesehenen Felder. Kreuze bei Zuordnungen genau ein Kästchen an.</div>
<div class="sit"><b class="t">Deine Situation</b><br>{d["situation"]}</div>
{body}
<table class="erg"><tr><th>Auswertung (Lehrkraft)</th><th>Max.</th><th>Erreicht</th></tr>{auswertung}<tr><td><b>Gesamt</b></td><td><b>{M["punkte"]}</b></td><td></td></tr></table>
</body></html>'''

    pf = os.path.join(out, f"print_{v}.html"); open(pf, "w", encoding="utf-8").write(doc)
    with sync_playwright() as pw:
        br = pw.chromium.launch(); pg = br.new_page(); pg.goto("file://" + os.path.abspath(pf))
        pg.pdf(path=os.path.join(out, f'{M["dateiPrefix"]}_{v}_Druckversion.pdf'), format="A4", print_background=True, prefer_css_page_size=True,
               display_header_footer=True, header_template="<span></span>",
               footer_template='<div style="width:100pc;font-size:8px;color:#666;padding:0 18mm;display:flex;justify-content:space-between;font-family:Arial"><span>' + E(M["titel"]) + ' · Variante ' + v + ' · Name: ______________________</span><span>Seite <span class="pageNumber"></span> von <span class="totalPages"></span></span></div>')
        br.close()
    os.remove(pf); print("PDF ok", v)


def pruefen(v, d):
    tot = {}
    for t in d["tasks"]:
        t["p"] = sum(x["p"] for x in t["parts"]); tot[t["afb"]] = tot.get(t["afb"], 0) + t["p"]
    ges = sum(tot.values()); soll = {"I": .30, "II": .50, "III": .20}
    for k, s in soll.items():
        assert abs(tot.get(k, 0) / ges - s) <= .05, f"Variante {v}: AFB {k} = {tot.get(k,0)} von {ges} Punkten (Soll {s:.0%} +-5)"
    assert ges == M["punkte"], f"Variante {v}: Summe {ges} != {M['punkte']}"
    return tot


def bauen(v):
    d = VARIANTEN[v]; TASKS, SITUATION = d["tasks"], d["situation"]; pruefen(v, d)
    cards = []
    for t in TASKS:
        titel = f'{t["id"]} {t["title"]}'
        body = f'<p>{t["intro"]}</p>' + "".join(widget(t["id"], i, p) for i, p in enumerate(t["parts"]))
        cards.append(f'<section class="karte aufgabe" data-t="{E(titel + " (" + str(t["p"]) + " P.)")}"><header><h3>{E(titel)}</h3>'
                     f'<span class="pt">{t["p"]} P.</span></header><div class="inhalt">{body}</div></section>')
    html_aufg, last = "", None
    for t, card in zip(TASKS, cards):
        if t["id"][0] != last:
            last = t["id"][0]; html_aufg += f'<h2>{M["teile"][last]}</h2>'
        html_aufg += card
    tpl = open(os.path.join(ASSETS, "template.html"), encoding="utf-8").read()
    res = tpl
    for k, val in {"%%DAUER%%": str(M["dauerMin"]), "%%PUNKTE%%": str(M["punkte"]), "%%TITEL%%": M["titel"], "%%UNTERTITEL%%": M["untertitel"],
                   "%%KEYPREFIX%%": M["keyPrefix"], "%%DATEIPREFIX%%": M["dateiPrefix"], "%%V%%": v, "%%SITUATION%%": SITUATION}.items():
        res = res.replace(k, val)
    res = res.replace("%%AUFGABEN%%", html_aufg).replace("%%MODUL%%", modul)
    open(os.path.join(out, f'{M["dateiPrefix"]}_Moodle_{v}.html'), "w", encoding="utf-8").write(res)
    json.dump(TASKS, open(os.path.join(out, f"tasks_{v}.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("HTML ok", v)
    if DO_PRINT:
        drucken(v, d)



for v in VARIANTEN:
    bauen(v)
