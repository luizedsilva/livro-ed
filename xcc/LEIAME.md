# Programas em C executáveis no livro

Na versão HTML, um bloco marcado assim:

````markdown
```{.c .executavel entrada="13"}
#include <stdio.h>
int main(void) { ... }
```
````

vira um editor com **Executar / Parar / Restaurar**, uma caixa com a entrada do
programa (stdin) e um terminal. O código é compilado e executado no navegador do
leitor, sem servidor. No PDF e no EPUB o bloco é impresso como código comum.
Atributos: `entrada` (use `\n` para quebrar linhas) e `altura` (CSS).

## Arquivos

| arquivo | papel |
|---|---|
| `../c-executavel.lua` | filtro do Quarto que gera o editor (registrado em `_quarto.yml`) |
| `xcc-editor.js`, `xcc-editor.css` | o editor (CodeMirror 5, carregado do jsDelivr) |
| `xcc-worker.js` | compila e executa num *worker*: um laço infinito não trava a página |
| `xcc-runtime.js` | WASI mínimo com sistema de arquivos em memória |
| `cc.wasm` (≈350 KB) | o compilador [xcc](https://github.com/tyfkda/xcc) (MIT, `LICENSE-xcc`) |
| `xcc-fs.json` (≈150 KB) | cabeçalhos e a libc do xcc |
| `xcc-dados.js` (≈600 KB) | `cc.wasm` e `xcc-fs.json` num script, para páginas abertas do disco |
| `ferramentas/` | geração de `cc.wasm` e `xcc-fs.json` |

`cc.wasm` e `xcc-fs.json` só são baixados quando o leitor clica em Executar.

## Limitações

- A entrada é dada antes de executar (não há leitura interativa linha a linha).
- O xcc implementa C99/C11 com a biblioteca padrão básica (stdio, stdlib,
  string, ctype, math); não há threads nem `<time.h>` completo.
- Por HTTP (site publicado ou `quarto preview`), o *worker* é `xcc-worker.js` e
  o compilador é baixado de `cc.wasm` e `xcc-fs.json`. Aberta direto do disco
  (`file://`), a página não pode usar `fetch` nem criar *workers* a partir de
  arquivos: o editor carrega `xcc-dados.js` (os mesmos dados num script, ≈600 KB)
  e monta o *worker* a partir de um blob.

## Atualizar o compilador

```sh
sh xcc/ferramentas/gerar.sh
```

Precisa de git, gcc, make e python3. O commit do xcc está fixado no script.

O script aplica quatro correções à biblioteca do xcc (os arquivos `.patch` em
`ferramentas/`), achadas comparando a saída dos programas do livro com a do gcc:

- `scanf-eof.patch`: `scanf("%s")` no fim da entrada devolvia 1 sem terminar a
  cadeia, e o programa entrava em laço;
- `printf-largura.patch`: `printf("%5d", -1)` escrevia `-   1` em vez de `   -1`,
  e `%5c` ignorava a largura;
- `puts-vazio.patch`: `puts("")` não escrevia a quebra de linha;
- `scanf-c.patch`: `scanf("%c")` não era reconhecido (devolvia 0, sem ler), e no fim
  da entrada o `scanf` devolvia 0 em vez de `EOF`.

Os programas são compilados com uma pilha de 1 MB (`--stack-size`, em
`xcc-runtime.js`): a pilha padrão do xcc, de 8 KB, não comporta vetores locais
grandes, como os do programa de Huffman.
