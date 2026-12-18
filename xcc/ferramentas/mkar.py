#!/usr/bin/env python3
"""Cria um arquivo .a com índice de símbolos (formato System V, membro "/")
para objetos WebAssembly do xcc, no lugar do llvm-ar.

Uso: mkar.py saida.a obj1.o obj2.o ...
"""
import sys


def leb(b, i):
    r = s = 0
    while True:
        x = b[i]; i += 1
        r |= (x & 0x7f) << s; s += 7
        if not x & 0x80:
            return r, i


def simbolos_definidos(dados):
    assert dados[:4] == b"\0asm", "não é wasm"
    i = 8
    nomes = []
    while i < len(dados):
        sid = dados[i]; i += 1
        tam, i = leb(dados, i)
        fim = i + tam
        if sid == 0:
            n, j = leb(dados, i)
            nome = dados[j:j + n].decode(); j += n
            if nome == "linking":
                _, j = leb(dados, j)              # versão
                while j < fim:
                    tipo = dados[j]; j += 1
                    tsub, j = leb(dados, j)
                    fsub = j + tsub
                    if tipo == 8:                 # WASM_SYMBOL_TABLE
                        cont, j = leb(dados, j)
                        for _ in range(cont):
                            kind = dados[j]; j += 1
                            flags, j = leb(dados, j)
                            indef = flags & 0x10
                            local = flags & 0x02
                            nome_s = None
                            if kind in (0, 2, 4, 5):      # função, global, evento, tabela
                                _, j = leb(dados, j)
                                if not indef or flags & 0x40:
                                    n, j = leb(dados, j)
                                    nome_s = dados[j:j + n].decode(); j += n
                            elif kind == 1:               # dado
                                n, j = leb(dados, j)
                                nome_s = dados[j:j + n].decode(); j += n
                                if not indef:
                                    for _ in range(3):
                                        _, j = leb(dados, j)
                            elif kind == 3:               # seção
                                _, j = leb(dados, j)
                            if nome_s and not indef and not local:
                                nomes.append(nome_s)
                    j = fsub
        i = fim
    return nomes


def cabecalho(nome, tam):
    h = f"{nome:<16}{0:<12}{0:<6}{0:<6}{'644':<8}{tam:<10}`\n".encode()
    assert len(h) == 60
    return h


def main():
    saida, objs = sys.argv[1], sys.argv[2:]
    membros = [(o.rsplit("/", 1)[-1][:15] + "/", open(o, "rb").read()) for o in objs]
    simbs = [simbolos_definidos(d) for _, d in membros]
    tabela_nomes = b"".join(s.encode() + b"\0" for ss in simbs for s in ss)
    total = sum(len(ss) for ss in simbs)
    tam_indice = 4 + 4 * total + len(tabela_nomes)
    pos = 8 + 60 + tam_indice + (tam_indice & 1)
    offsets = []
    for (nome, d), ss in zip(membros, simbs):
        offsets += [pos] * len(ss)
        pos += 60 + len(d) + (len(d) & 1)
    indice = total.to_bytes(4, "big") + b"".join(o.to_bytes(4, "big") for o in offsets) + tabela_nomes
    with open(saida, "wb") as f:
        f.write(b"!<arch>\n")
        f.write(cabecalho("/", len(indice)) + indice + (b"\n" if len(indice) & 1 else b""))
        for nome, d in membros:
            f.write(cabecalho(nome, len(d)) + d + (b"\n" if len(d) & 1 else b""))
    print(f"{saida}: {len(membros)} objetos, {total} símbolos")


main()
