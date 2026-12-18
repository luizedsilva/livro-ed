# Ilustrações em Excalidraw

As ilustrações do livro foram desenhadas no [Excalidraw](https://excalidraw.com). A fonte
editável de cada figura está em `chapters/images/excalidraw/<nome>.excalidraw`, e o livro usa
`chapters/images/<nome>.png`, exportado dela (mesmo nome).

## Editar uma figura

1. Abra `chapters/images/excalidraw/<nome>.excalidraw` no Excalidraw (excalidraw.com →
   Abrir, ou arraste o arquivo para a página) e faça as alterações.
2. Salve o arquivo `.excalidraw` no mesmo lugar.
3. Gere o PNG de novo:

```sh
python3 ferramentas/excalidraw/exporta.py chapters/images chapters/images/excalidraw/<nome>.excalidraw
```

O script abre a página `export.html` num Chrome sem janela (`google-chrome --headless`), que
desenha a cena com a própria biblioteca do Excalidraw (baixada da CDN esm.sh/jsDelivr) e
grava o PNG em escala 2, com fundo branco e as fontes do Excalidraw (Excalifont). Aceita
vários arquivos de uma vez; `--svg DIR` grava também o SVG.

Também dá para exportar pelo próprio Excalidraw (Exportar imagem → PNG, escala 2×, com
fundo), salvando com o mesmo nome em `chapters/images/`.
