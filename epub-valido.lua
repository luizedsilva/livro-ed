-- =========================================================
-- Filtro: epub-valido.lua
--
-- Roda depois do Quarto (at: post-render) e só no EPUB. O Quarto repete
-- na moldura da figura (div) o texto alternativo e, nas subfiguras, o
-- identificador da imagem. O XHTML do EPUB não aceita alt em div nem id
-- repetido, e o epubcheck e as lojas acusam erro. O alt fica só na imagem,
-- e o id, só na moldura, que é o alvo das referências cruzadas.
-- =========================================================

if not quarto.doc.is_format("epub") then return {} end

return {
  Div = function(d)
    local alt, id = d.attributes["alt"], d.identifier
    d.attributes["alt"] = nil
    return d:walk({
      Image = function(img)
        if id ~= "" and img.identifier == id then img.identifier = "" end
        if alt and #img.caption == 0 and not img.attributes["alt"] then
          img.attributes["alt"] = alt
        end
        return img
      end,
    })
  end,
}
