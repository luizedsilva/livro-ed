// =========================================================================
// pilha.js — simulador animado da pilha em vetor (capítulo de pilhas).
//
// <div class="sim-pilha"
//      data-tamanho="6"                    MAX, o tamanho do vetor
//      data-valores="3 4 1"                pilha inicial (sem animação)
//      data-roteiro="empilhar 2; desempilhar; binario 14; posfixa 23*4+"
//      data-controles="roteiro|completo">
//
// Operações: empilhar v..., desempilhar [n], topo, iniciar (topo = -1),
// binario n (conversão de base), posfixa expr (avaliação, operandos de um
// dígito, operações + - * /).
// O desenho segue a implementação do livro: o vetor pilha[0..MAX-1], de
// baixo para cima, e o índice topo; desempilhar não apaga o valor do vetor.
// =========================================================================
(function () {
  "use strict";
  const { Reprodutor, el, svg, botao, move, numeros, montaTodos } = window.SimBase;
  const W = 72, H = 36, X0 = 96, Y0 = 78;

  class Gerador {
    constructor(est, max) {
      this.max = max;
      this.itens = est.itens.slice();
      this.topo = est.topo;
      this.q = [];
      this.saida = null;
      this.extra = null;
    }
    quadro(msg, cores, flut) {
      this.q.push({
        itens: this.itens.slice(), topo: this.topo, msg, cores: cores || {}, flut: flut || null,
        saida: this.saida, extra: this.extra,
      });
    }

    // ---- operações primitivas, passo a passo
    empilhar(v) {
      if (this.topo >= this.max - 1) {
        this.quadro(`empilha(${v}): topo = ${this.topo} = MAX - 1, o vetor está cheio: ` +
          `"PILHA CHEIA!", e o ${v} não é empilhado.`, {}, { v, de: "acima", tipo: "erro" });
        return false;
      }
      this.quadro(`empilha(${v}): há espaço, porque topo = ${this.topo} < MAX - 1 = ${this.max - 1}.`,
        {}, { v, de: "acima" });
      this.topo++;
      this.quadro(`++topo: o topo passa a ${this.topo}.`, { [this.topo]: "atual" }, { v, de: "acima" });
      this.itens[this.topo] = v;
      this.quadro(`pilha[${this.topo}] = ${v}.`, { [this.topo]: "novo" },
        { v, de: "acima", para: this.topo, tipo: "novo" });
      return true;
    }

    desempilhar() {
      if (this.topo < 0) {
        this.quadro(`desempilha(): topo = -1, a pilha está vazia: "PILHA VAZIA!" (a função devolve 0).`);
        return null;
      }
      const t = this.topo, v = this.itens[t];
      this.quadro(`desempilha(): devolve pilha[${t}] = ${v}…`, { [t]: "saindo" },
        { v, de: t, para: "fora", tipo: "sai" });
      this.topo--;
      this.quadro(`…e faz topo--: o topo passa a ${this.topo}. O ${v} continua no vetor, ` +
        `mas está acima do topo: não faz mais parte da pilha.`, {}, null);
      return v;
    }

    consultar() {
      if (this.topo < 0) { this.quadro("A pilha está vazia: não há topo para consultar."); return; }
      this.quadro(`O topo da pilha é ${this.itens[this.topo]} (pilha[${this.topo}]). ` +
        `Consultar não muda a pilha.`, { [this.topo]: "atual" });
    }

    iniciar() {
      this.topo = -1;
      this.quadro("iniciapilha(): topo = -1, a pilha fica vazia. Os valores antigos continuam " +
        "no vetor, mas não fazem parte da pilha.");
    }

    // ---- versões de um passo só, usadas nas aplicações
    empilhaRapido(v, msg) {
      if (this.topo >= this.max - 1) {
        this.quadro(`PILHA CHEIA! Não há espaço para o ${v}.`, {}, { v, de: "acima", tipo: "erro" });
        return false;
      }
      this.topo++;
      this.itens[this.topo] = v;
      this.quadro(msg, { [this.topo]: "novo" }, { v, de: "acima", para: this.topo, tipo: "novo" });
      return true;
    }

    desempilhaRapido(msg) {
      if (this.topo < 0) return null;
      const t = this.topo, v = this.itens[t];
      this.topo--;
      if (this.saidaAcumula) this.saida = this.saidaAcumula(v);
      this.quadro(msg(v), { [t]: "saindo" }, { v, de: t, para: "fora", tipo: "sai" });
      return v;
    }

    binario(n) {
      n = Math.max(0, Math.floor(n));
      this.topo = -1;
      let num = n;
      this.extra = `num = <b>${num}</b>`;
      this.quadro(`Conversão de ${n} para a base 2: iniciapilha() e, enquanto num não for 0, ` +
        `empilha o resto da divisão por 2.`);
      while (num) {
        const r = num % 2;
        if (!this.empilhaRapido(r, `${num} % 2 = ${r}: empilha ${r}.`)) return;
        const ant = num;
        num = Math.floor(num / 2);
        this.extra = `num = <b>${num}</b>`;
        this.quadro(`num = ${ant} / 2 = ${num}.`);
      }
      this.quadro("num = 0: acabaram as divisões. Agora desempilha os restos e escreve cada um: " +
        "eles saem do último para o primeiro.");
      let bits = "";
      this.saidaAcumula = (v) => "Saída: " + (bits += v);
      while (this.topo >= 0) this.desempilhaRapido((v) => `Desempilha ${v} e escreve.`);
      this.saidaAcumula = null;
      this.quadro(`${n} na base 2 é ${bits || "0"}.`);
    }

    posfixa(expr) {
      expr = expr.replace(/\s+/g, "");
      this.topo = -1;
      const mostra = (i) => {
        this.extra = "Expressão: " + [...expr].map((c, k) =>
          `<span class="sim-simbolo${k === i ? " atual" : k < i ? " feito" : ""}">${c}</span>`).join("");
      };
      mostra(-1);
      this.quadro(`Avaliação de ${expr}: cada símbolo é lido da esquerda para a direita.`);
      for (let i = 0; i < expr.length; i++) {
        const c = expr[i];
        mostra(i);
        if (/[0-9]/.test(c)) {
          if (!this.empilhaRapido(Number(c), `'${c}' é um operando: empilha ${c}.`)) return;
        } else if ("+-*/".includes(c)) {
          const x = this.desempilhaRapido((v) => `'${c}' é uma operação: desempilha ${v}, o operando da direita…`);
          const y = this.desempilhaRapido((v) => `…e desempilha ${v}, o operando da esquerda.`);
          if (x == null || y == null) {
            this.quadro(`Faltam operandos para '${c}': a expressão está mal formada.`);
            return;
          }
          if (c === "/" && x === 0) { this.quadro("Divisão por zero: a avaliação para."); return; }
          const r = c === "+" ? y + x : c === "-" ? y - x : c === "*" ? y * x : Math.trunc(y / x);
          this.empilhaRapido(r, `${y} ${c} ${x} = ${r}: empilha o resultado.`);
        } else {
          this.quadro(`'${c}' não é um dígito nem uma operação (+ - * /): a avaliação para.`);
          return;
        }
      }
      mostra(expr.length);
      if (this.topo !== 0) {
        this.quadro(this.topo < 0 ? "Expressão vazia." :
          `Fim da expressão, mas sobraram ${this.topo + 1} valores na pilha: a expressão está mal formada.`);
        return;
      }
      this.saidaAcumula = (v) => "Resultado: " + v;
      this.desempilhaRapido((v) => `Fim da expressão: desempilha o resultado, ${v}.`);
      this.saidaAcumula = null;
    }
  }

  // ------------------------------------------------------------- desenho
  function criaDesenho(area, max) {
    const larg = X0 + W + 190, alt = Y0 + (max + 1) * H + 34;
    const s = svg("svg", { class: "sim-svg", viewBox: `0 0 ${larg} ${alt}`, role: "img" }, area);
    s.style.maxWidth = Math.round(larg * 1.1) + "px";
    const yCel = (k) => Y0 + (max - 1 - k) * H;
    svg("text", { x: X0 + W / 2, y: Y0 - 50, class: "sim-rotulo" }, s).textContent = "pilha";
    const celulas = [];
    for (let k = 0; k < max; k++) {
      const g = svg("g", { class: "sim-cel" }, s);
      svg("rect", { x: X0, y: yCel(k), width: W, height: H }, g);
      const t = svg("text", { x: X0 + W / 2, y: yCel(k) + H / 2, class: "sim-valor" }, g);
      svg("text", { x: X0 - 12, y: yCel(k) + H / 2, class: "sim-indice" }, s).textContent = k;
      celulas.push({ g, t });
    }
    svg("line", { x1: X0 - 6, y1: Y0 + max * H, x2: X0 + W + 6, y2: Y0 + max * H, class: "sim-base" }, s);
    // seta do topo
    const seta = svg("g", { class: "sim-seta topo" }, s);
    svg("path", { d: `M ${X0 + W + 6} 0 l 12 -7 v 4 h 26 v 6 h -26 v 4 z` }, seta);
    const rotTopo = svg("text", { x: X0 + W + 52, y: 0, class: "sim-rotulo-seta" }, seta);
    // valor flutuante
    const flut = svg("g", { class: "sim-flut" }, s);
    svg("rect", { x: 0, y: 0, width: W - 12, height: H - 8, rx: 4 }, flut);
    const ft = svg("text", { x: (W - 12) / 2, y: (H - 8) / 2, class: "sim-valor" }, flut);
    const rotFora = svg("text", { x: X0 + W + 140, y: Y0 - 50, class: "sim-rotulo" }, s);
    rotFora.textContent = "devolvido";
    const pos = (onde) =>
      onde === "acima" ? { x: X0 + 6, y: Y0 - H - 6 } :
      onde === "fora" ? null : { x: X0 + 6, y: yCel(onde) + 4 };

    return function desenha(q, animado) {
      for (let k = 0; k < max; k++) {
        const c = celulas[k], v = q.itens[k];
        c.t.textContent = v == null ? "" : v;
        let cls = "sim-cel";
        if (v != null) cls += k <= q.topo ? " cheia" : " lixo";
        if (q.cores[k]) cls += " " + q.cores[k];
        if (animado && q.cores[k] === "novo") cls += " chegando";
        c.g.setAttribute("class", cls);
      }
      const yt = q.topo >= 0 ? yCel(q.topo) + H / 2 : Y0 + max * H + H / 2;
      rotTopo.textContent = `topo = ${q.topo}`;
      move(seta, 0, yt, animado);
      if (!q.flut) { flut.style.display = "none"; return; }
      flut.style.display = "";
      flut.setAttribute("class", "sim-flut " + (q.flut.tipo || ""));
      ft.textContent = q.flut.v;
      const de = pos(q.flut.de);
      const fim = q.flut.para == null ? de :
        q.flut.para === "fora" ? { x: X0 + W + 110, y: yCel(q.flut.de) + 4 } : pos(q.flut.para);
      if (animado && q.flut.para != null) {
        move(flut, de.x, de.y, false);
        requestAnimationFrame(() => move(flut, fim.x, fim.y, true));
      } else move(flut, fim.x, fim.y, false);
    };
  }

  function cria(div) {
    const max = Math.max(2, Math.min(12, Number(div.dataset.tamanho) || 6));
    let estado = { itens: new Array(max).fill(null), topo: -1 };
    const ini = new Gerador(estado, max);
    numeros(div.dataset.valores || "").forEach((v) => {
      if (ini.topo < max - 1) { ini.topo++; ini.itens[ini.topo] = v; }
    });
    estado = { itens: ini.itens, topo: ini.topo };
    let rep;
    const resumo = (e) => e.topo < 0 ? "Pilha vazia (topo = -1)." :
      `Pilha, da base ao topo: ${e.itens.slice(0, e.topo + 1).join(" ")} (topo = ${e.topo}).`;

    const executa = (ops, tocar) => {
      const u = rep && rep.quadros.length ? rep.ultimo : null;
      const g = new Gerador(u ? u : estado, max);
      g.quadro(resumo(g));
      for (const [nome, x] of ops) {
        if (nome === "empilhar") g.empilhar(x);
        else if (nome === "desempilhar") g.desempilhar();
        else if (nome === "topo") g.consultar();
        else if (nome === "iniciar") g.iniciar();
        else if (nome === "binario") g.binario(x);
        else if (nome === "posfixa") g.posfixa(String(x));
      }
      const f = g.q[g.q.length - 1];
      g.q.push(Object.assign({}, f, { msg: "Fim. " + resumo(g), cores: {}, flut: null }));
      rep.define(g.q, tocar);
    };

    rep = new Reprodutor(div, {
      desenha: null,
      formulario(f) {
        const ent = el("input", "sim-valor-ent", null, f);
        ent.type = "text";
        ent.placeholder = "valores ou expressão";
        ent.setAttribute("aria-label", "Valores");
        const vals = () => numeros(ent.value);
        botao(f, "Empilhar", () => { const v = vals(); if (v.length) executa(v.map((x) => ["empilhar", x]), true); }, "sim-principal");
        botao(f, "Desempilhar", () => executa([["desempilhar"]], true));
        botao(f, "Topo", () => executa([["topo"]], true), "", "Consultar o topo");
        el("span", "sim-sep", "|", f);
        botao(f, "Binário", () => { const v = vals(); if (v.length) executa([["binario", v[0]]], true); }, "", "Converter o número para a base 2");
        botao(f, "Posfixa", () => { if (ent.value.trim()) executa([["posfixa", ent.value]], true); }, "", "Avaliar a expressão posfixa (dígitos e + - * /)");
        botao(f, "Iniciar", () => executa([["iniciar"]], true), "", "iniciapilha: topo = -1");
        ent.addEventListener("keydown", (e) => { if (e.key === "Enter") { const v = vals(); if (v.length) executa(v.map((x) => ["empilhar", x]), true); } });
      },
    });
    rep.op.desenha = criaDesenho(rep.area, max);

    const ops = [];
    (div.dataset.roteiro || "").split(";").forEach((parte) => {
      const t = parte.trim().split(/\s+/).filter(Boolean);
      if (!t.length) return;
      const nome = t[0].toLowerCase();
      if (nome === "posfixa") ops.push([nome, t.slice(1).join("")]);
      else if (nome === "desempilhar") { for (let i = 0; i < (Number(t[1]) || 1); i++) ops.push([nome]); }
      else if (t.length === 1) ops.push([nome]);
      else t.slice(1).forEach((x) => ops.push([nome, Number(x)]));
    });
    executa(ops, false);
    return rep;
  }

  montaTodos("sim-pilha", cria);
})();
