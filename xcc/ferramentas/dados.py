#!/usr/bin/env python3
"""Gera xcc-dados.js: cc.wasm (base64) e xcc-fs.json num script comum.

Páginas abertas direto do disco (file://) não conseguem usar fetch nem criar
workers a partir de arquivos; um <script> funciona. Uso: dados.py <pasta xcc>
"""
import base64, json, pathlib, sys

d = pathlib.Path(sys.argv[1])
cc = base64.b64encode((d / "cc.wasm").read_bytes()).decode()
fs = json.loads((d / "xcc-fs.json").read_text())
(d / "xcc-dados.js").write_text(
    "// Gerado por ferramentas/dados.py: compilador xcc e sua biblioteca.\n"
    "self.XCC_DADOS = " + json.dumps({"cc": cc, "fs": fs}, separators=(",", ":")) + ";\n")
print(f"{d / 'xcc-dados.js'}: {(d / 'xcc-dados.js').stat().st_size // 1024} KB")
