"""Browsertest gegen mock_moodle.py. Aufruf: V=A KEYN=<keyPrefix>-A python3 test_moodle.py  (HTML muss mit ZUSATZ_POLL_S=1 als Testkopie laufen).
Testet: Start, Sperre, Fensterwechsel-Overlay, Abgabe mit/ohne PDF, Auto-Abgabe, Fehlerfall, Zusatzzeit."""
import json, time, urllib.request
from playwright.sync_api import sync_playwright
URL = "http://127.0.0.1:8765/moodle/pluginfile.php/1/mod_resource/content/1/test.html"
state = lambda: json.load(urllib.request.urlopen("http://127.0.0.1:8765/state"))
import os
KEYN = os.environ["KEYN"]
R = []
setx = lambda n: urllib.request.urlopen(f"http://127.0.0.1:8765/setextra?m={n}").read()
def chk(n, ok, extra=""): R.append((n, ok)); print(("PASS " if ok else "FAIL ") + n, extra)

def neu(b, aid, dauer=None):
    c = b.new_context(); c.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    p = c.new_page(); errs = []; p.on("pageerror", lambda e: errs.append(str(e)))
    p.goto(URL); p.evaluate(f"MoodleAbgabe.aufgabeId={aid}"); return c, p, errs

def fuellen(p):
    p.fill("#name", "Test Schüler*in <b>"); p.fill("#klasse", "KSM 1")
    for s in p.query_selector_all(".aufgabe select"): s.select_option(index=1)
    if p.query_selector("input[type=radio]"): p.check("input[type=radio] >> nth=0")
    for i, t in enumerate(p.query_selector_all(".aufgabe textarea")[:2]): t.fill("Antwort *fett* [x] <script> " + str(i))
    for el in p.query_selector_all(".aufgabe input[type=text]")[:1]: el.fill("DSL")

with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--use-fake-ui-for-media-stream"])
    # 1) Start, Sperre, Fensterwechsel, Abgabe mit PDF
    c, p, errs = neu(b, 5)
    chk("Test vor Start verborgen", not p.is_visible("#test"))
    p.click("#los"); p.wait_for_timeout(int(0.5*1000))
    chk("Test nach Start sichtbar, Zeitleiste", p.is_visible("#test") and p.is_visible("#zeitleiste"))
    chk("Sperre aktiv (body.laeuft)", p.evaluate("document.body.classList.contains('laeuft')"))
    # Fensterwechsel simulieren (visibility)
    p.evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))")
    p.wait_for_timeout(int(0.2*1000))
    chk("Overlay bei Fensterwechsel", p.is_visible("#overlay"))
    chk("Verstoss gezählt", p.inner_text("#vz") == "1")
    p.evaluate("Object.defineProperty(document,'hidden',{value:false,configurable:true})")
    p.click("#zurueck"); p.wait_for_timeout(int(0.4*1000))
    chk("Overlay weg nach Zurück", not p.is_visible("#overlay"))
    # Tastatur-/Copy-Sperre
    prevented = p.evaluate("""()=>{const e=new KeyboardEvent('keydown',{key:'r',ctrlKey:true,cancelable:true,bubbles:true});window.dispatchEvent(e);
       const c=new Event('paste',{cancelable:true,bubbles:true});document.dispatchEvent(c);return [e.defaultPrevented,c.defaultPrevented]}""")
    chk("Ctrl+R und Einfügen geblockt", prevented == [True, True], prevented)
    chk("beforeunload gesetzt", p.evaluate("""()=>{const e=new Event('beforeunload',{cancelable:true});window.dispatchEvent(e);return e.defaultPrevented}"""))
    fuellen(p)
    p.click("#abgeben"); p.wait_for_timeout(int(0.4*1000))
    chk("Ohne Häkchen: Hinweis, nichts gespeichert", "Häkchen" in p.inner_text("#abgabe-meldung") and not state()["text"])
    p.check("#fertig"); p.click("#abgeben"); p.wait_for_timeout(int(2*1000))
    m = p.inner_text("#abgabe-meldung"); chk("Abgegeben-Meldung (inkl. PDF)", m.startswith("Abgegeben") and "PDF" in m, m)
    s = state(); t = s["text"].get("5", "")
    chk("Text in Moodle-Nachbau", "Test Schüler*in &lt;b&gt;" in t and "<h4>" in t)
    chk("Script maskiert", "<script>" not in t)
    chk("PDF angekommen", any(k.endswith(".pdf") for k in s["files"]), list(s["files"]))
    chk("Fensterwechsel im Text", "Fensterwechsel / Vollbild verlassen:</strong> 1" in t)
    chk("Sperre nach Abgabe gelöst", not p.evaluate("document.body.classList.contains('laeuft')"))
    chk("Felder gesperrt, Banner", p.is_disabled("#abgeben") and "Abgegeben" in p.inner_text("#hinweis"))
    # zweite Abgabe-Variante: Seite neu laden → bereits abgegeben
    p.reload(); chk("Neuladen nach Abgabe: gesperrt", "bereits abgegeben" in p.inner_text("#sk-text") and not p.is_visible("#los"))
    p.screenshot(path="/home/claude/work/shot_done.png"); chk("keine JS-Fehler (1)", not errs, errs); c.close()

    # 2) Zeitablauf → Auto-Abgabe (Aufgabe 6: nur Text)
    c, p, errs = neu(b, 6)
    p.evaluate("localStorage.setItem('%s',JSON.stringify({start:Date.now()-29.9*60000,antw:[],log:[],done:false}))" % KEYN)
    p.reload(); p.evaluate("MoodleAbgabe.aufgabeId=6")
    chk("Resume-Text sichtbar", "läuft bereits" in p.inner_text("#sk-text"))
    p.click("#los"); p.wait_for_timeout(int(0.5*1000)); p.fill("#name", "Zeit Test"); p.wait_for_timeout(int(8*1000))
    m = p.inner_text("#abgabe-meldung"); chk("Auto-Abgabe bei Zeitende", m.startswith("Abgegeben") and "automatisch" in state()["text"].get("6", ""), m)
    chk("Neu-Laden-Verstoss protokolliert", "neu geladen" in state()["text"].get("6", ""))
    chk("kein PDF bei Aufgabe ohne Dateiabgabe", "PDF" not in m)
    c.close()

    # 3) Fehlerfall: gesperrte Aufgabe
    c, p, errs = neu(b, 9)
    p.click("#los"); p.fill("#name", "X"); p.check("#fertig"); p.click("#abgeben"); p.wait_for_timeout(int(1.2*1000))
    m = p.inner_text("#abgabe-meldung"); chk("Fehlerfall: NICHT abgegeben", m.startswith("NICHT abgegeben"), m[:80])
    chk("Eingaben bleiben, Sperre weiter aktiv", p.input_value("#name") == "X" and p.evaluate("document.body.classList.contains('laeuft')"))
    c.close()

    # 4) Zeit abgelaufen, Neuladen → Abgabe der gespeicherten Antworten
    c, p, errs = neu(b, 6)
    p.evaluate("localStorage.setItem('%s',JSON.stringify({start:Date.now()-40*60000,antw:[],log:[],done:false}))" % KEYN)
    p.reload(); p.evaluate("MoodleAbgabe.aufgabeId=6"); p.click("#los"); p.wait_for_timeout(int(2*1000))
    chk("Abgelaufen beim Öffnen: Abgabe", p.inner_text("#abgabe-meldung").startswith("Abgegeben"))
    c.close()

    # 5) Zusatzzeit
    c, p, errs = neu(b, 6)
    p.click("#los"); p.wait_for_timeout(500)
    r0 = p.evaluate("document.querySelector('#zeit').textContent")
    setx(10); p.wait_for_timeout(2600)
    chk("Zusatzzeit angezeigt", "10 Minuten" in p.inner_text("#extra") and "+10" in p.inner_text("#plus"), p.inner_text("#extra"))
    r1 = p.inner_text("#zeit"); chk("Restzeit ~40:00", r1.startswith("39:") or r1.startswith("40:"), r0 + " -> " + r1)
    setx(15); p.wait_for_timeout(2600)
    chk("Erhöhung auf 15 gesamt (+5)", "5 Minuten" in p.inner_text("#extra") and "+15" in p.inner_text("#plus"), p.inner_text("#extra"))
    setx(5); p.wait_for_timeout(2600)
    chk("Verkleinern wirkungslos", "+15" in p.inner_text("#plus"))
    p.fill("#name", "Extra"); p.check("#fertig"); p.click("#abgeben"); p.wait_for_timeout(1500)
    chk("Abgabe nennt Zusatzzeit", "inkl. 15 Min. Zusatzzeit" in state()["text"].get("6", "") and " von 45:00" in state()["text"].get("6", ""))
    c.close()
    # Resume behält Zusatzzeit; abgelaufen aber verlängert -> weiter
    S0 = KEYN
    c, p, errs = neu(b, 6); setx(10)
    p.evaluate("localStorage.setItem('%s',JSON.stringify({start:Date.now()-33*60000,antw:[],log:[],done:false,extra:0}))" % S0)
    p.reload(); p.evaluate("MoodleAbgabe.aufgabeId=6"); p.click("#los"); p.wait_for_timeout(1500)
    chk("Abgelaufen, aber Zusatzzeit holt zurück", p.is_visible("#zeitleiste") and not p.is_visible("#hinweis") and p.inner_text("#zeit")[:2] in ("06","07"), p.inner_text("#zeit"))
    c.close()
    b.close()
print(sum(o for _, o in R), "/", len(R))
