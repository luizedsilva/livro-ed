-- =========================================================
-- Filtro: c-executavel.lua
-- Programas em C que o leitor edita, compila e executa no navegador, com o
-- compilador xcc em WebAssembly (pasta xcc/; ver xcc/LEIAME.md).
--
-- Uso no .qmd:
--
--   ```{.c .executavel entrada="13"}
--   #include <stdio.h>
--   int main(void) { ... }
--   ```
--
-- Atributos (opcionais):
--   entrada  texto que o programa lê do teclado (stdin); o leitor pode
--            alterá-lo antes de executar. Use \n para separar linhas.
--   altura   altura do editor (CSS), por exemplo "20em"; sem ele o editor
--            cresce com o código.
--
-- HTML: o bloco vira um editor com Executar / Parar / Restaurar, a caixa de
--   entrada e o terminal. Tudo roda no navegador do leitor (sem servidor).
-- PDF/EPUB/DOCX: o código é impresso normalmente, com realce de sintaxe.
-- Um bloco {.c} sem .executavel continua sendo só código, em todos os formatos.
-- =========================================================

local CODEMIRROR = "https://cdn.jsdelivr.net/npm/codemirror@5.65.18/"
local header_added = false

local function escape_html(s)
  return (s:gsub("&", "&amp;"):gsub("<", "&lt;"):gsub(">", "&gt;"):gsub('"', "&quot;"))
end

-- caminho relativo da página atual até a raiz do site (por exemplo "..")
local function raiz()
  local offset = quarto.project and quarto.project.offset
  if offset == nil or offset == "" then return "" end
  return offset:gsub("/$", "") .. "/"
end

local function add_header()
  if header_added then return end
  header_added = true
  local xcc = raiz() .. "xcc/"
  quarto.doc.include_text("in-header", table.concat({
    '<link rel="stylesheet" href="' .. CODEMIRROR .. 'lib/codemirror.css">',
    '<link rel="stylesheet" href="' .. xcc .. 'xcc-editor.css">',
    '<script src="' .. CODEMIRROR .. 'lib/codemirror.js"></script>',
    '<script src="' .. CODEMIRROR .. 'mode/clike/clike.js"></script>',
    '<script src="' .. CODEMIRROR .. 'addon/edit/matchbrackets.js"></script>',
    '<script src="' .. xcc .. 'xcc-editor.js" defer></script>',
  }, "\n"))
end

local function code_block(el)
  if not (el.classes:includes("c") and el.classes:includes("executavel")) then
    return nil
  end

  if quarto.doc.is_format("html:js") then
    add_header()
    local entrada = (el.attributes["entrada"] or ""):gsub("\\n", "\n")
    local attrs = ""
    if entrada ~= "" then attrs = attrs .. ' data-entrada="' .. escape_html(entrada) .. '"' end
    if el.attributes["altura"] then
      attrs = attrs .. ' data-altura="' .. escape_html(el.attributes["altura"]) .. '"'
    end
    local id = ""
    if el.identifier and el.identifier ~= "" then id = ' id="' .. escape_html(el.identifier) .. '"' end
    -- O código vai como texto dentro do <pre>: sem JavaScript, continua legível.
    return pandoc.RawBlock("html",
      '<div class="xcc"' .. id .. attrs .. '><pre class="sourceCode c">'
      .. escape_html(el.text) .. '</pre></div>')
  end

  -- formatos impressos: só o código, com realce
  return pandoc.CodeBlock(el.text, pandoc.Attr(el.identifier or "", { "c" }, {}))
end

return {
  { CodeBlock = code_block }
}
