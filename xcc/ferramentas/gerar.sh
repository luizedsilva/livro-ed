#!/bin/sh
# Gera xcc/cc.wasm e xcc/xcc-fs.json a partir do código-fonte do xcc.
# Precisa de git, gcc, make e python3 (não precisa do llvm-ar: mkar.py cria
# os arquivos .a com o índice de símbolos que o ligador do xcc exige).
#
# Uso (na pasta do livro):  sh xcc/ferramentas/gerar.sh
set -e
COMMIT=c4e545a4161fe0d314f7192f0c79f2f491ed47d4   # tyfkda/xcc, 17/12/2026
DESTINO=$(cd "$(dirname "$0")/.." && pwd)
FERR="$DESTINO/ferramentas"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

git clone -q https://github.com/tyfkda/xcc.git "$TMP/xcc"
cd "$TMP/xcc"
git checkout -q "$COMMIT"
# correção: scanf("%s") no fim da entrada (devolvia 1 sem terminar a cadeia)
git apply "$FERR/scanf-eof.patch"
# correção: printf("%5d", -1) escrevia "-   1" em vez de "   -1", e "%5c"
# ignorava a largura
git apply "$FERR/printf-largura.patch"
# correção: puts("") não escrevia a quebra de linha (fputs("") devolvia EOF)
git apply "$FERR/puts-vazio.patch"
# correção: scanf não conhecia o %c, e devolvia 0 em vez de EOF no fim da entrada
git apply "$FERR/scanf-c.patch"

# 1. compilador nativo que gera WebAssembly (wcc); a etapa das bibliotecas
#    falha sem o llvm-ar, e é refeita abaixo
make -j"$(nproc)" wcc >/dev/null 2>&1 || true
test -x wcc
make -C libsrc CC=../wcc AR=true wcc-libs >/dev/null
# 2. bibliotecas com índice de símbolos
python3 "$FERR/mkar.py" lib/wcrt0.a libsrc/obj/wcc/__main_void.o libsrc/obj/wcc/_start0.o libsrc/obj/wcc/_start.o
python3 "$FERR/mkar.py" lib/wlibc.a $(ls libsrc/obj/wcc/*.o | grep -v -e /__main_void.o -e /_start0.o -e /_start.o)
# 3. o próprio compilador em WebAssembly
make HOST_TARGET=wcc HOST_WCC=./wcc CC=./wcc WCC_TARGET= wcc-self-hosting >/dev/null
cp cc.wasm "$DESTINO/cc.wasm"
cp LICENSE "$DESTINO/LICENSE-xcc"
python3 "$FERR/empacota.py" . "$DESTINO/xcc-fs.json"
python3 "$FERR/dados.py" "$DESTINO"
echo "xcc $COMMIT: cc.wasm e xcc-fs.json gerados em $DESTINO"
