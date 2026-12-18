// =========================================================================
// arvore.js — simulador animado das árvores binárias (capítulo de árvores).
//
// <div class="sim-arvore"
//      data-modo="caminhamento|construcao|huffman"
//      data-valores="abd..e..c.f.."          caminhamento e construcao: a árvore
//                                             em pré-ordem ("." = subárvore vazia);
//                                             huffman: "a:3 b:4 ..." ou um texto
//      data-metodo="pre|em|pos"              caminhamento: qual caminhamento
//      data-controles="roteiro|completo">
//
// caminhamento: executa pre_ordem, em_ordem ou pos_ordem do livro, chamada a
//   chamada, inclusive as chamadas com a subárvore vazia (NULL).
// construcao:   executa constroi, lendo a sequência símbolo a símbolo.
// huffman:      constrói a árvore de Huffman como o programa do livro (lista de
//   prioridade com pqinsert e pqmindelete) e extrai os códigos.
// =========================================================================
(function () {
  "use strict";
  const { Reprodutor, el, botao, montaTodos } = window.SimBase;
  const SVGNS = "http://www.w3.org/2000/svg";
  const R = 16, DY = 54, LH = 17, CHW = 7.2;
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  // ------------------------------------------------------------ código C
  const corpo = {
    pre: ['        printf("%c ", A->info);', "        pre_ordem(A->esq);", "        pre_ordem(A->dir);"],
    em: ["        em_ordem(A->esq);", '        printf("%c ", A->info);', "        em_ordem(A->dir);"],
    pos: ["        pos_ordem(A->esq);", "        pos_ordem(A->dir);", '        printf("%c ", A->info);'],
  };
  const NOME = { pre: "pre_ordem", em: "em_ordem", pos: "pos_ordem" };
  const codCaminho = (m) => [`void ${NOME[m]}(ptno A) {`, "    if (A) {", ...corpo[m], "    }", "}"];
  const COD_CONSTROI = [
    "ptno constroi(void) {",
    "    int c;",
    "    do",
    "        c = getchar();",
    "    while (c == ' ' || c == '\\n');",
    "    if (c == '.' || c == EOF)",
    "        return NULL;",
    "    else {",
    "        ptno A = (ptno) malloc(sizeof (struct no));",
    "        A->info = c;",
    "        A->esq = constroi();",
    "        A->dir = constroi();",
    "        return A;",
    "    }",
    "}",
  ];

  // ------------------------------------------- árvore a partir da sequência
  // Os nós guardam o índice do símbolo na sequência (id); os ponteiros NULL
  // também viram "nós" (nulo: true), para serem desenhados.
  const copia = (n) => n && (n.nulo ? { id: n.id, nulo: true } : { id: n.id, v: n.v, esq: copia(n.esq), dir: copia(n.dir) });
  const simbolos = (texto) => [...texto].map((c, i) => ({ c, i })).filter((s) => s.c !== " " && s.c !== "\n");

  function montaArvore(texto) {
    const s = simbolos(texto);
    let k = 0, eof = 0;
    const constroi = () => {
      if (k >= s.length) return { id: "eof" + eof++, nulo: true };
      const { c, i } = s[k++];
      if (c === ".") return { id: "s" + i, nulo: true };
      const n = { id: "s" + i, v: c };
      n.esq = constroi();
      n.dir = constroi();
      return n;
    };
    return { raiz: constroi(), sobra: s.length - k };
  }
  const caminho = (n, m, l = []) => {
    if (!n || n.nulo) return l;
    if (m === "pre") l.push(n.v);
    caminho(n.esq, m, l);
    if (m === "em") l.push(n.v);
    caminho(n.dir, m, l);
    if (m === "pos") l.push(n.v);
    return l;
  };

  // ------------------------------------------------------- caminhamento
  class Caminhamento {
    constructor(raiz, m) { this.raiz = raiz; this.m = m; this.q = []; this.saida = []; this.feitos = new Set(); }
    quadro(msg, linha, atual, pilha) {
      const cores = {};
      this.feitos.forEach((id) => { cores[id] = "visitado"; });
      pilha.forEach((p) => { if (!this.feitos.has(p.id)) cores[p.id] = "caminho"; });
      if (atual) cores[atual] = "atual";
      const f = NOME[this.m];
      this.q.push({
        modo: "caminhamento", raiz: copia(this.raiz), cores, msg, linha, cod: codCaminho(this.m),
        saida: { pre: "Pre = ", em: "Em  = ", pos: "Pos = " }[this.m] + this.saida.join(" "),
        extra: "chamadas pendentes: " + (pilha.length ? pilha.map((p) => `<code>${f}(${p.v})</code>`).join(" › ") : "nenhuma"),
      });
    }
    executa() {
      const f = NOME[this.m];
      const ordem = { pre: "processa o nó e depois percorre as subárvores esquerda e direita",
        em: "percorre a subárvore esquerda, processa o nó e percorre a subárvore direita",
        pos: "percorre as subárvores esquerda e direita e só depois processa o nó" }[this.m];
      if (this.raiz.nulo) { this.quadro(`${f}(NULL): a árvore é vazia, e não há nada a fazer.`, 1, this.raiz.id, []); return; }
      this.quadro(`main chama ${f}(${this.raiz.v}). Em cada nó, ${f} ${ordem}.`, null, null, []);
      const visita = (n, pilha, pai, lado, volta) => {
        const quem = pai ? `${f}(${pai.v}) chama ${volta ? "agora " : ""}${f}(${n.nulo ? "NULL" : n.v}), a subárvore ${lado} de ${pai.v}` : `${f}(${n.v})`;
        if (n.nulo) { this.quadro(`${quem}. A é NULL: a chamada volta sem fazer nada.`, 1, n.id, pilha); return; }
        const p = pilha.concat({ id: n.id, v: n.v });
        const proximo = { pre: "primeiro, processa o nó", em: "primeiro, percorre a subárvore esquerda", pos: "primeiro, percorre a subárvore esquerda" }[this.m];
        this.quadro(`${quem}. A não é NULL: ${proximo}.`, 1, n.id, pilha);
        const processa = (depois) => {
          this.saida.push(n.v);
          this.feitos.add(n.id);
          const txt = { pre: `Processa ${n.v}: printf escreve ${n.v}.`,
            em: `De volta a ${f}(${n.v}), depois da subárvore esquerda: processa ${n.v}.`,
            pos: `De volta a ${f}(${n.v}), depois das duas subárvores: processa ${n.v}.` }[this.m];
          this.quadro(txt, 2 + depois, n.id, p);
        };
        if (this.m === "pre") processa(0);
        visita(n.esq, p, n, "esquerda", false);
        if (this.m === "em") processa(1);
        visita(n.dir, p, n, "direita", true);
        if (this.m === "pos") processa(2);
      };
      visita(this.raiz, [], null, null, false);
      this.quadro(`${f}(${this.raiz.v}) terminou, e o controle volta a main. Saída: ${this.saida.join(" ")}.`, null, null, []);
    }
  }

  // ---------------------------------------------------------- construção
  class Construcao {
    constructor(texto) { this.s = simbolos(texto); this.k = 0; this.raiz = null; this.q = []; this.eof = 0; }
    quadro(msg, linha, atual, pilha, fim) {
      const cores = {};
      pilha.forEach((p) => { cores[p.no.id] = "caminho"; });
      if (atual) cores[atual] = fim ? "achado" : "atual";
      this.q.push({
        modo: "construcao", raiz: copia(this.raiz), cores, msg, linha, cod: COD_CONSTROI,
        seq: this.s.map((x) => x.c), cursor: this.k - 1,
        extra: "chamadas pendentes de <code>constroi</code>: " +
          (pilha.length ? pilha.map((p) => `<code>${p.no.v}->${p.lado}</code>`).join(" › ") : "nenhuma"),
        saida: fim || null,
      });
    }
    liga(no, pilha) {
      if (!pilha.length) this.raiz = no;
      else { const t = pilha[pilha.length - 1]; t.no[t.lado] = no; }
    }
    constroi(pilha) {
      const onde = pilha.length ? ` para ${pilha[pilha.length - 1].no.v}->${pilha[pilha.length - 1].lado}` : "";
      if (this.k >= this.s.length) {
        const n = { id: "eof" + this.eof++, nulo: true };
        this.k++;
        this.liga(n, pilha);
        this.quadro(`A entrada acabou (EOF): constroi trata o fim da entrada como subárvore vazia e devolve NULL${onde}.`, 6, n.id, pilha);
        this.k--;
        return n;
      }
      const { c, i } = this.s[this.k++];
      if (c === ".") {
        const n = { id: "s" + i, nulo: true };
        this.liga(n, pilha);
        this.quadro(`constroi lê '.': subárvore vazia, devolve NULL${onde}.`, 6, n.id, pilha);
        return n;
      }
      const n = { id: "s" + i, v: c };
      this.liga(n, pilha);
      const papel = pilha.length ? `, que vai ser o filho ${pilha[pilha.length - 1].lado === "esq" ? "esquerdo" : "direito"} de ${pilha[pilha.length - 1].no.v}` : ", a raiz";
      this.quadro(`constroi lê '${c}': cria o nó ${c}${papel}. Em seguida, ${c}->esq = constroi(), e depois ${c}->dir = constroi().`, 9, n.id, pilha);
      this.constroi(pilha.concat({ no: n, lado: "esq" }));
      this.constroi(pilha.concat({ no: n, lado: "dir" }));
      return n;
    }
    executa() {
      this.quadro("main chama constroi, que lê a sequência em pré-ordem, um símbolo de cada vez (espaços são ignorados).", null, null, []);
      const r = this.constroi([]);
      const sobra = this.s.length - this.k;
      const saida = r.nulo ? "árvore vazia" :
        `Pre = ${caminho(r, "pre").join(" ")}   ·   Em = ${caminho(r, "em").join(" ")}   ·   Pos = ${caminho(r, "pos").join(" ")}`;
      this.quadro((r.nulo ? "constroi devolveu NULL: a árvore é vazia." :
        `constroi devolveu a raiz, ${r.v}: a árvore está pronta, com ${caminho(r, "pre").length} nós e ${this.contaNulos(r)} ponteiros NULL.`) +
        (sobra > 0 ? ` A árvore terminou antes da sequência: ${sobra === 1 ? "o último símbolo não foi lido" : `os ${sobra} últimos símbolos não foram lidos`}.` : ""),
        null, r.id, [], saida);
    }
    contaNulos(n) { return !n ? 0 : n.nulo ? 1 : this.contaNulos(n.esq) + this.contaNulos(n.dir); }
  }

  // ------------------------------------------------------------- Huffman
  // entrada "a:3 b:4" (símbolo:frequência) ou um texto (frequências contadas)
  function leHuffman(texto) {
    const t = texto.trim();
    if (/^(\S+\s*:\s*\d+[\s,;]*)+$/.test(t)) {
      const alph = [], freq = [];
      t.split(/[\s,;]+(?=[^:\s]+\s*:)/).forEach((p) => {
        const m = p.match(/^(\S+?)\s*:\s*(\d+)/);
        if (m && !alph.includes(m[1]) && Number(m[2]) > 0) { alph.push(m[1]); freq.push(Number(m[2])); }
      });
      return { alph, freq, texto: null };
    }
    const alph = [], freq = [];
    for (const c of t) {
      const j = alph.indexOf(c);
      if (j >= 0) freq[j]++; else { alph.push(c); freq.push(1); }
    }
    return { alph, freq, texto: t };
  }

  class Huffman {
    constructor(alph, freq, texto) {
      this.alph = alph; this.n = alph.length; this.texto = texto;
      this.node = alph.map((_, i) => ({ freq: freq[i], father: -1, isleft: 0, esq: -1, dir: -1 }));
      this.rootnodes = -1; this.lista = [];   // nós na lista, em ordem
      this.q = []; this.codigos = [];
    }
    nome(i) { return i < this.n ? `node[${i}] (${this.alph[i]}, ${this.node[i].freq})` : `node[${i}] (${this.node[i].freq})`; }
    listaAtual() { const l = []; for (let a = this.rootnodes; a !== -1; a = this.node[a].father) l.push(a); return l; }
    quadro(msg, cores, o) {
      o = o || {};
      const arv = (i) => i < 0 ? null : { id: "h" + i, i, f: this.node[i].freq, s: i < this.n ? this.alph[i] : null, esq: arv(this.node[i].esq), dir: arv(this.node[i].dir) };
      const lista = (o.lista || this.listaAtual()).map(arv);
      const cods = this.codigos.length ? "códigos: " + this.codigos.map((c) =>
        `<span class="arv-cod${c.i === o.novo ? " novo" : ""}"><b>${esc(this.alph[c.i])}</b> ${c.bits}</span>`).join(" ") : null;
      this.q.push({ modo: "huffman", lista, cores: cores || {}, msg, rotulos: o.rotulos || {},
        extra: cods || `rootnodes = ${this.rootnodes}` + (this.lista ? ` &nbsp;·&nbsp; lista: ${this.listaAtual().map((i) => this.node[i].freq).join(" → ") || "vazia"}` : ""),
        saida: o.saida || null });
    }
    pqinsert(i) {
      let aux = this.rootnodes, ant = -1;
      while (aux !== -1 && this.node[aux].freq < this.node[i].freq) { ant = aux; aux = this.node[aux].father; }
      if (ant === -1) { this.node[i].father = this.rootnodes; this.rootnodes = i; }
      else { this.node[i].father = this.node[ant].father; this.node[ant].father = i; }
      return { ant, aux };
    }
    ondeEntrou(i, r) {
      const f = this.node[i].freq;
      const antes = r.aux !== -1 ? (this.node[r.aux].freq === f ? `, antes de ${this.nome(r.aux)}, que tem a mesma frequência (pqinsert só avança enquanto a frequência é menor)` : `, antes de ${this.nome(r.aux)}`) : "";
      if (r.ant === -1) return r.aux === -1 ? "entra na lista, que estava vazia" : `entra no início da lista${antes}`;
      return `entra depois de ${this.nome(r.ant)}${antes || ", no fim da lista"}`;
    }
    pqmindelete() { const a = this.rootnodes; this.rootnodes = this.node[a].father; return a; }
    executa() {
      const n = this.n;
      this.quadro((this.texto ? `O texto tem ${this.texto.length} símbolos; ` : "") + `alfabeto e frequências: ` +
        this.alph.map((s, i) => `${s} ${this.node[i].freq}`).join(", ") +
        `. As folhas são node[0] a node[${n - 1}]; pqinsert as coloca, uma a uma, na lista de prioridade.`, {}, { lista: [] });
      for (let i = 0; i < n; i++) {
        const r = this.pqinsert(i);
        this.quadro(`pqinsert(${this.alph[i]}, ${this.node[i].freq}): ${this.ondeEntrou(i, r)}.`, { ["h" + i]: "novo" });
      }
      for (let p = n; p < 2 * n - 1; p++) {
        const lAntes = this.listaAtual();
        const p1 = lAntes[0], p2 = lAntes[1];
        this.quadro(`Passo ${p - n + 1}: pqmindelete retira os dois primeiros da lista, os de menor frequência: ` +
          `p1 = ${this.nome(p1)} e p2 = ${this.nome(p2)}.`, { ["h" + p1]: "menor", ["h" + p2]: "menor" });
        this.pqmindelete(); this.pqmindelete();
        Object.assign(this.node[p1], { father: p, isleft: 1 });
        Object.assign(this.node[p2], { father: p, isleft: 0 });
        this.node[p] = { freq: this.node[p1].freq + this.node[p2].freq, father: -1, isleft: 0, esq: p1, dir: p2 };
        const r = this.pqinsert(p);
        const listaNova = this.listaAtual();
        if (r.ant === -1) {
          this.quadro(`O novo nó node[${p}] é o pai de p1 (à esquerda, ramo 0) e de p2 (à direita, ramo 1), com frequência ` +
            `${this.node[p1].freq} + ${this.node[p2].freq} = ${this.node[p].freq}; pqinsert o deixa no início da lista.`, { ["h" + p]: "novo" });
        } else {
          this.quadro(`O novo nó node[${p}] é o pai de p1 (à esquerda, ramo 0) e de p2 (à direita, ramo 1), com frequência ` +
            `${this.node[p1].freq} + ${this.node[p2].freq} = ${this.node[p].freq}.`, { ["h" + p]: "novo" },
          { lista: [p].concat(listaNova.filter((x) => x !== p)) });
          this.quadro(`pqinsert(node[${p}], ${this.node[p].freq}): ${this.ondeEntrou(p, r)}.`, { ["h" + p]: "novo" });
        }
      }
      const root = this.rootnodes;
      this.quadro(`Resta um só nó na lista, node[${root}]: é a raiz da árvore de Huffman, com a soma de todas as frequências, ${this.node[root].freq}. ` +
        "Agora, os códigos: para cada símbolo, sobe-se da folha até a raiz.", { ["h" + root]: "achado" });
      for (let i = 0; i < n; i++) {
        let bits = "", p = i;
        const cores = {}, rot = {};
        while (p !== root) {
          bits = (this.node[p].isleft ? "0" : "1") + bits;
          cores["h" + p] = "caminho"; rot["h" + p] = 1;
          p = this.node[p].father;
        }
        cores["h" + i] = "atual"; cores["h" + root] = "caminho";
        this.codigos.push({ i, bits });
        this.quadro(`${this.alph[i]}: subindo de node[${i}] até a raiz, os ramos são ${bits.split("").reverse().join(", ")}; ` +
          `como o caminho é percorrido de baixo para cima, o código, lido da raiz até a folha, é ${bits}.`, cores, { rotulos: rot, novo: i });
      }
      const total = this.codigos.reduce((s, c) => s + this.node[c.i].freq * c.bits.length, 0);
      const nsimb = this.node[root].freq, fixo = Math.max(1, Math.ceil(Math.log2(n)));
      this.quadro(`Fim. Nenhum código é prefixo de outro, porque os símbolos estão todos nas folhas.`, {},
        { saida: `compactado: ${this.codigos.map((c) => `${this.node[c.i].freq}·${c.bits.length}`).join(" + ")} = ${total} bits` +
          ` · código fixo de ${fixo} bits: ${nsimb}·${fixo} = ${nsimb * fixo} bits` + (this.texto ? ` · ASCII: ${nsimb}·8 = ${nsimb * 8} bits` : "") });
    }
  }

  // -------------------------------------------------------------- desenho
  function layoutBinaria(raiz, x0, y0) {
    const pos = new Map(), arestas = [];
    let x = x0, prof = 0;
    (function anda(n, nivel) {
      if (!n) return;
      if (n.nulo) { pos.set(n.id, { x: x + 13, y: y0 + nivel * DY - 10, nulo: true }); x += 26; prof = Math.max(prof, nivel); return; }
      anda(n.esq, nivel + 1);
      pos.set(n.id, { x: x + 21, y: y0 + nivel * DY, v: n.v });
      x += 42; prof = Math.max(prof, nivel);
      anda(n.dir, nivel + 1);
      [n.esq, n.dir].forEach((f) => { if (f) arestas.push([n.id, f.id, f.nulo]); });
    })(raiz, 0);
    return { pos, arestas, w: x - x0, h: prof * DY + R };
  }

  function layoutHuffman(q) {
    const pos = new Map(), arestas = [], raizes = [];
    let x = 74, prof = 0;
    const y0 = 34;
    q.lista.forEach((t, k) => {
      if (k) x += 22;
      (function anda(n, nivel) {
        if (!n) return;
        anda(n.esq, nivel + 1);
        const w = n.s == null ? 22 : 38;
        pos.set(n.id, { x: x + w / 2, y: y0 + nivel * DY, f: n.f, s: n.s, i: n.i });
        x += w;
        prof = Math.max(prof, nivel);
        anda(n.dir, nivel + 1);
        if (n.esq) { arestas.push([n.id, n.esq.id, "0"]); arestas.push([n.id, n.dir.id, "1"]); }
      })(t, 0);
      raizes.push(t.id);
    });
    return { pos, arestas, raizes, w: Math.max(360, x + 50), h: y0 + prof * DY + R + 26 };
  }

  function desenho(area) {
    const s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("class", "abb-svg rec-svg arv-svg");
    s.setAttribute("role", "img");
    area.append(s);
    let atual = new Map(), raf = 0;

    function layout(q) {
      if (q.modo === "huffman") return Object.assign(layoutHuffman(q), { tipo: "h" });
      const topo = q.modo === "construcao" ? 62 : 26;
      const b = q.raiz ? layoutBinaria(q.raiz, 14, topo) : { pos: new Map(), arestas: [], w: 120, h: 0 };
      const codW = Math.max(...q.cod.map((l) => l.length)) * CHW + 16;
      const xc = Math.max(14 + b.w + 24, 200);
      const seqW = q.seq ? q.seq.length * 20 + 30 : 0;
      const w = Math.max(xc + codW + 8, seqW);
      const h = Math.max(topo + b.h + 20, topo + 4 + q.cod.length * LH + 8);
      return Object.assign(b, { tipo: "b", xc, codW, topo, w, h });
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
          const a = ini.get(id) || Object.assign({}, p, { y: p.y - 14, a: 0 });
          pos.set(id, Object.assign({}, p, { x: a.x + (p.x - a.x) * t, y: a.y + (p.y - a.y) * t, a: (a.a ?? 1) + (1 - (a.a ?? 1)) * t }));
        });
        s.innerHTML = alvo.tipo === "h" ? svgHuffman(q, pos, alvo) : svgBinaria(q, pos, alvo);
        if (t < 1) raf = requestAnimationFrame(passo); else atual = pos;
      };
      if (dur) raf = requestAnimationFrame(passo); else passo(t0);
    };

    function svgBinaria(q, pos, alvo) {
      const o = [];
      if (q.seq) {
        o.push(`<text class="rec-tit" x="14" y="12">entrada</text>`);
        q.seq.forEach((c, k) => {
          const cls = k === q.cursor ? "atual" : k < q.cursor ? "lido" : "";
          o.push(`<g class="arv-seq ${cls}"><rect x="${14 + k * 20}" y="20" width="18" height="22" rx="3"/><text x="${23 + k * 20}" y="31">${esc(c)}</text></g>`);
        });
      }
      const r0 = [...pos.values()].find((p) => !p.nulo && Math.abs(p.y - alvo.topo) < 1) || null;
      if (r0) o.push(`<line class="abb-aresta" x1="${r0.x}" y1="${alvo.topo - R - 10}" x2="${r0.x}" y2="${r0.y - R}" style="opacity:${r0.a}"/>`);
      alvo.arestas.forEach(([a, b, nulo]) => {
        const p = pos.get(a), f = pos.get(b);
        if (p && f) o.push(`<line class="abb-aresta${nulo ? " arv-nula" : ""}" x1="${p.x}" y1="${p.y}" x2="${f.x}" y2="${f.y - (nulo ? 7 : 0)}" style="opacity:${Math.min(p.a, f.a)}"/>`);
      });
      pos.forEach((p, id) => {
        const c = q.cores[id] || "";
        if (p.nulo) o.push(`<g class="arv-nulo ${c}" style="opacity:${p.a}"><rect x="${p.x - 9}" y="${p.y - 7}" width="18" height="14" rx="3"/><text x="${p.x}" y="${p.y}">∅</text></g>`);
        else o.push(`<g class="abb-no ${c}" style="opacity:${p.a}"><circle cx="${p.x}" cy="${p.y}" r="${R}"/><text x="${p.x}" y="${p.y}">${esc(p.v)}</text></g>`);
      });
      if (!pos.size) o.push(`<text class="abb-vazia" x="${alvo.xc / 2}" y="${alvo.topo + 20}">árvore vazia</text>`);
      // código
      const y0 = alvo.topo + 4;
      o.push(`<text class="rec-tit" x="${alvo.xc}" y="${y0 - 10}">código</text>`);
      q.cod.forEach((l, k) => {
        if (q.linha === k) o.push(`<rect class="rec-linha" x="${alvo.xc - 4}" y="${y0 + k * LH}" width="${alvo.codW}" height="${LH}" rx="3"/>`);
        o.push(`<text class="rec-cod" x="${alvo.xc}" y="${y0 + k * LH + LH / 2}">${esc(l)}</text>`);
      });
      return o.join("");
    }

    function svgHuffman(q, pos, alvo) {
      const o = [];
      const raizes = alvo.raizes.map((id) => pos.get(id));
      o.push(`<text class="arv-rn" x="8" y="${34}">rootnodes</text>`);
      let xa = 68;
      raizes.forEach((p) => {
        o.push(`<line class="arv-lista" x1="${xa}" y1="34" x2="${p.x - R - 3}" y2="${p.y}" marker-end="url(#arv-seta)" style="opacity:${p.a}"/>`);
        xa = p.x + R + 3;
      });
      o.push(`<text class="arv-rn" x="${xa + 6}" y="34">-1</text>`);
      o.unshift(`<defs><marker id="arv-seta" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#8a94a3"/></marker></defs>`);
      alvo.arestas.forEach(([a, b, bit]) => {
        const p = pos.get(a), f = pos.get(b);
        if (!p || !f) return;
        const cam = q.rotulos[b];
        o.push(`<line class="abb-aresta${cam ? " arv-cam" : ""}" x1="${p.x}" y1="${p.y}" x2="${f.x}" y2="${f.y}" style="opacity:${Math.min(p.a, f.a)}"/>`);
        const mx = (p.x + f.x) / 2 + (bit === "0" ? -8 : 8), my = (p.y + f.y) / 2 - 4;
        o.push(`<text class="arv-bit${cam ? " cam" : ""}" x="${mx}" y="${my}" style="opacity:${Math.min(p.a, f.a)}">${bit}</text>`);
      });
      pos.forEach((p, id) => {
        const c = q.cores[id] || "";
        const folha = p.s != null;
        o.push(`<g class="abb-no arv-h ${c}${folha ? " folha" : ""}" style="opacity:${p.a}"><circle cx="${p.x}" cy="${p.y}" r="${R}"/>` +
          `<text x="${p.x}" y="${p.y}">${folha ? esc(p.s) : p.f}</text></g>`);
        if (folha) o.push(`<text class="arv-freq" x="${p.x}" y="${p.y + R + 10}" style="opacity:${p.a}">${p.f}</text>`);
        o.push(`<text class="arv-idx" x="${p.x + R - 2}" y="${p.y - R + 1}" style="opacity:${p.a}">${p.i}</text>`);
      });
      if (!raizes.length) o.push(`<text class="abb-vazia" x="180" y="34">lista vazia</text>`);
      return o.join("");
    }
  }

  // ------------------------------------------------------------- montagem
  function cria(div) {
    const modo = div.dataset.modo || "caminhamento";
    let metodo = div.dataset.metodo || "em";
    let valores = div.dataset.valores || (modo === "huffman" ? "a:3 b:4 c:9 d:3 e:2" : "abd..e..c.f..");
    let rep, ent, aviso;
    const executa = (tocar) => {
      let g;
      if (modo === "huffman") {
        const h = leHuffman(valores);
        if (h.alph.length < 2 || h.alph.length > 12) {
          if (aviso) aviso.textContent = h.alph.length < 2 ? "São precisos pelo menos 2 símbolos." : "Use no máximo 12 símbolos.";
          return;
        }
        g = new Huffman(h.alph, h.freq, h.texto);
      } else {
        const s = simbolos(valores);
        if (!s.length || s.length > 41 || s.filter((x) => x.c !== ".").length > 15) {
          if (aviso) aviso.textContent = "Use uma sequência de 1 a 41 símbolos, com até 15 nós.";
          return;
        }
        g = modo === "construcao" ? new Construcao(valores) : new Caminhamento(montaArvore(valores).raiz, metodo);
      }
      if (aviso) aviso.textContent = "";
      g.executa();
      rep.define(g.q, tocar);
    };
    rep = new Reprodutor(div, {
      desenha: null,
      formulario(f) {
        ent = el("input", "sim-valor-ent arv-ent", null, f);
        ent.type = "text"; ent.value = valores;
        ent.setAttribute("aria-label", modo === "huffman" ? "Símbolos e frequências, ou um texto" : "Sequência em pré-ordem");
        const vai = (m) => () => { valores = ent.value; if (m) metodo = m; executa(true); };
        if (modo === "caminhamento") {
          botao(f, "Pré-ordem", vai("pre"), "sim-principal");
          botao(f, "Em ordem", vai("em"), "sim-principal");
          botao(f, "Pós-ordem", vai("pos"), "sim-principal");
        } else botao(f, "Construir", vai(null), "sim-principal");
        ent.addEventListener("keydown", (e) => { if (e.key === "Enter") vai(null)(); });
        aviso = el("span", "arv-aviso", "", f);
      },
    });
    rep.op.desenha = desenho(rep.area);
    executa(false);
    return rep;
  }

  window.SimArvore = { montaArvore, caminho, Caminhamento, Construcao, Huffman, leHuffman };   // para testes
  montaTodos("sim-arvore", cria);
})();
