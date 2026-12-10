"""Moodle-Nachbau zum Testen. Aufruf: HTMLPATH=datei.html python3 mock_moodle.py  (Port 8765).
Aufgabe 5: Text+Dateiabgabe, 6: nur Text, 9: gesperrt. GET /setextra?m=10 simuliert [ZUSATZZEIT:10]; GET /state liefert den Stand."""
import http.server, socketserver, urllib.parse, re, json
import os
HTML = open(os.environ.get("HTMLPATH", "/home/claude/out/Kurztest_Networking_Basics_Moodle.html"), "rb").read()
S = {"text": {}, "files": {}, "posts": [], "extra": 0}
SK = "TESTKEY123"


class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass

    def send(self, code, body, ct="text/html; charset=utf-8"):
        if isinstance(body, str): body = body.encode()
        self.send_response(code); self.send_header("Content-Type", ct); self.send_header("Content-Length", str(len(body)))
        self.end_headers(); self.wfile.write(body)

    def do_GET(self):
        u = urllib.parse.urlparse(self.path); q = urllib.parse.parse_qs(u.query)
        if u.path.endswith("/pluginfile.php/1/mod_resource/content/1/test.html"): return self.send(200, HTML)
        if u.path == "/state": return self.send(200, json.dumps(S), "application/json")
        if u.path == "/setextra":
            S["extra"] = int(q["m"][0]); return self.send(200, "ok")
        if u.path == "/moodle/mod/assign/view.php" and "action" not in q:
            e = f"<p>Aufgabe. [ ZUSATZZEIT : {S['extra']} ]</p>" if S["extra"] else "<p>Aufgabe</p>"
            return self.send(200, "<html><body><div id=intro>" + e + '</div><script>var z="ZUSATZZEIT: 999"</script></body></html>')
        if u.path == "/moodle/mod/assign/view.php":
            i = q.get("id", ["0"])[0]
            if i == "9": return self.send(200, "<html><body>Gesperrt</body></html>")
            t = S["text"].get(i, "")
            fm = ('<input type="hidden" name="files_filemanager" value="777">'
                  '<script>var x={"client_id":"cid42","repositories":{"3":{"id":"3","type":"upload"}},"context":{"id":55}};</script>') if i == "5" else ""
            return self.send(200, f'''<html><body><form action="view.php" method="post">
<input type="hidden" name="id" value="{i}"><input type="hidden" name="action" value="savesubmission">
<input type="hidden" name="sesskey" value="{SK}">
<input type="hidden" name="onlinetext_editor[itemid]" value="123"><input type="hidden" name="onlinetext_editor[format]" value="1">
<textarea name="onlinetext_editor[text]">{t.replace("&", "&amp;").replace("<", "&lt;")}</textarea>{fm}
<input type="submit" name="submitbutton" value="Save"><button type="submit" name="cancel" value="1">Cancel</button></form></body></html>''')
        if u.path == "/moodle/repository/draftfiles_ajax.php": return self.send(200, "{}")
        self.send(404, "nf")

    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0)); b = self.rfile.read(n)
        u = urllib.parse.urlparse(self.path)
        if u.path == "/moodle/mod/assign/view.php":
            d = urllib.parse.parse_qs(b.decode(), keep_blank_values=True)
            S["posts"].append({k: v[0][:60] for k, v in d.items()})
            if d.get("sesskey", [""])[0] != SK or "cancel" in d: return self.send(403, "bad")
            i = d["id"][0]
            if "onlinetext_editor[text]" in d: S["text"][i] = d["onlinetext_editor[text]"][0]; S["fmt"] = d["onlinetext_editor[format]"][0]
            return self.send(200, "ok")
        if u.path == "/moodle/repository/repository_ajax.php":
            m = re.search(rb'filename="([^"]+)"', b); rid = re.search(rb'name="repo_id"\r\n\r\n(\d+)', b)
            if not rid or rid.group(1) != b"3": return self.send(200, json.dumps({"error": "Repository falsch"}), "application/json")
            S["files"][m.group(1).decode()] = len(b); return self.send(200, json.dumps({"file": m.group(1).decode()}), "application/json")
        if u.path == "/moodle/repository/draftfiles_ajax.php":
            d = urllib.parse.parse_qs(b.decode())
            if d.get("action", [""])[0] == "delete": S["files"].pop(d["filename"][0], None); return self.send(200, "{}", "application/json")
            return self.send(200, json.dumps({"list": [{"filename": f} for f in S["files"]]}), "application/json")
        self.send(404, "nf")


socketserver.ThreadingTCPServer.allow_reuse_address = True
socketserver.ThreadingTCPServer(("127.0.0.1", 8765), H).serve_forever()
