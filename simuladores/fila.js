// =========================================================================
// fila.js — simulador animado da fila circular em vetor (capítulo de filas).
//
// <div class="sim-fila"
//      data-tamanho="8"                    TAMFILA, o tamanho do vetor
//      data-valores="5 7"                  fila inicial (sem animação)
//      data-roteiro="inserir 1 2 3; retirar 2; inserir 4"
//      data-controles="roteiro|completo">
//
// Operações: inserir v..., retirar [n], iniciar.
// O desenho segue a struct fila do livro: o vetor elem[0..TAMFILA-1] e os
// índices com (começo), fim e o tamanho tam; o incremento é cíclico.
// =========================================================================
(function () {
  "use strict";
  const { Reprodutor, el, svg, botao, move, numeros, montaTodos } = window.SimBase;
  const W = 52, H = 42, X0 = 96, Y0 = 62;

  class Gerador {
    constructor(est, n) {
      this.n = n;
      this.elem = est.elem.slice();
      this.com = est.com; this.fim = est.fim; this.tam = est.tam;
      this.retirados = est.retirados ? est.retirados.slice() : [];
      this.q = [];
    }
    quadro(msg, cores, flut) {
      this.q.push({
        elem: this.elem.slice(), com: this.com, fim: this.fim, tam: this.tam,
        retirados: this.retirados.slice(), msg, cores: cores || {}, flut: flut || null,
      });
    }

    inserir(v) {
      const n = this.n;
      if (this.tam === n) {
        this.quadro(`inserefila(${v}): tam = ${n} = TAMFILA, o vetor está cheio: "FILA CHEIA", ` +
          `e o ${v} não entra.`, {}, { v, de: "entrada", tipo: "erro" });
        return;
      }
      this.quadro(`inserefila(${v}): há espaço, porque tam = ${this.tam} < TAMFILA = ${n}.`, {}, { v, de: "entrada" });
      const ant = this.fim;
      this.fim = (this.fim + 1) % n;
      this.quadro(`fim = (fim + 1) % ${n} = (${ant} + 1) % ${n} = ${this.fim}` +
        (ant === n - 1 ? ": depois da última posição vem a primeira." : "."),
        { [this.fim]: "atual" }, { v, de: "entrada" });
      this.elem[this.fim] = v;
      this.tam++;
      this.quadro(`elem[${this.fim}] = ${v}; tam = ${this.tam}.`, { [this.fim]: "novo" },
        { v, de: "entrada", para: this.fim, tipo: "novo" });
    }

    retirar() {
      const n = this.n;
      if (this.tam === 0) {
        this.quadro(`retirafila: tam = 0, a fila está vazia: "FILA VAZIA".`);
        return;
      }
      const c = this.com, v = this.elem[c];
      this.retirados.push(v);
      this.quadro(`retirafila: *v = elem[com] = elem[${c}] = ${v}…`, { [c]: "saindo" },
        { v, de: c, para: "saida", tipo: "sai" });
      this.com = (c + 1) % n;
      this.tam--;
      this.quadro(`…com = (${c} + 1) % ${n} = ${this.com}; tam = ${this.tam}.` +
        (c === n - 1 ? " O começo também volta ao início do vetor." : "") +
        ` O ${v} continua em elem[${c}], mas está fora da fila.`);
    }

    iniciar() {
      this.com = 0; this.fim = -1; this.tam = 0;
      this.quadro("iniciafila(): com = 0, fim = -1, tam = 0. Os valores antigos continuam no vetor.");
    }
  }

  const naFila = (q, k) => {
    for (let i = 0; i < q.tam; i++) if ((q.com + i) % q.elem.length === k) return true;
    return false;
  };

  function criaDesenho(area, n) {
    const larg = X0 + n * W + 96, alt = Y0 + H + 128;
    const s = svg("svg", { class: "sim-svg", viewBox: `0 0 ${larg} ${alt}`, role: "img" }, area);
    s.style.maxWidth = Math.round(larg * 1.1) + "px";
    const xCel = (k) => X0 + k * W;
    const celulas = [];
    for (let k = 0; k < n; k++) {
      const g = svg("g", { class: "sim-cel" }, s);
      svg("rect", { x: xCel(k), y: Y0, width: W, height: H }, g);
      const t = svg("text", { x: xCel(k) + W / 2, y: Y0 + H / 2, class: "sim-valor" }, g);
      svg("text", { x: xCel(k) + W / 2, y: Y0 + H + 13, class: "sim-indice" }, s).textContent = k;
      celulas.push({ g, t });
    }
    svg("text", { x: X0 - 10, y: Y0 + H / 2, class: "sim-rotulo fim-linha" }, s).textContent = "elem";
    // volta cíclica: do fim do vetor para o começo
    const yv = Y0 + H + 92;
    svg("path", {
      class: "sim-volta",
      d: `M ${xCel(n) + 4} ${Y0 + H / 2} C ${xCel(n) + 46} ${Y0 + H / 2}, ${xCel(n) + 46} ${yv}, ${xCel(n) - 10} ${yv}` +
         ` L ${X0 + 10} ${yv} C ${X0 - 30} ${yv}, ${X0 - 30} ${Y0 + H + 4}, ${X0 - 4} ${Y0 + H + 2}`,
    }, s);
    svg("text", { x: X0 + n * W / 2, y: yv + 16, class: "sim-rotulo-pequeno" }, s).textContent =
      "depois da posição " + (n - 1) + " vem a posição 0: (i + 1) % TAMFILA";
    // setas: fim em cima, com embaixo
    const setaFim = svg("g", { class: "sim-seta fim" }, s);
    svg("path", { d: `M 0 ${Y0 - 4} l -7 -12 h 4 v -14 h 6 v 14 h 4 z` }, setaFim);
    const rFim = svg("text", { x: 0, y: Y0 - 38, class: "sim-rotulo-seta centro" }, setaFim);
    const setaCom = svg("g", { class: "sim-seta com" }, s);
    svg("path", { d: `M 0 ${Y0 + H + 20} l -7 12 h 4 v 14 h 6 v -14 h 4 z` }, setaCom);
    const rCom = svg("text", { x: 0, y: Y0 + H + 62, class: "sim-rotulo-seta centro" }, setaCom);
    // valor flutuante
    const flut = svg("g", { class: "sim-flut" }, s);
    svg("rect", { x: 0, y: 0, width: W - 10, height: H - 10, rx: 4 }, flut);
    const ft = svg("text", { x: (W - 10) / 2, y: (H - 10) / 2, class: "sim-valor" }, flut);
    const pos = (onde) =>
      onde === "entrada" ? { x: xCel(n) + 40, y: Y0 - 44 } :
      onde === "saida" ? { x: X0 - 82, y: Y0 - 44 } : { x: xCel(onde) + 5, y: Y0 + 5 };

    return function desenha(q, animado) {
      for (let k = 0; k < n; k++) {
        const c = celulas[k], v = q.elem[k];
        c.t.textContent = v == null ? "" : v;
        let cls = "sim-cel";
        if (v != null) cls += naFila(q, k) ? " cheia" : " lixo";
        if (q.cores[k]) cls += " " + q.cores[k];
        if (animado && q.cores[k] === "novo") cls += " chegando";
        c.g.setAttribute("class", cls);
      }
      rFim.textContent = `fim = ${q.fim}`;
      rCom.textContent = `com = ${q.com}`;
      move(setaFim, xCel(q.fim) + W / 2, 0, animado);
      move(setaCom, xCel(q.com) + W / 2, 0, animado);
      if (!q.flut) { flut.style.display = "none"; return; }
      flut.style.display = "";
      flut.setAttribute("class", "sim-flut " + (q.flut.tipo || ""));
      ft.textContent = q.flut.v;
      const de = pos(q.flut.de), fim = q.flut.para == null ? de : pos(q.flut.para);
      if (animado && q.flut.para != null) {
        move(flut, de.x, de.y, false);
        requestAnimationFrame(() => move(flut, fim.x, fim.y, true));
      } else move(flut, fim.x, fim.y, false);
    };
  }

  function cria(div) {
    const n = Math.max(3, Math.min(12, Number(div.dataset.tamanho) || 8));
    const ini = new Gerador({ elem: new Array(n).fill(null), com: 0, fim: -1, tam: 0 }, n);
    numeros(div.dataset.valores || "").forEach((v) => {
      if (ini.tam < n) { ini.fim = (ini.fim + 1) % n; ini.elem[ini.fim] = v; ini.tam++; }
    });
    const estado = { elem: ini.elem, com: ini.com, fim: ini.fim, tam: ini.tam };
    let rep;
    const ordem = (g) => {
      const l = [];
      for (let i = 0; i < g.tam; i++) l.push(g.elem[(g.com + i) % n]);
      return l;
    };
    const resumo = (g) => g.tam ? `Fila, do começo ao fim: ${ordem(g).join(" ")} (tam = ${g.tam}).`
      : "Fila vazia (tam = 0).";

    const executa = (ops, tocar) => {
      const g = new Gerador(rep.quadros.length ? rep.ultimo : estado, n);
      g.quadro(resumo(g));
      for (const [nome, x] of ops) {
        if (nome === "inserir") g.inserir(x);
        else if (nome === "retirar") g.retirar();
        else if (nome === "iniciar") g.iniciar();
      }
      const f = g.q[g.q.length - 1];
      g.q.push(Object.assign({}, f, { msg: "Fim. " + resumo(g), cores: {}, flut: null }));
      // linha de variáveis e lista dos retirados em cada quadro
      g.q.forEach((q) => {
        q.extra = `com = <b>${q.com}</b> &nbsp; fim = <b>${q.fim}</b> &nbsp; tam = <b>${q.tam}</b>` +
          ` &nbsp;·&nbsp; fila: <b>${ordem(q).join(" ") || "vazia"}</b>`;
        q.saida = q.retirados.length ? "Retirados: " + q.retirados.join(" ") : null;
      });
      rep.define(g.q, tocar);
    };

    rep = new Reprodutor(div, {
      desenha: null,
      formulario(f) {
        const ent = el("input", "sim-valor-ent", null, f);
        ent.type = "text";
        ent.placeholder = "valores, ex.: 5 8 3";
        ent.setAttribute("aria-label", "Valores");
        const ins = () => { const v = numeros(ent.value); if (v.length) executa(v.map((x) => ["inserir", x]), true); };
        botao(f, "Inserir", ins, "sim-principal");
        botao(f, "Retirar", () => executa([["retirar"]], true));
        el("span", "sim-sep", "|", f);
        botao(f, "Iniciar", () => executa([["iniciar"]], true), "", "iniciafila: com = 0, fim = -1, tam = 0");
        ent.addEventListener("keydown", (e) => { if (e.key === "Enter") ins(); });
      },
    });
    rep.op.desenha = criaDesenho(rep.area, n);

    const ops = [];
    (div.dataset.roteiro || "").split(";").forEach((parte) => {
      const t = parte.trim().split(/\s+/).filter(Boolean);
      if (!t.length) return;
      const nome = t[0].toLowerCase();
      if (nome === "retirar") { for (let i = 0; i < (Number(t[1]) || 1); i++) ops.push([nome]); }
      else if (t.length === 1) ops.push([nome]);
      else t.slice(1).forEach((x) => ops.push([nome, Number(x)]));
    });
    executa(ops, false);
    return rep;
  }

  montaTodos("sim-fila", cria);
})();
