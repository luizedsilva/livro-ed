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
| **Estrutura de Dados II** | | |
| IV. Análise de algoritmos e ordenação | 8. Complexidade de algoritmos | `complexidade.tex` |
| | 9. Ordenação e pesquisa | `classificacao.tex` |
| V. Árvores balanceadas | 10. Árvores SBB | `arvoreSBB.tex` |
| | 11. Árvores AVL | `arvoreAVL.tex` |
| | 12. Árvores rubro-negras | `rubronegra.tex` |
| | 13. Árvores *splay* | `arvoreSplay.tex` |
| VI. Pesquisa digital, em disco e por espalhamento | 14. Árvores digitais | `arvoredigital.tex` |
| | 15. Árvores B | `arvoreB.tex` |
| | 16. Espalhamento (*hashing*) | `espalhamento.tex` |
| Apêndice | Sobre o autor | — |

As figuras (`chapters/images/*.png`) foram convertidas dos `.eps` das pastas `Figuras/` das notas de aula, a 200 dpi. Os originais editáveis estão nos `.odg` dessas pastas.

Trechos que precisam de conferência do autor estão marcados nos capítulos com comentários `<!-- Revisar: ... -->`:

```bash
grep -n "Revisar" chapters/*.qmd
```

## Publicação

O workflow `.github/workflows/publish.yml` renderiza o HTML e publica no GitHub Pages a cada push na branch `main`.
