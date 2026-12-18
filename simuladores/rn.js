// =========================================================================
// rn.js — simulador animado da árvore rubro-negra (capítulo de árvores
// rubro-negras).
//
// <div class="sim-rn"
//      data-valores="10 20 30"              chaves inseridas sem animação
//      data-roteiro="inserir 40 50; remover 20; buscar 30"
//      data-controles="roteiro|completo">
//
// Segue a implementação do livro (baseada em Cormen): insere e
// reestruturaInsere (casos 1, 2 e 3), retira e reestruturaRemove (casos 1 a
// 4), com rotações rodaEsquerda e rodaDireita e o sentinela NIL, que aqui é o
// nó de número -1. Nós vermelhos são redondos e pretos são quadrados, como nas
// figuras do livro; as folhas NIL aparecem como quadradinhos pretos.
// =========================================================================
(function () {
  "use strict";
  const { Reprodutor, el, botao, numeros, montaTodos } = window.SimBase;
  const SVGNS = "http://www.w3.org/2000/svg";
  const R = 16, DX = 46, DY = 60, MX = 34, MY = 36;
  const NIL = -1, V = "R", P = "B";

  const copia = (o) => JSON.parse(JSON.stringify(o));
  const cor = (c) => (c === V ? "vermelho" : "preto");

  class Gerador {
    constructor(est) {
      this.nos = copia(est.nos);
      this.raiz = est.raiz;
      this.prox = est.prox;
      this.q = [];
      this.rapido = false;
    }
    quadro(msg, cores, rotulos, extra) {
      if (this.rapido) return;
      this.q.push(Object.assign({ nos: copia(this.nos), raiz: this.raiz, prox: this.prox, msg,
        cores: cores || {}, rotulos: rotulos || {}, nil: null }, extra || {}));
    }
    v(id) { return this.nos[id].v; }
    n(id) { return this.nos[id]; }

    // ------------------------------------------------ rotações (do livro)
    rodaEsquerda(A) {
      const n = this.nos, B = n[A].d;
      n[A].d = n[B].e;
      if (n[B].e !== NIL) n[n[B].e].p = A;
      n[B].p = n[A].p;
      if (n[A].p != null) {
        if (A === n[n[A].p].e) n[n[A].p].e = B; else n[n[A].p].d = B;
      } else this.raiz = B;
      n[B].e = A;
      n[A].p = B;
    }
    rodaDireita(B) {
      const n = this.nos, A = n[B].e;
      n[B].e = n[A].d;
      if (n[A].d !== NIL) n[n[A].d].p = B;
      n[A].p = n[B].p;
      if (n[B].p != null) {
        if (B === n[n[B].p].d) n[n[B].p].d = A; else n[n[B].p].e = A;
      } else this.raiz = A;
      n[A].d = B;
      n[B].p = A;
    }

    // ------------------------------------------------------- inserção
    inserir(v) {
      const n = this.nos;
      let corrente = this.raiz, pai = null;
      const cam = {};
      this.quadro(`insere(${v}): desce a partir da raiz, procurando o pai do novo nó.`);
      while (corrente !== NIL) {
        if (v === n[corrente].v) {
          this.quadro(`${v} já está na árvore: nada é inserido.`, Object.assign(cam, { [corrente]: "achado" }));
          return;
        }
        pai = corrente;
        const esq = v < n[corrente].v;
        this.quadro(`${v} ${esq ? "<" : ">"} ${n[corrente].v}: desce pela ${esq ? "esquerda" : "direita"}.`,
          Object.assign({}, cam, { [corrente]: "atual" }));
        cam[corrente] = "caminho";
        corrente = esq ? n[corrente].e : n[corrente].d;
      }
      const x = this.prox++;
      n[x] = { v, e: NIL, d: NIL, p: pai, cor: V };
      if (pai != null) { if (v < n[pai].v) n[pai].e = x; else n[pai].d = x; } else this.raiz = x;
      this.quadro(`Cria o nó ${v}, vermelho, com os dois filhos apontando para NIL` +
        (pai == null ? `; a árvore estava vazia, e ${v} é a raiz.` : `, como filho ${v < n[pai].v ? "esquerdo" : "direito"} de ${n[pai].v}.`) +
        ` Um nó vermelho não muda a quantidade de pretos dos caminhos (propriedade 5).`,
        Object.assign(cam, { [x]: "novo" }), { [x]: "z" });
      this.reestruturaInsere(x);
      this.quadro(`${v} inserido.`, { [x]: "novo" });
    }

    reestruturaInsere(z) {
      const n = this.nos;
      if (z !== this.raiz && n[n[z].p].cor !== V) {
        this.quadro(`O pai de z, ${this.v(n[z].p)}, é preto: nenhuma propriedade foi violada.`, { [z]: "novo" }, { [z]: "z" });
      }
      while (z !== this.raiz && n[n[z].p].cor === V) {
        const pai = n[z].p, avo = n[pai].p;
        const paiEsq = pai === n[avo].e;
        const y = paiEsq ? n[avo].d : n[avo].e;
        const rot = { [z]: "z", [pai]: "pai", [avo]: "avô" };
        if (y !== NIL) rot[y] = "tio";
        this.quadro(`z = ${this.v(z)} e o seu pai, ${this.v(pai)}, são vermelhos: a propriedade 4 foi violada. ` +
          `O pai é filho ${paiEsq ? "esquerdo" : "direito"} do avô, ${this.v(avo)}; o tio é ` +
          (y === NIL ? "NIL, que é preto." : `${this.v(y)}, ${cor(n[y].cor)}.`),
          { [z]: "atual", [pai]: "atual" }, rot, y === NIL ? { nil: { pai: avo, esq: !paiEsq } } : null);
        if (n[y].cor === V) {
          n[pai].cor = P; n[y].cor = P; n[avo].cor = V;
          this.quadro(`Caso 1, tio vermelho: o pai e o tio ficam pretos e o avô, ${this.v(avo)}, fica vermelho. ` +
            `Os caminhos continuam com o mesmo número de pretos.`, { [pai]: "mudou", [y]: "mudou", [avo]: "mudou" }, rot);
          z = avo;
          this.quadro(`O avô passa a ser o novo z: a verificação se repete dois níveis acima.`, { [z]: "atual" }, { [z]: "z" });
        } else {
          let zz = z;
          const interno = paiEsq ? zz === n[pai].d : zz === n[pai].e;
          if (interno) {
            zz = pai;
            if (paiEsq) this.rodaEsquerda(zz); else this.rodaDireita(zz);
            this.quadro(`Caso 2${paiEsq ? "" : " (simétrico)"}: o tio é preto e z é filho ${paiEsq ? "direito" : "esquerdo"}. ` +
              `Uma rotação ${paiEsq ? "à esquerda" : "à direita"} no pai, ${this.v(pai)}, o transforma no caso 3; ` +
              `o antigo pai, ${this.v(zz)}, passa a ser o z.`, { [zz]: "atual", [z]: "atual" }, { [zz]: "z" });
          }
          const p2 = n[zz].p, a2 = n[p2].p;
          n[p2].cor = P; n[a2].cor = V;
          if (paiEsq) this.rodaDireita(a2); else this.rodaEsquerda(a2);
          this.quadro(`Caso 3${paiEsq ? "" : " (simétrico)"}: o pai de z, ${this.v(p2)}, fica preto, o avô, ${this.v(a2)}, ` +
            `fica vermelho, e uma rotação ${paiEsq ? "à direita" : "à esquerda"} no avô deixa ${this.v(p2)} na raiz da ` +
            `subárvore. Como ${this.v(p2)} é preto, a reestruturação termina.`,
            { [p2]: "mudou", [a2]: "mudou", [zz]: "atual" }, { [zz]: "z" });
          z = zz;
        }
      }
      if (n[this.raiz].cor === V) {
        n[this.raiz].cor = P;
        this.quadro(`A raiz, ${this.v(this.raiz)}, é pintada de preto (propriedade 2).`, { [this.raiz]: "mudou" });
      }
    }

    // -------------------------------------------------------- remoção
    remover(v) {
      const n = this.nos;
      let z = this.raiz;
      const cam = {};
      this.quadro(`apaga(${v}): primeiro, a busca do nó.`);
      while (z !== NIL && n[z].v !== v) {
        const esq = v < n[z].v;
        this.quadro(`${v} ${esq ? "<" : ">"} ${n[z].v}: segue pela ${esq ? "esquerda" : "direita"}.`,
          Object.assign({}, cam, { [z]: "atual" }));
        cam[z] = "caminho";
        z = esq ? n[z].e : n[z].d;
      }
      if (z === NIL) { this.quadro(`Chegou a NIL: ${v} não está na árvore.`, cam); return; }
      let y;
      if (n[z].e === NIL || n[z].d === NIL) {
        y = z;
        this.quadro(`${v} encontrado. Ele tem no máximo um filho interno: é ele que sai da árvore (y = z).`,
          { [z]: "remover" }, { [z]: "z = y" });
      } else {
        this.quadro(`${v} encontrado. Ele tem dois filhos internos: sai da árvore o seu sucessor, ` +
          `o menor nó da subárvore direita.`, { [z]: "remover" }, { [z]: "z" });
        y = n[z].d;
        while (n[y].e !== NIL) y = n[y].e;
        this.quadro(`O sucessor de ${v} é y = ${n[y].v}, que não tem filho esquerdo interno.`,
          { [z]: "remover", [y]: "sucessor" }, { [z]: "z", [y]: "y" });
      }
      const x = n[y].e !== NIL ? n[y].e : n[y].d;
      n[x].p = n[y].p;
      if (n[y].p != null) { if (y === n[n[y].p].e) n[n[y].p].e = x; else n[n[y].p].d = x; } else this.raiz = x;
      const corY = n[y].cor, vy = n[y].v, paiY = n[y].p;
      const rx = x === NIL ? {} : { [x]: "x" };
      const nilx = x === NIL && paiY != null ? { nil: { pai: paiY, esq: n[paiY].e === NIL } } : null;
      delete n[y];
      if (y !== z) {
        n[z].v = vy;
        this.quadro(`y = ${vy} sai da árvore, e o seu único filho, x = ${x === NIL ? "NIL" : n[x].v}, ocupa o seu lugar. ` +
          `A chave ${vy} é copiada para o nó de ${v}.`, Object.assign({ [z]: "sucessor" }, x === NIL ? {} : { [x]: "atual" }), rx, nilx);
      } else {
        this.quadro(`${vy} sai da árvore, e o seu filho, x = ${x === NIL ? "NIL" : n[x].v}, ocupa o seu lugar.`,
          x === NIL ? {} : { [x]: "atual" }, rx, nilx);
      }
      if (corY === V) {
        this.quadro(`O nó retirado, ${vy}, era vermelho: nenhuma propriedade foi violada.`);
      } else {
        this.quadro(`O nó retirado, ${vy}, era preto: os caminhos que passavam por ele têm agora um preto a menos. ` +
          `x carrega um "preto extra", que a reestruturação tem de eliminar.`,
          x === NIL ? {} : { [x]: "atual" }, rx, nilx);
        this.reestruturaRemove(x);
      }
      if (this.raiz === NIL) this.quadro(`${v} removido; a árvore ficou vazia.`);
      else this.quadro(`${v} removido.`);
    }

    reestruturaRemove(x) {
      const n = this.nos;
      const marca = (x, w, extra) => {
        const rot = Object.assign({}, extra || {});
        if (x !== NIL) rot[x] = "x";
        if (w != null && w !== NIL) rot[w] = "w";
        return rot;
      };
      const nilDe = (x) => (x === NIL && n[NIL].p != null ? { nil: { pai: n[NIL].p, esq: n[n[NIL].p].e === NIL } } : null);
      while (x !== this.raiz && n[x].cor === P) {
        const xp = n[x].p;
        const esq = x === n[xp].e;
        const L = esq ? "e" : "d", Rr = esq ? "d" : "e";
        const rodaX = esq ? "rodaEsquerda" : "rodaDireita", rodaW = esq ? "rodaDireita" : "rodaEsquerda";
        const sim = esq ? "" : " (simétrico)";
        let w = n[xp][Rr];
        this.quadro(`x = ${x === NIL ? "NIL" : n[x].v} é preto e tem o preto extra; é filho ${esq ? "esquerdo" : "direito"} ` +
          `de ${n[xp].v}, e o seu irmão é w = ${n[w].v}, ${cor(n[w].cor)}.`, x === NIL ? {} : { [x]: "atual" },
          marca(x, w), nilDe(x));
        if (n[w].cor === V) {
          n[w].cor = P; n[xp].cor = V; this[rodaX](xp);
          const w2 = n[xp][Rr];
          this.quadro(`Caso 1${sim}: o irmão é vermelho. Ele fica preto, o pai, ${n[xp].v}, fica vermelho, e uma ` +
            `rotação ${esq ? "à esquerda" : "à direita"} no pai dá a x um irmão preto, w = ${n[w2].v}.`,
            { [w]: "mudou", [xp]: "mudou" }, marca(x, w2), nilDe(x));
          w = w2;
        }
        if (n[n[w][L]].cor === P && n[n[w][Rr]].cor === P) {
          n[w].cor = V;
          const xp2 = n[x].p;
          this.quadro(`Caso 2${sim}: o irmão ${n[w].v} é preto e os dois filhos dele são pretos. O irmão fica ` +
            `vermelho, e o preto extra sobe para o pai, ${n[xp2].v}, que passa a ser o novo x.`,
            { [w]: "mudou", [xp2]: "atual" }, { [xp2]: "x" });
          x = xp2;
        } else {
          if (n[n[w][Rr]].cor === P) {
            const f = n[w][L];
            n[f].cor = P; n[w].cor = V; this[rodaW](w);
            const w2 = n[n[x].p][Rr];
            this.quadro(`Caso 3${sim}: o irmão é preto, o filho ${esq ? "esquerdo" : "direito"} dele, ${n[f].v}, é ` +
              `vermelho e o outro é preto. Troca de cores e rotação ${esq ? "à direita" : "à esquerda"} em ${n[w].v}: ` +
              `o novo irmão, w = ${n[w2].v}, leva ao caso 4.`, { [f]: "mudou", [w]: "mudou" }, marca(x, w2), nilDe(x));
            w = w2;
          }
          const xp3 = n[x].p, fw = n[w][Rr];
          n[w].cor = n[xp3].cor; n[xp3].cor = P; n[fw].cor = P; this[rodaX](xp3);
          this.quadro(`Caso 4${sim}: o irmão ${n[w].v} é preto e o filho ${esq ? "direito" : "esquerdo"} dele, ` +
            `${n[fw].v}, é vermelho. ${n[w].v} fica com a cor do pai, o pai e ${n[fw].v} ficam pretos, e uma rotação ` +
            `${esq ? "à esquerda" : "à direita"} em ${n[xp3].v} elimina o preto extra. Fim (x = raiz).`,
            { [w]: "mudou", [xp3]: "mudou", [fw]: "mudou" }, {});
          x = this.raiz;
        }
      }
      if (x !== NIL && n[x].cor === V) {
        n[x].cor = P;
        this.quadro(`x = ${n[x].v} é vermelho: basta pintá-lo de preto, e o preto extra desaparece.`, { [x]: "mudou" }, { [x]: "x" });
      }
      n[NIL].p = null;
    }

    buscar(v) {
      const n = this.nos;
      let t = this.raiz;
      const cam = {};
      this.quadro(`busca(${v}): é a busca da árvore binária de busca; as cores não importam.`);
      while (t !== NIL) {
        if (n[t].v === v) { this.quadro(`${v} encontrado.`, Object.assign(cam, { [t]: "achado" })); return; }
        const esq = v < n[t].v;
        this.quadro(`${v} ${esq ? "<" : ">"} ${n[t].v}: segue pela ${esq ? "esquerda" : "direita"}.`,
          Object.assign({}, cam, { [t]: "atual" }));
        cam[t] = "caminho";
        t = esq ? n[t].e : n[t].d;
      }
      this.quadro(`Chegou a NIL: ${v} não está na árvore.`, cam);
    }

    limpar() {
      this.nos = { [NIL]: { v: null, e: null, d: null, p: null, cor: P } };
      this.raiz = NIL;
      this.quadro("Árvore vazia (raiz = NIL).");
    }
  }

  const vazia = () => ({ nos: { [NIL]: { v: null, e: null, d: null, p: null, cor: P } }, raiz: NIL, prox: 0 });

  // ---------------------------------------------------------- informações
  function emOrdem(q) {
    const r = [];
    const vai = (t) => { if (t === NIL || t == null) return; vai(q.nos[t].e); r.push(t); vai(q.nos[t].d); };
    vai(q.raiz);
    return r;
  }
  function profundidades(q) {
    const p = {};
    const vai = (t, k) => { if (t === NIL || t == null) return; p[t] = k; vai(q.nos[t].e, k + 1); vai(q.nos[t].d, k + 1); };
    vai(q.raiz, 0);
    return p;
  }
  // propriedades 2, 4 e 5; bh = altura de pretos da raiz (contando NIL, sem a raiz)
  function confere(q) {
    let ok4 = true, ok5 = true, alt = -1;
    const bh = (t, prof) => {
      if (t === NIL) { alt = Math.max(alt, prof - 1); return 1; }
      const n = q.nos[t];
      if (n.cor === V && (q.nos[n.e].cor === V || q.nos[n.d].cor === V)) ok4 = false;
      const a = bh(n.e, prof + 1), b = bh(n.d, prof + 1);
      if (a !== b) ok5 = false;
      return a + (n.cor === P ? 1 : 0);
    };
    if (q.raiz === NIL) return { vazia: true };
    const total = bh(q.raiz, 0);
    const raizPreta = q.nos[q.raiz].cor === P;
    return { bh: total - (raizPreta ? 1 : 0), alt, ok2: raizPreta, ok4, ok5 };
  }

  // -------------------------------------------------------------- desenho
  function desenho(area) {
    const s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("class", "abb-svg rn-svg");
    s.setAttribute("role", "img");
    area.append(s);
    let atual = new Map(), vb = null, raf = 0;

    function layout(q) {
      const ord = emOrdem(q), pr = profundidades(q);
      const pos = new Map();
      let maxP = 0;
      ord.forEach((id, i) => { pos.set(id, { x: MX + i * DX, y: MY + pr[id] * DY }); maxP = Math.max(maxP, pr[id]); });
      return { pos, w: Math.max(MX * 2 + (ord.length - 1) * DX, 300), h: MY * 2 + maxP * DY + 26 };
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
      const arestas = [], nils = [], nos = [], rot = [];
      pos.forEach((a, id) => {
        const n = q.nos[id];
        [["e", -1], ["d", 1]].forEach(([lado, s]) => {
          const f = n[lado];
          if (f !== NIL) {
            const b = pos.get(f);
            if (b) arestas.push(`<line class="abb-aresta" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" style="opacity:${Math.min(a.a, b.a)}"/>`);
          } else {
            const nx = a.x + s * 13, ny = a.y + 30;
            const marcado = q.nil && q.nil.pai === id && q.nil.esq === (lado === "e");
            arestas.push(`<line class="rn-aresta-nil" x1="${a.x}" y1="${a.y}" x2="${nx}" y2="${ny}" style="opacity:${a.a}"/>`);
            nils.push(`<rect class="rn-nil${marcado ? " marcado" : ""}" x="${nx - 4}" y="${ny - 4}" width="8" height="8" style="opacity:${a.a}"/>`);
            if (marcado) rot.push(`<text class="rn-rotulo" x="${nx}" y="${ny + 15}">x = NIL</text>`);
          }
        });
        const c = q.cores[id] || "";
        const forma = n.cor === V ? `<circle cx="${a.x}" cy="${a.y}" r="${R}"/>`
          : `<rect x="${a.x - R + 1}" y="${a.y - R + 1}" width="${2 * R - 2}" height="${2 * R - 2}" rx="3"/>`;
        nos.push(`<g class="rn-no ${n.cor === V ? "vermelho" : "preto"} ${c}" style="opacity:${a.a}">${forma}` +
          `<text x="${a.x}" y="${a.y}">${n.v}</text></g>`);
        if (q.rotulos[id]) rot.push(`<text class="rn-rotulo" x="${a.x - R - 4}" y="${a.y - R}" style="text-anchor:end">${q.rotulos[id]}</text>`);
      });
      if (q.raiz === NIL) nos.push(`<text class="abb-vazia" x="${w / 2}" y="${h / 2}">árvore vazia</text>`);
      return arestas.join("") + nils.join("") + nos.join("") + rot.join("");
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
    const g0 = new Gerador(vazia());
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
      g.q.push(Object.assign({}, f, { msg: "Fim. " + resumo(f), cores: {}, rotulos: {}, nil: null }));
      g.q.forEach((q) => {
        const c = confere(q);
        if (c.vazia) { q.extra = null; return; }
        const n = emOrdem(q).length;
        const viol = [];
        if (!c.ok2) viol.push("raiz vermelha");
        if (!c.ok4) viol.push("vermelho com filho vermelho");
        if (!c.ok5) viol.push("caminhos com números de pretos diferentes");
        q.extra = `${n} ${n === 1 ? "nó" : "nós"} &nbsp;·&nbsp; altura: <b>${c.alt}</b> &nbsp;·&nbsp; ` +
          (c.ok5 ? `altura de pretos da raiz: <b>${c.bh}</b>` : "") +
          (viol.length ? ` &nbsp;·&nbsp; <span class="sbb-alerta">${viol.join("; ")}</span>` : "");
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
        botao(f, "Remover", faz("remover"));
        botao(f, "Buscar", faz("buscar"));
        el("span", "sim-sep", "|", f);
        botao(f, "Limpar", () => executa([["limpar"]], true));
        ent.addEventListener("keydown", (e) => { if (e.key === "Enter") faz("inserir")(); });
      },
    });
    rep.op.desenha = desenho(rep.area);
    executa(ops(div.dataset.roteiro), false);
    return rep;
  }

  window.SimRn = { Gerador, confere, emOrdem, vazia };   // para testes
  montaTodos("sim-rn", cria);
})();
