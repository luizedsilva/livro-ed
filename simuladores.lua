-- =========================================================
-- Filtro: simuladores.lua
-- Simuladores animados das estruturas de dados (pasta simuladores/).
--
-- Uso no .qmd:
--
--   ::: {.simulador tipo="abb" valores="4 2 7" roteiro="inserir 1 3; buscar 3"}
--   Texto curto que aparece acima do simulador (opcional).
--   :::
--
-- Atributos:
--   tipo       "abb" (árvore binária de busca), "pilha", "fila" (fila circular),
--              "lista" (lista ordenada encadeada),
--              "sbb" (inserção na árvore SBB), "avl" (inserção na árvore AVL)
--              "rn" (árvore rubro-negra: inserção e remoção) "splay" (top-down)
--              "digital" (modo palavras, trie ou patricia) "arvoreb" (árvore B)
--              "hash" (espalhamento: modo externo ou aberto)
--              "ordenacao" (métodos de ordenação interna)
--              "recursao" (modo fatorial ou hanoi; valores = n)
--              "arvore" (modo caminhamento, construcao ou huffman)
--              "colorir" (preenchimento de regiões com fila; valores = i j cor)
--              ou "matriz" (representação linear: modo linear, diagonal, triangular,
--              simetrica, antissimetrica, tridiagonal ou esparsa)
--              "complexidade" (modo busca, max, inverte, ordem ou crescimento)
--   modo       lista: "ponteiros" (padrão, malloc/free) ou "vetor" (com/dispo)
--   preparo    lista: operações feitas sem animação, antes do roteiro
--   inicial    splay: "abb" monta os valores como numa árvore binária de busca comum
--   bits       digital (trie, patricia): bits das chaves (padrão 6)
--   codigo     digital (trie, patricia): "livro" (tabela do livro) ou "ascii"
--   ordem      arvoreb: ordem m da árvore B (padrão 2)
--   funcao     hash (aberto): "hashcode" (padrão), "soma" ou "pesos"
--   metodo     arvore (caminhamento): pre, em ou pos
--              ordenacao: bolha, selecao, insercao, shell, quick, cormen, heap, parcial
--   incrementos ordenacao (shell): incrementos, por exemplo "3 2 1"
--   k          ordenacao (parcial): quantos elementos ordenar
--   tamanho    pilha e fila: tamanho do vetor (MAX ou TAMFILA);
--              matriz: "linhas colunas" (linear) ou N
--   base       matriz (linear): índices a partir de 0 (C) ou 1 (Pascal)
--   valores    estrutura inicial, montada sem animação
--   roteiro    operações animadas, separadas por ";"
--              abb:   inserir, buscar, remover, preordem, emordem, posordem, limpar
--              pilha: empilhar, desempilhar, topo, iniciar, binario n, posfixa expr
--              fila:  inserir, retirar, iniciar
--              lista: inserir, retirar, iniciar (valores são nomes)
--              sbb, avl: inserir, buscar, limpar
--              rn, splay: inserir, remover, buscar, limpar
--              digital: inserir, buscar, listar (palavras), limpar
--              arvoreb: inserir, remover, buscar, limpar, ordem
--              hash: inserir, remover, buscar, limpar
--              ordenacao: sem roteiro; ordena o vetor de valores pelo método
--   controles  "roteiro" (padrão: só os botões de reprodução) ou "completo"
--              (o leitor também digita valores e escolhe as operações)
--
-- HTML: o div vira o simulador. Formatos impressos: o div some (o texto do
-- capítulo deve fazer sentido sem ele; use as figuras estáticas).
-- =========================================================

local carregados = {}

local function escape_html(s)
  return (s:gsub("&", "&amp;"):gsub("<", "&lt;"):gsub(">", "&gt;"):gsub('"', "&quot;"))
end

local function raiz()
  local offset = quarto.project and quarto.project.offset
  if offset == nil or offset == "" then return "" end
  return offset:gsub("/$", "") .. "/"
end

local function carrega(tipo)
  local dir = raiz() .. "simuladores/"
  if not carregados["css"] then
    carregados["css"] = true
    quarto.doc.include_text("in-header",
      '<link rel="stylesheet" href="' .. dir .. 'simuladores.css">')
  end
  if (tipo == "pilha" or tipo == "fila" or tipo == "lista" or tipo == "sbb" or tipo == "avl" or tipo == "rn" or tipo == "splay" or tipo == "digital" or tipo == "arvoreb" or tipo == "hash" or tipo == "ordenacao" or tipo == "recursao" or tipo == "arvore" or tipo == "colorir" or tipo == "matriz" or tipo == "complexidade") and not carregados["sim-base"] then
    carregados["sim-base"] = true
    quarto.doc.include_text("in-header",
      '<script src="' .. dir .. 'sim-base.js" defer></script>')
  end
  if not carregados[tipo] then
    carregados[tipo] = true
    quarto.doc.include_text("in-header",
      '<script src="' .. dir .. tipo .. '.js" defer></script>')
  end
end

local function div(el)
  if not el.classes:includes("simulador") then return nil end
  if not quarto.doc.is_format("html:js") then return {} end

  local tipo = el.attributes["tipo"] or "abb"
  carrega(tipo)
  local attrs = ""
  for _, a in ipairs({ "valores", "roteiro", "controles", "tamanho", "modo", "preparo", "inicial", "bits", "codigo", "ordem", "funcao", "metodo", "incrementos", "k", "base" }) do
    if el.attributes[a] then
      attrs = attrs .. " data-" .. a .. '="' .. escape_html(el.attributes[a]) .. '"'
    end
  end
  local blocos = {}
  if #el.content > 0 then
    table.insert(blocos, pandoc.Div(el.content, pandoc.Attr("", { "simulador-legenda" })))
  end
  table.insert(blocos, pandoc.RawBlock("html",
    '<div class="sim-' .. escape_html(tipo) .. '"' .. attrs .. '></div>'))
  return pandoc.Div(blocos, pandoc.Attr(el.identifier or "", { "simulador-ed" }))
end

return {
  { Div = div }
}
