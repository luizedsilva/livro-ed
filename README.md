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

## Publicação

O workflow `.github/workflows/publish.yml` renderiza o HTML e publica no GitHub Pages. Enquanto o repositório for privado, a publicação automática está desligada: o workflow só roda manualmente (Actions → Publish Quarto Book → Run workflow), e falha enquanto o Pages não estiver ativado. Para publicar a cada push na `main`, torne o repositório público, ative o Pages (Settings → Pages → Source: GitHub Actions) e descomente o gatilho `push` no workflow.
