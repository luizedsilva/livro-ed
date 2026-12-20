// =========================================================================
// hash.js — simulador animado das tabelas de espalhamento (capítulo de
// espalhamento).
//
// <div class="sim-hash"
//      data-modo="externo|aberto"
//      data-tamanho="8"                     N, o número de encaixes
//      data-funcao="hashcode|soma|pesos"    aberto: a função que transforma a
//                                           chave num número
//      data-valores="15 5 6"                chaves inseridas sem animação
//      data-roteiro="inserir 14; buscar 6; remover 5"
//      data-controles="roteiro|completo">
//
// Modos:
//   externo  encadeamento externo, como o programa em C do livro: chaves
//            inteiras, h(k) = k % N, e cada encaixe é uma lista ordenada com
//            os campos com e tamanho (insere, busca e retira, com ant e aux);
//   aberto   endereço aberto com tentativa linear, como o programa em C do
//            livro: chaves de texto, hashCode do Java em 32 bits sem sinal
//            (ou a soma dos códigos, ou a soma com pesos), encaixes VAZIO e
//            RETIRADO; a inserção reaproveita o primeiro RETIRADO do caminho.
// =========================================================================
(function () {
  "use strict";
  const { Reprodutor, el, botao, montaTodos } = window.SimBase;
  const SVGNS = "http://www.w3.org/2000/svg";
  const TOP = 24, X0 = 46, NW = 46, NH = 26, NGAP = 22, CELW = 120;
  const altura = (q) => (q.modo === "externo" ? 46 : 34);
  const copia = (o) => JSON.parse(JSON.stringify(o));
  const VAZIO = "", RETIRADO = ".";
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  // ------------------------------------------- funções de espalhamento
  // devolvem {soma, pos, linhas}: as linhas mostram o cálculo passo a passo
  function hashTexto(chave, N, funcao) {
    let soma = 0;
    const linhas = [];
    for (let i = 0; i < chave.length; i++) {
      const c = chave.charCodeAt(i);
      if (funcao === "soma") { soma = soma + c; linhas.push(`'${chave[i]}' = ${c}  →  soma = ${soma}`); }
      else if (funcao === "pesos") { soma = soma + c * (i + 1); linhas.push(`'${chave[i]}' = ${c} × ${i + 1}  →  soma = ${soma}`); }
      else { soma = (Math.imul(31, soma) + c) >>> 0; linhas.push(`'${chave[i]}' = ${c}:  31·soma + ${c} = ${soma}`); }
    }
    const pos = soma % N;
    linhas.push(`h = ${soma} % ${N} = ${pos}`);
    return { soma, pos, linhas };
  }

  class Gerador {
    constructor(est) {
      this.modo = est.modo; this.N = est.N; this.funcao = est.funcao;
      this.tab = copia(est.tab); this.nos = copia(est.nos); this.prox = est.prox;
      this.q = []; this.rapido = false;
    }
    quadro(msg, o) {
      if (this.rapido) return;
      o = o || {};
      this.q.push({ modo: this.modo, N: this.N, funcao: this.funcao, tab: copia(this.tab), nos: copia(this.nos),
        prox: this.prox, msg, enc: o.enc || {}, cn: o.cn || {}, rot: o.rot || {}, painel: o.painel || [], tent: o.tent || {} });
    }
    limpar() {
      this.tab = this.modo === "externo" ? Array.from({ length: this.N }, () => ({ com: [], tamanho: 0 }))
        : Array(this.N).fill(VAZIO);
      this.nos = {};
      this.quadro(`Tabela vazia, com N = ${this.N} encaixes.`);
    }

    // ------------------------------------- encadeamento externo (em C)
    h(ch) { return ((ch % this.N) + this.N) % this.N; }
    painelH(ch) { return [`h(${ch}) = ${ch} % ${this.N} = ${this.h(ch)}`]; }

    // percorre a lista do encaixe como o laço de insere; devolve a posição de aux
    percorre(e, ch, pinta, painel, verbo) {
      const L = this.tab[e].com, n = this.nos;
      let k = 0;
      while (k < L.length && n[L[k]] < ch) {
        this.quadro(`aux->chave = ${n[L[k]]} < ${ch}: ant recebe aux, e aux avança.`,
          { enc: { [e]: "atual" }, cn: Object.assign({}, pinta, { [L[k]]: "atual" }), rot: Object.assign({ [L[k]]: "aux" }, k ? { [L[k - 1]]: "ant" } : {}), painel });
        pinta[L[k]] = "caminho";
        k++;
      }
      return k;
    }

    inserelista(ch) {
      const e = this.h(ch), L = this.tab[e].com, n = this.nos, painel = this.painelH(ch);
      this.quadro(`insere(T, ${ch}): h(${ch}) = ${ch} % ${this.N} = ${e}, e a chave vai para a lista do encaixe ${e}. ` +
        `insere procura, com ant e aux, o lugar que mantém a lista em ordem.`,
      { enc: { [e]: "atual" }, rot: L.length ? { [L[0]]: "aux" } : {}, painel });
      const pinta = {};
      const k = this.percorre(e, ch, pinta, painel);
      if (k < L.length && n[L[k]] === ch) {
        this.quadro(`aux->chave = ${ch}: a chave já está na tabela, e nada é inserido.`,
          { enc: { [e]: "achado" }, cn: Object.assign({}, pinta, { [L[k]]: "achado" }), rot: { [L[k]]: "aux" }, painel });
        return;
      }
      this.tab[e].tamanho++;
      const id = this.prox++;
      n[id] = ch;
      const parou = k < L.length ? `aux->chave = ${n[L[k]]} ≥ ${ch}` : "aux é NULL";
      L.splice(k, 0, id);
      this.quadro(`${parou}: a busca para. ` + (k === 0
        ? `Como ant é NULL, o novo nó, com ${ch}, entra no começo da lista (L->com), e o tamanho passa a ${L.length}.`
        : `O novo nó, com ${ch}, entra depois de ant (${n[L[k - 1]]}), e o tamanho passa a ${L.length}.`) +
        (L.length > 1 ? ` ${L.length} chaves sinônimas ficam no encaixe ${e}.` : ""),
      { enc: { [e]: "mudou" }, cn: Object.assign({}, pinta, { [id]: "novo" }), rot: k ? { [L[k - 1]]: "ant" } : {}, painel });
    }

    buscaLista(ch, remover) {
      const e = this.h(ch), L = this.tab[e].com, n = this.nos, painel = this.painelH(ch);
      this.quadro(`${remover ? "retira" : "busca"}(T, ${ch}): h(${ch}) = ${e}, e basta percorrer a lista do encaixe ${e}.`,
        { enc: { [e]: "atual" }, painel });
      const pinta = {};
      const k = this.percorre(e, ch, pinta, painel);
      if (k === L.length || n[L[k]] !== ch) {
        this.quadro((k === L.length ? "aux é NULL" : `aux->chave = ${n[L[k]]} > ${ch}, e a lista está em ordem`) +
          `: ${ch} não está na tabela.`, { enc: { [e]: "falha" }, cn: pinta, painel });
        return;
      }
      if (!remover) {
        this.quadro(`aux->chave = ${ch}: encontrada no encaixe ${e}, depois de ${k + 1} ${k ? "comparações" : "comparação"}.`,
          { enc: { [e]: "achado" }, cn: Object.assign({}, pinta, { [L[k]]: "achado" }), rot: { [L[k]]: "aux" }, painel });
        return;
      }
      this.quadro(`${ch} encontrada: o nó é desligado da lista` + (k ? ` (ant->prox recebe aux->prox).` : ` (L->com recebe aux->prox).`),
        { enc: { [e]: "atual" }, cn: Object.assign({}, pinta, { [L[k]]: "remover" }), rot: { [L[k]]: "aux" }, painel });
      delete n[L[k]];
      L.splice(k, 1);
      this.tab[e].tamanho--;
      this.quadro(`${ch} foi removida; a lista do encaixe ${e} fica com ${L.length} ${L.length === 1 ? "chave" : "chaves"}.`,
        { enc: { [e]: "mudou" }, painel });
    }

    // ------------------------------------ endereço aberto (em C)
    hj(chave) {
      const r = hashTexto(chave, this.N, this.funcao);
      const nome = this.funcao === "hashcode" ? "hashCode" : this.funcao === "soma" ? "soma dos códigos" : "soma com pesos";
      r.painel = [`h("${chave}"), ${nome}:`].concat(r.linhas);
      return r;
    }
    estado(c) { return c === VAZIO ? "VAZIO" : c === RETIRADO ? "RETIRADO" : `"${c}"`; }

    pesquisa(chave, quieto) {
      const T = this.tab, N = this.N, r = this.hj(chave), ini = r.pos, tent = {};
      if (!quieto) this.quadro(`busca("${chave}"): h calcula ${r.soma} e o encaixe inicial ${ini}.`, { enc: { [ini]: "atual" }, painel: r.painel });
      let i = 0;
      while (i < N && T[(ini + i) % N] !== VAZIO && T[(ini + i) % N] !== chave) {
        const p = (ini + i) % N;
        tent[p] = "caminho";
        this.quadro(`Tentativa i = ${i}: o encaixe ${p} contém ${this.estado(T[p])}` +
          (T[p] === RETIRADO ? ", e a busca continua, pois a chave pode estar adiante." : `, diferente de "${chave}": tenta o encaixe seguinte.`),
        { enc: Object.assign({}, tent, { [p]: "atual" }), tent: { [p]: `i = ${i}` }, painel: r.painel });
        i++;
      }
      const p = (ini + i) % N;
      if (i < N && T[p] === chave) {
        this.quadro(`Tentativa i = ${i}: o encaixe ${p} contém "${chave}": chave encontrada na posição ${p}.`,
          { enc: Object.assign({}, tent, { [p]: "achado" }), tent: { [p]: `i = ${i}` }, painel: r.painel });
        return { pos: p, r, tent };
      }
      this.quadro(i < N ? `Tentativa i = ${i}: o encaixe ${p} está VAZIO; a busca para: "${chave}" não está na tabela.`
        : `Todos os ${N} encaixes foram examinados: "${chave}" não está na tabela.`,
      { enc: Object.assign({}, tent, i < N ? { [p]: "falha" } : {}), tent: i < N ? { [p]: `i = ${i}` } : {}, painel: r.painel });
      return { pos: N, r, tent };
    }

    insere(chave) {
      const T = this.tab, N = this.N, r = this.hj(chave), ini = r.pos, tent = {};
      this.quadro(`insere("${chave}"): h calcula ${r.soma}; posição inicial = ${ini}. O caminho é percorrido até um ` +
        `encaixe VAZIO, para ver se a chave já está na tabela.`, { enc: { [ini]: "atual" }, painel: r.painel });
      let i = 0, livre = -1;
      while (i < N && T[(ini + i) % N] !== VAZIO) {
        const p = (ini + i) % N;
        if (T[p] === chave) {
          this.quadro(`Tentativa i = ${i}: o encaixe ${p} já contém "${chave}": nada é inserido.`,
            { enc: Object.assign({}, tent, { [p]: "achado" }), tent: { [p]: `i = ${i}` }, painel: r.painel });
          return;
        }
        tent[p] = "caminho";
        if (T[p] === RETIRADO) {
          const primeiro = livre < 0;
          if (primeiro) livre = p;
          this.quadro(`Tentativa i = ${i}: o encaixe ${p} está RETIRADO` + (primeiro
            ? `; ele é guardado em livre, mas a busca continua, pois "${chave}" pode estar adiante.`
            : `, e a busca continua.`), { enc: Object.assign({}, tent, { [p]: "atual" }), tent: { [p]: `i = ${i}` }, painel: r.painel });
        } else
          this.quadro(`Tentativa i = ${i}: o encaixe ${p} está ocupado por "${T[p]}" (colisão): tenta o encaixe seguinte, ` +
            `(${ini} + ${i + 1}) % ${N} = ${(ini + i + 1) % N}.`, { enc: Object.assign({}, tent, { [p]: "falha" }), tent: { [p]: `i = ${i}` }, painel: r.painel });
        i++;
      }
      let p, msg;
      if (livre >= 0) {
        p = livre;
        msg = (i < N ? `O encaixe ${(ini + i) % N} está VAZIO: "${chave}" não está na tabela` : `Todos os encaixes foram examinados`) +
          `, e ela é guardada no primeiro RETIRADO do caminho, o encaixe ${p}.`;
      } else if (i < N) {
        p = (ini + i) % N;
        msg = `Tentativa i = ${i}: o encaixe ${p} está VAZIO, e "${chave}" é guardada nele` +
          (i ? ` (${i} ${i === 1 ? "colisão" : "colisões"}).` : ".");
      } else {
        this.quadro(`Todos os ${N} encaixes estão ocupados: a tabela está cheia.`, { enc: tent, painel: r.painel });
        return;
      }
      T[p] = chave;
      this.quadro(msg, { enc: Object.assign({}, tent, { [p]: "novo" }), tent: livre >= 0 ? {} : { [p]: `i = ${i}` }, painel: r.painel });
    }

    retira(chave) {
      this.quadro(`retira("${chave}"): primeiro, busca("${chave}").`);
      const res = this.pesquisa(chave, false);
      if (res.pos === this.N) { this.quadro(`"${chave}" não está na tabela: nada é retirado.`, { painel: res.r.painel }); return; }
      this.tab[res.pos] = RETIRADO;
      this.quadro(`O encaixe ${res.pos} é marcado como RETIRADO ("."), e não como VAZIO: assim, uma busca que passe por ` +
        `ele continua procurando adiante.`, { enc: { [res.pos]: "mudou" }, painel: res.r.painel });
    }
    busca(chave) {
      const res = this.pesquisa(chave, false);
      this.quadro(res.pos < this.N ? `"${chave}" está no encaixe ${res.pos}.` : `"${chave}" não está na tabela.`,
        { enc: res.pos < this.N ? { [res.pos]: "achado" } : {}, painel: res.r.painel });
    }
  }

  // ---------------------------------------------------------- informações
  function conta(q) {
    if (q.modo === "externo") {
      const n = q.tab.reduce((s, l) => s + l.com.length, 0), mx = Math.max(...q.tab.map((l) => l.com.length));
      return `${n} ${n === 1 ? "chave" : "chaves"} em ${q.N} encaixes &nbsp;·&nbsp; fator de carga n/N = ` +
        `<b>${(n / q.N).toFixed(2).replace(".", ",")}</b> &nbsp;·&nbsp; maior lista: ${mx}`;
    }
    const n = q.tab.filter((c) => c !== VAZIO && c !== RETIRADO).length, r = q.tab.filter((c) => c === RETIRADO).length;
    return `${n} ${n === 1 ? "chave" : "chaves"} em ${q.N} encaixes &nbsp;·&nbsp; ocupação <b>${Math.round((100 * n) / q.N)}%</b>` +
      (r ? ` &nbsp;·&nbsp; ${r} ${r === 1 ? "encaixe retirado" : "encaixes retirados"}` : "");
  }

  // -------------------------------------------------------------- desenho
  function desenho(area) {
    const s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("class", "abb-svg hash-svg");
    s.setAttribute("role", "img");
    area.append(s);
    let atual = new Map(), raf = 0;

    function layout(q) {
      const pos = new Map();
      let w;
      if (q.modo === "externo") {
        const xl = X0 + 62 + 30;
        let maxL = 0;
        q.tab.forEach((l, i) => {
          maxL = Math.max(maxL, l.com.length);
          l.com.forEach((id, k) => pos.set(id, { x: xl + k * (NW + NGAP), y: TOP + i * altura(q) }));
        });
        w = xl + Math.max(maxL, 3) * (NW + NGAP);
      } else w = X0 + CELW + 70;
      const px = w + 10;
      const pw = Math.max(...q.painel.map((t) => t.length * 7.5), 0);
      return { pos, px, w: Math.max(px + pw + 14, 380), h: Math.max(TOP + q.N * altura(q), TOP + q.painel.length * 18 + 10) + 4 };
    }

    return function desenha(q, animado) {
      const alvo = layout(q);
      const ini = atual;
      const dur = animado ? parseFloat(getComputedStyle(area).getPropertyValue("--sim-dur")) || 450 : 0;
      cancelAnimationFrame(raf);
      const t0 = performance.now();
      s.setAttribute("viewBox", `0 0 ${alvo.w} ${alvo.h}`);
      s.style.maxWidth = Math.round(alvo.w * 1.2) + "px";
      const passo = (agora) => {
        let t = dur ? Math.min(1, (agora - t0) / dur) : 1;
        t = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const pos = new Map();
        alvo.pos.forEach((p, id) => {
          const a = ini.get(id) || { x: p.x, y: p.y - 14, a: 0 };
          pos.set(id, { x: a.x + (p.x - a.x) * t, y: a.y + (p.y - a.y) * t, a: a.a + (1 - a.a) * t });
        });
        s.innerHTML = svgDe(q, pos, alvo);
        if (t < 1) raf = requestAnimationFrame(passo); else atual = pos;
      };
      if (dur) raf = requestAnimationFrame(passo); else passo(t0);
    };

    function svgDe(q, pos, alvo) {
      const o = [];
      for (let i = 0; i < q.N; i++) {
        const y = TOP + i * altura(q), c = q.enc[i] || "";
        if (q.modo === "externo") {
          const l = q.tab[i];
          o.push(`<text class="hash-ind" x="${X0 - 8}" y="${y}">P${i}</text>`);
          o.push(`<g class="hash-enc ${c}"><rect x="${X0}" y="${y - NH / 2}" width="62" height="${NH}"/>` +
            `<line x1="${X0 + 28}" y1="${y - NH / 2}" x2="${X0 + 28}" y2="${y + NH / 2}"/>` +
            `<text x="${X0 + 14}" y="${y}">${l.tamanho}</text></g>`);
          if (!l.com.length) o.push(`<line class="hash-nulo" x1="${X0 + 32}" y1="${y + NH / 2 - 4}" x2="${X0 + 58}" y2="${y - NH / 2 + 4}"/>`);
          else {
            const p = pos.get(l.com[0]);
            o.push(`<circle class="hash-pt" cx="${X0 + 45}" cy="${y}" r="3"/>`);
            if (p) o.push(`<line class="hash-seta" x1="${X0 + 45}" y1="${y}" x2="${p.x - 3}" y2="${p.y}" marker-end="url(#hash-ponta)"/>`);
          }
          l.com.forEach((id, k) => {
            const p = pos.get(id);
            if (!p) return;
            const cn = q.cn[id] || "";
            o.push(`<g class="hash-no ${cn}" style="opacity:${p.a}"><rect x="${p.x}" y="${p.y - NH / 2}" width="${NW}" height="${NH}"/>` +
              `<line x1="${p.x + 30}" y1="${p.y - NH / 2}" x2="${p.x + 30}" y2="${p.y + NH / 2}"/>` +
              `<text x="${p.x + 15}" y="${p.y}">${q.nos[id]}</text></g>`);
            const prox = l.com[k + 1] != null ? pos.get(l.com[k + 1]) : null;
            if (prox) o.push(`<line class="hash-seta" x1="${p.x + 38}" y1="${p.y}" x2="${prox.x - 3}" y2="${prox.y}" marker-end="url(#hash-ponta)" style="opacity:${p.a}"/>`);
            else o.push(`<line class="hash-nulo" x1="${p.x + 32}" y1="${p.y + NH / 2 - 4}" x2="${p.x + NW - 2}" y2="${p.y - NH / 2 + 4}" style="opacity:${p.a}"/>`);
            if (q.rot[id]) o.push(`<text class="rn-rotulo hash-rot" x="${p.x + NW / 2}" y="${p.y - NH / 2 - 4}">${q.rot[id]}</text>`);
          });
        } else {
          const v = q.tab[i];
          o.push(`<text class="hash-ind" x="${X0 - 8}" y="${y}">${i}</text>`);
          o.push(`<g class="hash-enc ${c}${v === RETIRADO ? " retirado" : ""}"><rect x="${X0}" y="${y - NH / 2}" width="${CELW}" height="${NH}"/>` +
            `<text x="${X0 + CELW / 2}" y="${y}">${v === RETIRADO ? ". (retirado)" : esc(v)}</text></g>`);
          if (q.tent[i]) o.push(`<text class="hash-tent" x="${X0 + CELW + 8}" y="${y}">${q.tent[i]}</text>`);
        }
      }
      q.painel.forEach((t, k) => o.push(`<text class="hash-painel${k === 0 || k === q.painel.length - 1 ? " forte" : ""}" ` +
        `x="${alvo.px}" y="${TOP + k * 18}">${esc(t)}</text>`));
      return `<defs><marker id="hash-ponta" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">` +
        `<path d="M0,0 L8,4 L0,8 z" class="hash-ponta"/></marker></defs>` + o.join("");
    }
  }

  // ------------------------------------------------------------- montagem
  function cria(div) {
    const modo = div.dataset.modo || "externo";
    const N0 = Number(div.dataset.tamanho) || (modo === "externo" ? 5 : 11);
    const f0 = div.dataset.funcao || "hashcode";
    const val = (x) => (modo === "externo" ? Number(x) : String(x));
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
    const aplica = (g, lista) => {
      for (const [op, x] of lista) {
        if (op === "limpar") { g.limpar(); continue; }
        if (op === "tamanho") { g.N = Number(x); g.limpar(); continue; }
        if (op === "funcao") { g.funcao = x; g.limpar(); continue; }
        if (modo === "externo" && !Number.isInteger(Number(x))) { g.quadro(`"${x}" não é uma chave inteira.`); continue; }
        if (modo === "externo") {
          if (op === "inserir") g.inserelista(val(x)); else if (op === "buscar") g.buscaLista(val(x), false);
          else if (op === "remover") g.buscaLista(val(x), true);
        } else if (op === "inserir") g.insere(val(x)); else if (op === "buscar") g.busca(val(x)); else if (op === "remover") g.retira(val(x));
      }
    };
    const g0 = new Gerador({ modo, N: N0, funcao: f0, tab: [], nos: {}, prox: 0 });
    g0.rapido = true;
    g0.limpar();
    aplica(g0, (div.dataset.valores || "").split(/\s+/).filter(Boolean).map((x) => ["inserir", x]));
    const estado = { modo, N: N0, funcao: f0, tab: g0.tab, nos: g0.nos, prox: g0.prox };

    let rep;
    const executa = (lista, tocar) => {
      const g = new Gerador(rep.quadros.length ? rep.ultimo : estado);
      g.quadro(modo === "externo" ? `Encadeamento externo: N = ${g.N} encaixes, h(k) = k % ${g.N}; cada encaixe guarda o tamanho e o começo (com) de uma lista ordenada.`
        : `Endereço aberto com tentativa linear: N = ${g.N} encaixes, função ${g.funcao === "hashcode" ? "hashCode do Java" : g.funcao === "soma" ? "soma dos códigos" : "soma com pesos"}.`);
      aplica(g, lista);
      const f = g.q[g.q.length - 1];
      g.q.push(Object.assign({}, f, { msg: "Fim.", enc: {}, cn: {}, rot: {}, painel: [], tent: {} }));
      g.q.forEach((q) => { q.extra = conta(q); });
      rep.define(g.q, tocar);
    };

    rep = new Reprodutor(div, {
      desenha: null,
      formulario(f) {
        const ent = el("input", "sim-valor-ent", null, f);
        ent.type = "text";
        ent.placeholder = modo === "externo" ? "chaves, ex.: 15 5 6 14" : "nomes, ex.: EDU BIA";
        ent.setAttribute("aria-label", "Chaves");
        const faz = (op) => () => {
          const v = ent.value.split(/\s+/).filter(Boolean);
          if (v.length) executa(v.map((x) => [op, x]), true);
        };
        botao(f, "Inserir", faz("inserir"), "sim-principal");
        botao(f, "Buscar", faz("buscar"));
        botao(f, "Remover", faz("remover"));
        el("span", "sim-sep", "|", f);
        const seletor = (rotulo, opcoes, atual, op) => {
          const rot = el("label", "sim-rot", rotulo + " ", f);
          const sel = el("select", "sim-sel", null, rot);
          opcoes.forEach(([v, t]) => { const o = el("option", null, t, sel); o.value = v; if (String(v) === String(atual)) o.selected = true; });
          sel.addEventListener("change", () => executa([[op, sel.value]], true));
        };
        seletor("N", [5, 7, 8, 10, 11, 13].map((k) => [k, String(k)]), N0, "tamanho");
        if (modo === "aberto") seletor("h", [["hashcode", "hashCode"], ["soma", "soma"], ["pesos", "pesos"]], f0, "funcao");
        botao(f, "Limpar", () => executa([["limpar"]], true));
        ent.addEventListener("keydown", (e) => { if (e.key === "Enter") faz("inserir")(); });
      },
    });
    rep.op.desenha = desenho(rep.area);
    executa(ops(div.dataset.roteiro), false);
    return rep;
  }

  window.SimHash = { Gerador, hashTexto };   // para testes
  montaTodos("sim-hash", cria);
})();
