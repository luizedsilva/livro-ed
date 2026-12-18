// =========================================================================
// sim-base.js — partes comuns dos simuladores de pilha e fila: os botões de
// reprodução (⏮ ◀ ▶ ▶| ⏭ e velocidade), a mensagem de cada passo e ajudas
// para montar o desenho em SVG.
//
// Cada simulador gera uma lista de quadros (um quadro = um passo da
// operação) e diz como desenhar um quadro; o Reprodutor cuida do resto.
// =========================================================================
(function () {
  "use strict";
  const SVGNS = "http://www.w3.org/2000/svg";

  function el(tag, classe, texto, pai) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto != null) e.textContent = texto;
    if (pai) pai.append(e);
    return e;
  }

  function svg(tag, attrs, pai) {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (pai) pai.append(e);
    return e;
  }

  function botao(pai, texto, fn, classe, titulo) {
    const b = el("button", classe || "", texto, pai);
    b.type = "button";
    b.onclick = fn;
    if (titulo) { b.title = titulo; b.setAttribute("aria-label", titulo); }
    return b;
  }

  // posiciona um <g> com transição (ou sem, se animado = false)
  function move(g, x, y, animado) {
    const t = `translate(${x}px, ${y}px)`;
    if (!animado) {
      g.style.transition = "none";
      g.style.transform = t;
      g.getBoundingClientRect();          // aplica já, sem transição
      g.style.transition = "";
    } else g.style.transform = t;
  }

  // números digitados: "5 8, 3" -> [5, 8, 3]
  function numeros(texto) {
    return texto.split(/[\s,;]+/).filter(Boolean).map(Number).filter((x) => !isNaN(x));
  }

  class Reprodutor {
    // opcoes.desenha(quadro, animado): desenha um quadro
    // opcoes.formulario(div): monta os controles do modo "completo"
    constructor(div, opcoes) {
      this.div = div;
      this.op = opcoes;
      this.quadros = [];
      this.i = 0;
      this.tocando = false;
      this.velocidade = 1;
      div.textContent = "";
      div.classList.add("sim-quadro");
      if (div.dataset.controles === "completo" && opcoes.formulario) {
        opcoes.formulario(el("div", "sim-form", null, div));
      }
      this.area = el("div", "sim-area", null, div);
      this.extra = el("div", "sim-extra", null, div);
      this.saida = el("div", "sim-saida", null, div);
      this.msg = el("div", "sim-msg", null, div);
      this.msg.setAttribute("aria-live", "polite");
      const p = el("div", "sim-player", null, div);
      this.bInicio = botao(p, "⏮", () => { this.pausa(); this.mostra(0, true); }, "", "Início");
      this.bAnt = botao(p, "◀", () => { this.pausa(); this.mostra(this.i - 1, true); }, "", "Passo anterior");
      this.bPlay = botao(p, "▶", () => (this.tocando ? this.pausa() : this.toca()), "", "Executar");
      this.bProx = botao(p, "▶|", () => { this.pausa(); this.mostra(this.i + 1, true); }, "", "Próximo passo");
      this.bFim = botao(p, "⏭", () => { this.pausa(); this.mostra(this.quadros.length - 1, true); }, "", "Fim");
      this.contador = el("span", "sim-contador", "", p);
      const vel = el("label", "sim-vel", "velocidade ", p);
      const r = el("input", null, null, vel);
      r.type = "range"; r.min = "0.25"; r.max = "3"; r.step = "0.25"; r.value = "1";
      r.oninput = () => {
        this.velocidade = Number(r.value);
        div.style.setProperty("--sim-dur", Math.round(450 / this.velocidade) + "ms");
      };
    }

    define(quadros, tocar) {
      this.pausa();
      this.quadros = quadros;
      this.mostra(0, false);
      if (tocar) this.toca();
    }

    toca() {
      if (this.i >= this.quadros.length - 1) this.mostra(0, false);
      this.tocando = true;
      this.bPlay.textContent = "⏸";
      this.bPlay.title = "Pausar";
      const passo = () => {
        if (!this.tocando) return;
        if (this.i >= this.quadros.length - 1) { this.pausa(); return; }
        this.mostra(this.i + 1, true);
        this.timer = setTimeout(passo, 1100 / this.velocidade);
      };
      this.timer = setTimeout(passo, 400 / this.velocidade);
    }

    pausa() {
      this.tocando = false;
      clearTimeout(this.timer);
      this.bPlay.textContent = "▶";
      this.bPlay.title = "Executar";
    }

    mostra(i, animado) {
      i = Math.max(0, Math.min(this.quadros.length - 1, i));
      this.i = i;
      const q = this.quadros[i];
      this.msg.textContent = q.msg || "";
      this.saida.textContent = q.saida != null ? q.saida : "";
      this.saida.style.display = q.saida != null ? "" : "none";
      this.extra.style.display = q.extra ? "" : "none";
      this.extra.innerHTML = q.extra || "";
      this.contador.textContent = `${i + 1} / ${this.quadros.length}`;
      this.bInicio.disabled = this.bAnt.disabled = i === 0;
      this.bProx.disabled = this.bFim.disabled = i === this.quadros.length - 1;
      this.op.desenha(q, animado);
    }

    // estado do último quadro (para continuar com novas operações)
    get ultimo() { return this.quadros[this.quadros.length - 1]; }
  }

  // monta todos os div.<classe> da página com a função dada
  function montaTodos(classe, cria) {
    const vai = () => document.querySelectorAll("div." + classe).forEach((d) => {
      if (!d.dataset.montado) { d.dataset.montado = "1"; d.simulador = cria(d); }
    });
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", vai);
    else vai();
  }

  window.SimBase = { Reprodutor, el, svg, botao, move, numeros, montaTodos };
})();
