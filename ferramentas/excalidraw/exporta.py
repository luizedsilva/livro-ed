#!/usr/bin/env python3
"""Exporta arquivos .excalidraw para PNG (e SVG) com a propria biblioteca do Excalidraw,
num Chrome sem janela.  uso: exporta.py [--escala 3] [--svg DIR] [--porta N] SAIDA_PNG_DIR arq1.excalidraw ..."""
import sys, os, threading, subprocess, http.server, urllib.parse, argparse, tempfile, shutil, time
ap = argparse.ArgumentParser(); ap.add_argument("--escala", default="2"); ap.add_argument("--svg"); ap.add_argument("--porta", type=int, default=0)
ap.add_argument("saida"); ap.add_argument("arquivos", nargs="+"); a = ap.parse_args()
AQUI = os.path.dirname(os.path.abspath(__file__))
mapa = {os.path.splitext(os.path.basename(p))[0]: os.path.abspath(p) for p in a.arquivos}
fim = threading.Event(); erros = []
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *x): pass
    def do_GET(self):
        p = urllib.parse.unquote(urllib.parse.urlparse(self.path).path)
        if p == "/export.html": dados = open(os.path.join(AQUI, "export.html"), "rb").read(); tipo = "text/html"
        elif p.startswith("/in/"): dados = open(mapa[p[4:]], "rb").read(); tipo = "application/json"
        else: self.send_response(404); self.end_headers(); return
        self.send_response(200); self.send_header("Content-Type", tipo); self.end_headers(); self.wfile.write(dados)
    def do_POST(self):
        p = urllib.parse.unquote(self.path); corpo = self.rfile.read(int(self.headers["Content-Length"]))
        if p.startswith("/out/"):
            nome = p[5:]
            if nome.endswith(".png"): open(os.path.join(a.saida, nome), "wb").write(corpo)
            elif a.svg: open(os.path.join(a.svg, nome), "wb").write(corpo)
        elif p.startswith("/erro/"): erros.append((p[6:], corpo.decode()))
        elif p == "/fim": fim.set()
        elif p.startswith("/log/"): print("  ", p[5:], file=sys.stderr, flush=True)
        self.send_response(200); self.end_headers()
srv = http.server.ThreadingHTTPServer(("127.0.0.1", a.porta), H); porta = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
perfil = tempfile.mkdtemp()
url = f"http://127.0.0.1:{porta}/export.html?escala={a.escala}&files=" + ",".join(urllib.parse.quote(k) for k in mapa)
chrome = subprocess.Popen(["google-chrome", "--headless=new", "--disable-gpu", "--no-first-run", f"--user-data-dir={perfil}", url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
ok = fim.wait(timeout=float(os.environ.get("EXC_TEMPO", 120 + 15 * len(mapa))))
chrome.terminate(); chrome.wait(); srv.shutdown(); shutil.rmtree(perfil, ignore_errors=True)
for n, e in erros: print("ERRO", n, e[:500], file=sys.stderr)
if not ok: print("tempo esgotado", file=sys.stderr); sys.exit(2)
print(f"{len(mapa) - len(erros)} exportados, {len(erros)} erros"); sys.exit(1 if erros else 0)
