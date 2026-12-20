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
--              "contorno" (visualizador de contornos .ptos; sem atributos)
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
-- HTML: o div vira o simulador, com o identificador sim-N (N conta os simuladores
-- do capítulo, a partir de 1), para que o PDF possa apontar para ele.
-- PDF: no lugar do simulador fica uma caixa com o texto dele, um QR code e o
-- link para o simulador no livro online (<site-url>chapters/<capitulo>.html#sim-N);
-- o QR code é desenhado pelo pacote qrcode do LaTeX (\simulacaoonline, em
-- include-in-header.tex). EPUB e outros formatos: o texto e o link, sem QR code.
-- =========================================================

local carregados = {}
local SITE_PADRAO = "https://luizedsilva.github.io/livro-ed/"
local site = SITE_PADRAO
local arquivo = nil   -- capitulo atual, por exemplo "chapters/11-arvore-avl.qmd"
local contador = 0    -- simuladores ja vistos no capitulo atual

-- No PDF (e no EPUB), o Quarto junta todos os capitulos num so documento e marca
-- o inicio de cada um com <!-- quarto-file-metadata: base64(JSON) -->, que traz o
-- arquivo (bookItemFile). O contador de simuladores recomeca em cada marca.
local function marca_capitulo(el)
  local b64 = el.text:match("quarto%-file%-metadata:%s*([%w+/=]+)")
  if not b64 then return nil end
  local ok, info = pcall(function() return pandoc.json.decode(quarto.base64.decode(b64)) end)
  if ok and type(info) == "table" and info.bookItemFile then
    arquivo = info.bookItemFile
    contador = 0
  end
  return nil
end

local function meta(m)
  local w = m.website
  if w and w["site-url"] then
    site = pandoc.utils.stringify(w["site-url"])
    if not site:match("/$") then site = site .. "/" end
  end
end

-- endereco do simulador no livro online
local function url_simulador(id)
  local arq = arquivo
  if not arq and quarto.doc.input_file then
    arq = quarto.doc.input_file:match("(chapters/[^/]+%.qmd)$") or pandoc.path.filename(quarto.doc.input_file)
  end
  arq = (arq or "index.qmd"):gsub("%.qmd$", ".html")
  return site .. arq .. "#" .. id
end

-- no LaTeX, # e % precisam de escape dentro de argumentos
local function latex_url(u)
  return (u:gsub("([#%%])", "\\%1"))
end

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
  if (tipo == "pilha" or tipo == "fila" or tipo == "lista" or tipo == "sbb" or tipo == "avl" or tipo == "rn" or tipo == "splay" or tipo == "digital" or tipo == "arvoreb" or tipo == "hash" or tipo == "ordenacao" or tipo == "recursao" or tipo == "arvore" or tipo == "colorir" or tipo == "matriz" or tipo == "complexidade" or tipo == "contorno") and not carregados["sim-base"] then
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
  contador = contador + 1
  local id = (el.identifier ~= nil and el.identifier ~= "") and el.identifier or ("sim-" .. contador)

  if not quarto.doc.is_format("html:js") then
    local url = url_simulador(id)
    local tipo = el.attributes["tipo"] or "abb"
    if quarto.doc.is_format("latex") then
      local blocos = { pandoc.RawBlock("latex", "\\begin{simulacaoonline}{" .. latex_url(url) .. "}") }
      for _, b in ipairs(el.content) do table.insert(blocos, b) end
      table.insert(blocos, pandoc.RawBlock("latex", "\\end{simulacaoonline}"))
      return blocos
    end
    local blocos = {}
    for _, b in ipairs(el.content) do table.insert(blocos, b) end
    table.insert(blocos, pandoc.Para({ pandoc.Emph({ pandoc.Str("Simulação online:") }), pandoc.Space(),
      pandoc.Link({ pandoc.Str(url) }, url) }))
    return pandoc.Div(blocos, pandoc.Attr("", { "simulacao-online" }))
  end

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
  return pandoc.Div(blocos, pandoc.Attr(id, { "simulador-ed" }))
end

return {
  { Meta = meta },
  { traverse = "topdown", RawBlock = marca_capitulo, Div = div }
}
