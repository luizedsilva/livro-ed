#!/usr/bin/env python3
"""Gera a capa: capa.html (fontes embutidas), PDF de impressão e PNGs.

Uso:  python3 gerar.py                 # capa para gráfica (160 x 230 mm)
      python3 gerar.py kdp [páginas]   # capa para o Amazon KDP (6,69" x 9,61")
      python3 gerar.py kdp largura=14.213
                                       # capa com a largura total (pol) que o
                                       # KDP informa no pré-visualizador

Mesma estrutura das capas dos livros Algoritmos (capa-livro-alg/gerar.py) e
Programação Lógica com Prolog: verso, lombada e frente lado a lado; a frente
tem um painel escuro com uma ilustração, aqui uma árvore binária de busca e
uma lista encadeada.

Na versão KDP o número de páginas é lido de ../_kdp/impresso/*.pdf
se não for informado. A lombada é calculada para papel branco com miolo
preto e branco; se o KDP pedir outra largura, informe largura=...
"""
import base64, pathlib, subprocess, html, sys, tempfile, re

AQUI = pathlib.Path(__file__).resolve().parent
OUT = AQUI / "exportacao"
OUT.mkdir(exist_ok=True)

LOMBADA = 14        # mm, para a gráfica: estimativa, recalcule com o nº de páginas do PDF e confirme com ela

# ---------------- Fontes embutidas ----------------
FONTES = [
    ("EB Garamond", "normal", "/usr/share/fonts/woff/ebgaramond/EBGaramond12-Regular.woff", "woff"),
    ("EB Garamond", "italic", "/usr/share/fonts/woff/ebgaramond/EBGaramond12-Italic.woff", "woff"),
    ("EB Garamond SC", "normal", "/usr/share/fonts/woff/ebgaramond/EBGaramondSC12-Regular.woff", "woff"),
    ("DejaVu Sans Mono", "normal", "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", "truetype"),
]
css = []
for fam, estilo, arq, fmt in FONTES:
    b64 = base64.b64encode(pathlib.Path(arq).read_bytes()).decode()
    mime = "font/woff" if fmt == "woff" else "font/ttf"
    css.append(f'@font-face{{font-family:"{fam}";font-style:{estilo};font-weight:400;'
               f'src:url(data:{mime};base64,{b64}) format("{fmt}");}}')

# ---------------- Ilustração: árvore binária de busca e lista encadeada ----------------
FS = 3.6            # tamanho da fonte mono (mm)
VERDE, VERDE2 = "#16343a", "#21474e"
CREME, OURO, CINZA, BORDA = "#f3eee3", "#c49a4c", "#9fb5b3", "#5d8580"
R = 5.2             # raio dos nós

svg = [f'<defs><marker id="seta" viewBox="0 0 6 6" refX="5.4" refY="3" markerWidth="5" '
       f'markerHeight="5" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="{CINZA}"/></marker></defs>']


def texto(x, y, t, cor=CREME, tam=FS):
    t = html.escape(t)
    return (f'<text x="{x:.2f}" y="{y + tam * 0.36:.2f}" text-anchor="middle" font-family="DejaVu Sans Mono" '
            f'font-size="{tam}" fill="{cor}">{t}</text>')


def linha(x0, y0, x1, y1, seta=False):
    m = ' marker-end="url(#seta)"' if seta else ""
    return (f'<path d="M{x0:.2f},{y0:.2f} L{x1:.2f},{y1:.2f}" fill="none" stroke="{CINZA}" '
            f'stroke-width=".4"{m}/>')


# Árvore: (chave, x, y, pai, destaque). O destaque (contorno dourado) lembra os
# nós "vermelhos" de uma árvore rubro-negra.
NOS = [
    (50, 84, 32, None, False),
    (30, 54, 52, 50, True), (75, 114, 52, 50, False),
    (20, 38, 72, 30, False), (40, 70, 72, 30, False),
    (62, 100, 72, 75, True), (88, 128, 72, 75, True),
    (35, 62, 92, 40, True), (45, 78, 92, 40, True),
]
pos = {k: (x, y) for k, x, y, _, _ in NOS}
for k, x, y, pai, _ in NOS:
    if pai is not None:
        px, py = pos[pai]
        d = ((x - px) ** 2 + (y - py) ** 2) ** .5
        ux, uy = (x - px) / d, (y - py) / d
        svg.append(linha(px + ux * R, py + uy * R, x - ux * R, y - uy * R))
for k, x, y, _, dest in NOS:
    svg.append(f'<circle cx="{x}" cy="{y}" r="{R}" fill="{VERDE2}" '
               f'stroke="{OURO if dest else BORDA}" stroke-width="{.6 if dest else .4}"/>')
    svg.append(texto(x, y, str(k), OURO if dest else CREME))

# Lista encadeada na base: nós com campo de dado e campo de ponteiro.
YL, W, HL, PW, GAP = 118, 11, 7.5, 5, 7
x = 37
for i, v in enumerate([12, 27, 43, 58]):
    svg.append(f'<rect x="{x}" y="{YL - HL / 2}" width="{W}" height="{HL}" fill="{VERDE2}" '
               f'stroke="{BORDA}" stroke-width=".4"/>')
    svg.append(f'<rect x="{x + W}" y="{YL - HL / 2}" width="{PW}" height="{HL}" fill="{VERDE2}" '
               f'stroke="{BORDA}" stroke-width=".4"/>')
    svg.append(texto(x + W / 2, YL, str(v)))
    svg.append(f'<circle cx="{x + W + PW / 2}" cy="{YL}" r=".8" fill="{OURO}"/>')
    svg.append(linha(x + W + PW / 2, YL, x + W + PW + GAP, YL, True))
    x += W + PW + GAP
# fim da lista (NULL)
svg.append(texto(x + 3.5, YL, "∅", OURO, 5))

modelo = (AQUI / "capa-modelo.html").read_text()
pagina = (modelo.replace("/*FONTES*/", "\n".join(css))
                .replace("<!--ILUSTRACAO-->", "\n        ".join(svg)))

# ---------------- Capa para o Amazon KDP ----------------
if len(sys.argv) > 1 and sys.argv[1] == "kdp":
    largura_kdp = None
    args = sys.argv[2:]
    for a in list(args):
        if a.startswith("largura="):
            largura_kdp = float(a.split("=", 1)[1])
            args.remove(a)
    if args:
        paginas = int(args[0])
    else:
        miolo = sorted((AQUI.parent / "_kdp" / "impresso").glob("*.pdf"))
        if not miolo:
            sys.exit("Informe o número de páginas: python3 gerar.py kdp <páginas>")
        info = subprocess.run(["pdfinfo", str(miolo[0])], capture_output=True, text=True).stdout
        paginas = int(re.search(r"Pages:\s+(\d+)", info).group(1))
    POL = 25.4
    larg_mm, alt_mm = 6.69 * POL, 9.61 * POL     # tamanho do livro no KDP
    sangria_mm = 0.125 * POL
    lombada_mm = paginas * 0.002252 * POL        # papel branco, miolo preto e branco
    if largura_kdp:                              # largura total dada pelo KDP
        lombada_mm = (largura_kdp - 2 * 6.69 - 2 * 0.125) * POL
    # O desenho foi feito para 160 mm de largura: amplia tudo na mesma escala.
    k = larg_mm / 160
    total_w = 2 * larg_mm + lombada_mm + 2 * sangria_mm
    total_h = alt_mm + 2 * sangria_mm
    extra = f"""
:root {{ --altura: {alt_mm / k:.3f}mm; --lombada: {lombada_mm / k:.3f}mm; --sangria: {sangria_mm / k:.3f}mm; }}
@page {{ size: {total_w:.3f}mm {total_h:.3f}mm; margin: 0; }}
.capa {{ transform: scale({k:.6f}); transform-origin: 0 0; }}
/* o KDP imprime o código de barras do ISBN no canto inferior direito do verso */
.verso .isbn {{ display: none; }}
"""
    pagina_kdp = re.sub(r"@page \{ size: [^;]*;", "@page {", pagina).replace("</style>", extra + "</style>")
    with tempfile.TemporaryDirectory() as tmp:
        arq = pathlib.Path(tmp) / "capa-kdp.html"
        arq.write_text(pagina_kdp)
        pdf = OUT / "kdp-capa-completa.pdf"
        subprocess.run(["google-chrome", "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
                        f"--print-to-pdf={pdf}", arq.as_uri()], check=True, capture_output=True)
    # O Chrome arredonda o tamanho da página a 1/96"; o KDP confere a medida
    # exata, então a página é reescalada para o tamanho calculado.
    from pypdf import PdfReader, PdfWriter
    leitor = PdfReader(pdf)
    escritor = PdfWriter()
    for pg in leitor.pages:
        pg.scale_to(total_w / POL * 72, total_h / POL * 72)
        escritor.add_page(pg)
    with open(pdf, "wb") as f:
        escritor.write(f)
    print(f"{paginas} páginas, lombada {lombada_mm:.2f} mm; "
          f"capa {total_w / POL:.3f} x {total_h / POL:.3f} pol -> {pdf.name}")
    sys.exit()

(AQUI / "capa.html").write_text(pagina)

# ---------------- PDF de impressão (capa completa, com sangria) ----------------
pdf = OUT / "capa-completa-impressao.pdf"
subprocess.run(["google-chrome", "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
                f"--print-to-pdf={pdf}", (AQUI / "capa.html").as_uri()],
               check=True, capture_output=True)

# ---------------- PNGs ----------------
DPI = 300
mm = lambda v: round(v / 25.4 * DPI)
# capa completa 300 dpi
subprocess.run(["pdftoppm", "-png", "-r", str(DPI), "-singlefile", str(pdf),
                str(OUT / "capa-completa-300dpi")], check=True)
# frente sem sangria (para e-book e divulgação): começa depois do verso e da lombada
x0 = 3 + 160 + LOMBADA
subprocess.run(["pdftoppm", "-png", "-r", str(DPI), "-singlefile",
                "-x", str(mm(x0)), "-y", str(mm(3)), "-W", str(mm(160)), "-H", str(mm(230)),
                str(pdf), str(OUT / "frente-300dpi")], check=True)
subprocess.run(["magick", str(OUT / "frente-300dpi.png"), "-resize", "1600x2300!",
                "-quality", "92", str(OUT / "ebook-capa-1600x2300.jpg")], check=True)
print("ok")
