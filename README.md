# Estruturas de Dados — livro (Quarto)

Livro em Quarto Book a partir das notas de aula em LaTeX das disciplinas de Estrutura de Dados I e II (UNIFAL-MG):

- `../EstruturaDadosI/Material/Latex/estrutura.tex` (Notas de Aula de Estrutura de Dados I)
- `../EstruturaDadosII/Material/Latex/estrutura2.tex` (Notas de Aula de Estrutura de Dados II)

Mesma organização dos livros `livro-alg` (Algoritmos) e `livro-pl` (Programação Lógica com Prolog).

## Comandos

```bash
quarto preview          # pré-visualização com recarga automática
quarto render --to html # gera o site em _book/
quarto render --to pdf  # gera o PDF (17 × 24 cm)
quarto render --to epub # gera o e-book
cd capa-livro-ed && python3 gerar.py   # gera a capa (precisa do google-chrome e do ImageMagick)
```

A largura da lombada está em `capa-livro-ed/gerar.py` (`LOMBADA`) e em `capa-livro-ed/capa-modelo.html` (`--lombada`): recalcule-a com o número de páginas do PDF e confirme com a gráfica.

## Estrutura

| Parte | Capítulo | Base nas notas de aula |
|---|---|---|
| — | Prefácio (`index.qmd`) e Dedicatória (`chapters/dedicatoria.qmd`) | — |
| **Estrutura de Dados I** | | |
| I. Fundamentos | 1. Abstração e tipos de dados | `introducao.tex`, `tipodados.tex` |
| | 2. Matrizes | `matrizes.tex` |
| II. Estruturas lineares | 3. Pilhas | `pilha.tex` |
| | 4. Filas | `fila.tex` |
| | 5. Recursão | `recursao.tex` |
| | 6. Listas | `lista.tex` |
| III. Árvores | 7. Árvores | `arvore.tex` |
| | 8. Árvore binária de busca (`chapters/7b-arvore-busca.qmd`) | `arvore.tex`, ampliado |
| **Estrutura de Dados II** | | |
| IV. Análise de algoritmos e ordenação | 9. Complexidade de algoritmos | `complexidade.tex` |
| | 10. Ordenação e pesquisa | `classificacao.tex` |
| V. Árvores balanceadas | 11. Árvores SBB | `arvoreSBB.tex` |
| | 12. Árvores AVL | `arvoreAVL.tex` |
| | 13. Árvores rubro-negras | `rubronegra.tex` |
| | 14. Árvores *splay* | `arvoreSplay.tex` |
| VI. Pesquisa digital, em disco e por espalhamento | 15. Árvores digitais | `arvoredigital.tex` |
| | 16. Árvores B | `arvoreB.tex` |
| | 17. Espalhamento (*hashing*) | `espalhamento.tex` |
| Apêndice | Sobre o autor | — |

As figuras (`chapters/images/*.png`) foram convertidas dos `.eps` das pastas `Figuras/` das notas de aula, a 200 dpi. Os originais editáveis estão nos `.odg` dessas pastas.

Trechos que precisam de conferência do autor estão marcados nos capítulos com comentários `<!-- Revisar: ... -->`:

```bash
grep -n "Revisar" chapters/*.qmd
```

## Programas executáveis e simuladores

Na versão HTML:

- blocos ```` ```{.c .executavel entrada="..."} ```` viram um editor em que o leitor compila e executa o programa em C no navegador (compilador xcc em WebAssembly; filtro `c-executavel.lua`, detalhes em `xcc/LEIAME.md`). Com `inclui="id"`, o código de outro bloco (marcado com `{.c #id}`) entra no lugar do comentário "incluir aqui" do programa (ou antes dele, se não houver o comentário), sem aparecer no editor;
- divs `::: {.simulador tipo="abb" valores="..." roteiro="..."}` viram simuladores animados (filtro `simuladores.lua`, código em `simuladores/`). Há dezessete: `pilha` (vetor e topo; também anima a conversão para binário e a avaliação posfixa), `fila` (fila circular), `lista` (lista ordenada encadeada, com `modo="ponteiros"` ou `modo="vetor"`) `abb` (árvore binária de busca: inserir, buscar, remover e caminhamentos) `sbb` (inserção na árvore SBB, com as transformações) `avl` (inserção na árvore AVL, com fatores de balanceamento e rotações) `rn` (árvore rubro-negra: inserção e remoção, com os casos da reestruturação) `splay` (árvore *splay top-down*, com as partes L, meio e R) `digital` (árvore digital de palavras, *trie* binária e PATRICIA) `arvoreb` (árvore B, com divisão, redistribuição e fusão de páginas) `hash` (tabelas de espalhamento, com encadeamento externo ou endereço aberto) e `ordenacao` (os métodos de ordenação interna: bolha, seleção, inserção, *shellsort*, *quicksort* de Wirth e de Cormen, *heapsort* e ordenação parcial) `recursao` (a pilha de execução no fatorial e nas Torres de Hanói) `arvore` (caminhamentos e construção de árvores binárias, e a árvore de Huffman) `colorir` (o preenchimento de regiões com fila) `matriz` (a representação linear de matrizes, inclusive das matrizes especiais) e `complexidade` (contagem de operações, notações O, Ω e Θ e crescimento das ordens).

No PDF e no EPUB os programas são impressos como código comum e os simuladores não aparecem. Os programas em C rodam tanto no site quanto abrindo o HTML de `_book/` direto do disco.

## Slides das aulas

A pasta `slides/` tem os slides das 17 aulas, uma por capítulo (`aula01-tipos-dados.qmd` …
`aula17-espalhamento.qmd`; a Aula 8 corresponde a `chapters/7b-arvore-busca.qmd`), feitos a
partir do livro, como nos livros `livro-alg`, `livro-pl` e `livro-pdi`. É um projeto Quarto
separado, no formato [reveal.js](https://quarto.org/docs/presentations/revealjs/) (HTML), com
os mesmos programas em C executáveis e os mesmos simuladores do livro.

| Arquivo | Conteúdo |
| --- | --- |
| `slides/_quarto.yml` | Configuração: tamanho do slide (1280×720), tema, rodapé e os filtros `../c-executavel.lua` e `../simuladores.lua`. |
| `slides/index.qmd` | Página inicial, com a lista das aulas (ED I e ED II) e os links para os capítulos. |
| `slides/slides.scss` | Tema: cores da capa, títulos, editor de C (código à esquerda, entrada e terminal à direita) e simuladores. |
| `slides/xcc-reveal.html` | Redesenha os editores ao trocar de slide e corrige a posição do cursor quando o slide é ampliado ou reduzido. |
| `slides/copia-recursos.py` | Depois da renderização, copia `xcc/` e `simuladores/` para `slides/_site` (o Quarto não segue os links dessas pastas). |
| `slides/images`, `slides/xcc`, `slides/simuladores` | Links para as pastas do livro: os slides usam as mesmas figuras, compilador e simuladores. |

Para gerar, rode os comandos **na pasta do livro** (`livro-ed`), não dentro de `slides/`:

```bash
quarto render slides                          # todas as aulas em slides/_site/
quarto render slides/aula08-arvore-busca.qmd  # só uma aula
quarto preview slides                         # com atualização automática
```

Para abrir sem o preview, use `xdg-open slides/_site/index.html`; os programas em C também
rodam assim, direto do disco. Na apresentação, `F` põe em tela cheia, `S` abre as notas do apresentador e `M` abre o menu.

Para uma aula nova, copie uma das existentes: cada uma começa com os objetivos e termina com
*Exercícios* e *Experimente aqui*. Os slides de seção usam `# Título {background-color="#16343a"}`.
Um programa executável longo vai dentro de `::: {.alto}` (editor mais alto), e um curto, de
`::: {.baixo}`. Um bloco `{.c #id}` usado só pelo atributo `inclui` vai dentro de
`::: {.oculto}`, no mesmo arquivo da aula.

No GitHub, o workflow gera os slides depois do livro e os copia para `_book/slides`; por isso
eles ficam em `…/livro-ed/slides/`.

## Publicação

O workflow `.github/workflows/publish.yml` renderiza o HTML e publica no GitHub Pages. Enquanto o repositório for privado, a publicação automática está desligada: o workflow só roda manualmente (Actions → Publish Quarto Book → Run workflow), e falha enquanto o Pages não estiver ativado. Para publicar a cada push na `main`, torne o repositório público, ative o Pages (Settings → Pages → Source: GitHub Actions) e descomente o gatilho `push` no workflow.
