// =========================================================================
// sbb.js — simulador animado da inserção na árvore SBB (capítulo de árvores SBB).
//
// <div class="sim-sbb"
//      data-valores="1 2 3"                 chaves inseridas sem animação
//      data-roteiro="inserir 4 5; buscar 3"
//      data-controles="roteiro|completo">
//
// Segue a função inseresbb do livro: desce como numa árvore binária de busca,
// cria o nó novo como folha ligada ao pai por um apontador horizontal e, na
// volta da recursão, aplica as transformações DD, DE, EE e ED quando há dois
// apontadores horizontais sucessivos; um apontador vertical encerra os testes
// (fim = 1). Uma chave repetida não é inserida.
//
// Desenho: cada nó fica na coluna da sua posição em ordem e na linha do número
// de apontadores verticais desde a raiz; assim, os nós ligados por apontadores
// horizontais ficam lado a lado, no mesmo nível, como nas figuras do livro.
// =========================================================================
(function () {
  "use strict";
  const { Reprodutor, el, botao, numeros, montaTodos } = window.SimBase;
  const SVGNS = "http://www.w3.org/2000/svg";
  const R = 17, DX = 44, DY = 66, MX = 30, MY = 34;

  const copia = (o) => JSON.parse(JSON.stringify(o));
  const NOMES = { dd: "Direita-Direita", de: "Direita-Esquerda", ee: "Esquerda-Esquerda", ed: "Esquerda-Direita" };

  class Gerador {
    constructor(est) {
      this.nos = copia(est.nos);
      this.raiz = est.raiz;
      this.prox = est.prox;
      this.q = [];
      this.rapido = false;
    }
    quadro(msg, cores, arestas) {
      if (this.rapido) return;
      this.q.push({ nos: copia(this.nos), raiz: this.raiz, prox: this.prox, msg, cores: cores || {}, arestas: arestas || {} });
    }
    v(id) { return this.nos[id].v; }

    // liga o pai ao filho (o "retorno" da recursão, feito já, para o desenho)
    liga(pai, esq, novo) {
      if (pai == null) this.raiz = novo;
      else if (esq) this.nos[pai].e = novo;
      else this.nos[pai].d = novo;
    }
    incpai(pai, filho) {
      if (pai == null) return;
      if (this.v(filho) < this.v(pai)) this.nos[pai].iE = "H";
      else this.nos[pai].iD = "H";
    }

    // as quatro transformações, como no livro; devolvem a nova raiz (B)
    dd(A) { const n = this.nos, B = n[A].d; n[A].d = n[B].e; n[A].iD = "V"; n[B].e = A; n[B].iD = "V"; return B; }
    de(A) { const n = this.nos, C = n[A].d, B = n[C].e; n[A].d = n[B].e; n[A].iD = "V"; n[B].e = A; n[C].e = n[B].d; n[C].iE = "V"; n[B].d = C; return B; }
    ee(C) { const n = this.nos, B = n[C].e; n[C].e = n[B].d; n[C].iE = "V"; n[B].d = C; n[B].iE = "V"; return B; }
    ed(C) { const n = this.nos, A = n[C].e, B = n[A].d; n[C].e = n[B].d; n[C].iE = "V"; n[B].d = C; n[A].d = n[B].e; n[A].iD = "V"; n[B].e = A; return B; }

    inserir(v) {
      this.fim = false;
      this.caminho = [];
      this.quadro(`inseresbb(${v}): desce a partir da raiz, como numa árvore binária de busca.`);
      this.repetida = false;
      this.ins(null, this.raiz, v, false);
      if (!this.repetida) this.quadro(`${v} inserido.`, { [this.novo]: "novo" });
    }

    // ladoEsq: f é o filho esquerdo de pai
    ins(pai, f, v, ladoEsq) {
      const n = this.nos;
      const cam = {};
      this.caminho.forEach((id) => (cam[id] = "caminho"));
      if (f == null) {
        const id = this.prox++;
        n[id] = { v, e: null, d: null, iE: "V", iD: "V" };
        this.novo = id;
        this.liga(pai, ladoEsq, id);
        this.incpai(pai, id);
        this.fim = false;
        this.quadro(pai == null ? `A árvore estava vazia: ${v} é a raiz.`
          : `Cria o nó ${v} como folha, ligado ao pai, ${this.v(pai)}, por um apontador horizontal ` +
            `(incpai). Pode ter surgido uma sequência de dois horizontais: na volta, cada nó testa o seu filho.`,
          Object.assign(cam, { [id]: "novo" }), pai == null ? {} : { [pai + ":" + id]: "nova" });
        return id;
      }
      if (v === n[f].v) {
        this.repetida = true;
        this.fim = true;
        this.quadro(`${v} já está na árvore: não é inserido de novo (fim = 1).`,
          Object.assign(cam, { [f]: "achado" }));
        return f;
      }
      const esq = v < n[f].v;
      this.quadro(`${v} ${esq ? "<" : ">"} ${n[f].v}: desce pela ${esq ? "esquerda" : "direita"}.`,
        Object.assign(cam, { [f]: "atual" }));
      this.caminho.push(f);
      const filho = esq ? n[f].e : n[f].d;
      this.ins(f, filho, v, esq);
      this.caminho.pop();
      if (this.fim) return f;

      // volta da recursão: teste e transformação
      const c = esq ? n[f].e : n[f].d;
      const inc = esq ? n[f].iE : n[f].iD;
      if (inc !== "H") {
        this.fim = true;
        this.quadro(`Em ${n[f].v}: o apontador para ${n[c].v} é vertical. Nenhuma transformação é ` +
          `necessária daqui para cima (fim = 1).`, { [f]: "atual", [this.novo]: "novo" });
        return f;
      }
      let tipo = null, neto = null;
      if (esq) {
        if (n[c].iE === "H") { tipo = "ee"; neto = n[c].e; }
        else if (n[c].iD === "H") { tipo = "ed"; neto = n[c].d; }
      } else {
        if (n[c].iD === "H") { tipo = "dd"; neto = n[c].d; }
        else if (n[c].iE === "H") { tipo = "de"; neto = n[c].e; }
      }
      if (!tipo) {
        this.quadro(`Em ${n[f].v}: o apontador para ${n[c].v} é horizontal, mas ${n[c].v} não tem outro ` +
          `apontador horizontal: não há dois sucessivos. Continua subindo.`, { [f]: "atual", [c]: "caminho" },
          { [f + ":" + c]: "nova" });
        return f;
      }
      const tres = [f, c, neto].sort((a, b) => n[a].v - n[b].v);
      const cores = {}; tres.forEach((id) => (cores[id] = "trio"));
      const ar = { [f + ":" + c]: "conflito", [c + ":" + neto]: "conflito" };
      this.quadro(`Em ${n[f].v}: dois apontadores horizontais sucessivos (${n[f].v} → ${n[c].v} → ${n[neto].v}). ` +
        `Transformação ${NOMES[tipo]} (${tipo}).`, cores, ar);
      const B = this[tipo](f);
      this.liga(pai, ladoEsq, B);
      const A = n[B].e, C = n[B].d;
      this.quadro(`${n[B].v}, a chave do meio, sobe e passa a ser a raiz da subárvore, com ${n[A].v} e ` +
        `${n[C].v} como filhos, ligados por apontadores verticais.`, Object.assign({}, cores, { [B]: "atual" }));
      if (pai != null) {
        this.incpai(pai, B);
        this.quadro(`incpai: o apontador de ${n[pai].v} para ${n[B].v} fica horizontal: a chave do meio sobe ` +
          `para o nível do pai, como na divisão de um nó da árvore 2-3. O teste continua em ${n[pai].v}.`,
          { [B]: "atual" }, { [pai + ":" + B]: "nova" });
      }
      return B;
    }

    buscar(v) {
      const n = this.nos;
      let t = this.raiz;
      const cam = {};
      this.quadro(`busca(${v}): começa pela raiz. A inclinação dos apontadores não importa na busca.`);
      while (t != null) {
        if (n[t].v === v) {
          this.quadro(`${v} encontrado.`, Object.assign(cam, { [t]: "achado" }));
          return;
        }
        const esq = v < n[t].v;
        this.quadro(`${v} ${esq ? "<" : ">"} ${n[t].v}: segue pela ${esq ? "esquerda" : "direita"}.`,
          Object.assign({}, cam, { [t]: "atual" }));
        cam[t] = "caminho";
        t = esq ? n[t].e : n[t].d;
      }
      this.quadro(`Chegou a um apontador nulo: ${v} não está na árvore.`, cam);
    }

    limpar() {
      this.nos = {}; this.raiz = null;
      this.quadro("Árvore vazia (raiz = null).");
    }
  }

  // ---------------------------------------------------------- informações
  function emOrdem(q) {
    const r = [];
    const vai = (t) => { if (t == null) return; vai(q.nos[t].e); r.push(t); vai(q.nos[t].d); };
    vai(q.raiz);
    return r;
  }
  // nível = número de apontadores verticais da raiz até o nó
  function niveis(q) {
    const nv = {};
    const vai = (t, k) => {
      if (t == null) return;
      nv[t] = k;
      const n = q.nos[t];
      vai(n.e, n.iE === "H" ? k : k + 1);
      vai(n.d, n.iD === "H" ? k : k + 1);
    };
    vai(q.raiz, 0);
    return nv;
  }
  // verifica as duas propriedades: verticais por caminho e horizontais sucessivos
  function propriedades(q) {
    const ks = new Set();
    let seguidos = false, alt = 0;
    const vai = (t, k, h, horiz) => {
      if (t == null) { ks.add(k); alt = Math.max(alt, h - 1); return; }   // altura = maior nível (raiz: nível 0)
      const n = q.nos[t];
      if (horiz && (n.iE === "H" || n.iD === "H")) seguidos = true;
      vai(n.e, n.iE === "H" ? k : k + 1, h + 1, n.iE === "H");
      vai(n.d, n.iD === "H" ? k : k + 1, h + 1, n.iD === "H");
    };
    if (q.raiz != null) vai(q.raiz, 0, 0, false);
    return { ks: [...ks], seguidos, alt };
  }

  // -------------------------------------------------------------- desenho
  function desenho(area) {
    const s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("class", "abb-svg sbb-svg");
    s.setAttribute("role", "img");
    area.append(s);
    let atual = new Map(), vb = null, raf = 0;

    function layout(q) {
      const ord = emOrdem(q), nv = niveis(q);
      const pos = new Map();
      let maxN = 0;
      ord.forEach((id, i) => { pos.set(id, { x: MX + i * DX, y: MY + nv[id] * DY }); maxN = Math.max(maxN, nv[id]); });
      return { pos, w: Math.max(MX * 2 + (ord.length - 1) * DX, 300), h: MY * 2 + maxN * DY };
    }

    return function desenha(q, animado) {
      const alvo = layout(q);
      const ini = atual, vbIni = vb || { w: alvo.w, h: alvo.h };
      const dur = animado ? parseFloat(getComputedStyle(area).getPropertyValue("--sim-dur")) || 450 : 0;
      cancelAnimationFrame(raf);
      const t0 = performance.now();
      const passo = (agora) => {
        let t = dur ? Math.min(1, (agora - t0) / dur) : 1;
        t = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const pos = new Map();
        alvo.pos.forEach((p, id) => {
          const a = ini.get(id) || { x: p.x, y: p.y - 20, a: 0 };
          pos.set(id, { x: a.x + (p.x - a.x) * t, y: a.y + (p.y - a.y) * t, a: a.a + (1 - a.a) * t });
        });
        const w = vbIni.w + (alvo.w - vbIni.w) * t, h = vbIni.h + (alvo.h - vbIni.h) * t;
        s.setAttribute("viewBox", `0 0 ${w} ${h}`);
        s.style.maxWidth = Math.round(w * 1.15) + "px";
        s.innerHTML = svgDe(q, pos, w, h);
        if (t < 1) raf = requestAnimationFrame(passo);
        else { atual = pos; vb = { w: alvo.w, h: alvo.h }; }
      };
      if (dur) raf = requestAnimationFrame(passo); else passo(t0);
    };

    function svgDe(q, pos, w, h) {
      const o = [];
      const aresta = (p, f, horiz, cls) => {
        const a = pos.get(p), b = pos.get(f);
        if (!a || !b) return;
        const op = Math.min(a.a, b.a);
        if (horiz) {
          // apontador horizontal: segmento entre as bordas dos dois nós
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
          o.push(`<line class="sbb-horiz ${cls || ""}" x1="${a.x + dx / d * R}" y1="${a.y + dy / d * R}" ` +
            `x2="${b.x - dx / d * (R + 3)}" y2="${b.y - dy / d * (R + 3)}" marker-end="url(#sbb-ponta)" style="opacity:${op}"/>`);
        } else {
          o.push(`<line class="abb-aresta ${cls || ""}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" style="opacity:${op}"/>`);
        }
      };
      o.push(`<defs><marker id="sbb-ponta" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="context-stroke"/></marker></defs>`);
      // arestas verticais primeiro (ficam por baixo)
      Object.keys(q.nos).forEach((id) => {
        const n = q.nos[id];
        if (!pos.has(+id)) return;
        if (n.e != null && n.iE !== "H") aresta(+id, n.e, false, q.arestas[id + ":" + n.e]);
        if (n.d != null && n.iD !== "H") aresta(+id, n.d, false, q.arestas[id + ":" + n.d]);
      });
      Object.keys(q.nos).forEach((id) => {
        const n = q.nos[id];
        if (!pos.has(+id)) return;
        if (n.e != null && n.iE === "H") aresta(+id, n.e, true, q.arestas[id + ":" + n.e]);
        if (n.d != null && n.iD === "H") aresta(+id, n.d, true, q.arestas[id + ":" + n.d]);
      });
      pos.forEach((p, id) => {
        const c = q.cores[id] || "";
        o.push(`<g class="abb-no ${c}" style="opacity:${p.a}"><circle cx="${p.x}" cy="${p.y}" r="${R}"/>` +
          `<text x="${p.x}" y="${p.y}">${q.nos[id].v}</text></g>`);
      });
      if (q.raiz == null) o.push(`<text class="abb-vazia" x="${w / 2}" y="${h / 2}">árvore vazia</text>`);
      return o.join("");
    }
  }

  // ------------------------------------------------------------- montagem
  function cria(div) {
    const ops = (texto) => {
      const r = [];
      (texto || "").split(";").forEach((parte) => {
        const t = parte.trim().split(/\s+/).filter(Boolean);
        if (!t.length) return;
        const nome = t[0].toLowerCase();
        if (t.length === 1) r.push([nome]);
        else t.slice(1).forEach((x) => r.push([nome, Number(x)]));
      });
      return r;
    };
    const aplica = (g, lista) => {
      for (const [nome, x] of lista) {
        if (nome === "inserir") g.inserir(x);
        else if (nome === "buscar") g.buscar(x);
        else if (nome === "limpar") g.limpar();
      }
    };
    const g0 = new Gerador({ nos: {}, raiz: null, prox: 0 });
    g0.rapido = true;
    aplica(g0, numeros(div.dataset.valores || "").map((x) => ["inserir", x]));
    const estado = { nos: g0.nos, raiz: g0.raiz, prox: g0.prox };

    const resumo = (q) => {
      const l = emOrdem(q).map((id) => q.nos[id].v);
      return l.length ? `Em ordem: ${l.join(" ")}.` : "Árvore vazia.";
    };
    let rep;
    const executa = (lista, tocar) => {
      const g = new Gerador(rep.quadros.length ? rep.ultimo : estado);
      g.quadro(resumo(g));
      aplica(g, lista);
      const f = g.q[g.q.length - 1];
      g.q.push(Object.assign({}, f, { msg: "Fim. " + resumo(f), cores: {}, arestas: {} }));
      g.q.forEach((q) => {
        if (q.raiz == null) { q.extra = null; return; }
        const p = propriedades(q);
        q.extra = `altura: <b>${p.alt}</b> &nbsp;·&nbsp; apontadores verticais em cada caminho: <b>${p.ks.join(" ou ")}</b>` +
          (p.seguidos ? ` &nbsp;·&nbsp; <span class="sbb-alerta">dois horizontais sucessivos</span>` : "");
      });
      rep.define(g.q, tocar);
    };

    rep = new Reprodutor(div, {
      desenha: null,
      formulario(f) {
        const ent = el("input", "sim-valor-ent", null, f);
        ent.type = "text";
        ent.placeholder = "chaves, ex.: 10 20 15";
        ent.setAttribute("aria-label", "Chaves");
        const vals = () => numeros(ent.value);
        const ins = () => { const v = vals(); if (v.length) executa(v.map((x) => ["inserir", x]), true); };
        botao(f, "Inserir", ins, "sim-principal");
        botao(f, "Buscar", () => { const v = vals(); if (v.length) executa(v.map((x) => ["buscar", x]), true); });
        el("span", "sim-sep", "|", f);
        botao(f, "Limpar", () => executa([["limpar"]], true));
        ent.addEventListener("keydown", (e) => { if (e.key === "Enter") ins(); });
      },
    });
    rep.op.desenha = desenho(rep.area);
    executa(ops(div.dataset.roteiro), false);
    return rep;
  }

  montaTodos("sim-sbb", cria);
})();
