// =========================================================================
// colorir.js — simulador animado do preenchimento de regiões com fila
// (capítulo de filas).
//
// <div class="sim-colorir"
//      data-valores="4 4 4"                   linha, coluna e nova cor (c1)
//      data-controles="roteiro|completo">     completo: o leitor clica num ponto
//
// Executa a função colorir do livro na imagem 20 x 20 do programa, com a fila
// circular do capítulo (TAMFILA 100, as coordenadas guardadas como dois
// inteiros): a cada ponto retirado da fila e a cada ponto pintado, um quadro.
// =========================================================================
(function () {
  "use strict";
  const { Reprodutor, el, botao, numeros, montaTodos } = window.SimBase;
  const SVGNS = "http://www.w3.org/2000/svg";
  const W = 20, C = 15, X0 = 22, Y0 = 18, TAMFILA = 100;

  const IMAGEM = [
    "00000000000000000000",
    "00000000000000000000",
    "00011000000011111000",
    "00111100000011111100",
    "00111100000111111100",
    "00111100000011111000",
    "00011110000000111100",
    "00001111000000111100",
    "00000111100000111100",
    "00000111110000111100",
    "00000111100000111100",
    "00001111100000111100",
    "00001111000000111000",
    "00001111100000111000",
    "00001111100000111000",
    "00000111111111110000",
    "00000011111111100000",
    "00000001111111000000",
    "00000000000000000000",
    "00000000000000000000",
  ].join("").split("").map(Number);

  const VIZ = [
    [0, 1, "da direita"], [1, 0, "de baixo"], [0, -1, "da esquerda"], [-1, 0, "de cima"],
    [1, 1, "de baixo, à direita"], [1, -1, "de baixo, à esquerda"], [-1, -1, "de cima, à esquerda"], [-1, 1, "de cima, à direita"],
  ];

  // fila circular do capítulo (iniciafila, inserefila, retirafila)
  class Fila {
    constructor() { this.com = 0; this.fim = -1; this.tam = 0; this.elem = new Array(TAMFILA).fill(0); }
    insere(v) { if (this.tam === TAMFILA) return false; this.tam++; this.fim = (this.fim + 1) % TAMFILA; this.elem[this.fim] = v; return true; }
    retira() { this.tam--; const v = this.elem[this.com]; this.com = (this.com + 1) % TAMFILA; return v; }
    pontos() {
      const l = [];
      for (let k = 0; k < this.tam; k += 2) {
        const a = (this.com + k) % TAMFILA, b = (this.com + k + 1) % TAMFILA;
        l.push({ a, i: this.elem[a], j: this.elem[b] });
      }
      return l;
    }
  }

  class Gerador {
    constructor(img, nviz) { this.img = img.slice(); this.nviz = nviz; this.q = []; this.f = new Fila(); this.pintados = 0; this.maxf = 0; }
    quadro(msg, o) {
      o = o || {};
      const pts = this.f.pontos();
      this.maxf = Math.max(this.maxf, pts.length);
      this.q.push({ img: this.img.slice(), msg, atual: o.atual || null, novo: o.novo || null, erro: o.erro || null,
        viz: o.viz || null, fila: pts, com: this.f.com, fim: this.f.fim, tam: this.f.tam,
        extra: `pontos pintados: <b>${this.pintados}</b> &nbsp;·&nbsp; pontos na fila: <b>${pts.length}</b> (${this.f.tam} inteiros)` });
    }
    colorir(i, j, c1) {
      const w = W, img = this.img, f = this.f;
      f.insere(i); f.insere(j);
      const c0 = img[i * w + j];
      img[i * w + j] = c1;
      this.pintados = 1;
      this.quadro(`colorir(img, 20, ${i}, ${j}, ${c1}): c0 = img[${i}*20+${j}] = ${c0}, a cor da região. O ponto (${i}, ${j}) é pintado com ${c1} ` +
        `e entra na fila: inserefila(${i}) e inserefila(${j}).`, { novo: [i, j] });
      while (f.tam) {
        i = f.retira(); j = f.retira();
        const viz = VIZ.slice(0, this.nviz).map(([di, dj, nome]) => ({ i: i + di, j: j + dj, nome }));
        const fora = viz.find((v) => v.i < 0 || v.i >= W || v.j < 0 || v.j >= W);
        const comC0 = viz.filter((v) => !(v.i < 0 || v.i >= W || v.j < 0 || v.j >= W) && img[v.i * w + v.j] === c0);
        if (fora) {
          this.quadro(`retirafila duas vezes: sai o ponto (${i}, ${j}). O vizinho ${fora.nome}, (${fora.i}, ${fora.j}), fica fora da imagem, ` +
            `e colorir não testa os limites: no vetor da imagem, essa posição seria um ponto de outra linha ou ficaria fora do vetor. A simulação para aqui.`,
            { atual: [i, j], erro: [fora.i, fora.j], viz });
          return;
        }
        this.quadro(`retirafila duas vezes: sai o ponto (${i}, ${j}). ` + (comC0.length
          ? `Dos seus vizinhos, ${comC0.length === 1 ? "só o " + comC0[0].nome + " tem" : comC0.map((v) => "o " + v.nome).join(", ").replace(/, ([^,]*)$/, " e $1") + " têm"} a cor ${c0}.`
          : `Nenhum dos seus vizinhos tem a cor ${c0}: nada a pintar.`), { atual: [i, j], viz });
        for (const v of viz) {
          if (img[v.i * w + v.j] === c0) {
            img[v.i * w + v.j] = c1;
            this.pintados++;
            if (!f.insere(v.i) || !f.insere(v.j)) {
              this.quadro(`FILA CHEIA: o ponto (${v.i}, ${v.j}) não cabe na fila.`, { atual: [i, j], erro: [v.i, v.j] });
              return;
            }
            this.quadro(`O vizinho ${v.nome} de (${i}, ${j}), o ponto (${v.i}, ${v.j}), tem a cor ${c0}: é pintado com ${c1} e entra no fim da fila.`,
              { atual: [i, j], novo: [v.i, v.j], viz });
          }
        }
      }
      this.quadro(`A fila ficou vazia: a região está pintada. Foram ${this.pintados} pontos pintados, e a fila chegou a ter ` +
        `${this.maxf} ${this.maxf === 1 ? "ponto" : "pontos"} (${2 * this.maxf} inteiros dos ${TAMFILA} do vetor).`);
    }
  }

  // -------------------------------------------------------------- desenho
  function desenho(area, aoClicar) {
    const s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("class", "abb-svg col-svg");
    s.setAttribute("role", "img");
    area.append(s);
    const xf = X0 + W * C + 24, larg = xf + 228, alt = Y0 + W * C + 8;
    s.setAttribute("viewBox", `0 0 ${larg} ${alt}`);
    s.style.maxWidth = Math.round(larg * 1.3) + "px";
    if (aoClicar) {
      s.classList.add("clicavel");
      s.addEventListener("click", (e) => {
        const p = s.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
        const q = p.matrixTransform(s.getScreenCTM().inverse());
        const j = Math.floor((q.x - X0) / C), i = Math.floor((q.y - Y0) / C);
        if (i >= 0 && i < W && j >= 0 && j < W) aoClicar(i, j);
      });
    }
    return function desenha(q) {
      const o = [];
      for (let k = 0; k < W; k++) {
        o.push(`<text class="col-eixo" x="${X0 + k * C + C / 2}" y="${Y0 - 7}">${k}</text>`);
        o.push(`<text class="col-eixo" x="${X0 - 9}" y="${Y0 + k * C + C / 2}">${k}</text>`);
      }
      const naFila = new Set(q.fila.map((p) => p.i * W + p.j));
      for (let i = 0; i < W; i++) for (let j = 0; j < W; j++) {
        const c = q.img[i * W + j];
        o.push(`<rect class="col-px c${c > 4 ? 4 : c}" x="${X0 + j * C}" y="${Y0 + i * C}" width="${C}" height="${C}"/>`);
        if (naFila.has(i * W + j)) o.push(`<circle class="col-fila" cx="${X0 + j * C + C / 2}" cy="${Y0 + i * C + C / 2}" r="3"/>`);
      }
      const marca = (p, cls) => p && o.push(`<rect class="${cls}" x="${X0 + p[1] * C + 1}" y="${Y0 + p[0] * C + 1}" width="${C - 2}" height="${C - 2}"/>`);
      if (q.viz) q.viz.forEach((v) => { if (v.i >= 0 && v.i < W && v.j >= 0 && v.j < W) marca([v.i, v.j], "col-viz"); });
      marca(q.atual, "col-atual");
      marca(q.novo, "col-novo");
      if (q.erro) o.push(`<text class="col-erro" x="${X0 + q.erro[1] * C + C / 2}" y="${Y0 + q.erro[0] * C + C / 2}">✕</text>`);
      // fila
      o.push(`<text class="rec-tit" x="${xf}" y="${Y0 - 6}">fila: com = ${q.com}, fim = ${q.fim}, tam = ${q.tam}</text>`);
      const max = 15;
      q.fila.slice(0, max).forEach((p, k) => {
        const y = Y0 + 6 + k * 18;
        o.push(`<g class="col-item${k === q.fila.length - 1 && q.novo ? " novo" : ""}"><rect x="${xf}" y="${y}" width="152" height="16" rx="3"/>` +
          `<text x="${xf + 6}" y="${y + 8}">elem[${p.a}..${(p.a + 1) % TAMFILA}] = (${p.i}, ${p.j})</text></g>`);
        const ptr = q.fila.length === 1 ? "← com, fim" : k === 0 ? "← com" : k === q.fila.length - 1 ? "← fim" : "";
        if (ptr) o.push(`<text class="col-ptr" x="${xf + 158}" y="${y + 8}">${ptr}</text>`);
      });
      if (q.fila.length > max) o.push(`<text class="col-ptr" x="${xf + 6}" y="${Y0 + 14 + max * 18}">… e mais ${q.fila.length - max}</text>`);
      if (!q.fila.length) o.push(`<text class="abb-vazia" x="${xf + 76}" y="${Y0 + 16}">vazia</text>`);
      s.innerHTML = o.join("");
    };
  }

  // ------------------------------------------------------------- montagem
  function cria(div) {
    const v = numeros(div.dataset.valores || "4 4 4");
    let c1 = v[2] ?? 4, nviz = 4, rep, aviso;
    const executa = (img, i, j, tocar) => {
      if (img[i * W + j] === c1) {
        if (aviso) aviso.textContent = `O ponto (${i}, ${j}) já tem a cor ${c1}: escolha outra cor (com c0 = c1, colorir não terminaria).`;
        return;
      }
      if (aviso) aviso.textContent = "";
      const g = new Gerador(img, nviz);
      g.colorir(i, j, c1);
      rep.define(g.q, tocar);
    };
    const completo = div.dataset.controles === "completo";
    rep = new Reprodutor(div, {
      desenha: null,
      formulario(f) {
        el("span", "col-dica", "Clique num ponto da imagem.", f);
        const rc = el("label", "sim-rot", "nova cor ", f);
        const sc = el("select", "sim-sel", null, rc);
        [[2, "2 (o)"], [3, "3"], [4, "4 (.)"], [1, "1 (*)"], [0, "0 (fundo)"]].forEach(([x, t]) => { const o = el("option", null, t, sc); o.value = x; });
        sc.value = c1;
        sc.onchange = () => { c1 = Number(sc.value); };
        const rv = el("label", "sim-rot", "vizinhança ", f);
        const sv = el("select", "sim-sel", null, rv);
        [[4, "4"], [8, "8"]].forEach(([x, t]) => { const o = el("option", null, t, sv); o.value = x; });
        sv.onchange = () => { nviz = Number(sv.value); };
        botao(f, "Restaurar imagem", () => executa(IMAGEM, v[0] ?? 4, v[1] ?? 4, false));
        aviso = el("span", "arv-aviso", "", f);
      },
    });
    rep.op.desenha = desenho(rep.area, completo ? (i, j) => executa(rep.ultimo.img, i, j, true) : null);
    executa(IMAGEM, v[0] ?? 4, v[1] ?? 4, false);
    return rep;
  }

  window.SimColorir = { Gerador, IMAGEM };   // para testes
  montaTodos("sim-colorir", cria);
})();
