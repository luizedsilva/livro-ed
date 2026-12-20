// =========================================================================
// abb.js — simulador animado de árvore binária de busca (SVG, sem bibliotecas).
//
// <div class="sim-abb"
//      data-valores="4 2 1 3 7 5 8"           árvore inicial (inserida sem animação)
//      data-roteiro="buscar 3; remover 7"     operações animadas, passo a passo
//      data-controles="roteiro|completo">     completo: o leitor digita valores
// </div>
//
// Operações do roteiro: inserir, buscar, remover (seguidas de um ou mais
// valores), preordem, emordem, posordem, limpar.
//
// O desenho segue o sketch p5.js "Binary Search Tree" (Luiz Eduardo da Silva):
// a coluna de cada nó é a sua posição no caminhamento em ordem, e a linha, o
// seu nível.
// =========================================================================
(function () {
  "use strict";

  const DX = 42, DY = 58, R = 17, MARGEM = 28, LARGURA_MIN = 360;
  const SVGNS = "http://www.w3.org/2000/svg";
  let proximoId = 1;

  // ------------------------------------------------------------ o modelo
  const no = (v) => ({ id: proximoId++, v, esq: null, dir: null });
  const copia = (n) => n && { id: n.id, v: n.v, esq: copia(n.esq), dir: copia(n.dir) };
  const emOrdem = (n, l = []) => { if (n) { emOrdem(n.esq, l); l.push(n.v); emOrdem(n.dir, l); } return l; };
  const altura = (n) => (n ? 1 + Math.max(altura(n.esq), altura(n.dir)) : 0);
  const conta = (n) => (n ? 1 + conta(n.esq) + conta(n.dir) : 0);

  function insereDireto(raiz, v) {
    if (!raiz) return no(v);
    if (v < raiz.v) raiz.esq = insereDireto(raiz.esq, v);
    else if (v > raiz.v) raiz.dir = insereDireto(raiz.dir, v);
    return raiz;
  }

  // Cada operação devolve a lista de quadros da animação. Um quadro guarda
  // uma cópia da árvore, as cores dos nós, a mensagem e, se houver, o valor
  // "flutuante" (o que está sendo inserido, procurado ou copiado).
  class Operacoes {
    constructor(raiz) { this.raiz = raiz; this.quadros = []; }

    quadro(msg, cores, extra) {
      this.quadros.push({ raiz: copia(this.raiz), cores: cores || {}, msg, extra: extra || null, saida: this.saida });
    }

    caminho(ids, cor) {
      const c = {};
      ids.forEach((id) => { c[id] = "caminho"; });
      if (cor) Object.assign(c, cor);
      return c;
    }

    // desce pela árvore comparando x; devolve {pai, lado, n, ids}
    desce(x, verbo) {
      let pai = null, lado = null, n = this.raiz;
      const ids = [];
      while (n) {
        const flut = { v: x, junto: n.id, tipo: verbo === "inserir" ? "novo" : "busca" };
        if (x === n.v) return { pai, lado, n, ids };
        const vaiEsq = x < n.v;
        this.quadro(
          `${x} ${vaiEsq ? "<" : ">"} ${n.v}: ${verbo === "inserir" ? "o " + x : "se estiver na árvore, o " + x} ` +
          `fica na subárvore ${vaiEsq ? "esquerda" : "direita"} de ${n.v}.`,
          this.caminho(ids, { [n.id]: "atual" }), flut);
        ids.push(n.id);
        pai = n; lado = vaiEsq ? "esq" : "dir";
        n = n[lado];
      }
      return { pai, lado, n: null, ids };
    }

    inserir(x) {
      if (!this.raiz) {
        this.raiz = no(x);
        this.quadro(`Árvore vazia: ${x} passa a ser a raiz.`, { [this.raiz.id]: "novo" });
        return;
      }
      this.quadro(`Inserir ${x}: começa a comparação pela raiz.`, {}, { v: x, junto: this.raiz.id, tipo: "novo" });
      const r = this.desce(x, "inserir");
      if (r.n) {
        this.quadro(`${x} já está na árvore: nada a inserir.`, this.caminho(r.ids, { [r.n.id]: "achado" }));
        return;
      }
      const novo = no(x);
      r.pai[r.lado] = novo;
      this.quadro(`A subárvore ${r.lado === "esq" ? "esquerda" : "direita"} de ${r.pai.v} está vazia: ` +
        `${x} entra ali, como folha.`, this.caminho(r.ids, { [novo.id]: "novo" }));
    }

    buscar(x) {
      if (!this.raiz) { this.quadro(`Árvore vazia: ${x} não está na árvore.`); return; }
      this.quadro(`Buscar ${x}: começa pela raiz.`, {}, { v: x, junto: this.raiz.id, tipo: "busca" });
      const r = this.desce(x, "buscar");
      if (r.n) {
        this.quadro(`${x} = ${r.n.v}: encontrado, com ${r.ids.length + 1} comparaç${r.ids.length ? "ões" : "ão"}.`,
          this.caminho(r.ids, { [r.n.id]: "achado" }));
      } else {
        this.quadro(`A subárvore ${r.lado === "esq" ? "esquerda" : "direita"} de ${r.pai.v} é vazia: ` +
          `${x} não está na árvore (${r.ids.length} comparaç${r.ids.length > 1 ? "ões" : "ão"}).`,
          this.caminho(r.ids), { v: x, junto: r.pai.id, tipo: "falha" });
      }
    }

    // troca, no pai (ou na raiz), o filho n por f
    liga(pai, lado, f) { if (pai) pai[lado] = f; else this.raiz = f; }

    remover(x) {
      if (!this.raiz) { this.quadro(`Árvore vazia: não há o que remover.`); return; }
      this.quadro(`Remover ${x}: primeiro, procura o nó.`, {}, { v: x, junto: this.raiz.id, tipo: "busca" });
      const r = this.desce(x, "remover");
      if (!r.n) {
        this.quadro(`${x} não está na árvore: nada a remover.`, this.caminho(r.ids), { v: x, junto: r.pai.id, tipo: "falha" });
        return;
      }
      const n = r.n;
      if (!n.esq || !n.dir) {
        const f = n.esq || n.dir;
        const caso = !f ? `${x} é uma folha: o ponteiro que apontava para ele passa a ser NULL.`
          : `${x} tem só a subárvore ${n.esq ? "esquerda" : "direita"}: ela sobe para o lugar de ${x}.`;
        this.quadro(caso, this.caminho(r.ids, { [n.id]: "remover" }));
        this.liga(r.pai, r.lado, f);
        this.quadro(`${x} removido.`, f ? { [f.id]: "achado" } : {});
        return;
      }
      // dois filhos: menor valor da subárvore direita
      this.quadro(`${x} tem as duas subárvores: é o caso 2: será substituído pelo seu sucessor, ` +
        `o menor valor da subárvore direita (minimo).`, { [n.id]: "remover" });
      let pai = n, lado = "dir", s = n.dir;
      const desc = [];
      this.quadro(`Vai uma vez para a direita, até ${s.v}…`, Object.assign({ [n.id]: "remover", [s.id]: "atual" }));
      while (s.esq) {
        desc.push(s.id);
        pai = s; lado = "esq"; s = s.esq;
        this.quadro(`…e depois sempre para a esquerda: ${s.v}.`,
          this.caminho(desc, { [n.id]: "remover", [s.id]: "atual" }));
      }
      this.quadro(`${s.v} não tem filho esquerdo: é o menor da subárvore direita de ${x}, o sucessor.`,
        { [n.id]: "remover", [s.id]: "sucessor" });
      this.quadro(`Copia ${s.v} para o nó de ${x}…`, { [n.id]: "remover", [s.id]: "sucessor" },
        { v: s.v, junto: n.id, tipo: "copia", de: s.id });
      n.v = s.v;
      this.quadro(`…e remove o nó onde ${s.v} estava, que tem no máximo um filho (caso 1).`,
        { [n.id]: "achado", [s.id]: "remover" });
      this.liga(pai, lado, s.dir);
      this.quadro(`${x} removido; ${s.v} ocupa o seu lugar.`, { [n.id]: "achado" });
    }

    caminhamento(tipo) {
      const nomes = { preordem: "pré-ordem", emordem: "em ordem", posordem: "pós-ordem" };
      const regra = {
        preordem: "processa o nó antes das subárvores",
        emordem: "processa o nó entre a subárvore esquerda e a direita",
        posordem: "processa o nó depois das duas subárvores",
      };
      if (!this.raiz) { this.quadro("Árvore vazia: nada a percorrer."); return; }
      this.saida = [];
      const feitos = [];
      this.quadro(`Caminhamento ${nomes[tipo]}: ${regra[tipo]}.`);
      const processa = (n, pilha) => {
        this.saida = this.saida.concat(n.v);
        const c = this.caminho(pilha, {});
        feitos.forEach((id) => { c[id] = "visitado"; });
        c[n.id] = "atual";
        this.quadro(`Processa ${n.v}` + (pilha.length ? ` (chamadas pendentes nos nós em amarelo).` : "."), c);
        feitos.push(n.id);
      };
      const visita = (n, pilha) => {
        if (!n) return;
        const p = pilha.concat(n.id);
        if (tipo === "preordem") processa(n, pilha);
        visita(n.esq, p);
        if (tipo === "emordem") processa(n, pilha);
        visita(n.dir, p);
        if (tipo === "posordem") processa(n, pilha);
      };
      visita(this.raiz, []);
      const c = {};
      feitos.forEach((id) => { c[id] = "visitado"; });
      this.quadro(`Fim do caminhamento ${nomes[tipo]}` +
        (tipo === "emordem" ? ": os valores saem em ordem crescente." : "."), c);
      this.saida = undefined;
    }
  }

  // ------------------------------------------------------------- desenho
  function posicoes(raiz) {
    const pos = new Map();
    let col = 0;
    (function anda(n, nivel) {
      if (!n) return;
      anda(n.esq, nivel + 1);
      pos.set(n.id, { x: col * DX, y: nivel * DY, v: n.v });
      col++;
      anda(n.dir, nivel + 1);
    })(raiz, 0);
    const arestas = [];
    (function liga(n) {
      if (!n) return;
      [n.esq, n.dir].forEach((f) => { if (f) { arestas.push([n.id, f.id]); liga(f); } });
    })(raiz);
    const largura = Math.max(LARGURA_MIN, (col - 1) * DX + 2 * MARGEM + 40);
    const desloc = (largura - (col - 1) * DX) / 2;
    pos.forEach((p) => { p.x += desloc; p.y += MARGEM + 6; });
    const alt = Math.max(1, altura(raiz));
    return { pos, arestas, largura, altura: (alt - 1) * DY + 2 * MARGEM + 30 };
  }

  const lerp = (a, b, t) => a + (b - a) * t;
  const suave = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  // ----------------------------------------------------------- simulador
  class Simulador {
    constructor(div) {
      this.div = div;
      this.completo = div.dataset.controles === "completo";
      let raiz = null;
      (div.dataset.valores || "").split(/[\s,;]+/).filter(Boolean).map(Number)
        .forEach((v) => { if (!isNaN(v)) raiz = insereDireto(raiz, v); });
      this.raiz = raiz;
      this.quadros = [{ raiz: copia(raiz), cores: {}, msg: this.resumo(raiz) }];
      this.i = 0;
      this.tocando = false;
      this.velocidade = 1;
      this.atual = new Map();       // id -> {x, y, v, a}
      this.vb = null;
      this.monta();
      if (div.dataset.roteiro) this.roteiro(div.dataset.roteiro);
      this.mostra(0, false);
    }

    resumo(raiz) {
      if (!raiz) return "Árvore vazia.";
      const n = conta(raiz), h = altura(raiz);
      return `${n} nó${n > 1 ? "s" : ""}, altura ${h - 1}. Em ordem: ${emOrdem(raiz).join(" ")}.`;
    }

    el(tag, classe, texto, pai) {
      const e = document.createElement(tag);
      if (classe) e.className = classe;
      if (texto != null) e.textContent = texto;
      if (pai) pai.append(e);
      return e;
    }

    monta() {
      const d = this.div;
      d.textContent = "";
      if (this.completo) {
        const f = this.el("div", "abb-form", null, d);
        this.entrada = this.el("input", "abb-valor", null, f);
        this.entrada.type = "text";
        this.entrada.placeholder = "valores, ex.: 50 30 70";
        this.entrada.setAttribute("aria-label", "Valores");
        const b = (t, fn, cls) => { const x = this.el("button", cls || "", t, f); x.type = "button"; x.onclick = fn; return x; };
        const vals = () => this.entrada.value.split(/[\s,;]+/).filter(Boolean).map(Number).filter((x) => !isNaN(x));
        const op = (nome) => () => { const v = vals(); if (v.length) { this.executa(v.map((x) => [nome, x])); this.entrada.select(); } };
        b("Inserir", op("inserir"), "abb-principal");
        b("Buscar", op("buscar"));
        b("Remover", op("remover"));
        this.el("span", "abb-sep", "|", f);
        b("Pré", () => this.executa([["preordem"]])).title = "Caminhamento em pré-ordem";
        b("Em ordem", () => this.executa([["emordem"]]));
        b("Pós", () => this.executa([["posordem"]])).title = "Caminhamento em pós-ordem";
        this.el("span", "abb-sep", "|", f);
        b("Aleatória", () => this.aleatoria()).title = "Nova árvore com 10 valores aleatórios";
        b("Limpar", () => { this.raiz = null; this.quadros = [{ raiz: null, cores: {}, msg: "Árvore vazia." }]; this.mostra(0, true); });
        this.entrada.addEventListener("keydown", (e) => { if (e.key === "Enter") op("inserir")(); });
      }
      this.svg = document.createElementNS(SVGNS, "svg");
      this.svg.setAttribute("class", "abb-svg");
      this.svg.setAttribute("role", "img");
      d.append(this.svg);
      this.saida = this.el("div", "abb-saida", null, d);
      this.msg = this.el("div", "abb-msg", null, d);
      this.msg.setAttribute("aria-live", "polite");

      const p = this.el("div", "abb-player", null, d);
      const b = (t, titulo, fn) => { const x = this.el("button", "", t, p); x.type = "button"; x.title = titulo; x.setAttribute("aria-label", titulo); x.onclick = fn; return x; };
      this.bInicio = b("⏮", "Início", () => { this.pausa(); this.mostra(0, true); });
      this.bAnt = b("◀", "Passo anterior", () => { this.pausa(); this.mostra(this.i - 1, true); });
      this.bPlay = b("▶", "Executar", () => (this.tocando ? this.pausa() : this.toca()));
      this.bProx = b("▶|", "Próximo passo", () => { this.pausa(); this.mostra(this.i + 1, true); });
      this.bFim = b("⏭", "Fim", () => { this.pausa(); this.mostra(this.quadros.length - 1, true); });
      this.contador = this.el("span", "abb-contador", "", p);
      const vel = this.el("label", "abb-vel", "velocidade ", p);
      const r = this.el("input", null, null, vel);
      r.type = "range"; r.min = "0.25"; r.max = "3"; r.step = "0.25"; r.value = "1";
      r.oninput = () => { this.velocidade = Number(r.value); };
    }

    // "inserir 4 2 1; buscar 3; emordem" -> [["inserir",4],["inserir",2],...]
    roteiro(texto) {
      const ops = [];
      texto.split(";").forEach((parte) => {
        const t = parte.trim().split(/\s+/).filter(Boolean);
        if (!t.length) return;
        const nome = t[0].toLowerCase();
        if (t.length === 1) ops.push([nome]);
        else t.slice(1).forEach((x) => ops.push([nome, Number(x)]));
      });
      this.executa(ops, false);
    }

    executa(ops, tocar = true) {
      this.pausa();
      const o = new Operacoes(this.raiz);
      o.quadro(this.resumo(this.raiz));
      for (const [nome, x] of ops) {
        if (nome === "limpar") { o.raiz = null; o.quadro("Árvore vazia."); }
        else if (nome === "inserir" || nome === "buscar" || nome === "remover") o[nome](x);
        else if (/^(pre|em|pos)ordem$/.test(nome)) o.caminhamento(nome);
      }
      this.raiz = o.raiz;
      const fim = o.quadros[o.quadros.length - 1];
      o.quadros.push({ raiz: copia(o.raiz), cores: {}, msg: "Fim. " + this.resumo(o.raiz), saida: fim.saida });
      this.quadros = o.quadros;
      this.mostra(0, false);
      if (tocar) this.toca();
    }

    aleatoria() {
      const s = new Set();
      while (s.size < 10) s.add(1 + Math.floor(Math.random() * 99));
      this.raiz = null;
      this.quadros = [{ raiz: null, cores: {}, msg: "" }];
      this.i = 0;
      this.executa([...s].map((x) => ["inserir", x]), false);
      this.mostra(this.quadros.length - 1, true);
    }

    toca() {
      if (this.i >= this.quadros.length - 1) this.mostra(0, false);
      this.tocando = true;
      this.bPlay.textContent = "⏸";
      this.bPlay.title = "Pausar";
      const passo = () => {
        if (!this.tocando) return;
        if (this.i >= this.quadros.length - 1) { this.pausa(); return; }
        this.mostra(this.i + 1, true);
        this.timer = setTimeout(passo, 1100 / this.velocidade);
      };
      this.timer = setTimeout(passo, 500 / this.velocidade);
    }

    pausa() {
      this.tocando = false;
      clearTimeout(this.timer);
      if (this.bPlay) { this.bPlay.textContent = "▶"; this.bPlay.title = "Executar"; }
    }

    mostra(i, animado) {
      i = Math.max(0, Math.min(this.quadros.length - 1, i));
      this.i = i;
      const q = this.quadros[i];
      this.msg.textContent = q.msg || "";
      this.saida.textContent = q.saida ? "Saída: " + q.saida.join(" ") : "";
      this.saida.style.visibility = q.saida ? "visible" : "hidden";
      this.contador.textContent = `${i + 1} / ${this.quadros.length}`;
      this.bInicio.disabled = this.bAnt.disabled = i === 0;
      this.bProx.disabled = this.bFim.disabled = i === this.quadros.length - 1;
      this.svg.setAttribute("aria-label", this.resumo(q.raiz));
      this.anima(q, animado);
    }

    // interpola as posições atuais até as do quadro q
    anima(q, animado) {
      const alvo = posicoes(q.raiz);
      const ini = new Map(this.atual);
      const vbIni = this.vb || { w: alvo.largura, h: alvo.altura };
      const dur = animado ? Math.min(450, 700 / this.velocidade) : 0;
      // ponto de partida de nós novos: o valor flutuante ou o pai
      const pai = new Map();
      alvo.arestas.forEach(([p, f]) => pai.set(f, p));
      const flutIni = this.flut;
      cancelAnimationFrame(this.raf);
      const t0 = performance.now();
      const quadro = (agora) => {
        const t = dur ? suave(Math.min(1, (agora - t0) / dur)) : 1;
        const pos = new Map();
        alvo.pos.forEach((p, id) => {
          let a = ini.get(id);
          if (!a) {
            const o = (flutIni && flutIni.alvo) || ini.get(pai.get(id)) || p;
            a = { x: o.x, y: o.y, a: 0 };
          }
          pos.set(id, { x: lerp(a.x, p.x, t), y: lerp(a.y, p.y, t), v: p.v, a: lerp(a.a, 1, t) });
        });
        // nós que saíram: desaparecem no lugar
        const saindo = [];
        ini.forEach((a, id) => { if (!alvo.pos.has(id) && a.a > 0.01) saindo.push({ x: a.x, y: a.y, v: a.v, a: a.a * (1 - t) }); });
        // valor flutuante
        let flut = null;
        if (q.extra) {
          const base = alvo.pos.get(q.extra.junto);
          if (base) {
            const destino = { x: base.x + R + 14, y: base.y - R - 10 };
            let orig = (flutIni && flutIni.v === q.extra.v && flutIni.alvo) || null;
            if (q.extra.de && ini.get(q.extra.de)) orig = ini.get(q.extra.de);
            if (!orig) orig = destino;
            flut = { v: q.extra.v, tipo: q.extra.tipo, x: lerp(orig.x, destino.x, t), y: lerp(orig.y, destino.y, t), alvo: destino };
          }
        }
        const vb = { w: lerp(vbIni.w, alvo.largura, t), h: lerp(vbIni.h, alvo.altura, t) };
        this.desenha(pos, alvo.arestas, saindo, q.cores, flut, vb);
        if (t < 1) this.raf = requestAnimationFrame(quadro);
        else {
          this.atual = pos;
          this.vb = { w: alvo.largura, h: alvo.altura };
          this.flut = flut;
        }
      };
      if (dur) this.raf = requestAnimationFrame(quadro); else quadro(t0);
    }

    desenha(pos, arestas, saindo, cores, flut, vb) {
      const s = [];
      // ponteiro para a raiz, como no sketch
      let topo = null;
      pos.forEach((p) => { if (!topo || p.y < topo.y) topo = p; });
      if (topo) s.push(`<line class="abb-aresta" x1="${topo.x}" y1="0" x2="${topo.x}" y2="${topo.y - R}" style="opacity:${topo.a}"/>`);
      arestas.forEach(([a, b]) => {
        const p = pos.get(a), f = pos.get(b);
        if (p && f) s.push(`<line class="abb-aresta" x1="${p.x}" y1="${p.y}" x2="${f.x}" y2="${f.y}" style="opacity:${Math.min(p.a, f.a)}"/>`);
      });
      saindo.forEach((p) => {
        s.push(`<g class="abb-no remover" style="opacity:${p.a}"><circle cx="${p.x}" cy="${p.y}" r="${R}"/><text x="${p.x}" y="${p.y}">${p.v}</text></g>`);
      });
      pos.forEach((p, id) => {
        const c = cores[id] || "";
        s.push(`<g class="abb-no ${c}" style="opacity:${p.a}"><circle cx="${p.x}" cy="${p.y}" r="${R}"/><text x="${p.x}" y="${p.y}">${p.v}</text></g>`);
      });
      if (flut) {
        s.push(`<g class="abb-flut ${flut.tipo}"><circle cx="${flut.x}" cy="${flut.y}" r="${R - 2}"/><text x="${flut.x}" y="${flut.y}">${flut.v}</text></g>`);
      }
      if (!pos.size && !saindo.length) {
        s.push(`<text class="abb-vazia" x="${vb.w / 2}" y="${vb.h / 2}">árvore vazia</text>`);
      }
      this.svg.setAttribute("viewBox", `0 0 ${vb.w} ${vb.h}`);
      this.svg.style.maxWidth = Math.round(vb.w * 1.15) + "px";
      this.svg.innerHTML = s.join("");
    }
  }

  function montaTodos() {
    document.querySelectorAll("div.sim-abb").forEach((d) => {
      if (!d.dataset.montado) { d.dataset.montado = "1"; d.simulador = new Simulador(d); }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montaTodos);
  else montaTodos();
  window.SimuladorABB = { Simulador, montaTodos };
})();
