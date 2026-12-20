// =========================================================================
// complexidade.js — simulador do capítulo de complexidade de algoritmos.
//
// <div class="sim-complexidade"
//      data-modo="busca|max|inverte|ordem|crescimento"
//      data-valores="15 8 23 4"              busca, max, inverte: o vetor
//      data-roteiro="15; 16; 50"             busca: as chaves procuradas
//      data-funcao="livro|parcelas"          ordem: o par f, g
//      data-metodo="O|omega|theta"           ordem: a relação
//      data-k="2"                            ordem: c (theta: "c1 c2")
//      data-tamanho="20"                     crescimento: o maior n
//      data-controles="roteiro|completo">
//
// busca, max, inverte: executam passo a passo a busca sequencial, a função
//   maximo e o trecho que inverte a sequência, contando as operações.
// ordem: monta, n a n, a tabela de f(n) e c·g(n) da definição de O (ou de
//   Ômega e Theta) e a desenha num gráfico, marcando a partir de onde vale.
// crescimento: desenha as ordens de complexidade mais comuns, n a n.
// =========================================================================
(function () {
  "use strict";
  const { Reprodutor, el, botao, numeros, montaTodos } = window.SimBase;
  const SVGNS = "http://www.w3.org/2000/svg";
  const fmt = (v) => (Number.isInteger(v) ? v.toLocaleString("pt-BR") : v.toLocaleString("pt-BR", { maximumFractionDigits: 2 }));
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  // ===================================================== vetor: contagens
  const CW = 40;
  class Vetor {
    constructor(vals) { this.v = vals.slice(); this.ids = vals.map((_, i) => i); this.q = []; this.cont = 0; }
    quadro(msg, o) {
      o = o || {};
      this.q.push(Object.assign({ tipo: "vetor", v: this.v.slice(), ids: this.ids.slice(), msg, marcas: {}, ptr: {} }, o,
        { extra: o.extra || this.extra() }));
    }
    busca(chave) {
      const n = this.v.length;
      this.extra = () => `elementos consultados: <b>${this.cont}</b>`;
      this.cont = 0;
      this.quadro(`Busca sequencial da chave ${chave}: consulta os elementos, a partir do primeiro, até achá-la ou chegar ao fim.`, { chave });
      for (let i = 0; i < n; i++) {
        this.cont++;
        const ach = this.v[i] === chave;
        const m = {}; for (let k = 0; k < i; k++) m[k] = "visto"; m[i] = ach ? "achado" : "atual";
        if (ach) {
          const caso = i === 0 ? " É o melhor caso: f(n) = 1." : i === n - 1 ? ` A chave estava no último elemento: pior caso, f(n) = n = ${n}.` : "";
          this.quadro(`v[${i}] = ${this.v[i]} é a chave: encontrada com ${this.cont} ${this.cont === 1 ? "elemento consultado" : "elementos consultados"}.${caso}`, { chave, marcas: m, ptr: { [i]: "i" } });
          return this.cont;
        }
        this.quadro(`v[${i}] = ${this.v[i]} ≠ ${chave}: passa para o próximo elemento.`, { chave, marcas: m, ptr: { [i]: "i" } });
      }
      const m = {}; for (let k = 0; k < n; k++) m[k] = "visto";
      this.quadro(`A chave ${chave} não está no vetor: foram consultados todos os ${n} elementos. É o pior caso: f(n) = n = ${n}.`, { chave, marcas: m });
      return this.cont;
    }
    max() {
      const A = this.v, n = A.length;
      let temp = A[0];
      this.extra = () => `comparações entre elementos: <b>${this.cont}</b>`;
      this.quadro(`maximo(v, ${n}): maior = v[0] = ${temp}.`, { temp, marcas: { 0: "achado" } });
      let im = 0;
      for (let i = 1; i < n; i++) {
        this.cont++;
        const m = { [im]: "achado", [i]: "atual" };
        if (temp < A[i]) {
          const ant = temp;
          temp = A[i]; im = i;
          this.quadro(`i = ${i}: v[${i}] > maior (${A[i]} > ${ant}): maior = v[${i}] = ${temp}.`,
            { temp, marcas: { [i]: "achado" }, ptr: { [i]: "i" } });
        } else {
          this.quadro(`i = ${i}: v[${i}] > maior é falso (${A[i]} ≤ ${temp}): maior continua ${temp}.`, { temp, marcas: m, ptr: { [i]: "i" } });
        }
      }
      this.quadro(`maximo devolve ${temp}. Uma comparação por iteração do for: f(n) = n − 1 = ${n - 1} comparações.`, { temp, marcas: { [im]: "achado" } });
    }
    inverte() {
      const S = this.v, ids = this.ids, n = S.length;
      let atrib = 0;
      this.extra = () => `passos (trocas): <b>${this.cont}</b> &nbsp;·&nbsp; atribuições: <b>${atrib}</b>`;
      this.quadro(`Inverte a sequência de n = ${n} elementos: o for vai de i = 0 até i < n / 2 = ${Math.floor(n / 2)}.`);
      for (let i = 0; i < Math.floor(n / 2); i++) {
        const j = n - i - 1;
        this.quadro(`i = ${i}: troca S[${i}] = ${S[i]} com S[n − i − 1] = S[${j}] = ${S[j]}.`, { marcas: { [i]: "atual", [j]: "atual" }, ptr: { [i]: "i", [j]: "n−i−1" } });
        [S[i], S[j]] = [S[j], S[i]]; [ids[i], ids[j]] = [ids[j], ids[i]];
        this.cont++; atrib += 3;
        this.quadro(`Um passo: temp = S[${i}]; S[${i}] = S[${j}]; S[${j}] = temp (três atribuições).`, { marcas: { [i]: "achado", [j]: "achado" }, ptr: { [i]: "i", [j]: "n−i−1" } });
      }
      this.quadro(`i = ${Math.floor(n / 2)} não é menor que n / 2: fim. Foram ⌊n/2⌋ = ⌊${n}/2⌋ = ${this.cont} ${this.cont === 1 ? "passo" : "passos"}` +
        (n % 2 ? `; o elemento do meio, S[${(n - 1) / 2}], fica no lugar.` : "."));
    }
  }

  // ==================================================== funções e gráficos
  const PARES = {
    livro: { f: (n) => 2 * n * n + 6 * n + 4, g: (n) => n * n, ft: "f(n) = 2n² + 6n + 4", gt: "g(n) = n²", N: 10, passo: 1 },
    parcelas: { f: (n) => 2 * n * n + 100 * n + 1000, g: (n) => n * n, ft: "f(n) = 2n² + 100n + 1000", gt: "g(n) = n²", N: 2000, passo: 100 },
  };
  const ORDENS = [
    { nome: "1", f: () => 1, cor: "o0" },
    { nome: "log n", f: (n) => Math.log2(n), cor: "o1" },
    { nome: "n", f: (n) => n, cor: "o2" },
    { nome: "n log n", f: (n) => n * Math.log2(n), cor: "o3" },
    { nome: "n²", f: (n) => n * n, cor: "o4" },
    { nome: "n³", f: (n) => n * n * n, cor: "o5" },
    { nome: "2ⁿ", f: (n) => 2 ** n, cor: "o6" },
  ];

  function ordem(par, rel, cs) {
    const P = PARES[par], q = [];
    const [c1, c2] = cs;
    const vale = (n) => {
      const f = P.f(n), g = P.g(n);
      if (rel === "O") return f <= c1 * g;
      if (rel === "omega") return f >= c1 * g;
      return c1 * g <= f && f <= c2 * g;
    };
    const rot = rel === "O" ? `f(n) ≤ ${fmt(c1)}·g(n)` : rel === "omega" ? `f(n) ≥ ${fmt(c1)}·g(n)` : `${fmt(c1)}·g(n) ≤ f(n) ≤ ${fmt(c2)}·g(n)`;
    const pts = [];
    for (let n = 0; n <= P.N; n += P.passo) pts.push(n);
    const base = { tipo: "ordem", P, rel, c1, c2, pts };
    q.push(Object.assign({}, base, { ate: -1, msg: `${P.ft} e ${P.gt}. Vamos verificar, n a n, se ${rot}.`, extra: rot }));
    pts.forEach((n, k) => {
      const f = P.f(n), g = P.g(n), ok = vale(n);
      const lado = rel === "O" ? `${fmt(f)} ${ok ? "≤" : ">"} ${fmt(c1)}·${fmt(g)} = ${fmt(c1 * g)}`
        : rel === "omega" ? `${fmt(f)} ${ok ? "≥" : "<"} ${fmt(c1)}·${fmt(g)} = ${fmt(c1 * g)}`
          : `${fmt(c1 * g)} ≤ ${fmt(f)} ≤ ${fmt(c2 * g)} ${ok ? "vale" : "não vale"}`;
      q.push(Object.assign({}, base, { ate: k, msg: `n = ${fmt(n)}: f(n) = ${fmt(f)}, g(n) = ${fmt(g)}; ${lado} ${ok ? "✓" : "✗"}`,
        extra: `n = ${fmt(n)} &nbsp;·&nbsp; f(n) = <b>${fmt(f)}</b> &nbsp;·&nbsp; ` +
          (rel === "theta" ? `${fmt(c1)}·g(n) = <b>${fmt(c1 * g)}</b> &nbsp;·&nbsp; ${fmt(c2)}·g(n) = <b>${fmt(c2 * g)}</b>` : `${fmt(c1)}·g(n) = <b>${fmt(c1 * g)}</b>`) }));
    });
    let ult = -1;
    pts.forEach((n, k) => { if (!vale(n)) ult = k; });
    let fim;
    if (ult === pts.length - 1) fim = `Nos valores mostrados, ${rot} não chega a valer de forma estável: experimente outra constante.`;
    else if (ult < 0) fim = `${rot} vale em todos os valores mostrados, desde n = 0.`;
    else if (P.passo === 1) fim = `A partir de n = ${pts[ult + 1]}, ${rot} em todos os valores mostrados: a tabela sugere que a relação vale com n₀ = ${pts[ult]}.`;
    else fim = `A partir de n = ${fmt(pts[ult + 1])}, ${rot} em todos os valores mostrados.`;
    q.push(Object.assign({}, base, { ate: pts.length - 1, n0: ult, msg: fim, extra: rot }));
    return q;
  }

  function crescimento(N) {
    const q = [];
    q.push({ tipo: "cresc", N, ate: 0, msg: `As ordens mais comuns, da menor para a maior, para n de 1 a ${N} (logaritmos na base 2).`, extra: null });
    for (let n = 1; n <= N; n++) {
      q.push({ tipo: "cresc", N, ate: n, msg: n === N ? `Para n = ${N}, a diferença entre as ordens é enorme: compare os valores abaixo do gráfico. Na escala logarítmica, cada linha horizontal vale 10 vezes a anterior.` : `n = ${n}.`,
        extra: ORDENS.map((o) => `<span class="cpx-val ${o.cor}">${o.nome === "1" ? "constante" : o.nome} = <b>${fmt(Math.round(o.f(n) * 100) / 100)}</b></span>`).join(" ") });
    }
    return q;
  }

  // -------------------------------------------------------------- desenho
  function desenho(area, opcoes) {
    const s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("class", "abb-svg cpx-svg");
    s.setAttribute("role", "img");
    area.append(s);
    let atual = new Map(), raf = 0;

    function vetor(q, pos, w, h) {
      const o = [];
      const xi = (i) => 20 + i * CW;
      q.v.forEach((_, k) => o.push(`<text class="cpx-idx" x="${xi(k) + CW / 2}" y="78">${k}</text>`));
      q.ids.forEach((id, k) => {
        const p = pos.get(id);
        o.push(`<g class="cpx-cel ${q.marcas[k] || ""}"><rect x="${p.x}" y="${p.y}" width="${CW - 4}" height="32" rx="4"/><text x="${p.x + (CW - 4) / 2}" y="${p.y + 16}">${q.v[k]}</text></g>`);
      });
      Object.entries(q.ptr).forEach(([k, t]) => o.push(`<text class="cpx-ptr" x="${xi(Number(k)) + CW / 2 - 2}" y="98">↑ ${t}</text>`));
      const xv = 20 + q.v.length * CW + 18;
      if (q.chave != null) o.push(`<text class="cpx-var" x="${xv}" y="28">chave</text><g class="cpx-cel destaque"><rect x="${xv}" y="38" width="44" height="32" rx="4"/><text x="${xv + 22}" y="54">${q.chave}</text></g>`);
      if (q.temp != null) o.push(`<text class="cpx-var" x="${xv}" y="28">maior</text><g class="cpx-cel destaque"><rect x="${xv}" y="38" width="44" height="32" rx="4"/><text x="${xv + 22}" y="54">${q.temp}</text></g>`);
      return o.join("");
    }

    function eixos(o, X, Y, x0, x1, y0, y1, log, rotX) {
      o.push(`<line class="cpx-eixo" x1="${X(x0)}" y1="${Y(y0)}" x2="${X(x1)}" y2="${Y(y0)}"/><line class="cpx-eixo" x1="${X(x0)}" y1="${Y(y0)}" x2="${X(x0)}" y2="${Y(y1)}"/>`);
      const tx = rotX || [];
      tx.forEach((t) => o.push(`<text class="cpx-tick" x="${X(t)}" y="${Y(y0) + 13}">${fmt(t)}</text>`));
      if (log) {
        for (let e = 0; 10 ** e <= y1; e++) {
          o.push(`<line class="cpx-grade" x1="${X(x0)}" y1="${Y(10 ** e)}" x2="${X(x1)}" y2="${Y(10 ** e)}"/>`);
          o.push(`<text class="cpx-tick y" x="${X(x0) - 4}" y="${Y(10 ** e)}">${e < 4 ? fmt(10 ** e) : "10^" + e}</text>`);
        }
      } else {
        const passo = niceStep((y1 - y0) / 5);
        for (let t = Math.ceil(y0 / passo) * passo; t <= y1 + 1e-9; t += passo) {
          o.push(`<line class="cpx-grade" x1="${X(x0)}" y1="${Y(t)}" x2="${X(x1)}" y2="${Y(t)}"/>`);
          o.push(`<text class="cpx-tick y" x="${X(x0) - 4}" y="${Y(t)}">${fmt(t)}</text>`);
        }
      }
    }
    function niceStep(x) { const p = 10 ** Math.floor(Math.log10(x)); const m = x / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }

    function grafOrdem(q) {
      const o = [], W = 540, H = 300, L = 62, R = 120, T = 14, B = 34;
      const P = q.P, pts = q.pts;
      const cmax = q.rel === "theta" ? q.c2 : q.c1;
      let ymax = 0, ymin = 0;
      pts.forEach((n) => { ymax = Math.max(ymax, P.f(n), cmax * P.g(n), P.g(n)); ymin = Math.min(ymin, P.f(n)); });
      ymax = niceStep(ymax / 5) * Math.ceil(ymax / niceStep(ymax / 5));
      const X = (n) => L + (n / P.N) * (W - L - R), Y = (y) => H - B - ((y - ymin) / (ymax - ymin)) * (H - B - T);
      eixos(o, X, Y, 0, P.N, ymin, ymax, false, pts.filter((_, k) => pts.length <= 11 || k % 2 === 0));
      if (q.n0 != null && q.n0 < pts.length - 1) {
        const xa = X(pts[q.n0 + 1]);
        o.push(`<rect class="cpx-faixa" x="${xa}" y="${T}" width="${X(P.N) - xa}" height="${H - B - T}"/>`);
        o.push(`<text class="cpx-tick" x="${xa}" y="${T + 8}" style="text-anchor:start">  vale daqui em diante</text>`);
      }
      const vis = pts.slice(0, q.ate + 1);
      const linha = (fn, cls, nome) => {
        if (!vis.length) return;
        o.push(`<polyline class="cpx-linha ${cls}" points="${vis.map((n) => `${X(n)},${Y(fn(n))}`).join(" ")}"/>`);
        vis.forEach((n) => o.push(`<circle class="cpx-pt ${cls}" cx="${X(n)}" cy="${Y(fn(n))}" r="3"/>`));
        const n = vis[vis.length - 1];
        o.push(`<text class="cpx-leg ${cls}" x="${X(n) + 6}" y="${Y(fn(n))}">${nome}</text>`);
      };
      linha((n) => q.c1 * P.g(n), "cg", `${fmt(q.c1)}·g(n)`);
      if (q.rel === "theta") linha((n) => q.c2 * P.g(n), "cg2", `${fmt(q.c2)}·g(n)`);
      linha(P.f, "f", "f(n)");
      o.push(`<text class="cpx-tick" x="${X(P.N)}" y="${H - 6}">n</text>`);
      return { svg: o.join(""), w: W, h: H };
    }

    function grafCresc(q) {
      const o = [], W = 540, H = 300, L = 62, R = 70, T = 14, B = 34, N = q.N, log = opcoes.escala() === "log";
      const ymax = log ? 10 ** Math.ceil(Math.log10(2 ** N)) : N * N * N;
      const X = (n) => L + ((n - 1) / (N - 1)) * (W - L - R);
      const Y = log ? (y) => H - B - (Math.log10(Math.max(y, 1)) / Math.log10(ymax)) * (H - B - T)
        : (y) => H - B - (Math.min(y, ymax * 1.05) / ymax) * (H - B - T);
      const tx = []; for (let n = 1; n <= N; n++) if (n === 1 || n % (N > 20 ? 10 : 5) === 0) tx.push(n);
      eixos(o, X, Y, 1, N, log ? 1 : 0, ymax, log, tx);
      ORDENS.forEach((ord) => {
        const vis = []; for (let n = 1; n <= q.ate; n++) vis.push(n);
        if (!vis.length) return;
        const pts = vis.filter((n) => log || ord.f(n) <= ymax * 1.05);
        if (!pts.length) return;
        o.push(`<polyline class="cpx-linha ${ord.cor}" points="${pts.map((n) => `${X(n)},${Y(ord.f(n))}`).join(" ")}"/>`);
        const n = pts[pts.length - 1];
        o.push(`<text class="cpx-leg ${ord.cor}" x="${X(n) + 6}" y="${Y(ord.f(n))}">${ord.nome}</text>`);
      });
      if (!log) o.push(`<text class="cpx-tick" x="${L + 6}" y="${T + 6}" style="text-anchor:start">(o eixo vertical vai até ${fmt(ymax)} = n³ para n = ${N})</text>`);
      return { svg: o.join(""), w: W, h: H };
    }

    return function desenha(q, animado) {
      if (q.tipo !== "vetor") {
        const g = q.tipo === "ordem" ? grafOrdem(q) : grafCresc(q);
        s.setAttribute("viewBox", `0 0 ${g.w} ${g.h}`);
        s.style.maxWidth = Math.round(g.w * 1.25) + "px";
        s.innerHTML = g.svg;
        atual = new Map();
        return;
      }
      const w = 20 + q.v.length * CW + 90, h = 108;
      s.setAttribute("viewBox", `0 0 ${w} ${h}`);
      s.style.maxWidth = Math.round(w * 1.3) + "px";
      const alvo = new Map();
      q.ids.forEach((id, k) => alvo.set(id, { x: 20 + k * CW, y: 38 }));
      const ini = atual;
      const dur = animado ? parseFloat(getComputedStyle(area).getPropertyValue("--sim-dur")) || 450 : 0;
      cancelAnimationFrame(raf);
      const t0 = performance.now();
      const passo = (agora) => {
        let t = dur ? Math.min(1, (agora - t0) / dur) : 1;
        t = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const pos = new Map();
        alvo.forEach((p, id) => {
          const a = ini.get(id) || p;
          const arco = a.x !== p.x ? -Math.sin(Math.PI * t) * 26 : 0;
          pos.set(id, { x: a.x + (p.x - a.x) * t, y: a.y + (p.y - a.y) * t + arco });
        });
        s.innerHTML = vetor(q, pos, w, h);
        if (t < 1) raf = requestAnimationFrame(passo); else atual = pos;
      };
      if (dur) raf = requestAnimationFrame(passo); else passo(t0);
    };
  }

  // ------------------------------------------------------------- montagem
  function cria(div) {
    const modo = div.dataset.modo || "busca";
    let vals = numeros(div.dataset.valores || "15 8 23 4 42 16 9 31").slice(0, 12);
    let chaves = (div.dataset.roteiro || "").split(";").map((x) => Number(x.trim())).filter((x) => !isNaN(x) && String(x) !== "");
    let par = div.dataset.funcao || "livro", rel = div.dataset.metodo || "O";
    let cs = numeros(div.dataset.k || (rel === "theta" ? "1 6" : "2"));
    let N = Number(div.dataset.tamanho || 20);
    let rep, escala = "log", aviso;
    const executa = (tocar) => {
      let q;
      if (modo === "ordem") q = ordem(par, rel, [cs[0], cs[1] ?? cs[0]]);
      else if (modo === "crescimento") q = crescimento(N);
      else {
        const g = new Vetor(vals);
        if (modo === "busca") {
          const ks = chaves.length ? chaves : [vals[0]];
          ks.forEach((k) => g.busca(k));
        } else if (modo === "max") g.max();
        else g.inverte();
        q = g.q;
      }
      rep.define(q, tocar);
    };
    rep = new Reprodutor(div, {
      desenha: null,
      formulario(f) {
        if (modo === "busca" || modo === "max" || modo === "inverte") {
          const ent = el("input", "sim-valor-ent", null, f); ent.type = "text"; ent.value = vals.join(" ");
          ent.setAttribute("aria-label", "Vetor");
          let ch = null;
          if (modo === "busca") {
            const r = el("label", "sim-rot", "chave ", f);
            ch = el("input", "sim-k", null, r); ch.type = "number"; ch.value = chaves[0] ?? vals[0];
          }
          const vai = () => {
            const v = numeros(ent.value);
            if (!v.length || v.length > 12) { aviso.textContent = "Use de 1 a 12 valores."; return; }
            aviso.textContent = ""; vals = v;
            if (ch) chaves = [Number(ch.value)];
            executa(true);
          };
          botao(f, modo === "busca" ? "Buscar" : "Executar", vai, "sim-principal");
          [ent, ch].forEach((e) => e && e.addEventListener("keydown", (ev) => { if (ev.key === "Enter") vai(); }));
        } else if (modo === "ordem") {
          const sp = el("select", "sim-sel", null, f);
          Object.entries(PARES).forEach(([k, p]) => { const o = el("option", null, `${p.ft}, ${p.gt}`, sp); o.value = k; });
          sp.value = par;
          const sr = el("select", "sim-sel", null, f);
          [["O", "f = O(g)"], ["omega", "f = Ω(g)"], ["theta", "f = Θ(g)"]].forEach(([k, t]) => { const o = el("option", null, t, sr); o.value = k; });
          sr.value = rel;
          const r1 = el("label", "sim-rot", "c₁ ", f); const e1 = el("input", "sim-k", null, r1); e1.type = "number"; e1.step = "any"; e1.value = cs[0];
          const r2 = el("label", "sim-rot", "c₂ ", f); const e2 = el("input", "sim-k", null, r2); e2.type = "number"; e2.step = "any"; e2.value = cs[1] ?? 6;
          const ajusta = () => { r2.style.display = sr.value === "theta" ? "" : "none"; r1.firstChild.textContent = sr.value === "theta" ? "c₁ " : "c "; };
          sr.onchange = ajusta; ajusta();
          botao(f, "Verificar", () => {
            const a = Number(e1.value), b = Number(e2.value);
            if (!(a > 0) || (sr.value === "theta" && !(b >= a))) { aviso.textContent = "As constantes devem ser positivas (e c₁ ≤ c₂)."; return; }
            aviso.textContent = ""; par = sp.value; rel = sr.value; cs = [a, b]; executa(true);
          }, "sim-principal");
        } else {
          const rn = el("label", "sim-rot", "n até ", f); const sn = el("select", "sim-sel", null, rn);
          [10, 20, 30, 40].forEach((x) => { const o = el("option", null, String(x), sn); o.value = x; });
          sn.value = N;
          const re = el("label", "sim-rot", "eixo vertical ", f); const se = el("select", "sim-sel", null, re);
          [["log", "logarítmico"], ["linear", "linear"]].forEach(([k, t]) => { const o = el("option", null, t, se); o.value = k; });
          se.onchange = () => { escala = se.value; rep.mostra(rep.i, false); };
          botao(f, "Desenhar", () => { N = Number(sn.value); executa(true); }, "sim-principal");
        }
        aviso = el("span", "arv-aviso", "", f);
      },
    });
    rep.op.desenha = desenho(rep.area, { escala: () => escala });
    executa(false);
    return rep;
  }

  window.SimComplexidade = { Vetor, ordem, crescimento, PARES };   // para testes
  montaTodos("sim-complexidade", cria);
})();
