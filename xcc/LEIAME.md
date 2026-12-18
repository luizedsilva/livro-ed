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
| `ferramentas/` | geração de `cc.wasm` e `xcc-fs.json` |

`cc.wasm` e `xcc-fs.json` só são baixados quando o leitor clica em Executar.

## Limitações

- A entrada é dada antes de executar (não há leitura interativa linha a linha).
- O xcc implementa C99/C11 com a biblioteca padrão básica (stdio, stdlib,
  string, ctype, math); não há threads nem `<time.h>` completo.
- A página precisa ser aberta por HTTP (o *worker* não funciona em `file://`):
  `quarto preview` ou o site publicado.

## Atualizar o compilador

```sh
sh xcc/ferramentas/gerar.sh
```

Precisa de git, gcc, make e python3. O commit do xcc está fixado no script.
