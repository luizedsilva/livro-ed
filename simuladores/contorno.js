// =========================================================================
// contorno.js — visualizador de contornos (atividade de simplificação de
// contornos, capítulo de listas).
//
// <div class="sim-contorno"></div>
//
// Lê arquivos no formato da atividade (linhas e colunas da imagem, número de
// pontos e as coordenadas i j de cada ponto, em qualquer número por linha) e
// desenha o contorno original e o simplificado, um sobre o outro. O botão
// "Usar o peixe" copia os dados do bloco #peixe-ptos da página.
// =========================================================================
(function () {
  "use strict";
  const { el, svg, botao, montaTodos } = window.SimBase;

  function le(texto, nome) {
    const v = texto.split(/\s+/).filter(Boolean).map(Number);
    if (v.length < 3 || v.some((x) => !Number.isInteger(x)))
      return { erro: `${nome}: o arquivo deve ter só números inteiros.` };
    const [nl, nc, n] = v;
    const pts = [];
    for (let k = 3; k + 1 < v.length; k += 2) pts.push([v[k], v[k + 1]]);
    let aviso = "";
    if (pts.length !== n || (v.length - 3) % 2)
      aviso = ` Atenção: o arquivo diz ${n} pontos, mas tem ${pts.length}` +
        ((v.length - 3) % 2 ? " e uma coordenada sobrando" : "") + ".";
    if (pts.length < 2) return { erro: `${nome}: o contorno precisa de pelo menos dois pontos.` };
    return { nl, nc, n, pts, aviso };
  }

  function cria(div) {
    const dados = { original: null, simplificado: null };
    const nomes = { original: "Original", simplificado: "Simplificado" };
    const linha = (tipo) => {
      const f = el("div", "abb-form", null, div);
      el("span", "ctn-rotulo ctn-" + tipo, nomes[tipo] + ":", f);
      const arq = el("input", null, null, f);
      arq.type = "file";
      arq.accept = ".ptos,.txt";
      arq.setAttribute("aria-label", "Arquivo do contorno " + tipo);
      arq.onchange = () => {
        const a = arq.files[0];
        if (!a) return;
        a.text().then((t) => carrega(tipo, t, a.name));
      };
      return f;
    };
    const f1 = linha("original");
    const bloco = document.querySelector("#peixe-ptos pre, #peixe-ptos code");
    if (bloco)
      botao(f1, "Usar o peixe", () => carrega("original", bloco.textContent, "peixe.ptos"));
    const f2 = linha("simplificado");
    botao(f2, "Limpar", () => {
      dados.original = dados.simplificado = null;
      div.querySelectorAll("input[type=file]").forEach((i) => { i.value = ""; });
      desenha();
    });
    const msg = el("div", "abb-msg", null, div);
    const caixa = el("div", "ctn-caixa", null, div);
    const fig = svg("svg", { class: "ctn-svg" }, caixa);

    function carrega(tipo, texto, nome) {
      const r = le(texto, nome);
      if (r.erro) { msg.textContent = r.erro; return; }
      r.nome = nome;
      dados[tipo] = r;
      desenha();
    }

    function desenha() {
      fig.replaceChildren();
      const lista = ["original", "simplificado"].filter((t) => dados[t]);
      if (!lista.length) {
        fig.setAttribute("viewBox", "0 0 100 40");
        msg.textContent = "Escolha o arquivo .ptos do contorno original (ou use o " +
          "peixe) e o do contorno simplificado pelo seu programa.";
        return;
      }
      // a moldura: a imagem toda, ou os pontos, se algum ficar de fora
      let x0 = 0, y0 = 0, x1 = 0, y1 = 0;
      for (const t of lista) {
        const d = dados[t];
        x1 = Math.max(x1, d.nc); y1 = Math.max(y1, d.nl);
        for (const [i, j] of d.pts) {
          x0 = Math.min(x0, j); y0 = Math.min(y0, i);
          x1 = Math.max(x1, j); y1 = Math.max(y1, i);
        }
      }
      const m = 4, w = x1 - x0 + 2 * m, h = y1 - y0 + 2 * m;
      fig.setAttribute("viewBox", `${x0 - m} ${y0 - m} ${w} ${h}`);
      svg("rect", { x: x0, y: y0, width: x1 - x0, height: y1 - y0, class: "ctn-moldura" }, fig);
      const r = Math.max(w, h) / 160;
      const textos = [];
      for (const t of lista) {
        const d = dados[t];
        const pontos = d.pts.map(([i, j]) => `${j},${i}`).join(" ");
        svg("polygon", { points: pontos, class: "ctn-" + t,
          "stroke-width": Math.max(w, h) / (t === "original" ? 400 : 250) }, fig);
        if (t === "simplificado" || d.pts.length <= 60)
          for (const [i, j] of d.pts)
            svg("circle", { cx: j, cy: i, r, class: "ctn-ponto-" + t }, fig);
        textos.push(`${nomes[t]} (${d.nome}): ${d.pts.length} pontos, imagem com ` +
          `${d.nl} linhas e ${d.nc} colunas.${d.aviso}`);
      }
      msg.textContent = textos.join(" ");
    }

    desenha();
    return { carrega };
  }

  montaTodos("sim-contorno", cria);
})();
