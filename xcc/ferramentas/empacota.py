#!/usr/bin/env python3
"""Gera xcc-fs.json: os arquivos que o compilador xcc precisa no navegador.

Uso: empacota.py <pasta do xcc compilado> <saida.json>
Cabeçalhos (texto) vão para /usr/include; wcrt0.a e wlibc.a (binários, em
base64) vão para /usr/lib.
"""
import base64, json, pathlib, sys

xcc, saida = pathlib.Path(sys.argv[1]), sys.argv[2]
fs = {}
for h in sorted((xcc / "include").rglob("*.h")):
    fs["/usr/include/" + h.relative_to(xcc / "include").as_posix()] = h.read_text()
for a in ("wcrt0.a", "wlibc.a"):
    fs["/usr/lib/" + a] = {"base64": base64.b64encode((xcc / "lib" / a).read_bytes()).decode()}
pathlib.Path(saida).write_text(json.dumps(fs, separators=(",", ":")))
print(f"{saida}: {len(fs)} arquivos")
