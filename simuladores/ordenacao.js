// =========================================================================
// ordenacao.js — simulador animado dos métodos de ordenação interna
// (capítulo de ordenação e pesquisa).
//
// <div class="sim-ordenacao"
//      data-metodo="bolha|selecao|insercao|shell|quick|cormen|heap|parcial"
//      data-valores="35 12 48 7 23 16"      o vetor a ordenar
//      data-incrementos="3 2 1"             shell: incrementos (padrão: os do
//                                           código, h = 3h + 1)
//      data-k="3"                           parcial: quantos elementos ordenar
//      data-controles="roteiro|completo">
//
// Cada método segue a função em C do livro: bublesort, selecao, insercao,
// shellsort, quicksort (particao e ordena, de Wirth), quickSort (partition e
// qSort, de Cormen), heapsort (refaz) e selecaoparcial. O vetor é desenhado
// em barras; no heapsort, também como árvore binária completa.
// =========================================================================
(function () {
  "use strict";
  const { Reprodutor, el, botao, numeros, montaTodos } = window.SimBase;
  const SVGNS = "http://www.w3.org/2000/svg";
  const BW = 42, MX = 30, HMAX = 120, FL = 46, TR = 15, TDY = 52;
  const NOMES = { bolha: "método da bolha", selecao: "ordenação por seleção", insercao: "ordenação por inserção",
    shell: "shellsort", quick: "quicksort (Wirth)", cormen: "quicksort (Cormen)", heap: "heapsort", parcial: "ordenação parcial" };

  class Gerador {
    constructor(vals, metodo, op) {
      this.val = vals.slice();
      this.arr = vals.map((_, i) => i);
      this.n = vals.length;
      this.metodo = metodo; this.op = op || {};
      this.comp = 0; this.mov = 0;
      this.pronto = {}; this.flut = null; this.hs = null;
      this.q = [];
    }
    v(p) { return this.val[this.arr[p]]; }
    vet() { return "⟨" + this.arr.map((id) => (id == null ? "_" : this.val[id])).join(", ") + "⟩"; }
    troca(a, b) { const t = this.arr[a]; this.arr[a] = this.arr[b]; this.arr[b] = t; this.mov++; }
    quadro(msg, o) {
      o = o || {};
      const cp = {};
      for (const p in this.pronto) cp[p] = "pronto";
      if (o.faixa) for (let p = 0; p < this.n; p++) if (p < o.faixa[0] || p > o.faixa[1]) cp[p] = cp[p] || "fora";
      Object.assign(cp, o.cp || {});
      this.q.push({ arr: this.arr.slice(), val: this.val, msg, cp, rot: o.rot || {}, flut: this.flut && Object.assign({}, this.flut),
        hs: this.hs, comp: this.comp, mov: this.mov, metodo: this.metodo, faixa: o.faixa || null });
    }
    rotulos(pares) {
      const r = {};
      pares.forEach(([p, t]) => { if (p >= 0 && p < this.n) r[p] = r[p] ? r[p] + ", " + t : t; });
      return r;
    }
    fim() {
      for (let p = 0; p < this.n; p++) this.pronto[p] = true;
      this.flut = null; this.hs = null;
      this.quadro(`Vetor ordenado: ${this.vet()}.`);
    }

    // ------------------------------------------------------------ bolha
    bolha() {
      const n = this.n;
      let troca, pass = 0;
      do {
        troca = false; pass++;
        this.quadro(`Passagem ${pass}: troca = FALSE; cada elemento é comparado com o seguinte.`);
        for (let i = 0; i < n - 1; i++) {
          this.comp++;
          const a = this.v(i), b = this.v(i + 1);
          if (a > b) {
            this.quadro(`v[${i}] = ${a} > v[${i + 1}] = ${b}: fora de ordem.`, { cp: { [i]: "troca", [i + 1]: "troca" }, rot: this.rotulos([[i, "i"], [i + 1, "i+1"]]) });
            this.troca(i, i + 1); troca = true;
            this.quadro(`Os dois são trocados, e troca = TRUE: ${this.vet()}.`, { cp: { [i]: "mudou", [i + 1]: "mudou" }, rot: this.rotulos([[i, "i"], [i + 1, "i+1"]]) });
          } else this.quadro(`v[${i}] = ${a} ≤ v[${i + 1}] = ${b}: já estão em ordem.`, { cp: { [i]: "comp", [i + 1]: "comp" }, rot: this.rotulos([[i, "i"], [i + 1, "i+1"]]) });
        }
        this.pronto[n - pass] = true;
        this.quadro(`Fim da passagem ${pass}: ` + (troca
          ? `houve troca, e o ${this.v(n - pass)} já está na sua posição definitiva; nova passagem.`
          : "nenhuma troca: o vetor está ordenado."));
      } while (troca);
    }

    // ---------------------------------------------- seleção (e parcial)
    selecao(lim) {
      const n = this.n;
      for (let i = 0; i < lim; i++) {
        let menor = i;
        this.quadro(`i = ${i}: procura o menor elemento de v[${i}..${n - 1}]; começa com menor = ${i}.`,
          { cp: { [i]: "menor" }, rot: this.rotulos([[i, "i, menor"]]), faixa: [i, n - 1] });
        for (let j = i + 1; j < n; j++) {
          this.comp++;
          const novo = this.v(j) < this.v(menor);
          const antes = menor;
          if (novo) menor = j;
          this.quadro(novo ? `v[${j}] = ${this.v(j)} < v[${antes}] = ${this.v(antes)}: menor = ${j}.`
            : `v[${j}] = ${this.v(j)} não é menor que v[${menor}] = ${this.v(menor)}.`,
          { cp: { [j]: "comp", [menor]: "menor" }, rot: this.rotulos([[i, "i"], [menor, "menor"], [j, "j"]]), faixa: [i, n - 1] });
        }
        this.troca(i, menor);
        this.pronto[i] = true;
        this.quadro(menor === i ? `O menor já está em v[${i}] (a troca é do elemento consigo mesmo).`
          : `v[${i}] e v[${menor}] são trocados: o ${this.v(i)} vai para a sua posição definitiva. ${this.vet()}.`,
        { cp: { [i]: "mudou", [menor]: menor === i ? "mudou" : "troca" }, rot: this.rotulos([[i, "i"], [menor, "menor"]]) });
      }
      if (lim < n) {
        this.quadro(`As ${lim} primeiras posições contêm os ${lim} menores valores, em ordem; as demais ficam como estão: ${this.vet()}.`);
        return true;
      }
      return false;
    }

    // --------------------------------------------- inserção e shellsort
    passada(h, segmento) {
      const n = this.n;
      for (let i = h; i < n; i++) {
        const id = this.arr[i], x = this.val[id];
        const seg = {};
        if (segmento) for (let p = i % h; p < n; p += h) seg[p] = "segmento";
        else for (let p = 0; p < i; p++) seg[p] = "ordenado";
        this.arr[i] = null;
        this.flut = { id, pos: i };
        this.quadro(`i = ${i}: x = v[${i}] = ${x} sai do vetor` + (segmento
          ? ` e será inserido no seu segmento (posições ${i % h}, ${i % h + h}, ...), já ordenado até v[${i - h}].`
          : ` e será inserido em v[0..${i - 1}], que já está ordenado.`), { cp: seg, rot: this.rotulos([[i, "i"], [i - h, "j"]]) });
        let j = i - h;
        for (;;) {
          if (j < 0) break;
          this.comp++;
          if (!(x < this.v(j))) break;
          this.arr[j + h] = this.arr[j]; this.arr[j] = null; this.mov++;
          this.flut.pos = j;
          this.quadro(`x = ${x} < v[${j}] = ${this.val[this.arr[j + h]]}: v[${j + h}] = v[${j}] (desloca ${h === 1 ? "uma posição" : h + " posições"} para a direita).`,
            { cp: Object.assign({}, seg, { [j + h]: "troca" }), rot: this.rotulos([[i, "i"], [j - h, "j"]]) });
          j -= h;
        }
        this.arr[j + h] = id;
        this.flut = null;
        this.quadro((j < 0 ? `j = ${j} < 0` : `x = ${x} ≥ v[${j}] = ${this.v(j)}`) + `: x entra em v[${j + h}]. ${this.vet()}.`,
          { cp: Object.assign({}, seg, { [j + h]: "mudou" }), rot: this.rotulos([[i, "i"]]) });
      }
    }
    insercao() { this.passada(1, false); }
    shell() {
      let hs = this.op.incrementos;
      if (!hs || !hs.length) {
        hs = [];
        let h = 1;
        do h = 3 * h + 1; while (h < this.n);
        do { h = Math.floor(h / 3); hs.push(h); } while (h !== 1);
        this.quadro(`O primeiro incremento é o primeiro valor de h = 3h + 1 maior ou igual a n = ${this.n}, dividido por 3: ` +
          `os incrementos são ${hs.join(", ")}.`);
      } else this.quadro(`Os incrementos são ${hs.join(", ")}.`);
      hs.forEach((h) => {
        this.quadro(`h = ${h}: ` + (h === 1 ? "é uma ordenação por inserção comum." : `o vetor tem ${h} segmentos de elementos a distância ${h}; cada um é ordenado por inserção.`));
        this.passada(h, h > 1);
        this.quadro(`Fim da passada com h = ${h}: ${this.vet()}.`);
      });
    }

    // ---------------------------------------------- quicksort de Wirth
    ordena(esq, dir) {
      const F = [esq, dir];
      this.quadro(`ordena(${esq}, ${dir}): particiona v[${esq}..${dir}].`, { faixa: F });
      let i = esq, j = dir;
      const m = Math.floor((i + j) / 2), x = this.v(m), px = this.arr[m];
      const piv = () => { const p = this.arr.indexOf(px); return p >= 0 ? { [p]: "pivo" } : {}; };
      this.quadro(`O pivô é o elemento central, x = v[${m}] = ${x}; i = ${i} e j = ${j}.`, { faixa: F, cp: piv(), rot: this.rotulos([[i, "i"], [j, "j"]]) });
      do {
        while (true) { this.comp++; if (!(x > this.v(i))) break; i++; }
        while (true) { this.comp++; if (!(x < this.v(j))) break; j--; }
        this.quadro(`i avança até v[${i}] = ${this.v(i)} ≥ ${x}, e j recua até v[${j}] = ${this.v(j)} ≤ ${x}.`,
          { faixa: F, cp: Object.assign(piv(), { [i]: "comp", [j]: "comp" }), rot: this.rotulos([[i, "i"], [j, "j"]]) });
        if (i <= j) {
          const a = i, b = j;
          this.troca(i, j); i++; j--;
          this.quadro((a === b ? `i = j: o elemento é "trocado" consigo mesmo` : `i ≤ j: v[${a}] e v[${b}] são trocados`) +
            `, e i e j andam uma posição. ${this.vet()}.`, { faixa: F, cp: Object.assign(piv(), { [a]: "troca", [b]: "troca" }), rot: this.rotulos([[i, "i"], [j, "j"]]) });
        }
      } while (i <= j);
      this.quadro(`i > j: a partição terminou. v[${esq}..${j}] ≤ ${x} ≤ v[${i}..${dir}].`, { faixa: F, rot: this.rotulos([[i, "i"], [j, "j"]]),
        cp: Object.fromEntries(Array.from({ length: dir - esq + 1 }, (_, k) => [esq + k, esq + k <= j ? "esq" : esq + k >= i ? "dir" : "pronto"])) });
      for (let p = j + 1; p < i; p++) this.pronto[p] = true;
      if (esq < j) this.ordena(esq, j); else if (esq === j) this.pronto[esq] = true;
      if (i < dir) this.ordena(i, dir); else if (i === dir) this.pronto[dir] = true;
    }

    // --------------------------------------------- quicksort de Cormen
    qSort(p, r) {
      if (p < r) {
        const F = [p, r], x = this.v(r);
        this.quadro(`qSort(${p}, ${r}): partition usa como pivô o último elemento, x = v[${r}] = ${x}; i = ${p - 1}.`,
          { faixa: F, cp: { [r]: "pivo" }, rot: this.rotulos([[r, "r"]]) });
        let i = p - 1;
        for (let j = p; j < r; j++) {
          this.comp++;
          if (this.v(j) <= x) {
            i++;
            const igual = i === j;
            this.troca(i, j);
            this.quadro(`v[${j}] = ${this.v(i)} ≤ ${x}: i = ${i}, e ` + (igual ? `v[${i}] fica onde está.` : `v[${i}] e v[${j}] são trocados.`),
              { faixa: F, cp: Object.assign(this.menores(p, i), { [r]: "pivo", [i]: igual ? "esq" : "troca", [j]: igual ? "esq" : "troca" }), rot: this.rotulos([[i, "i"], [j, "j"]]) });
          } else this.quadro(`v[${j}] = ${this.v(j)} > ${x}: fica à direita.`,
            { faixa: F, cp: Object.assign(this.menores(p, i), { [r]: "pivo", [j]: "comp" }), rot: this.rotulos([[i, "i"], [j, "j"]]) });
        }
        this.troca(i + 1, r);
        const q = i + 1;
        this.pronto[q] = true;
        this.quadro(`O pivô é trocado com v[${q}] e fica na sua posição definitiva, q = ${q}. ${this.vet()}.`,
          { faixa: F, cp: Object.assign(this.menores(p, i), { [q]: "pronto" }), rot: this.rotulos([[q, "q"]]) });
        this.qSort(p, q - 1);
        this.qSort(q + 1, r);
      } else if (p === r) this.pronto[p] = true;
    }
    menores(p, i) { const o = {}; for (let k = p; k <= i; k++) o[k] = "esq"; return o; }

    // ------------------------------------------------------- heapsort
    refaz(raiz, folha) {
      const ini = raiz;
      for (;;) {
        if (!(raiz * 2 + 1 <= folha)) {
          this.quadro(`v[${raiz}] não tem filhos na árvore: refaz termina.`, { cp: { [raiz]: "mudou" } });
          return;
        }
        let max;
        if (raiz * 2 + 1 === folha) max = raiz * 2 + 1;
        else { this.comp++; max = this.v(raiz * 2 + 1) > this.v(raiz * 2 + 2) ? raiz * 2 + 1 : raiz * 2 + 2; }
        this.comp++;
        const filhos = raiz * 2 + 1 === folha ? `o único filho, v[${max}] = ${this.v(max)}` : `o maior filho, v[${max}] = ${this.v(max)}`;
        if (this.v(raiz) < this.v(max)) {
          this.quadro(`refaz(${ini}, ${folha}): v[${raiz}] = ${this.v(raiz)} é menor que ${filhos}: os dois são trocados.`,
            { cp: { [raiz]: "troca", [max]: "troca" }, rot: this.rotulos([[raiz, "raiz"], [max, "max"]]) });
          this.troca(raiz, max);
          raiz = max;
        } else {
          this.quadro(`refaz(${ini}, ${folha}): v[${raiz}] = ${this.v(raiz)} não é menor que ${filhos}: termina.`,
            { cp: { [raiz]: "mudou", [max]: "comp" }, rot: this.rotulos([[raiz, "raiz"], [max, "max"]]) });
          return;
        }
      }
    }
    heap() {
      const n = this.n;
      this.hs = n;
      this.quadro(`Primeira fase: monta o heap, chamando refaz para cada nó interno, de v[${Math.floor(n / 2) - 1}] até a raiz.`);
      for (let i = Math.floor(n / 2) - 1; i >= 0; i--) this.refaz(i, n - 1);
      this.quadro(`O vetor é um heap: cada nó é maior que os seus filhos, e o maior, ${this.v(0)}, está na raiz. ${this.vet()}.`);
      this.quadro("Segunda fase: a raiz é trocada com a última posição da árvore, que sai dela, e refaz reinsere o novo valor da raiz.");
      for (let i = n - 1; i >= 1; i--) {
        this.troca(0, i);
        this.hs = i;
        this.pronto[i] = true;
        this.quadro(`v[0] e v[${i}] são trocados: o ${this.v(i)} vai para a posição ${i}, definitiva, e sai da árvore.`,
          { cp: { [0]: "troca", [i]: "pronto" } });
        if (i > 1) this.refaz(0, i - 1);
      }
    }

    executa() {
      this.quadro(`${NOMES[this.metodo][0].toUpperCase() + NOMES[this.metodo].slice(1)}: ${this.vet()}, n = ${this.n}.`);
      const m = this.metodo;
      if (m === "bolha") this.bolha();
      else if (m === "selecao") this.selecao(this.n - 1);
      else if (m === "parcial") { if (this.selecao(Math.min(this.op.k || 3, this.n))) return; }
      else if (m === "insercao") this.insercao();
      else if (m === "shell") this.shell();
      else if (m === "quick") this.ordena(0, this.n - 1);
      else if (m === "cormen") this.qSort(0, this.n - 1);
      else if (m === "heap") this.heap();
      this.fim();
    }
  }

  // -------------------------------------------------------------- desenho
  function desenho(area) {
    const s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("class", "abb-svg ord-svg");
    s.setAttribute("role", "img");
    area.append(s);
    let atual = new Map(), raf = 0;

    function layout(q) {
      const n = q.arr.length, max = Math.max(...q.val, 1);
      const arvore = q.metodo === "heap";
      const niv = arvore ? Math.floor(Math.log2(Math.max(n, 1))) + 1 : 0;
      const fl = q.metodo === "insercao" || q.metodo === "shell" ? FL : 10;
      const topoArv = 26, base = (arvore ? topoArv + (niv - 1) * TDY + TR + 16 : 0) + fl + HMAX + 18;
      const w = Math.max(MX * 2 + n * BW, 300);
      const pos = new Map();
      const alt = (id) => Math.max(8, (q.val[id] / max) * HMAX);
      q.arr.forEach((id, p) => { if (id != null) pos.set("b" + id, { x: MX + p * BW + BW / 2, y: base, hb: alt(id) }); });
      if (q.flut) pos.set("b" + q.flut.id, { x: MX + q.flut.pos * BW + BW / 2, y: base - HMAX - 6, hb: 0, flut: true });
      const tp = (p) => {
        const nv = Math.floor(Math.log2(p + 1)), k = p - (2 ** nv - 1), larg = w - 2 * MX;
        return { x: MX + (k + 0.5) * larg / 2 ** nv, y: topoArv + nv * TDY };
      };
      if (arvore && q.hs != null) q.arr.forEach((id, p) => { if (p < q.hs && id != null) pos.set("t" + id, tp(p)); });
      return { pos, base, w, h: base + 60, tp };
    }

    return function desenha(q, animado) {
      const alvo = layout(q);
      const ini = atual;
      const dur = animado ? parseFloat(getComputedStyle(area).getPropertyValue("--sim-dur")) || 450 : 0;
      cancelAnimationFrame(raf);
      s.setAttribute("viewBox", `0 0 ${alvo.w} ${alvo.h}`);
      s.style.maxWidth = Math.round(alvo.w * 1.25) + "px";
      const t0 = performance.now();
      const passo = (agora) => {
        let t = dur ? Math.min(1, (agora - t0) / dur) : 1;
        t = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const pos = new Map();
        alvo.pos.forEach((p, id) => {
          const a = ini.get(id) || Object.assign({}, p, { a: 0 });
          pos.set(id, Object.assign({}, p, { x: a.x + (p.x - a.x) * t, y: a.y + (p.y - a.y) * t, a: (a.a ?? 1) + (1 - (a.a ?? 1)) * t }));
        });
        s.innerHTML = svgDe(q, pos, alvo);
        if (t < 1) raf = requestAnimationFrame(passo); else atual = pos;
      };
      if (dur) raf = requestAnimationFrame(passo); else passo(t0);
    };

    function svgDe(q, pos, alvo) {
      const o = [], n = q.arr.length;
      const cls = (id) => { const p = q.arr.indexOf(id); return p >= 0 ? q.cp[p] || "" : "flut"; };
      // árvore do heap
      if (q.metodo === "heap" && q.hs != null) {
        for (let p = 1; p < q.hs; p++) {
          const a = alvo.tp(Math.floor((p - 1) / 2)), b = alvo.tp(p);
          o.push(`<line class="abb-aresta" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`);
        }
        pos.forEach((p, k) => {
          if (k[0] !== "t") return;
          const id = Number(k.slice(1)), pi = q.arr.indexOf(id);
          o.push(`<g class="ord-no ${cls(id)}" style="opacity:${p.a}"><circle cx="${p.x}" cy="${p.y}" r="${TR}"/>` +
            `<text x="${p.x}" y="${p.y}">${q.val[id]}</text></g>` +
            `<text class="ord-tind" x="${p.x + TR + 3}" y="${p.y - TR + 2}" style="opacity:${p.a}">${pi}</text>`);
        });
      }
      // posições do vetor
      if (q.faixa) {
        const x0 = MX + q.faixa[0] * BW + 2, x1 = MX + (q.faixa[1] + 1) * BW - 2;
        o.push(`<path class="ord-faixa" d="M${x0},${alvo.base + 30} v6 H${x1} v-6"/>`);
      }
      for (let p = 0; p < n; p++) {
        const x = MX + p * BW + BW / 2;
        o.push(`<line class="ord-base" x1="${x - BW / 2 + 2}" y1="${alvo.base}" x2="${x + BW / 2 - 2}" y2="${alvo.base}"/>`);
        o.push(`<text class="ord-ind" x="${x}" y="${alvo.base + 12}">${p}</text>`);
        if (q.rot[p]) o.push(`<text class="rn-rotulo ord-rot" x="${x}" y="${alvo.base + 48}">${q.rot[p]}</text>`);
      }
      pos.forEach((p, k) => {
        if (k[0] !== "b") return;
        const id = Number(k.slice(1)), c = cls(id), hb = p.flut ? 26 : p.hb;
        const y = p.flut ? p.y - 26 : p.y - hb;
        o.push(`<g class="ord-barra ${c}${p.flut ? " flut" : ""}" style="opacity:${p.a}"><rect x="${p.x - BW / 2 + 4}" y="${y}" width="${BW - 8}" height="${hb}" rx="3"/>` +
          `<text x="${p.x}" y="${p.flut ? y + 13 : y - 8}">${q.val[id]}</text></g>`);
        if (p.flut) o.push(`<text class="rn-rotulo" x="${p.x}" y="${y - 8}">x</text>`);
      });
      return o.join("");
    }
  }

  // ------------------------------------------------------------- montagem
  function cria(div) {
    let metodo = div.dataset.metodo || "bolha";
    let vals = numeros(div.dataset.valores || "35 12 48 7 23 16");
    const incr = numeros(div.dataset.incrementos || "");
    let k = Number(div.dataset.k) || 3;
    let rep;
    const executa = (tocar) => {
      const g = new Gerador(vals, metodo, { incrementos: metodo === "shell" ? incr : null, k });
      g.executa();
      const tro = metodo === "insercao" || metodo === "shell" ? "deslocamentos" : "trocas";
      g.q.forEach((q) => { q.extra = `comparações: <b>${q.comp}</b> &nbsp;·&nbsp; ${tro}: <b>${q.mov}</b>`; });
      rep.define(g.q, tocar);
    };
    rep = new Reprodutor(div, {
      desenha: null,
      formulario(f) {
        const ent = el("input", "sim-valor-ent", null, f);
        ent.type = "text";
        ent.value = vals.join(" ");
        ent.setAttribute("aria-label", "Vetor");
        const sel = el("select", "sim-sel", null, f);
        sel.setAttribute("aria-label", "Método");
        Object.keys(NOMES).forEach((m) => { const o = el("option", null, NOMES[m], sel); o.value = m; if (m === metodo) o.selected = true; });
        const rk = el("label", "sim-rot", "k ", f);
        const ek = el("input", "sim-k", null, rk);
        ek.type = "number"; ek.min = 1; ek.value = k;
        const mostraK = () => { rk.style.display = sel.value === "parcial" ? "" : "none"; };
        sel.addEventListener("change", mostraK);
        mostraK();
        const ordena = () => {
          const v = numeros(ent.value).filter((x) => x > 0).slice(0, 14);
          if (!v.length) return;
          vals = v; metodo = sel.value; k = Math.max(1, Number(ek.value) || 3);
          ent.value = v.join(" ");
          executa(true);
        };
        botao(f, "Ordenar", ordena, "sim-principal");
        botao(f, "Aleatório", () => {
          const n = 8, v = [];
          while (v.length < n) { const x = 1 + Math.floor(Math.random() * 99); if (!v.includes(x)) v.push(x); }
          ent.value = v.join(" ");
          ordena();
        });
        ent.addEventListener("keydown", (e) => { if (e.key === "Enter") ordena(); });
      },
    });
    rep.op.desenha = desenho(rep.area);
    executa(false);
    return rep;
  }

  window.SimOrdenacao = { Gerador };   // para testes
  montaTodos("sim-ordenacao", cria);
})();
