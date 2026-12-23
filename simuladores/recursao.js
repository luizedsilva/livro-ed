// =========================================================================
// recursao.js — simulador animado da recursão (capítulo de recursão).
//
// <div class="sim-recursao"
//      data-modo="fatorial|hanoi"
//      data-valores="4"                     n (fatorial: 0 a 12; hanoi: 1 a 6)
//      data-controles="roteiro|completo">
//
// Executa, passo a passo, a função fat ou o procedimento hanoi do livro,
// mostrando o código com a linha em execução, a pilha de execução com os
// registros de ativação (topo em cima) e a saída do programa; no modo hanoi,
// também as torres, com os discos.
// =========================================================================
(function () {
  "use strict";
  const { Reprodutor, el, botao, numeros, montaTodos } = window.SimBase;
  const SVGNS = "http://www.w3.org/2000/svg";
  const LH = 18, RW = 250, RHt = 28, CHW = 7.25;
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const COD = {
    fatorial: [
      "int fat(int n) {",
      "    if (n == 0)",
      "        return 1;",
      "    else",
      "        return n * fat(n - 1);",
      "}",
    ],
    hanoi: [
      "void hanoi(int n, char a, char b, char c) {",
      "    if (n == 1)",
      '        printf("mover 1 de %c para %c\\n", a, c);',
      "    else {",
      "        hanoi(n - 1, a, c, b);",
      '        printf("mover %d de %c para %c\\n", n, a, c);',
      "        hanoi(n - 1, b, a, c);",
      "    }",
      "}",
    ],
  };

  class Gerador {
    constructor(modo, n) {
      this.modo = modo; this.n = n;
      this.pilha = []; this.out = []; this.prox = 0;
      this.torres = [[], [], []];
      if (modo === "hanoi") for (let d = n; d >= 1; d--) this.torres[0].push(d);
      this.q = [];
    }
    quadro(msg, linha, o) {
      o = o || {};
      this.q.push({ modo: this.modo, n: this.n, msg, linha, pilha: this.pilha.map((r) => Object.assign({}, r)),
        out: this.out.slice(), torres: this.torres.map((t) => t.slice()), disco: o.disco || null });
    }
    empilha(txt) { const r = { id: this.prox++, txt, est: "", cls: "topo" }; this.pilha.forEach((x) => { x.cls = ""; }); this.pilha.push(r); return r; }
    desempilha() { this.pilha.pop(); if (this.pilha.length) this.pilha[this.pilha.length - 1].cls = "topo"; }

    // ---------------------------------------------------------- fatorial
    fat(n) {
      const r = this.empilha(`fat(n = ${n})`);
      this.quadro(`Chamada fat(${n}): um registro de ativação, com n = ${n}, é empilhado. A pilha tem ${this.pilha.length - 1} ` +
        `${this.pilha.length - 1 === 1 ? "registro" : "registros"} de fat.`, 1);
      if (n === 0) {
        r.est = "devolve 1"; r.cls = "volta";
        this.quadro("n == 0: é a condição de parada. fat(0) devolve 1, sem chamar a si mesma.", 2);
        this.desempilha();
        return 1;
      }
      r.est = `espera ${n} * fat(${n - 1})`;
      this.quadro(`n = ${n} ≠ 0: para calcular n * fat(n - 1), fat(${n}) chama fat(${n - 1}) e fica esperando o resultado.`, 4);
      const v = this.fat(n - 1);
      r.est = `devolve ${n} * ${v} = ${n * v}`; r.cls = "volta";
      this.quadro(`fat(${n - 1}) devolveu ${v}, e o seu registro saiu da pilha. fat(${n}) completa a multiplicação e devolve ${n} * ${v} = ${n * v}.`, 4);
      this.desempilha();
      return n * v;
    }
    fatorial() {
      const m = this.empilha(`main`);
      m.est = `printf(..., fat(${this.n}))`;
      this.quadro(`main chama fat(${this.n}) para escrever o resultado.`, null);
      const v = this.fat(this.n);
      m.est = `fat(${this.n}) = ${v}`;
      this.out.push(`O fatorial de ${this.n} eh ${v}`);
      this.quadro(`fat(${this.n}) devolveu ${v} a main, que escreve o resultado.`, null);
      this.desempilha();
      this.quadro(`Fim: a pilha de execução está vazia. Foram ${this.n + 1} chamadas de fat, empilhadas e desempilhadas na ordem inversa.`, null);
    }

    // ------------------------------------------------------------- hanoi
    move(d, a, c) {
      const ia = "ABC".indexOf(a), ic = "ABC".indexOf(c);
      this.torres[ia].pop();
      this.torres[ic].push(d);
      this.out.push(`mover ${d} de ${a} para ${c}`);
    }
    hanoi(n, a, b, c) {
      const r = this.empilha(`hanoi  n=${n} a=${a} b=${b} c=${c}`);
      this.quadro(`Chamada hanoi(${n}, '${a}', '${b}', '${c}'): mover ${n} ${n === 1 ? "disco" : "discos"} de ${a} para ${c}, usando ${b}. ` +
        `Um registro de ativação é empilhado.`, 1);
      if (n === 1) {
        r.est = "printf";
        this.move(1, a, c);
        this.quadro(`n == 1: condição de parada. O disco 1 é movido de ${a} para ${c}.`, 2, { disco: 1 });
        this.desempilha();
        return;
      }
      r.est = "passo 1";
      this.quadro(`n = ${n}: passo 1, levar os ${n - 1} discos de cima de ${a} para ${b} (usando ${c}): chamada hanoi(${n - 1}, '${a}', '${c}', '${b}').`, 4);
      this.hanoi(n - 1, a, c, b);
      r.est = "passo 2";
      this.move(n, a, c);
      this.quadro(`De volta a hanoi(${n}, '${a}', '${b}', '${c}'), passo 2: o disco ${n}, o maior, é movido de ${a} para ${c}.`, 5, { disco: n });
      r.est = "passo 3";
      this.quadro(`Passo 3: levar os ${n - 1} discos de ${b} para ${c}, sobre o disco ${n} (usando ${a}): chamada hanoi(${n - 1}, '${b}', '${a}', '${c}').`, 6);
      this.hanoi(n - 1, b, a, c);
      r.est = "fim"; r.cls = "volta";
      this.quadro(`hanoi(${n}, '${a}', '${b}', '${c}') terminou: os ${n} discos estão em ${c}. O registro sai da pilha.`, 8);
      this.desempilha();
    }
    executaHanoi() {
      const m = this.empilha("main");
      m.est = `hanoi(${this.n}, 'A', 'B', 'C')`;
      this.quadro(`main chama hanoi(${this.n}, 'A', 'B', 'C'): mover ${this.n} ${this.n === 1 ? "disco" : "discos"} da torre A para a torre C.`, null);
      this.hanoi(this.n, "A", "B", "C");
      this.desempilha();
      this.quadro(`Fim: ${this.out.length} movimentos (2^${this.n} − 1 = ${2 ** this.n - 1}), e a pilha de execução está vazia.`, null);
    }
  }

  // -------------------------------------------------------------- desenho
  const MAXSAIDA = 10; // linhas da saída visíveis no modo hanoi
  function desenho(area) {
    const s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("class", "abb-svg rec-svg");
    s.setAttribute("role", "img");
    area.append(s);
    let atual = new Map(), raf = 0;

    function layout(q) {
      const hanoi = q.modo === "hanoi", cod = COD[q.modo];
      const codW = Math.max(...cod.map((l) => l.length)) * CHW + 20;
      const pos = new Map();
      const DH = 18, TW = 140;
      let y0 = 12;
      if (hanoi) {
        // a área das torres também precisa comportar as linhas da saída, à direita
        const linhas = Math.min(MAXSAIDA, 2 ** q.n - 1);
        const base = Math.max(30 + Math.max(q.n, 3) * DH + 10, 32 + (linhas - 1) * 15 + 28 - 46);
        q.torres.forEach((t, k) => t.forEach((d, j) =>
          pos.set("d" + d, { x: 20 + k * TW + TW / 2, y: base - (j + 1) * DH, w: 24 + d * (TW - 34) / Math.max(q.n, 3) })));
        y0 = base + 46;
      }
      const xs = 10 + codW + 24;
      const fundo = y0 + Math.max(cod.length * LH, (q.n + 2) * (RHt + 4)) + 10;
      q.pilha.forEach((r, i) => pos.set("r" + r.id, { x: xs, y: fundo - (i + 1) * (RHt + 4) }));
      const w = Math.max(xs + RW + 50, hanoi ? 20 + 3 * TW + 16 + 160 : 0);
      return { pos, y0, xs, codW, fundo, w, h: fundo + (hanoi ? 10 : 34), TW, DH };
    }

    return function desenha(q, animado) {
      const alvo = layout(q);
      const ini = atual;
      const dur = animado ? parseFloat(getComputedStyle(area).getPropertyValue("--sim-dur")) || 450 : 0;
      cancelAnimationFrame(raf);
      s.setAttribute("viewBox", `0 0 ${alvo.w} ${alvo.h}`);
      s.style.maxWidth = Math.round(alvo.w * 1.2) + "px";
      const t0 = performance.now();
      const passo = (agora) => {
        let t = dur ? Math.min(1, (agora - t0) / dur) : 1;
        t = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const pos = new Map();
        alvo.pos.forEach((p, id) => {
          const a = ini.get(id) || Object.assign({}, p, { y: p.y - 18, a: 0 });
          let y = a.y + (p.y - a.y) * t;
          // o disco que muda de torre sobe, atravessa e desce
          if (id[0] === "d" && a.x !== p.x && t < 1) {
            const topo = 18;
            y = t < 0.3 ? a.y + (topo - a.y) * (t / 0.3) : t < 0.7 ? topo : topo + (p.y - topo) * ((t - 0.7) / 0.3);
            const tx = t < 0.3 ? 0 : t < 0.7 ? (t - 0.3) / 0.4 : 1;
            pos.set(id, Object.assign({}, p, { x: a.x + (p.x - a.x) * tx, y, a: 1 }));
            return;
          }
          pos.set(id, Object.assign({}, p, { x: a.x + (p.x - a.x) * t, y, a: (a.a ?? 1) + (1 - (a.a ?? 1)) * t }));
        });
        s.innerHTML = svgDe(q, pos, alvo);
        if (t < 1) raf = requestAnimationFrame(passo); else atual = pos;
      };
      if (dur) raf = requestAnimationFrame(passo); else passo(t0);
    };

    function svgDe(q, pos, alvo) {
      const o = [], cod = COD[q.modo];
      if (q.modo === "hanoi") {
        const base = alvo.y0 - 46;
        o.push(`<rect class="rec-chao" x="14" y="${base}" width="${3 * alvo.TW + 12}" height="6" rx="2"/>`);
        "ABC".split("").forEach((nome, k) => {
          const x = 20 + k * alvo.TW + alvo.TW / 2;
          o.push(`<rect class="rec-haste" x="${x - 3}" y="${base - Math.max(q.n, 3) * alvo.DH - 14}" width="6" height="${Math.max(q.n, 3) * alvo.DH + 14}" rx="2"/>`);
          o.push(`<text class="rec-torre" x="${x}" y="${base + 18}">${nome}</text>`);
        });
        pos.forEach((p, id) => {
          if (id[0] !== "d") return;
          const d = Number(id.slice(1));
          o.push(`<g class="rec-disco d${(d - 1) % 6}${q.disco === d ? " movido" : ""}"><rect x="${p.x - p.w / 2}" y="${p.y}" width="${p.w}" height="${alvo.DH - 2}" rx="5"/>` +
            `<text x="${p.x}" y="${p.y + alvo.DH / 2 - 1}">${d}</text></g>`);
        });
        // saída do programa
        const sx = 20 + 3 * alvo.TW + 16, ult = q.out.slice(-MAXSAIDA);
        o.push(`<text class="rec-tit" x="${sx}" y="14">saída${q.out.length > MAXSAIDA ? ` (últimas ${MAXSAIDA} de ${q.out.length})` : ""}</text>`);
        ult.forEach((l, k) => o.push(`<text class="rec-saida${k === ult.length - 1 && q.disco ? " nova" : ""}" x="${sx}" y="${32 + k * 15}">${esc(l)}</text>`));
      }
      // código
      const y0 = alvo.y0;
      o.push(`<text class="rec-tit" x="10" y="${y0 - 8}">código</text>`);
      cod.forEach((l, k) => {
        if (q.linha === k) o.push(`<rect class="rec-linha" x="6" y="${y0 + k * LH}" width="${alvo.codW}" height="${LH}" rx="3"/>`);
        o.push(`<text class="rec-cod" x="10" y="${y0 + k * LH + LH / 2}">${esc(l)}</text>`);
      });
      // pilha de execução
      o.push(`<text class="rec-tit" x="${alvo.xs}" y="${y0 - 8}">pilha de execução</text>`);
      o.push(`<line class="rec-fundo" x1="${alvo.xs - 4}" y1="${alvo.fundo + 2}" x2="${alvo.xs + RW + 4}" y2="${alvo.fundo + 2}"/>`);
      q.pilha.forEach((r, i) => {
        const p = pos.get("r" + r.id);
        if (!p) return;
        o.push(`<g class="rec-reg ${r.cls}" style="opacity:${p.a}"><rect x="${p.x}" y="${p.y}" width="${RW}" height="${RHt}" rx="4"/>` +
          `<text class="rec-nome" x="${p.x + 8}" y="${p.y + RHt / 2}">${esc(r.txt)}</text>` +
          `<text class="rec-est" x="${p.x + RW - 8}" y="${p.y + RHt / 2}">${esc(r.est)}</text></g>`);
        if (i === q.pilha.length - 1) o.push(`<text class="rec-topo" x="${p.x + RW + 6}" y="${p.y + RHt / 2}">← topo</text>`);
      });
      if (!q.pilha.length) o.push(`<text class="rec-vazia" x="${alvo.xs + RW / 2}" y="${alvo.fundo - 14}">(vazia)</text>`);
      if (q.modo === "fatorial" && q.out.length) o.push(`<text class="rec-saida nova" x="10" y="${alvo.h - 12}">saída: ${esc(q.out.join(" "))}</text>`);
      return o.join("");
    }
  }

  // ------------------------------------------------------------- montagem
  function cria(div) {
    const modo = div.dataset.modo || "fatorial";
    const lim = modo === "hanoi" ? [1, 6] : [0, 12];
    let n = Math.min(lim[1], Math.max(lim[0], numeros(div.dataset.valores || (modo === "hanoi" ? "3" : "4"))[0] ?? 3));
    let rep;
    const executa = (tocar) => {
      const g = new Gerador(modo, n);
      if (modo === "hanoi") g.executaHanoi(); else g.fatorial();
      g.q.forEach((q) => {
        const prof = q.pilha.length ? q.pilha.length - 1 : 0;
        q.extra = `registros de ${modo === "hanoi" ? "hanoi" : "fat"} na pilha: <b>${prof}</b>` +
          (modo === "hanoi" ? ` &nbsp;·&nbsp; movimentos: <b>${q.out.length}</b>` : "");
      });
      rep.define(g.q, tocar);
    };
    rep = new Reprodutor(div, {
      desenha: null,
      formulario(f) {
        const rot = el("label", "sim-rot", "n ", f);
        const ent = el("input", "sim-k", null, rot);
        ent.type = "number"; ent.min = lim[0]; ent.max = lim[1]; ent.value = n;
        const vai = () => { const v = Number(ent.value); if (Number.isInteger(v)) { n = Math.min(lim[1], Math.max(lim[0], v)); ent.value = n; executa(true); } };
        botao(f, modo === "hanoi" ? "Resolver" : "Calcular", vai, "sim-principal");
        ent.addEventListener("keydown", (e) => { if (e.key === "Enter") vai(); });
      },
    });
    rep.op.desenha = desenho(rep.area);
    executa(false);
    return rep;
  }

  window.SimRecursao = { Gerador };   // para testes
  montaTodos("sim-recursao", cria);
})();
