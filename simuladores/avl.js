// =========================================================================
// avl.js — simulador animado da inserção e da remoção na árvore AVL (capítulo de
// árvores AVL).
//
// <div class="sim-avl"
//      data-valores="1 2 3"                 chaves inseridas sem animação
//      data-roteiro="inserir 4 5; buscar 3; remover 2"
//      data-controles="roteiro|completo">
//
// Segue as funções insere e retira do livro: desce como numa árvore binária de
// busca e, na volta da recursão, enquanto mudou = 1, atualiza o fator de
// balanceamento (fb = hE - hD) de cada nó do caminho; quando um nó fica
// desregulado, balesq ou baldir aplicam a rotação D, E, ED ou DE. Na inserção,
// uma rotação encerra os ajustes; na remoção, a subida pode continuar.
// O fator de balanceamento aparece ao lado de cada nó.
// =========================================================================
(function () {
  "use strict";
  const { Reprodutor, el, botao, numeros, montaTodos } = window.SimBase;
  const SVGNS = "http://www.w3.org/2000/svg";
  const R = 17, DX = 44, DY = 62, MX = 34, MY = 34;

  const copia = (o) => JSON.parse(JSON.stringify(o));

  const NOMES = { rotdir: "D", rotesq: "E", rotesqdir: "ED", rotdiresq: "DE" };

  class Gerador {
    constructor(est) {
      this.nos = copia(est.nos);
      this.raiz = est.raiz;
      this.prox = est.prox;
      this.q = [];
      this.rapido = false;
    }
    quadro(msg, cores, extra) {
      if (this.rapido) return;
      this.q.push(Object.assign({ nos: copia(this.nos), raiz: this.raiz, prox: this.prox, msg, cores: cores || {}, fbTemp: {} }, extra || {}));
    }
    v(id) { return this.nos[id].v; }
    liga(pai, esq, novo) {
      if (pai == null) this.raiz = novo;
      else if (esq) this.nos[pai].e = novo;
      else this.nos[pai].d = novo;
    }

    // as quatro rotações, como no livro; devolvem a nova raiz da subárvore
    rotdir(A) {
      const n = this.nos, E = n[A].e;
      n[A].e = n[E].d; n[E].d = A;
      if (n[E].fb === 0) { n[A].fb = 1; n[E].fb = -1; } else n[A].fb = n[E].fb = 0;
      return E;
    }
    rotesq(A) {
      const n = this.nos, D = n[A].d;
      n[A].d = n[D].e; n[D].e = A;
      if (n[D].fb === 0) { n[A].fb = -1; n[D].fb = 1; } else n[A].fb = n[D].fb = 0;
      return D;
    }
    rotesqdir(A) {
      const n = this.nos, E = n[A].e, D = n[E].d;
      n[E].d = n[D].e; n[D].e = E; n[A].e = n[D].d; n[D].d = A;
      n[A].fb = n[D].fb === 1 ? -1 : 0; n[E].fb = n[D].fb === -1 ? 1 : 0; n[D].fb = 0;
      return D;
    }
    rotdiresq(A) {
      const n = this.nos, D = n[A].d, E = n[D].e;
      n[D].e = n[E].d; n[E].d = D; n[A].d = n[E].e; n[E].e = A;
      n[A].fb = n[E].fb === -1 ? 1 : 0; n[D].fb = n[E].fb === 1 ? -1 : 0; n[E].fb = 0;
      return E;
    }

    // r ficaria com fb = 2 (esq = true) ou -2: balesq ou baldir escolhem a rotação
    balanceia(pai, r, ladoEsq, esq) {
      const n = this.nos, fb2 = esq ? 2 : -2;
      const f = esq ? n[r].e : n[r].d;
      const simples = esq ? n[f].fb >= 0 : n[f].fb <= 0;
      const metodo = esq ? (simples ? "rotdir" : "rotesqdir") : (simples ? "rotesq" : "rotdiresq");
      const zero = n[f].fb === 0;
      this.quadro(`Em ${n[r].v}: fb passaria a ${fb2}. O nó ${n[r].v} está desregulado; ` +
        `${esq ? "balesq" : "baldir"} escolhe a rotação.`, { [r]: "remover" }, { fbTemp: { [r]: fb2 } });
      const trio = { [r]: "trio", [f]: "trio" };
      if (!simples) trio[esq ? n[f].d : n[f].e] = "trio";
      this.quadro(`O filho ${esq ? "esquerdo" : "direito"}, ${n[f].v}, tem fb = ${n[f].fb}: ` +
        (simples ? (zero ? `zero (só acontece na remoção), basta a rotação simples ${NOMES[metodo]}.`
                         : `mesmo sinal que o desequilíbrio de ${n[r].v}, basta a rotação simples ${NOMES[metodo]}.`)
          : `sinal contrário ao desequilíbrio de ${n[r].v}, é preciso a rotação dupla ${NOMES[metodo]}.`),
        trio, { fbTemp: { [r]: fb2 } });
      const neto = simples ? null : (esq ? n[f].d : n[f].e);
      const fbNeto = neto == null ? null : n[neto].fb;
      const vr = n[r].v;
      const B = this[metodo](r);
      this.liga(pai, ladoEsq, B);
      const nb = {};
      Object.keys(trio).forEach((id) => (nb[id] = "trio"));
      nb[B] = "atual";
      this.ultimaRot = { nb, texto: `${NOMES[metodo]} em ${vr} (${metodo}): ${n[B].v} sobe ${simples ? "um nível" : "dois níveis"} ` +
        `e passa a ser a raiz da subárvore. ` +
        (simples ? (zero ? `Como fb(${n[B].v}) era 0, ${vr} fica com fb = ${n[r].fb} e ${n[B].v} com fb = ${n[B].fb}. `
                         : `${vr} e ${n[B].v} ficam com fb = 0. `)
          : `Como fb(${n[B].v}) era ${fbNeto}, ${n[f].v} fica com fb = ${n[f].fb}, ${vr} com fb = ${n[r].fb} ` +
            `e ${n[B].v} com fb = 0. `), zero };
      return B;
    }

    // ------------------------------------------------------------ inserção
    inserir(v) {
      this.mudou = true;
      this.caminho = [];
      this.novo = null;
      this.quadro(`insere(${v}): desce a partir da raiz, como numa árvore binária de busca.`);
      this.ins(null, this.raiz, v, false);
      if (this.novo != null) this.quadro(`${v} inserido.`, { [this.novo]: "novo" });
    }

    ins(pai, r, v, ladoEsq) {
      const n = this.nos;
      const cam = {};
      this.caminho.forEach((id) => (cam[id] = "caminho"));
      if (r == null) {
        const id = this.prox++;
        n[id] = { v, e: null, d: null, fb: 0 };
        this.novo = id;
        this.liga(pai, ladoEsq, id);
        this.mudou = true;
        this.quadro((pai == null ? `A árvore estava vazia: ${v} é a raiz` : `Cria o nó ${v}, com fb = 0`) +
          `. mudou = 1: a altura da subárvore aumentou, e cada nó do caminho, na volta, atualiza o seu fb.`,
          Object.assign(cam, { [id]: "novo" }));
        return id;
      }
      if (v === n[r].v) {
        this.quadro(`${v} já está na árvore: não é inserido de novo (mudou = 0).`, Object.assign(cam, { [r]: "remover" }));
        this.mudou = false;
        return r;
      }
      const esq = v < n[r].v;
      this.quadro(`${v} ${esq ? "<" : ">"} ${n[r].v}: desce pela ${esq ? "esquerda" : "direita"}.`,
        Object.assign(cam, { [r]: "atual" }));
      this.caminho.push(r);
      this.ins(r, esq ? n[r].e : n[r].d, v, esq);
      this.caminho.pop();
      if (!this.mudou) return r;

      // volta da recursão: a subárvore do lado esq cresceu
      const lado = esq ? "esquerda" : "direita";
      const fb = n[r].fb;
      const novoFb = fb + (esq ? 1 : -1);
      const base = { [r]: "atual", [this.novo]: "novo" };
      if (novoFb === 0) {
        n[r].fb = 0;
        this.mudou = false;
        this.quadro(`Em ${n[r].v}: a ${lado} cresceu e fb passa de ${fb} a 0. A altura de ` +
          `${n[r].v} não mudou: mudou = 0, e os nós acima não mudam.`, base);
        return r;
      }
      if (Math.abs(novoFb) === 1) {
        n[r].fb = novoFb;
        this.quadro(`Em ${n[r].v}: a ${lado} cresceu e fb passa de 0 a ${novoFb}. A altura de ` +
          `${n[r].v} aumentou: a atualização continua no pai.`, base);
        return r;
      }
      const B = this.balanceia(pai, r, ladoEsq, esq);
      this.mudou = false;
      this.quadro(this.ultimaRot.texto + `A subárvore volta a ter a altura de antes da inserção: ` +
        `mudou = 0, nenhum outro nó precisa mudar.`, this.ultimaRot.nb);
      return B;
    }

    // ------------------------------------------------------------- remoção
    remover(v) {
      this.mudou = false;
      this.caminho = [];
      this.quadro(`retira(${v}): procura o nó, como numa árvore binária de busca.`);
      this.ret(null, this.raiz, v, false);
      this.quadro(`Fim da remoção de ${v}.`);
    }

    ret(pai, r, v, ladoEsq) {
      const n = this.nos;
      const cam = {};
      this.caminho.forEach((id) => (cam[id] = "caminho"));
      if (r == null) {
        this.mudou = false;
        this.quadro(`Chegou a uma subárvore vazia: ${v} não está na árvore (mudou = 0).`, cam);
        return null;
      }
      let esq;
      if (v !== n[r].v) {
        esq = v < n[r].v;
        this.quadro(`${v} ${esq ? "<" : ">"} ${n[r].v}: desce pela ${esq ? "esquerda" : "direita"}.`,
          Object.assign(cam, { [r]: "atual" }));
        this.caminho.push(r);
        this.ret(r, esq ? n[r].e : n[r].d, v, esq);
        this.caminho.pop();
      } else if (n[r].e != null && n[r].d != null) {
        let s = n[r].d;
        while (n[s].e != null) s = n[s].e;
        this.quadro(`${v} tem dois filhos: o sucessor, ${n[s].v}, o menor da subárvore direita (minimo), ` +
          `toma o seu lugar.`, Object.assign(cam, { [r]: "remover", [s]: "sucessor" }));
        n[r].v = n[s].v;
        this.quadro(`Copia ${n[s].v} para o nó de ${v}; agora retira ${n[s].v} da subárvore direita.`,
          { [r]: "achado", [s]: "remover" });
        esq = false;
        this.caminho.push(r);
        this.ret(r, n[r].d, n[r].v, false);
        this.caminho.pop();
      } else {
        const filho = n[r].e != null ? n[r].e : n[r].d;
        this.quadro(filho == null ? `${v} é uma folha: o apontador do pai passa a ser nulo.`
          : `${v} tem um só filho, ${n[filho].v}, que ocupa o seu lugar.`, Object.assign(cam, { [r]: "remover" }));
        this.liga(pai, ladoEsq, filho);
        delete n[r];
        this.mudou = true;
        this.quadro(`${v} retirado. mudou = 1: a altura da subárvore diminuiu, e cada nó do caminho, ` +
          `na volta, atualiza o seu fb.`, filho == null ? {} : { [filho]: "atual" });
        return filho;
      }
      if (!this.mudou) return r;

      // volta da recursão: a subárvore do lado esq diminuiu
      const lado = esq ? "esquerda" : "direita";
      const fb = n[r].fb;
      const novoFb = fb + (esq ? -1 : 1);
      if (novoFb === 0) {
        n[r].fb = 0;
        this.quadro(`Em ${n[r].v}: a ${lado} diminuiu e fb passa de ${fb} a 0. A altura de ${n[r].v} ` +
          `diminuiu: a atualização continua no pai.`, { [r]: "atual" });
        return r;
      }
      if (Math.abs(novoFb) === 1) {
        n[r].fb = novoFb;
        this.mudou = false;
        this.quadro(`Em ${n[r].v}: a ${lado} diminuiu e fb passa de 0 a ${novoFb}. A altura de ` +
          `${n[r].v} não mudou: mudou = 0, e os nós acima não mudam.`, { [r]: "atual" });
        return r;
      }
      const B = this.balanceia(pai, r, ladoEsq, !esq);
      if (this.ultimaRot.zero) {
        this.mudou = false;
        this.quadro(this.ultimaRot.texto + `A altura da subárvore não mudou: mudou = 0.`, this.ultimaRot.nb);
      } else
        this.quadro(this.ultimaRot.texto + `A subárvore ficou um nível mais baixa: mudou continua 1, ` +
          `e o teste continua no pai; pode ser preciso outra rotação.`, this.ultimaRot.nb);
      return B;
    }

    buscar(v) {
      const n = this.nos;
      let t = this.raiz;
      const cam = {};
      this.quadro(`busca(${v}): começa pela raiz; é a busca da árvore binária de busca.`);
      while (t != null) {
        if (n[t].v === v) { this.quadro(`${v} encontrado.`, Object.assign(cam, { [t]: "achado" })); return; }
        const esq = v < n[t].v;
        this.quadro(`${v} ${esq ? "<" : ">"} ${n[t].v}: segue pela ${esq ? "esquerda" : "direita"}.`,
          Object.assign({}, cam, { [t]: "atual" }));
        cam[t] = "caminho";
        t = esq ? n[t].e : n[t].d;
      }
      this.quadro(`Chegou a uma subárvore vazia: ${v} não está na árvore.`, cam);
    }

    limpar() {
      this.nos = {}; this.raiz = null;
      this.quadro("Árvore vazia (raiz = NULL).");
    }
  }

  // ---------------------------------------------------------- informações
  function emOrdem(q) {
    const r = [];
    const vai = (t) => { if (t == null) return; vai(q.nos[t].e); r.push(t); vai(q.nos[t].d); };
    vai(q.raiz);
    return r;
  }
  function profundidades(q) {
    const p = {};
    const vai = (t, k) => { if (t == null) return; p[t] = k; vai(q.nos[t].e, k + 1); vai(q.nos[t].d, k + 1); };
    vai(q.raiz, 0);
    return p;
  }
  // altura (raiz: nível 0; árvore vazia: -1) e conferência dos fatores
  function confere(q) {
    let ok = true;
    const h = (t) => {
      if (t == null) return -1;
      const a = h(q.nos[t].e), b = h(q.nos[t].d);
      if (a - b !== q.nos[t].fb || Math.abs(a - b) > 1) ok = false;
      return 1 + Math.max(a, b);
    };
    return { alt: h(q.raiz), ok };
  }

  // -------------------------------------------------------------- desenho
  function desenho(area) {
    const s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("class", "abb-svg avl-svg");
    s.setAttribute("role", "img");
    area.append(s);
    let atual = new Map(), vb = null, raf = 0;

    function layout(q) {
      const ord = emOrdem(q), pr = profundidades(q);
      const pos = new Map();
      let maxP = 0;
      ord.forEach((id, i) => { pos.set(id, { x: MX + i * DX, y: MY + pr[id] * DY }); maxP = Math.max(maxP, pr[id]); });
      return { pos, w: Math.max(MX * 2 + (ord.length - 1) * DX, 300), h: MY * 2 + maxP * DY };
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
      Object.keys(q.nos).forEach((id) => {
        const n = q.nos[id], a = pos.get(+id);
        if (!a) return;
        [n.e, n.d].forEach((f) => {
          const b = f != null && pos.get(f);
          if (b) o.push(`<line class="abb-aresta" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" style="opacity:${Math.min(a.a, b.a)}"/>`);
        });
      });
      pos.forEach((p, id) => {
        const c = q.cores[id] || "";
        const fb = q.fbTemp[id] != null ? q.fbTemp[id] : q.nos[id].fb;
        const cls = Math.abs(fb) > 1 ? " desregulado" : fb !== 0 ? " inclinado" : "";
        o.push(`<g class="abb-no ${c}" style="opacity:${p.a}"><circle cx="${p.x}" cy="${p.y}" r="${R}"/>` +
          `<text x="${p.x}" y="${p.y}">${q.nos[id].v}</text></g>` +
          `<text class="avl-fb${cls}" x="${p.x + R + 2}" y="${p.y - R + 2}" style="opacity:${p.a}">${fb}</text>`);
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
        else if (nome === "remover") g.remover(x);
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
      g.q.push(Object.assign({}, f, { msg: "Fim. " + resumo(f), cores: {}, fbTemp: {} }));
      g.q.forEach((q) => {
        if (q.raiz == null) { q.extra = null; return; }
        const c = confere(q);
        const n = Object.keys(q.nos).length;
        q.extra = `${n} ${n === 1 ? "nó" : "nós"} &nbsp;·&nbsp; altura: <b>${c.alt}</b> &nbsp;·&nbsp; ` +
          `log<sub>2</sub>(${n + 1}) − 1 ≈ ${(Math.log2(n + 1) - 1).toFixed(1)}`;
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
        botao(f, "Remover", () => { const v = vals(); if (v.length) executa(v.map((x) => ["remover", x]), true); });
        el("span", "sim-sep", "|", f);
        botao(f, "Limpar", () => executa([["limpar"]], true));
        ent.addEventListener("keydown", (e) => { if (e.key === "Enter") ins(); });
      },
    });
    rep.op.desenha = desenho(rep.area);
    executa(ops(div.dataset.roteiro), false);
    return rep;
  }

  window.SimAvl = { Gerador, confere, emOrdem };   // para testes
  montaTodos("sim-avl", cria);
})();
