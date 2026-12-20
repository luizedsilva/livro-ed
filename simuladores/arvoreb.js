// =========================================================================
// arvoreb.js — simulador animado da árvore B (capítulo de árvores B).
//
// <div class="sim-arvoreb"
//      data-ordem="2"                       ordem m (páginas com m a 2m chaves)
//      data-valores="3 7 10 16 20 9 25 29"  chaves inseridas sem animação
//      data-roteiro="inserir 14; remover 7; buscar 9"
//      data-controles="roteiro|completo">
//
// Segue o código do livro: busca; insere (com poe e a divisão da página
// cheia, cuja chave do meio sobe); retira (com a troca pelo antecessor e
// corrige, que empresta uma chave da irmã da esquerda ou, se ela não puder
// ceder, da direita, ou junta a página com uma irmã). Cada chave é desenhada
// como uma caixa que se move entre as páginas.
// =========================================================================
(function () {
  "use strict";
  const { Reprodutor, el, botao, numeros, montaTodos } = window.SimBase;
  const SVGNS = "http://www.w3.org/2000/svg";
  const CW = 26, CH = 26, GX = 16, DY = 76, MX = 14, TOP = 40;
  const copia = (o) => JSON.parse(JSON.stringify(o));
  const lista = (a) => "[" + a.join(" ") + "]";

  class Gerador {
    constructor(est) {
      this.m = est.m; this.mm = 2 * est.m;
      this.pag = {};
      for (const id in est.pag) {
        const a = est.pag[id];
        this.pag[id] = { n: a.n, r: a.r.concat(Array(this.mm - a.n).fill(null)).slice(0, this.mm),
          p: a.p.concat(Array(this.mm + 1 - a.p.length).fill(null)).slice(0, this.mm + 1) };
      }
      this.raiz = est.raiz; this.prox = est.prox;
      this.q = []; this.rapido = false;
    }
    nova() {
      const id = this.prox++;
      this.pag[id] = { n: 0, r: Array(this.mm).fill(null), p: Array(this.mm + 1).fill(null) };
      return id;
    }
    ch(id) { const a = this.pag[id]; return a.r.slice(0, a.n); }

    // instantâneo só com as páginas alcançáveis (e as soltas, de uma divisão)
    foto(extra) {
      const cheia = extra && extra.cheia;
      const out = {}, vai = (id) => {
        if (id == null || out[id]) return;
        if (cheia && cheia.id === id) { out[id] = copia(cheia.pag); out[id].p.forEach(vai); return; }
        const a = this.pag[id];
        out[id] = { n: a.n, r: a.r.slice(0, a.n), p: a.p.slice(0, a.n + 1) };
        out[id].p.forEach(vai);
      };
      vai(this.raiz);
      if (extra && extra.solta != null) vai(extra.solta.id);
      return out;
    }
    quadro(msg, cp, ck, extra) {
      if (this.rapido) return;
      const q = { m: this.m, pag: this.foto(extra), raiz: this.raiz, prox: this.prox, msg,
        cp: cp || {}, ck: ck || {}, flut: null, solta: null };
      if (extra) {
        q.flut = extra.flut || null;
        q.solta = extra.solta || null;
      }
      this.q.push(q);
    }

    // posição do ponteiro pelo qual a busca desce, como no código
    desce(reg, ap) {
      const a = this.pag[ap];
      let i = 0;
      while (i < a.n - 1 && reg > a.r[i]) i++;
      if (reg === a.r[i]) return { i, achou: true };
      const k = reg > a.r[i] ? i + 1 : i;
      const onde = k === 0 ? `${reg} < ${a.r[0]}` : k === a.n ? `${reg} > ${a.r[a.n - 1]}`
        : `${reg} está entre ${a.r[k - 1]} e ${a.r[k]}`;
      return { i, k, onde };
    }

    // ------------------------------------------------------------ pesquisa
    pesquisa(reg) {
      if (this.raiz == null) { this.quadro(`busca(${reg}): a árvore está vazia.`); return; }
      let ap = this.raiz;
      const cam = {};
      while (ap != null) {
        const d = this.desce(reg, ap);
        if (d.achou) {
          this.quadro(`Na página ${lista(this.ch(ap))}, ${reg} é encontrado.`, Object.assign({}, cam, { [ap]: "atual" }), { [reg]: "achado" });
          return;
        }
        const f = this.pag[ap].p[d.k];
        this.quadro(`Na página ${lista(this.ch(ap))}: ${d.onde}; desce pelo ponteiro p[${d.k}]` +
          (f == null ? `, que é nulo: ${reg} não está na árvore.` : "."), Object.assign({}, cam, { [ap]: f == null ? "deficiente" : "atual" }));
        cam[ap] = "caminho";
        ap = f;
      }
    }

    // ------------------------------------------------------------- inserção
    insereNaPagina(ap, reg, apDir) {
      const a = this.pag[ap];
      let k = a.n - 1;
      while (k >= 0 && reg < a.r[k]) { a.r[k + 1] = a.r[k]; a.p[k + 2] = a.p[k + 1]; k--; }
      a.r[k + 1] = reg; a.p[k + 2] = apDir; a.n++;
    }

    insereRec(reg, ap, ret, cam) {
      let apRetorno = null;
      if (ap == null) { ret.cresceu = true; ret.reg = reg; return null; }
      const a = this.pag[ap];
      const d = this.desce(reg, ap);
      if (d.achou) {
        this.quadro(`Na página ${lista(this.ch(ap))}, ${reg} já existe: nada é inserido.`,
          Object.assign({}, cam, { [ap]: "atual" }), { [reg]: "achado" });
        ret.cresceu = false;
        return ap;
      }
      const i = d.k;
      const folha = a.p[i] == null;
      this.quadro(`Na página ${lista(this.ch(ap))}: ${d.onde}; ` + (folha
        ? `o ponteiro p[${i}] é nulo, e ${reg} deve entrar nesta folha: ele "sobe" da recursão para ser inserido nela.`
        : `desce pelo ponteiro p[${i}].`), Object.assign({}, cam, { [ap]: "atual" }), {},
      folha ? { flut: { v: reg, perto: ap } } : null);
      cam[ap] = "caminho";
      apRetorno = this.insereRec(reg, a.p[i], ret, cam);
      delete cam[ap];
      if (!ret.cresceu) return ap;
      const sobe = ret.reg;
      if (a.n < this.mm) {
        this.insereNaPagina(ap, sobe, apRetorno);
        ret.cresceu = false;
        this.quadro(`A página tem espaço (${a.n - 1} < 2m = ${this.mm}): poe coloca ${sobe} na posição que ` +
          `mantém a ordem${apRetorno != null ? ", com a nova página à sua direita" : ""}, e a propagação para.`,
        Object.assign({}, cam, { [ap]: "mudou" }), { [sobe]: "novo" });
        return ap;
      }
      // página cheia: mostra como ficaria com 2m + 1 chaves
      const ks = this.ch(ap), ps = a.p.slice(0, a.n + 1);
      const pos = ks.filter((x) => x < sobe).length;
      ks.splice(pos, 0, sobe); ps.splice(pos + 1, 0, apRetorno);
      this.quadro(`A página ${lista(this.ch(ap))} está cheia (2m = ${this.mm} chaves): com ${sobe}, ficaria com ` +
        `${this.mm + 1}. Ela tem que ser dividida.`, Object.assign({}, cam, { [ap]: "cheia" }), { [sobe]: "novo" },
      { cheia: { id: ap, pag: { n: ks.length, r: ks, p: ps } } });
      // divisão, como no código
      const apTemp = this.nova(), t = this.pag[apTemp];
      t.p[0] = null;
      if (i <= this.m) {
        this.insereNaPagina(apTemp, a.r[this.mm - 1], a.p[this.mm]);
        a.n--;
        this.insereNaPagina(ap, sobe, apRetorno);
      } else this.insereNaPagina(apTemp, sobe, apRetorno);
      for (let j = this.m + 1; j < this.mm; j++) { this.insereNaPagina(apTemp, a.r[j], a.p[j + 1]); a.p[j + 1] = null; }
      a.n = this.m;
      t.p[0] = a.p[this.m + 1];
      ret.reg = a.r[this.m];
      for (let j = this.m + 1; j <= this.mm; j++) a.p[j] = null;
      this.quadro(`Divisão: a página fica com as m = ${this.m} primeiras chaves, ${lista(this.ch(ap))}, a nova página ` +
        `fica com as últimas, ${lista(this.ch(apTemp))}, e a chave do meio, ${ret.reg}, sobe para o nível de cima.`,
      Object.assign({}, cam, { [ap]: "mudou", [apTemp]: "novo" }), { [ret.reg]: "sobe" },
      { solta: { id: apTemp, apos: ap }, flut: { v: ret.reg, entre: [ap, apTemp] } });
      return apTemp;
    }

    insere(reg) {
      if (this.raiz == null) {
        const r = this.nova();
        this.raiz = r;
        this.pag[r].r[0] = reg; this.pag[r].n = 1;
        this.quadro(`insere(${reg}): a árvore estava vazia; uma página raiz é criada com ${reg}.`, { [r]: "mudou" }, { [reg]: "novo" });
        return;
      }
      this.quadro(`insere(${reg}): desce pela árvore até um ponteiro nulo, no ponto em que ${reg} deveria estar.`);
      const ret = { cresceu: false, reg: null };
      const apRetorno = this.insereRec(reg, this.raiz, ret, {});
      if (ret.cresceu) {
        const r = this.nova(), t = this.pag[r];
        t.r[0] = ret.reg; t.p[0] = this.raiz; t.p[1] = apRetorno; t.n = 1;
        this.raiz = r;
        this.quadro(`A divisão chegou à raiz: uma nova raiz é criada com ${ret.reg}, tendo a raiz antiga à esquerda ` +
          `e a nova página à direita. A árvore cresce um nível, pela raiz.`, { [r]: "novo" }, { [ret.reg]: "novo" });
      }
    }

    // -------------------------------------------------------------- remoção
    corrige(apPag, apPai, i) {
      const m = this.m, P = this.pag, pai = P[apPai], f = P[apPag];
      const e = i > 0 ? pai.p[i - 1] : null, d = i < pai.n ? pai.p[i + 1] : null;
      this.quadro(`A página ${lista(this.ch(apPag))} ficou com ${f.n} ${f.n === 1 ? "chave" : "chaves"}, menos que ` +
        `m = ${m}: corrige olha as irmãs` + (e != null ? `; a da esquerda, ${lista(this.ch(e))}, tem ${P[e].n}` : "") +
        (d != null ? `; a da direita, ${lista(this.ch(d))}, tem ${P[d].n}` : "") + ".",
      Object.assign({ [apPag]: "deficiente", [apPai]: "caminho" }, e != null ? { [e]: "vizinha" } : {}, d != null ? { [d]: "vizinha" } : {}));
      if (e != null && P[e].n > m) {             // empresta da esquerda
        const E = P[e], desce = pai.r[i - 1], sobe = E.r[E.n - 1];
        f.p[f.n + 1] = f.p[f.n];
        for (let j = f.n; j > 0; j--) { f.r[j] = f.r[j - 1]; f.p[j] = f.p[j - 1]; }
        f.r[0] = desce; f.p[0] = E.p[E.n]; E.p[E.n] = null;
        pai.r[i - 1] = sobe; E.n--; f.n++;
        this.quadro(`Empréstimo da esquerda: a irmã tem mais que m chaves. ${desce}, que separa as duas na página pai, ` +
          `desce para a página deficiente, e ${sobe}, a maior chave da irmã, sobe para o seu lugar.`,
        { [apPag]: "mudou", [e]: "mudou", [apPai]: "mudou" }, { [desce]: "novo", [sobe]: "sobe" });
        return pai.n < m;
      }
      if (d != null && P[d].n > m) {             // empresta da direita
        const D = P[d], desce = pai.r[i], sobe = D.r[0];
        f.r[f.n] = desce; f.p[f.n + 1] = D.p[0]; f.n++;
        pai.r[i] = sobe;
        for (let j = 0; j < D.n - 1; j++) { D.r[j] = D.r[j + 1]; D.p[j] = D.p[j + 1]; }
        D.p[D.n - 1] = D.p[D.n]; D.p[D.n] = null; D.n--;
        this.quadro(`Empréstimo da direita: a irmã da esquerda não pode ceder, mas a da direita tem mais que m chaves. ` +
          `${desce}, que separa as duas na página pai, desce para a página deficiente, e ${sobe}, a menor chave da irmã, ` +
          `sobe para o seu lugar.`, { [apPag]: "mudou", [d]: "mudou", [apPai]: "mudou" }, { [desce]: "novo", [sobe]: "sobe" });
        return pai.n < m;
      }
      const k = e != null ? i - 1 : i;             // junta p[k], r[k] e p[k+1]
      const esq = pai.p[k], dir = pai.p[k + 1], L = P[esq], Dd = P[dir], sep = pai.r[k];
      L.r[L.n] = sep;
      for (let j = 0; j < Dd.n; j++) { L.r[L.n + 1 + j] = Dd.r[j]; L.p[L.n + 1 + j] = Dd.p[j]; }
      L.p[L.n + 1 + Dd.n] = Dd.p[Dd.n];
      L.n += 1 + Dd.n;
      delete P[dir];
      for (let j = k; j < pai.n - 1; j++) { pai.r[j] = pai.r[j + 1]; pai.p[j + 1] = pai.p[j + 2]; }
      pai.p[pai.n] = null; pai.n--;
      const diminuiu = pai.n < m;
      this.quadro(`Junção: nenhuma irmã pode ceder, pois ${e != null && d != null ? "as duas têm" : "ela tem"} só m chaves. A página deficiente, a irmã da ` +
        `${e != null ? "esquerda" : "direita"} e ${sep}, que as separava, formam a página ${lista(this.ch(esq))}. A página pai ` +
        `perde ${sep} e um ponteiro e fica com ${pai.n} ${pai.n === 1 ? "chave" : "chaves"}` +
        (diminuiu ? (apPai === this.raiz ? "." : ", menos que m: ela também precisa ser corrigida.") : "."),
      { [esq]: "mudou", [apPai]: diminuiu ? "deficiente" : "mudou" }, { [sep]: "novo" });
      return diminuiu;
    }

    antecessor(ap, ind, apPai) {
      const pp = this.pag[apPai];
      if (pp.p[pp.n] != null) {
        const f = pp.p[pp.n];
        this.quadro(`O antecessor está na folha mais à direita: desce pelo último ponteiro de ${lista(this.ch(apPai))}.`,
          { [apPai]: "caminho", [f]: "atual" }, { [this.pag[ap].r[ind]]: "remover" });
        let diminuiu = this.antecessor(ap, ind, f);
        if (diminuiu) diminuiu = this.corrige(pp.p[pp.n], apPai, pp.n);
        return diminuiu;
      }
      const x = this.pag[ap].r[ind];
      const y = pp.r[pp.n - 1];
      this.pag[ap].r[ind] = pp.r[--pp.n];
      pp.p[pp.n + 1] = null;
      this.quadro(`O antecessor de ${x} é ${y}, a última chave da folha: ela ocupa o lugar de ${x} e sai da folha, ` +
        `que fica com ${pp.n} ${pp.n === 1 ? "chave" : "chaves"}.`, { [ap]: "mudou", [apPai]: pp.n < this.m ? "deficiente" : "mudou" }, { [y]: "sobe" });
      return pp.n < this.m;
    }

    retiraRec(reg, ap, res, cam) {
      if (ap == null) { res.diminuiu = false; return null; }
      const a = this.pag[ap];
      let ind = 0;
      while (ind < a.n - 1 && reg > a.r[ind]) ind++;
      if (reg === a.r[ind]) {
        if (a.p[ind] == null) {
          this.quadro(`${reg} está na folha ${lista(this.ch(ap))}: é retirado, e as chaves seguintes são deslocadas para a esquerda.`,
            Object.assign({}, cam, { [ap]: "atual" }), { [reg]: "remover" });
          a.n--;
          res.diminuiu = a.n < this.m;
          for (let j = ind; j < a.n; j++) { a.r[j] = a.r[j + 1]; a.p[j] = a.p[j + 1]; }
          a.p[a.n] = a.p[a.n + 1]; a.p[a.n + 1] = null;
          if (a.n > 0 && (!res.diminuiu || ap === this.raiz))
            this.quadro(`A folha fica com ${a.n} ${a.n === 1 ? "chave" : "chaves"}` +
              (ap === this.raiz ? " (a raiz pode ter de 1 a 2m chaves)." : `, pelo menos m = ${this.m}: nada mais a fazer.`),
            Object.assign({}, cam, { [ap]: "mudou" }));
        } else {
          this.quadro(`${reg} está na página ${lista(this.ch(ap))}, que não é folha: ele será trocado pelo seu antecessor, ` +
            `a maior chave da subárvore à sua esquerda.`, Object.assign({}, cam, { [ap]: "atual", [a.p[ind]]: "caminho" }), { [reg]: "remover" });
          res.diminuiu = this.antecessor(ap, ind, a.p[ind]);
          if (res.diminuiu) res.diminuiu = this.corrige(a.p[ind], ap, ind);
        }
        return ap;
      }
      if (reg > a.r[ind]) ind++;
      const f = a.p[ind];
      const d = this.desce(reg, ap);
      this.quadro(`Na página ${lista(this.ch(ap))}: ${d.onde}; desce pelo ponteiro p[${ind}]` +
        (f == null ? `, que é nulo: ${reg} não está na árvore.` : "."), Object.assign({}, cam, { [ap]: f == null ? "deficiente" : "atual" }));
      cam[ap] = "caminho";
      a.p[ind] = this.retiraRec(reg, f, res, cam);
      delete cam[ap];
      if (res.diminuiu) res.diminuiu = this.corrige(a.p[ind], ap, ind);
      return ap;
    }

    retira(reg) {
      if (this.raiz == null) { this.quadro(`retira(${reg}): a árvore está vazia.`); return; }
      this.quadro(`retira(${reg}): procura ${reg} a partir da raiz.`);
      const res = { diminuiu: false };
      this.raiz = this.retiraRec(reg, this.raiz, res, {});
      if (res.diminuiu && this.pag[this.raiz].n === 0) {
        const velha = this.raiz;
        this.raiz = this.pag[velha].p[0];
        delete this.pag[velha];
        this.quadro(this.raiz == null ? "A raiz ficou vazia, e a árvore também."
          : "A raiz ficou sem nenhuma chave: a sua única filha passa a ser a nova raiz, e a árvore diminui um nível.",
        this.raiz == null ? {} : { [this.raiz]: "mudou" });
      }
    }

    limpar(m) {
      if (m) { this.m = m; this.mm = 2 * m; }
      this.pag = {}; this.raiz = null;
      this.quadro(`Árvore vazia, de ordem m = ${this.m}: cada página tem de ${this.m} a ${this.mm} chaves (a raiz, de 1 a ${this.mm}).`);
    }
  }

  // ---------------------------------------------------------- informações
  function conta(q) {
    let ch = 0, pg = 0, niv = 0;
    const vai = (id, d) => {
      if (id == null) return;
      const a = q.pag[id];
      pg++; ch += a.n; niv = Math.max(niv, d + 1);
      a.p.forEach((f) => vai(f, d + 1));
    };
    vai(q.raiz, 0);
    if (q.solta) return null;
    return `ordem m = ${q.m} &nbsp;·&nbsp; ${ch} ${ch === 1 ? "chave" : "chaves"} &nbsp;·&nbsp; ${pg} ` +
      `${pg === 1 ? "página" : "páginas"} &nbsp;·&nbsp; <b>${niv}</b> ${niv === 1 ? "nível" : "níveis"}`;
  }

  // -------------------------------------------------------------- desenho
  function desenho(area) {
    const s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("class", "abb-svg btr-svg");
    s.setAttribute("role", "img");
    area.append(s);
    let atual = new Map(), vb = null, raf = 0;

    function layout(q) {
      const pos = new Map(), arestas = [], cel = {};
      let cur = MX, maxP = 0;
      const larg = (id) => Math.max(2 * q.m, q.pag[id].n) * CW;
      const vai = (id, d) => {
        const a = q.pag[id], w = larg(id);
        maxP = Math.max(maxP, d);
        const filhos = [];
        a.p.forEach((f, k) => { if (f != null) filhos.push([f, k]); });
        let cx;
        if (!filhos.length) { cx = cur + w / 2; cur += w + GX; }
        else {
          const xs = [];
          filhos.forEach(([f, k]) => {
            xs.push(vai(f, d + 1));
            arestas.push([id, k, f]);
            if (q.solta && q.solta.apos === f) xs.push(vai(q.solta.id, d + 1));
          });
          cx = (xs[0] + xs[xs.length - 1]) / 2;
          if (cx - w / 2 < MX) cx = MX + w / 2;
        }
        const y = TOP + d * DY;
        pos.set("p" + id, { x: cx - w / 2, y, w });
        cel[id] = Math.max(2 * q.m, a.n);
        a.r.forEach((v, i) => pos.set("k" + v, { x: cx - w / 2 + i * CW + CW / 2, y: y + CH / 2 }));
        return cx;
      };
      if (q.raiz != null) {
        vai(q.raiz, 0);
        if (q.solta && q.solta.apos === q.raiz) vai(q.solta.id, 0);
      }
      if (q.flut) {
        let x, y;
        if (q.flut.perto != null) { const p = pos.get("p" + q.flut.perto); x = p.x + p.w / 2; y = p.y - 24; }
        else { const a = pos.get("p" + q.flut.entre[0]), b = pos.get("p" + q.flut.entre[1]); x = (a.x + a.w + b.x) / 2; y = a.y - DY / 2 + CH / 2; }
        pos.set("k" + q.flut.v, { x, y });
      }
      return { pos, arestas, cel, w: Math.max(cur - GX + MX, 300), h: TOP + maxP * DY + CH + 30 };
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
          const a = ini.get(id) || Object.assign({}, p, { y: p.y - 16, a: 0 });
          const o = { x: a.x + (p.x - a.x) * t, y: a.y + (p.y - a.y) * t, a: (a.a ?? 1) + (1 - (a.a ?? 1)) * t };
          if (p.w != null) o.w = (a.w ?? p.w) + (p.w - (a.w ?? p.w)) * t;
          pos.set(id, o);
        });
        const w = vbIni.w + (alvo.w - vbIni.w) * t, h = vbIni.h + (alvo.h - vbIni.h) * t;
        s.setAttribute("viewBox", `0 0 ${w} ${h}`);
        s.style.maxWidth = Math.round(w * 1.2) + "px";
        s.innerHTML = svgDe(q, pos, alvo, w, h);
        if (t < 1) raf = requestAnimationFrame(passo);
        else { atual = pos; vb = { w: alvo.w, h: alvo.h }; }
      };
      if (dur) raf = requestAnimationFrame(passo); else passo(t0);
    };

    function svgDe(q, pos, alvo, w, h) {
      const o = [];
      alvo.arestas.forEach(([pai, k, f]) => {
        const a = pos.get("p" + pai), b = pos.get("p" + f);
        if (!a || !b) return;
        const passo = a.w / alvo.cel[pai];
        o.push(`<line class="abb-aresta" x1="${a.x + k * passo}" y1="${a.y + CH}" x2="${b.x + b.w / 2}" y2="${b.y - 1}" ` +
          `style="opacity:${Math.min(a.a, b.a)}"/>`);
      });
      Object.keys(alvo.cel).forEach((id) => {
        const p = pos.get("p" + id), c = q.cp[id] || "", nc = alvo.cel[id], cw = p.w / nc;
        const sol = q.solta && String(q.solta.id) === id ? " solta" : "";
        o.push(`<g class="btr-pag ${c}${sol}" style="opacity:${p.a}">` +
          `<rect class="btr-fundo" x="${p.x}" y="${p.y}" width="${p.w}" height="${CH}"/>`);
        for (let i = 1; i < nc; i++) o.push(`<line x1="${p.x + i * cw}" y1="${p.y}" x2="${p.x + i * cw}" y2="${p.y + CH}"/>`);
        o.push("</g>");
        if (String(q.raiz) === id) o.push(`<text class="btr-raiz" x="${p.x + p.w + 6}" y="${p.y + CH / 2}" style="opacity:${p.a}">raiz</text>`);
      });
      pos.forEach((p, id) => {
        if (id[0] !== "k") return;
        const v = id.slice(1), c = q.ck[v] || "";
        o.push(`<g class="btr-chave ${c}" style="opacity:${p.a}"><rect x="${p.x - CW / 2 + 2}" y="${p.y - CH / 2 + 2}" ` +
          `width="${CW - 4}" height="${CH - 4}" rx="3"/><text x="${p.x}" y="${p.y}">${v}</text></g>`);
      });
      if (q.raiz == null) o.push(`<text class="abb-vazia" x="${w / 2}" y="${h / 2}">árvore vazia</text>`);
      return o.join("");
    }
  }

  // ------------------------------------------------------------- montagem
  function cria(div) {
    const m0 = Math.max(1, Number(div.dataset.ordem) || 2);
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
        if (nome === "inserir") g.insere(x);
        else if (nome === "remover") g.retira(x);
        else if (nome === "buscar") g.pesquisa(x);
        else if (nome === "limpar") g.limpar();
        else if (nome === "ordem") g.limpar(x);
      }
    };
    const g0 = new Gerador({ m: m0, pag: {}, raiz: null, prox: 0 });
    g0.rapido = true;
    numeros(div.dataset.valores || "").forEach((x) => g0.insere(x));
    const estado = { m: m0, pag: g0.foto(), raiz: g0.raiz, prox: g0.prox };

    let rep;
    const executa = (lista, tocar) => {
      const g = new Gerador(rep.quadros.length ? rep.ultimo : estado);
      g.quadro(`Árvore B de ordem m = ${g.m}: cada página tem de ${g.m} a ${g.mm} chaves (a raiz, de 1 a ${g.mm}).`);
      aplica(g, lista);
      const f = g.q[g.q.length - 1];
      g.q.push(Object.assign({}, f, { msg: "Fim.", cp: {}, ck: {}, flut: null, solta: null }));
      g.q.forEach((q) => { q.extra = conta(q); });
      rep.define(g.q, tocar);
    };

    rep = new Reprodutor(div, {
      desenha: null,
      formulario(f) {
        const ent = el("input", "sim-valor-ent", null, f);
        ent.type = "text";
        ent.placeholder = "chaves, ex.: 10 20 15";
        ent.setAttribute("aria-label", "Chaves");
        const faz = (op) => () => { const v = numeros(ent.value); if (v.length) executa(v.map((x) => [op, x]), true); };
        botao(f, "Inserir", faz("inserir"), "sim-principal");
        botao(f, "Buscar", faz("buscar"));
        botao(f, "Remover", faz("remover"));
        el("span", "sim-sep", "|", f);
        const rot = el("label", "sim-rot", "ordem m ", f);
        const sel = el("select", "sim-sel", null, rot);
        [1, 2, 3].forEach((k) => { const o = el("option", null, String(k), sel); o.value = k; if (k === m0) o.selected = true; });
        sel.addEventListener("change", () => executa([["ordem", Number(sel.value)]], true));
        botao(f, "Limpar", () => executa([["limpar"]], true));
        ent.addEventListener("keydown", (e) => { if (e.key === "Enter") faz("inserir")(); });
      },
    });
    rep.op.desenha = desenho(rep.area);
    executa(ops(div.dataset.roteiro), false);
    return rep;
  }

  window.SimArvoreB = { Gerador };   // para testes
  montaTodos("sim-arvoreb", cria);
})();
