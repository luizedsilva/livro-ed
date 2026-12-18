// =========================================================================
// lista.js — simulador animado da lista ordenada encadeada (capítulo de listas).
//
// <div class="sim-lista"
//      data-modo="ponteiros|vetor"
//      data-tamanho="8"                     vetor: MAX (posições do vetor)
//      data-valores="Bruno Dirceu"         nomes inseridos sem animação
//      data-preparo="inserir X; retirar X" operações feitas sem animação
//      data-roteiro="inserir Carlos; retirar Bruno"
//      data-controles="roteiro|completo">
//
// ponteiros: segue as funções insere e retira do livro (malloc, free e os
//   ponteiros L, ant, aux e p); os nós aparecem como caixas [info|prox].
// vetor: segue inserelista e retiralista (itens[], com, dispo, ALOCA e
//   DESALOCA); o vetor aparece como uma tabela info/prox.
// Os valores são comparados como em strcmp (ordem dos códigos dos caracteres).
// =========================================================================
(function () {
  "use strict";
  const { Reprodutor, el, svg, botao, move, montaTodos } = window.SimBase;
  const SVGNS = "http://www.w3.org/2000/svg";

  const copia = (o) => JSON.parse(JSON.stringify(o));

  // ------------------------------------------------------------ o modelo
  class Gerador {
    constructor(est, modo, max) {
      this.modo = modo;
      this.max = max;
      this.slots = copia(est.slots);
      this.com = est.com;
      this.dispo = est.dispo;
      this.q = [];
      this.v = {};            // ant, aux, p (índices; -1 = NULL)
      this.solto = [];        // nós desenhados fora da sequência
    }
    get vet() { return this.modo === "vetor"; }
    nulo() { return this.vet ? "-1" : "NULL"; }
    nome(i) { return i === -1 ? this.nulo() : this.vet ? String(i) : `"${this.slots[i].info}"`; }

    quadro(msg, cores, campos) {
      this.q.push({
        slots: copia(this.slots), com: this.com, dispo: this.dispo, vars: Object.assign({}, this.v),
        solto: copia(this.solto), msg, cores: cores || {}, campos: campos || {},
      });
    }

    static inicial(modo, max) {
      if (modo === "vetor") {
        const slots = [];
        for (let i = 0; i < max; i++) slots.push({ info: "", prox: i + 1 < max ? i + 1 : -1, usado: false });
        return { slots, com: -1, dispo: 0 };
      }
      return { slots: [], com: -1, dispo: -1 };
    }

    iniciar() {
      const e = Gerador.inicial(this.modo, this.max);
      if (!this.vet) e.slots = this.slots.map((s) => Object.assign({}, s, { usado: false }));
      Object.assign(this, { slots: e.slots, com: e.com, dispo: e.dispo });
      this.v = {};
      this.solto = [];
      this.quadro(this.vet ? "inicialista: todas as posições vão para a lista de disponíveis " +
        "(a posição i aponta para i + 1); com = -1, a lista está vazia." : "L = inicia(): L = NULL, a lista está vazia.");
    }

    // percorre a lista até o primeiro valor >= v; devolve {ant, aux}
    busca(v, rapido) {
      const vet = this.vet;
      let ant = -1, aux = this.com;
      this.v.ant = ant; this.v.aux = aux;
      if (!rapido) this.quadro(vet ? `ant = -1; aux = com = ${aux}: a busca começa pelo primeiro nó.`
        : "ant = NULL; aux = L: a busca começa pelo primeiro nó.", aux >= 0 ? { [aux]: "atual" } : {});
      while (aux !== -1 && this.slots[aux].info < v) {
        const info = this.slots[aux].info;
        ant = aux;
        aux = this.slots[aux].prox;
        this.v.ant = ant; this.v.aux = aux;
        if (!rapido) this.quadro(`"${info}" vem antes de "${v}" (strcmp < 0): avança, ant = aux e ` +
          (vet ? `aux = itens[aux].prox = ${aux}.` : `aux = aux->prox.`), aux >= 0 ? { [aux]: "atual" } : {});
      }
      if (!rapido) {
        if (aux === -1) this.quadro(`aux = ${this.nulo()}: chegou ao fim da lista; a busca para.`);
        else this.quadro(`"${this.slots[aux].info}" não vem antes de "${v}": a busca para.`, { [aux]: "atual" });
      }
      return { ant, aux };
    }

    aloca(v) {
      if (this.vet) {
        const d = this.dispo;
        this.dispo = this.slots[d].prox;
        this.slots[d].usado = true;
        this.slots[d].info = v;
        return d;
      }
      this.slots.push({ info: "", prox: -1, usado: true });
      return this.slots.length - 1;
    }

    inserir(v, rapido) {
      const vet = this.vet;
      if (vet && this.dispo === -1) {
        if (!rapido) this.quadro(`inserelista("${v}"): dispo = -1, não há posição livre: LISTA CHEIA.`);
        return;
      }
      if (rapido) {
        const { ant } = this.busca(v, true);
        const p = this.aloca(v);
        this.slots[p].info = v;
        this.slots[p].prox = ant === -1 ? this.com : this.slots[ant].prox;
        if (ant === -1) this.com = p; else this.slots[ant].prox = p;
        this.v = {};
        return;
      }
      let p;
      if (vet) {
        this.quadro(`inserelista("${v}"): dispo = ${this.dispo}, há posição livre.`);
      } else {
        p = this.aloca(v);
        this.v = { p };
        this.solto = [{ id: p, ref: "canto" }];
        this.quadro(`insere("${v}"): p = malloc(sizeof (struct no)) reserva um nó novo, ainda sem valor.`,
          { [p]: "novo" });
      }
      const { ant, aux } = this.busca(v);
      if (vet) {
        const d = this.dispo, prox = this.slots[d].prox;
        p = this.aloca(v);
        this.slots[p].info = "";
        this.v.aux = p;
        this.quadro(`aux = ALOCA(L): pega a posição ${d}, a primeira livre; dispo = itens[${d}].prox = ${prox}.`,
          { [p]: "novo" });
        this.slots[p].info = v;
        this.quadro(`strcpy(itens[${p}].info, "${v}").`, { [p]: "novo" }, { [p]: "info" });
      } else {
        this.slots[p].info = v;
        this.solto = [{ id: p, ref: "entre", ant, prox: aux }];
        this.quadro(`strcpy(p->info, "${v}"): o novo nó deve entrar entre ` +
          (ant === -1 ? "L e o primeiro nó" : `"${this.slots[ant].info}" e ` + (aux === -1 ? "o fim" : `"${this.slots[aux].info}"`)) + ".",
          { [p]: "novo" }, { [p]: "info" });
      }
      const cores = { [p]: "novo" };
      if (ant === -1) {
        this.slots[p].prox = this.com;
        this.quadro(vet ? `Inserção no começo (ant = -1): itens[${p}].prox = com = ${this.com}…`
          : `Inserção no começo (ant = NULL): p->prox = L…`, cores, { [p]: "prox" });
        this.com = p;
        this.quadro(vet ? `…e com = ${p}. A ordem dos dois passos importa: trocando-os, perderíamos o resto da lista.`
          : "…e L = p. A ordem dos dois passos importa: trocando-os, perderíamos o resto da lista.", cores, { com: 1 });
      } else {
        this.slots[p].prox = this.slots[ant].prox;
        this.quadro(vet ? `itens[${p}].prox = itens[ant].prox = ${this.slots[p].prox}: o novo nó aponta para o sucessor de ant…`
          : "p->prox = ant->prox: o novo nó aponta para o sucessor de ant…", cores, { [p]: "prox" });
        this.slots[ant].prox = p;
        this.quadro(vet ? `…e itens[ant].prox = ${p}: ant passa a apontar para o novo nó.`
          : "…e ant->prox = p: ant passa a apontar para o novo nó.", Object.assign({ [ant]: "atual" }, cores), { [ant]: "prox" });
      }
      this.solto = [];
      this.v = {};
      this.quadro(`"${v}" inserido.`, { [p]: "novo" });
    }

    retirar(v, rapido) {
      const vet = this.vet;
      if (this.com === -1) {
        if (!rapido) this.quadro(vet ? "retiralista: com = -1, LISTA VAZIA." : "retira: L = NULL, Lista Vazia.");
        return;
      }
      const { ant, aux } = this.busca(v, rapido);
      if (aux === -1 || this.slots[aux].info !== v) {
        if (!rapido) this.quadro(`"${v}" não está onde deveria estar: valor não encontrado.`);
        this.v = {};
        return;
      }
      const prox = this.slots[aux].prox;
      if (rapido) {
        if (ant === -1) this.com = prox; else this.slots[ant].prox = prox;
        this.desaloca(aux);
        this.v = {};
        return;
      }
      this.quadro(`"${v}" encontrado em aux.`, { [aux]: "saindo" });
      if (ant === -1) {
        this.com = prox;
        if (!vet) this.solto = [{ id: aux, ref: "entre", ant: -1, prox }];
        this.quadro(vet ? `Remoção do começo: com = itens[aux].prox = ${prox}.`
          : "Remoção do começo: *L = aux->prox.", { [aux]: "saindo" }, { com: 1 });
      } else {
        this.slots[ant].prox = prox;
        if (!vet) this.solto = [{ id: aux, ref: "entre", ant, prox }];
        this.quadro(vet ? `itens[ant].prox = itens[aux].prox = ${prox}: ant passa a apontar para o sucessor de aux.`
          : "ant->prox = aux->prox: ant passa a apontar para o sucessor de aux.",
          { [aux]: "saindo", [ant]: "atual" }, { [ant]: "prox" });
      }
      if (vet) {
        const d = this.dispo;
        this.desaloca(aux);
        this.v.aux = aux;
        this.quadro(`DESALOCA(aux): itens[${aux}].prox = dispo = ${d}, a posição ${aux} volta para o começo ` +
          `da lista de disponíveis, e dispo = ${aux}.`, { [aux]: "saindo" }, { [aux]: "prox", dispo: 1 });
      } else {
        this.desaloca(aux);
        this.solto = [];
        this.v = { ant };
        this.quadro("free(aux): a memória do nó é devolvida.");
      }
      this.v = {};
      this.quadro(`"${v}" retirado.`);
    }

    desaloca(i) {
      if (this.vet) {
        this.slots[i].prox = this.dispo;
        this.slots[i].info = "";
        this.slots[i].usado = false;
        this.dispo = i;
      } else this.slots[i].usado = false;
    }
  }

  const ordem = (q) => {
    const l = [];
    for (let i = q.com, k = 0; i !== -1 && k < 100; i = q.slots[i].prox, k++) l.push(i);
    return l;
  };
  const livres = (q) => {
    const l = [];
    for (let i = q.dispo, k = 0; i !== -1 && k < 100; i = q.slots[i].prox, k++) l.push(i);
    return l;
  };

  // ------------------------------------------------- desenho: ponteiros
  const NW = 104, NH = 34, GAP = 40, X0 = 92, ROW = 64, BAIXO = 82;

  function desenhoPonteiros(area) {
    const s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("class", "sim-svg");
    s.setAttribute("role", "img");
    area.append(s);
    let atual = new Map(), vb = null, raf = 0;

    function layout(q) {
      const soltos = new Set(q.solto.map((x) => x.id));
      const pos = new Map();
      let n = 0;
      for (let i = q.com, k = 0; i !== -1 && k < 100; i = q.slots[i].prox, k++) {
        if (soltos.has(i)) continue;
        pos.set(i, { x: X0 + n * (NW + GAP), y: ROW });
        n++;
      }
      const fimX = X0 + n * (NW + GAP);
      const xDe = (i) => (i === -1 ? 18 : pos.has(i) ? pos.get(i).x : null);
      q.solto.forEach((so) => {
        let x;
        if (so.ref === "canto") x = 18;
        else {
          const a = so.ant === -1 ? 18 : xDe(so.ant);
          const b = so.prox === -1 ? fimX : xDe(so.prox);
          x = ((a == null ? 18 : a) + (b == null ? fimX : b)) / 2;
        }
        pos.set(so.id, { x, y: ROW + BAIXO });
      });
      const larg = Math.max(fimX + 70, 520);
      return { pos, fimX, larg, alt: ROW + BAIXO + NH + 50 };
    }

    return function desenha(q, animado) {
      const alvo = layout(q);
      const ini = atual;
      const vbIni = vb || { w: alvo.larg, h: alvo.alt };
      const dur = animado ? 420 : 0;
      cancelAnimationFrame(raf);
      const t0 = performance.now();
      const passo = (agora) => {
        let t = dur ? Math.min(1, (agora - t0) / dur) : 1;
        t = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const pos = new Map();
        alvo.pos.forEach((p, id) => {
          const a = ini.get(id) || { x: p.x, y: p.y + (q.solto.some((x) => x.id === id) ? 0 : 0), a: 0 };
          pos.set(id, { x: a.x + (p.x - a.x) * t, y: a.y + (p.y - a.y) * t, a: a.a + (1 - a.a) * t });
        });
        const saindo = [];
        ini.forEach((a, id) => { if (!alvo.pos.has(id) && a.a > 0.02) saindo.push({ id, x: a.x, y: a.y, a: a.a * (1 - t) }); });
        const w = vbIni.w + (alvo.larg - vbIni.w) * t, h = vbIni.h + (alvo.alt - vbIni.h) * t;
        s.setAttribute("viewBox", `0 0 ${w} ${h}`);
        s.style.maxWidth = Math.round(w * 1.05) + "px";
        s.innerHTML = desenhaSvg(q, pos, saindo, alvo.fimX);
        if (t < 1) raf = requestAnimationFrame(passo);
        else { atual = pos; vb = { w: alvo.larg, h: alvo.alt }; }
      };
      if (dur) raf = requestAnimationFrame(passo); else passo(t0);
    };

    function desenhaSvg(q, pos, saindo, fimX) {
      const o = [];
      o.push(`<defs><marker id="sim-ponta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="sim-ponta"/></marker></defs>`);
      const seta = (x1, y1, x2, y2, cls) => {
        o.push(`<line class="sim-ligacao ${cls || ""}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#sim-ponta)"/>`);
      };
      const alvoSeta = (sx, sy, id) => {
        const p = pos.get(id);
        if (!p) return null;
        if (Math.abs(p.y - sy + NH / 2) < 4) return [p.x - 2, p.y + NH / 2];
        return p.y > sy ? [p.x + 18, p.y - 2] : [p.x + 18, p.y + NH + 2];
      };
      // L
      o.push(`<g class="sim-var"><rect x="18" y="${ROW}" width="40" height="${NH}" rx="3"/>` +
        `<text x="38" y="${ROW - 12}" class="sim-rotulo-var">L</text></g>`);
      if (q.com === -1) o.push(`<line class="sim-barra" x1="20" y1="${ROW + NH - 2}" x2="56" y2="${ROW + 2}"/>`);
      else {
        const a = alvoSeta(38, ROW + NH / 2, q.com);
        if (a) seta(50, ROW + NH / 2, a[0], a[1], q.campos.com ? "mudou" : "");
      }
      // ligações
      pos.forEach((p, id) => {
        const sl = q.slots[id];
        if (!sl || !sl.usado || sl.prox === -1) return;
        const sx = p.x + NW - 17, sy = p.y + NH / 2;
        const a = alvoSeta(sx, sy, sl.prox);
        if (a) seta(sx, sy, a[0], a[1], q.campos[id] === "prox" ? "mudou" : "");
      });
      // nós
      const no = (p, id, cls, a) => {
        const sl = q.slots[id] || { info: "", prox: -1 };
        const campo = q.campos[id];
        o.push(`<g class="sim-no ${cls}" style="opacity:${a}">` +
          `<rect class="info${campo === "info" ? " mudou" : ""}" x="${p.x}" y="${p.y}" width="${NW - 34}" height="${NH}"/>` +
          `<rect class="prox${campo === "prox" ? " mudou" : ""}" x="${p.x + NW - 34}" y="${p.y}" width="34" height="${NH}"/>` +
          `<text x="${p.x + (NW - 34) / 2}" y="${p.y + NH / 2}" class="sim-valor">${esc(sl.info || "?")}</text>` +
          (sl.prox === -1 ? `<line class="sim-barra" x1="${p.x + NW - 31}" y1="${p.y + NH - 3}" x2="${p.x + NW - 3}" y2="${p.y + 3}"/>`
            : `<circle cx="${p.x + NW - 17}" cy="${p.y + NH / 2}" r="3" class="sim-ponto"/>`) + `</g>`);
      };
      saindo.forEach((p) => no(p, p.id, "saindo", p.a));
      pos.forEach((p, id) => {
        const sl = q.slots[id];
        if (!sl || !sl.usado) return;
        no(p, id, q.cores[id] || "", p.a);
      });
      // ponteiros auxiliares
      const rotulos = { ant: "ant", aux: "aux" };
      Object.keys(rotulos).forEach((k) => {
        if (q.vars[k] === undefined) return;
        const id = q.vars[k];
        let x = id === -1 ? (k === "ant" ? 38 : fimX + 14) : pos.has(id) ? pos.get(id).x + (NW - 34) / 2 : null;
        if (x == null) return;
        const y = (pos.get(id) || { y: ROW }).y;
        if (id === -1) {   // NULL: só o texto, sem seta
          o.push(`<g class="sim-ptr ${k}"><text x="${x}" y="${y - (k === "ant" ? 32 : 12)}">${k} = NULL</text></g>`);
          return;
        }
        o.push(`<g class="sim-ptr ${k}"><text x="${x}" y="${y - 34}">${k}</text>` +
          `<line x1="${x}" y1="${y - 26}" x2="${x}" y2="${y - 4}" marker-end="url(#sim-ponta)"/></g>`);
      });
      if (q.vars.p !== undefined && pos.has(q.vars.p)) {
        const p = pos.get(q.vars.p), x = p.x + (NW - 34) / 2;
        o.push(`<g class="sim-ptr p"><text x="${x - 30}" y="${p.y + NH + 22}">p</text>` +
          `<line x1="${x - 22}" y1="${p.y + NH + 16}" x2="${x - 4}" y2="${p.y + NH + 3}" marker-end="url(#sim-ponta)"/></g>`);
      }
      return o.join("");
    }
  }

  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");

  // ----------------------------------------------------- desenho: vetor
  function desenhoVetor(area, max) {
    const RH = 30, TX = 150, IW = 120, PW = 54, TY = 46;
    const larg = TX + IW + PW + 130, alt = TY + (max + 1) * RH + 20;
    const s = svg("svg", { class: "sim-svg", viewBox: `0 0 ${larg} ${alt}`, role: "img" }, area);
    s.style.maxWidth = Math.round(larg * 1.15) + "px";
    svg("text", { x: TX + IW / 2, y: TY - 14, class: "sim-rotulo" }, s).textContent = "info";
    svg("text", { x: TX + IW + PW / 2, y: TY - 14, class: "sim-rotulo" }, s).textContent = "prox";
    const linhas = [];
    for (let i = 0; i < max; i++) {
      const y = TY + i * RH;
      const g = svg("g", { class: "sim-linha" }, s);
      const ri = svg("rect", { x: TX, y, width: IW, height: RH, class: "info" }, g);
      const rp = svg("rect", { x: TX + IW, y, width: PW, height: RH, class: "prox" }, g);
      const ti = svg("text", { x: TX + IW / 2, y: y + RH / 2, class: "sim-valor" }, g);
      const tp = svg("text", { x: TX + IW + PW / 2, y: y + RH / 2, class: "sim-valor" }, g);
      svg("text", { x: TX - 10, y: y + RH / 2, class: "sim-indice" }, s).textContent = i;
      linhas.push({ g, ri, rp, ti, tp });
    }
    const yDe = (i) => TY + (i === -1 ? max : i) * RH + RH / 2;
    const setaEsq = (cls) => {
      const g = svg("g", { class: "sim-seta " + cls }, s);
      svg("path", { d: `M ${TX - 22} 0 l -12 -7 v 4 h -24 v 6 h 24 v 4 z` }, g);
      const t = svg("text", { x: TX - 64, y: 0, class: "sim-rotulo-seta", style: "text-anchor:end", "dominant-baseline": "middle" }, g);
      return { g, t };
    };
    const setaDir = (cls) => {
      const g = svg("g", { class: "sim-seta " + cls }, s);
      svg("path", { d: `M ${TX + IW + PW + 6} 0 l 12 -7 v 4 h 24 v 6 h -24 v 4 z` }, g);
      const t = svg("text", { x: TX + IW + PW + 48, y: 0, class: "sim-rotulo-seta", "text-anchor": "start", "dominant-baseline": "middle" }, g);
      return { g, t };
    };
    const sCom = setaEsq("com"), sDispo = setaEsq("dispo"), sAnt = setaDir("ant"), sAux = setaDir("aux");

    return function desenha(q, animado) {
      const naLista = new Set(ordem(q));
      for (let i = 0; i < max; i++) {
        const l = linhas[i], sl = q.slots[i];
        l.ti.textContent = sl.info;
        l.tp.textContent = sl.prox;
        let cls = "sim-linha" + (naLista.has(i) ? " cheia" : "");
        if (q.cores[i]) cls += " " + q.cores[i];
        l.g.setAttribute("class", cls);
        l.ri.setAttribute("class", "info" + (q.campos[i] === "info" ? " mudou" : ""));
        l.rp.setAttribute("class", "prox" + (q.campos[i] === "prox" ? " mudou" : ""));
      }
      // com e dispo à esquerda; quando são iguais (-1), afasta um pouco
      const dy = q.com === q.dispo ? 9 : 0;
      sCom.t.textContent = `com = ${q.com}`;
      sDispo.t.textContent = `dispo = ${q.dispo}`;
      sCom.g.setAttribute("class", "sim-seta com" + (q.campos.com ? " mudou" : ""));
      sDispo.g.setAttribute("class", "sim-seta dispo" + (q.campos.dispo ? " mudou" : ""));
      move(sCom.g, 0, yDe(q.com) - dy, animado);
      move(sDispo.g, 0, yDe(q.dispo) + dy, animado);
      [["ant", sAnt], ["aux", sAux]].forEach(([k, sv]) => {
        const v = q.vars[k];
        sv.g.style.display = v === undefined ? "none" : "";
        if (v === undefined) return;
        sv.t.textContent = `${k} = ${v}`;
        const d = q.vars.ant === q.vars.aux ? (k === "ant" ? -9 : 9) : 0;
        move(sv.g, 0, yDe(v) + d, animado);
      });
    };
  }

  // ------------------------------------------------------------- montagem
  function cria(div) {
    const modo = div.dataset.modo === "vetor" ? "vetor" : "ponteiros";
    const max = Math.max(3, Math.min(12, Number(div.dataset.tamanho) || 8));
    const ops = (texto) => {
      const r = [];
      (texto || "").split(";").forEach((parte) => {
        const t = parte.trim().split(/\s+/).filter(Boolean);
        if (!t.length) return;
        const nome = t[0].toLowerCase();
        if (t.length === 1) r.push([nome]);
        else t.slice(1).forEach((x) => r.push([nome, x]));
      });
      return r;
    };
    const aplica = (g, lista, rapido) => {
      for (const [nome, x] of lista) {
        if (nome === "inserir") g.inserir(x, rapido);
        else if (nome === "retirar") g.retirar(x, rapido);
        else if (nome === "iniciar") g.iniciar();
      }
    };
    // estado inicial (preparo sem animação)
    const g0 = new Gerador(Gerador.inicial(modo, max), modo, max);
    if (div.dataset.valores) aplica(g0, ops("inserir " + div.dataset.valores), true);
    aplica(g0, ops(div.dataset.preparo), true);
    const estado = { slots: g0.slots, com: g0.com, dispo: g0.dispo };

    const resumo = (q) => {
      const l = ordem(q).map((i) => q.slots[i].info);
      return l.length ? `Lista: ${l.join(", ")}.` : "Lista vazia.";
    };
    let rep;
    const executa = (lista, tocar) => {
      const g = new Gerador(rep.quadros.length ? rep.ultimo : estado, modo, max);
      g.quadro(resumo(g));
      aplica(g, lista, false);
      const f = g.q[g.q.length - 1];
      g.q.push(Object.assign({}, f, { msg: "Fim. " + resumo(f), cores: {}, campos: {}, vars: {}, solto: [] }));
      g.q.forEach((q) => {
        const l = ordem(q).map((i) => esc(q.slots[i].info));
        q.extra = (modo === "vetor" ? `lista: <b>${l.join(" → ") || "vazia"}</b> &nbsp;·&nbsp; disponíveis: <b>${livres(q).join(" → ") || "nenhuma"}</b>`
          : `mostraLista(L): <b>[${l.join(", ")}]</b>`);
      });
      rep.define(g.q, tocar);
    };

    rep = new Reprodutor(div, {
      desenha: null,
      formulario(f) {
        const ent = el("input", "sim-valor-ent", null, f);
        ent.type = "text";
        ent.placeholder = "nomes, ex.: Ana Caio";
        ent.setAttribute("aria-label", "Nomes");
        const nomes = () => ent.value.split(/[\s,;]+/).filter(Boolean).map((x) => x.slice(0, 9));
        const ins = () => { const v = nomes(); if (v.length) executa(v.map((x) => ["inserir", x]), true); };
        botao(f, "Inserir", ins, "sim-principal");
        botao(f, "Retirar", () => { const v = nomes(); if (v.length) executa(v.map((x) => ["retirar", x]), true); });
        el("span", "sim-sep", "|", f);
        botao(f, "Iniciar", () => executa([["iniciar"]], true), "", modo === "vetor" ? "inicialista" : "L = inicia()");
        ent.addEventListener("keydown", (e) => { if (e.key === "Enter") ins(); });
      },
    });
    rep.op.desenha = modo === "vetor" ? desenhoVetor(rep.area, max) : desenhoPonteiros(rep.area);
    executa(ops(div.dataset.roteiro), false);
    return rep;
  }

  montaTodos("sim-lista", cria);
})();
