// =========================================================================
// splay.js — simulador animado da árvore splay top-down (capítulo de árvores
// splay).
//
// <div class="sim-splay"
//      data-valores="5 3 7 6 9 8"            chaves da árvore inicial
//      data-inicial="abb|splay"             abb: valores inseridos como numa
//                                           árvore binária de busca comum (para
//                                           montar uma forma qualquer); splay
//                                           (padrão): inseridos com insere
//      data-roteiro="buscar 6; inserir 4; remover 7"
//      data-controles="roteiro|completo">
//
// Segue a implementação top-down do livro: splay(info) desce dividindo a árvore
// em três partes, L (chaves menores), o meio (raiz t) e R (chaves maiores),
// com rodadir/rodaesq (a rotação do zig-zig), "liga" (pendura t em L ou em R)
// e "monta"; insere, retira e busca usam o splay. Durante o splay, as três
// partes são desenhadas lado a lado.
// =========================================================================
(function () {
  "use strict";
  const { Reprodutor, el, botao, numeros, montaTodos } = window.SimBase;
  const SVGNS = "http://www.w3.org/2000/svg";
  const R = 16, DX = 40, DY = 54, MX = 26, MY = 62, GAP = 34;
  const H = -1;   // o nó auxiliar header

  const copia = (o) => JSON.parse(JSON.stringify(o));

  class Gerador {
    constructor(est) {
      this.nos = copia(est.nos);
      this.raiz = est.raiz;
      this.prox = est.prox;
      this.q = [];
      this.rapido = false;
      this.partes = null;     // durante o splay: {l, r, t}
      this.guardada = null;   // subárvore direita guardada na remoção
    }
    v(id) { return this.nos[id].v; }

    // blocos a desenhar: a árvore, ou L / meio / R durante o splay
    blocos() {
      const b = [];
      if (this.partes) {
        const { l, r, t } = this.partes, n = this.nos;
        b.push({ rot: "L", raiz: n[H].d, corta: l !== H ? { [l]: "d" } : {} });
        b.push({ rot: "meio", raiz: t, corta: {} });
        b.push({ rot: "R", raiz: n[H].e, corta: r !== H ? { [r]: "e" } : {} });
      } else b.push({ rot: null, raiz: this.raiz, corta: {} });
      if (this.guardada != null) b.push({ rot: "D (guardada)", raiz: this.guardada, corta: {} });
      return b;
    }
    quadro(msg, cores, rotulos) {
      if (this.rapido) return;
      this.q.push({ nos: copia(this.nos), raiz: this.raiz, prox: this.prox, partes: this.partes && Object.assign({}, this.partes),
        guardada: this.guardada, blocos: this.blocos(), msg, cores: cores || {}, rotulos: rotulos || {} });
    }
    rotPartes() {
      const { l, r, t } = this.partes, rot = { [t]: "t" };
      if (l !== H) rot[l] = (rot[l] ? rot[l] + ", " : "") + "l";
      if (r !== H) rot[r] = (rot[r] ? rot[r] + ", " : "") + "r";
      return rot;
    }

    // ------------------------------------------------ splay (do livro)
    splay(v) {
      const n = this.nos;
      n[H] = { v: null, e: null, d: null };
      let l = H, r = H, t = this.raiz;
      this.partes = { l, r, t };
      this.quadro(`splay(${v}): L e R começam vazias (l = r = &h), e o meio, de raiz t, é a árvore inteira.`,
        { [t]: "atual" }, this.rotPartes());
      for (;;) {
        if (v < n[t].v) {
          if (n[t].e == null) {
            this.quadro(`${v} < ${n[t].v}, mas t não tem filho esquerdo: a descida termina.`, { [t]: "atual" }, this.rotPartes());
            break;
          }
          if (v < n[n[t].e].v) {
            const y = n[t].e;
            n[t].e = n[y].d; n[y].d = t; t = y;
            this.partes.t = t;
            this.quadro(`${v} é menor que ${n[n[t].d].v} e que o filho esquerdo dele, ${n[t].v} (zig-zig): ` +
              `rodadir ${n[n[t].d].v}, a rotação que sobe o filho esquerdo; ${n[t].v} passa a ser t.`,
              { [t]: "atual", [n[t].d]: "caminho" }, this.rotPartes());
            if (n[t].e == null) {
              this.quadro(`O novo t, ${n[t].v}, não tem filho esquerdo: a descida termina.`, { [t]: "atual" }, this.rotPartes());
              break;
            }
          }
          const ligado = t;
          n[r].e = t; r = t; t = n[t].e;
          this.partes = { l, r, t };
          this.quadro(`${v} < ${n[ligado].v}: liga ${n[ligado].v} a R. ${n[ligado].v}, com a sua subárvore direita, é maior que ` +
            `${v} e vai para a posição mais à esquerda de R (r = ${n[ligado].v}); t desce para ${n[t].v}.`,
            { [ligado]: "mudou", [t]: "atual" }, this.rotPartes());
        } else if (v > n[t].v) {
          if (n[t].d == null) {
            this.quadro(`${v} > ${n[t].v}, mas t não tem filho direito: a descida termina.`, { [t]: "atual" }, this.rotPartes());
            break;
          }
          if (v > n[n[t].d].v) {
            const y = n[t].d;
            n[t].d = n[y].e; n[y].e = t; t = y;
            this.partes.t = t;
            this.quadro(`${v} é maior que ${n[n[t].e].v} e que o filho direito dele, ${n[t].v} (zig-zig): ` +
              `rodaesq ${n[n[t].e].v}, a rotação que sobe o filho direito; ${n[t].v} passa a ser t.`,
              { [t]: "atual", [n[t].e]: "caminho" }, this.rotPartes());
            if (n[t].d == null) {
              this.quadro(`O novo t, ${n[t].v}, não tem filho direito: a descida termina.`, { [t]: "atual" }, this.rotPartes());
              break;
            }
          }
          const ligado = t;
          n[l].d = t; l = t; t = n[t].d;
          this.partes = { l, r, t };
          this.quadro(`${v} > ${n[ligado].v}: liga ${n[ligado].v} a L. ${n[ligado].v}, com a sua subárvore esquerda, é menor que ` +
            `${v} e vai para a posição mais à direita de L (l = ${n[ligado].v}); t desce para ${n[t].v}.`,
            { [ligado]: "mudou", [t]: "atual" }, this.rotPartes());
        } else {
          this.quadro(`${v} = ${n[t].v}: a chave foi encontrada e é a raiz do meio.`, { [t]: "achado" }, this.rotPartes());
          break;
        }
      }
      // montagem
      n[l].d = n[t].e; n[r].e = n[t].d; n[t].e = n[H].d; n[t].d = n[H].e;
      this.raiz = t;
      this.partes = null;
      delete n[H];
      this.quadro(`monta: as subárvores de ${n[t].v} vão para L (à direita de l) e para R (à esquerda de r); ` +
        `L e R passam a ser os filhos de ${n[t].v}, que fica na raiz.`, { [t]: "atual" });
      return t;
    }

    // ---------------------------------------------- insere / retira / busca
    inserir(v) {
      const n = this.nos;
      if (this.raiz == null) {
        const id = this.prox++;
        n[id] = { v, e: null, d: null };
        this.raiz = id;
        this.quadro(`insere(${v}): a árvore estava vazia, e ${v} é a raiz.`, { [id]: "novo" });
        return;
      }
      this.quadro(`insere(${v}): primeiro, splay(${v}).`);
      this.splay(v);
      const raiz = this.raiz;
      if (v === n[raiz].v) { this.quadro(`${v} já está na árvore (chegou à raiz): nada é inserido.`, { [raiz]: "achado" }); return; }
      const id = this.prox++;
      const menor = v < n[raiz].v;
      if (menor) { n[id] = { v, e: n[raiz].e, d: raiz }; n[raiz].e = null; }
      else { n[id] = { v, e: raiz, d: n[raiz].d }; n[raiz].d = null; }
      this.raiz = id;
      this.quadro(`A raiz, ${n[raiz].v}, é a chave imediatamente ${menor ? "maior" : "menor"} que ${v}. O novo nó ${v} ` +
        `passa a ser a raiz: ${n[raiz].v} vira o seu filho ${menor ? "direito" : "esquerdo"}, e a subárvore ` +
        `${menor ? "esquerda" : "direita"} de ${n[raiz].v} passa para ${v}.`, { [id]: "novo", [raiz]: "caminho" });
    }

    buscar(v) {
      const n = this.nos;
      if (this.raiz == null) { this.quadro(`busca(${v}): a árvore está vazia.`); return; }
      this.quadro(`busca(${v}): splay(${v}) e depois verifica se a chave chegou à raiz.`);
      const t = this.splay(v);
      if (n[t].v === v) this.quadro(`${v} encontrado: está na raiz.`, { [t]: "achado" });
      else this.quadro(`${v} não está na árvore; foi para a raiz ${n[t].v}, o último nó visitado na busca.`, { [t]: "caminho" });
    }

    remover(v) {
      const n = this.nos;
      if (this.raiz == null) { this.quadro(`retira(${v}): a árvore está vazia.`); return; }
      this.quadro(`retira(${v}): primeiro, splay(${v}), que leva o nó a remover à raiz.`);
      const t = this.splay(v);
      if (n[t].v !== v) { this.quadro(`${v} não está na árvore: nada é removido.`, { [t]: "caminho" }); return; }
      this.quadro(`${v} está na raiz e será retirado.`, { [t]: "remover" });
      if (n[t].e == null) {
        this.raiz = n[t].d;
        delete n[t];
        this.quadro(`A raiz não tem filho esquerdo: a subárvore direita passa a ser a árvore.`);
        return;
      }
      const x = n[t].d;
      this.raiz = n[t].e;
      this.guardada = x;
      delete n[t];
      this.quadro(`Sobram a subárvore esquerda, E, e a direita, D, guardada à parte. Um novo splay(${v}) em E ` +
        `leva à raiz o maior nó de E (${v} é maior que todas as suas chaves).`);
      const nr = this.splay(v);
      n[nr].d = x;
      this.guardada = null;
      this.quadro(`O maior nó, ${n[nr].v}, está na raiz e não tem filho direito: D é pendurada nesse lugar. ${v} foi removido.`,
        { [nr]: "atual" });
    }

    limpar() {
      this.nos = {}; this.raiz = null;
      this.quadro("Árvore vazia (T = NULL).");
    }

    // árvore binária de busca comum, sem splay (para montar formas iniciais)
    inserirAbb(v) {
      const n = this.nos;
      const id = this.prox++;
      n[id] = { v, e: null, d: null };
      if (this.raiz == null) { this.raiz = id; return; }
      let t = this.raiz;
      for (;;) {
        if (v === n[t].v) { delete n[id]; return; }
        const lado = v < n[t].v ? "e" : "d";
        if (n[t][lado] == null) { n[t][lado] = id; return; }
        t = n[t][lado];
      }
    }
  }

  // ---------------------------------------------------------- informações
  function emOrdem(nos, raiz, corta) {
    const r = [];
    const vai = (t) => {
      if (t == null) return;
      if (!(corta && corta[t] === "e")) vai(nos[t].e);
      r.push(t);
      if (!(corta && corta[t] === "d")) vai(nos[t].d);
    };
    vai(raiz);
    return r;
  }
  function altura(nos, raiz) {
    const h = (t) => (t == null ? -1 : 1 + Math.max(h(nos[t].e), h(nos[t].d)));
    return h(raiz);
  }

  // -------------------------------------------------------------- desenho
  function desenho(area) {
    const s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("class", "abb-svg splay-svg");
    s.setAttribute("role", "img");
    area.append(s);
    let atual = new Map(), vb = null, raf = 0;

    // cada bloco ocupa colunas próprias; os nós ficam na coluna da sua
    // posição em ordem dentro do bloco e na linha da sua profundidade
    function layout(q) {
      const pos = new Map(), cab = [], arestas = [];
      let x = MX, maxP = 0;
      q.blocos.forEach((b, k) => {
        if (k > 0) x += GAP;
        const ord = emOrdem(q.nos, b.raiz, b.corta);
        const prof = {};
        const vai = (t, d) => {
          if (t == null) return;
          prof[t] = d; maxP = Math.max(maxP, d);
          if (b.corta[t] !== "e" && q.nos[t].e != null) { arestas.push([t, q.nos[t].e]); vai(q.nos[t].e, d + 1); }
          if (b.corta[t] !== "d" && q.nos[t].d != null) { arestas.push([t, q.nos[t].d]); vai(q.nos[t].d, d + 1); }
        };
        vai(b.raiz, 0);
        const larg = Math.max(ord.length, 1);
        ord.forEach((id, i) => pos.set(id, { x: x + i * DX, y: MY + prof[id] * DY }));
        cab.push({ rot: b.rot, x: x + (larg - 1) * DX / 2, vazia: ord.length === 0, x0: x - DX / 2 + 6, x1: x + (larg - 1) * DX + DX / 2 - 6 });
        x += (larg - 1) * DX;
      });
      return { pos, cab, arestas, w: Math.max(x + MX, 300), h: MY + maxP * DY + 34 };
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
        s.innerHTML = svgDe(q, pos, alvo, w, h);
        if (t < 1) raf = requestAnimationFrame(passo);
        else { atual = pos; vb = { w: alvo.w, h: alvo.h }; }
      };
      if (dur) raf = requestAnimationFrame(passo); else passo(t0);
    };

    function svgDe(q, pos, alvo, w, h) {
      const o = [];
      alvo.cab.forEach((c) => {
        if (!c.rot) return;
        o.push(`<rect class="splay-bloco" x="${c.x0}" y="6" width="${Math.max(c.x1 - c.x0, 20)}" height="${h - 10}" rx="6"/>`);
        o.push(`<text class="splay-cab" x="${c.x}" y="20">${c.rot}</text>`);
        if (c.vazia) o.push(`<text class="splay-vazia" x="${c.x}" y="${MY + 4}">vazia</text>`);
      });
      alvo.arestas.forEach(([a, b]) => {
        const p = pos.get(a), f = pos.get(b);
        if (p && f) o.push(`<line class="abb-aresta" x1="${p.x}" y1="${p.y}" x2="${f.x}" y2="${f.y}" style="opacity:${Math.min(p.a, f.a)}"/>`);
      });
      pos.forEach((p, id) => {
        const c = q.cores[id] || "";
        o.push(`<g class="abb-no ${c}" style="opacity:${p.a}"><circle cx="${p.x}" cy="${p.y}" r="${R}"/>` +
          `<text x="${p.x}" y="${p.y}">${q.nos[id].v}</text></g>`);
        if (q.rotulos[id]) o.push(`<text class="rn-rotulo splay-rot" x="${p.x}" y="${p.y - R - 5}">${q.rotulos[id]}</text>`);
      });
      if (q.raiz == null && !q.partes) o.push(`<text class="abb-vazia" x="${w / 2}" y="${h / 2}">árvore vazia</text>`);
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
        else if (nome === "remover") g.remover(x);
        else if (nome === "buscar") g.buscar(x);
        else if (nome === "limpar") g.limpar();
      }
    };
    const g0 = new Gerador({ nos: {}, raiz: null, prox: 0 });
    g0.rapido = true;
    numeros(div.dataset.valores || "").forEach((x) => (div.dataset.inicial === "abb" ? g0.inserirAbb(x) : g0.inserir(x)));
    const estado = { nos: g0.nos, raiz: g0.raiz, prox: g0.prox };

    const resumo = (q) => {
      const l = emOrdem(q.nos, q.raiz).map((id) => q.nos[id].v);
      return l.length ? `Em ordem: ${l.join(" ")}.` : "Árvore vazia.";
    };
    let rep;
    const executa = (lista, tocar) => {
      const g = new Gerador(rep.quadros.length ? rep.ultimo : estado);
      g.quadro(resumo(g));
      aplica(g, lista);
      const f = g.q[g.q.length - 1];
      g.q.push(Object.assign({}, f, { msg: "Fim. " + resumo(f), cores: {}, rotulos: {} }));
      g.q.forEach((q) => {
        if (q.partes || q.raiz == null) { q.extra = null; return; }
        const n = emOrdem(q.nos, q.raiz).length;
        q.extra = `${n} ${n === 1 ? "nó" : "nós"} &nbsp;·&nbsp; altura: <b>${altura(q.nos, q.raiz)}</b> &nbsp;·&nbsp; raiz: <b>${q.nos[q.raiz].v}</b>`;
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
        const faz = (op) => () => { const v = vals(); if (v.length) executa(v.map((x) => [op, x]), true); };
        botao(f, "Inserir", faz("inserir"), "sim-principal");
        botao(f, "Buscar", faz("buscar"));
        botao(f, "Remover", faz("remover"));
        el("span", "sim-sep", "|", f);
        botao(f, "Limpar", () => executa([["limpar"]], true));
        ent.addEventListener("keydown", (e) => { if (e.key === "Enter") faz("inserir")(); });
      },
    });
    rep.op.desenha = desenho(rep.area);
    executa(ops(div.dataset.roteiro), false);
    return rep;
  }

  window.SimSplay = { Gerador, emOrdem, altura };   // para testes
  montaTodos("sim-splay", cria);
})();
