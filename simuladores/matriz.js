// =========================================================================
// matriz.js — simulador da representação linear de matrizes (capítulo de
// matrizes).
//
// <div class="sim-matriz"
//      data-modo="linear|diagonal|triangular|simetrica|antissimetrica|tridiagonal|esparsa"
//      data-tamanho="3 4"                 linear: linhas e colunas; demais: N
//      data-valores="..."                 linear: a matriz, linha por linha;
//                                         especiais: o vetor T; esparsa: tuplas i,j,v
//      data-base="0|1"                    linear: índices a partir de 0 (C) ou 1 (Pascal)
//      data-controles="roteiro|completo"> completo: escolher o tipo e o tamanho,
//                                         e clicar num elemento para consultá-lo
//
// Mostra a matriz completa e o vetor que a representa, ligando cada elemento
// da matriz à sua posição no vetor, com a fórmula do livro. Nos modos das
// matrizes especiais, percorre a matriz com consulta, como o programa principal
// da matriz diagonal.
// =========================================================================
(function () {
  "use strict";
  const { Reprodutor, el, botao, numeros, montaTodos } = window.SimBase;
  const SVGNS = "http://www.w3.org/2000/svg";
  const CM = 34, CV = 30, X0 = 34, Y0 = 26, POR_LINHA = 14;
  const NOMES = { linear: "linear", diagonal: "diagonal", triangular: "triangular inferior", simetrica: "simétrica",
    antissimetrica: "antissimétrica", tridiagonal: "tridiagonal", esparsa: "esparsa" };
  const AMOSTRA = [5, 7, 9, 2, 8, 4, 6, 3, 1, 12, 15, 11, 14, 10, 13, 16, 18, 17, 19, 20, 22, 21, 23, 25, 24, 26, 28, 27, 29, 30];

  // ------------------------------------------------------------- modelos
  // Cada modelo diz se (i, j) está no vetor (k), o valor e a fórmula.
  function modelo(tipo, n, c, T, base, tuplas) {
    const m = { tipo, n, c: tipo === "linear" ? c : n, T, base: tipo === "linear" ? base : 0, tuplas };
    const tri = (i, j) => j + (i * (i + 1)) / 2;
    if (tipo === "linear") {
      m.ne = n * c;
      m.pos = (i, j) => ({ k: i * c + j });
      m.formula = (i, j) => base
        ? `k = (i − 1) · ${c} + j = (${i + 1} − 1) · ${c} + ${j + 1} = ${i * c + j + 1}`
        : `k = i · ${c} + j = ${i} · ${c} + ${j} = ${i * c + j}`;
    } else if (tipo === "diagonal") {
      m.ne = n;
      m.pos = (i, j) => (i === j ? { k: i } : null);
      m.formula = (i) => `i = j: k = i = ${i}`;
      m.fora = (i, j) => `i ≠ j, fora da diagonal`;
    } else if (tipo === "triangular") {
      m.ne = (n * (n + 1)) / 2;
      m.pos = (i, j) => (i >= j ? { k: tri(i, j) } : null);
      m.formula = (i, j) => `k = j + i(i + 1)/2 = ${j} + ${i}·${i + 1}/2 = ${tri(i, j)}`;
      m.fora = () => `i < j, acima da diagonal`;
    } else if (tipo === "simetrica" || tipo === "antissimetrica") {
      m.ne = (n * (n + 1)) / 2;
      m.pos = (i, j) => (i >= j ? { k: tri(i, j) } : { k: tri(j, i), troca: true });
      m.formula = (i, j) => i >= j ? `k = j + i(i + 1)/2 = ${j} + ${i}·${i + 1}/2 = ${tri(i, j)}`
        : `i < j: consulta [${j}][${i}]; k = ${i} + ${j}·${j + 1}/2 = ${tri(j, i)}`;
    } else if (tipo === "tridiagonal") {
      m.ne = 3 * n - 2;
      m.pos = (i, j) => (Math.abs(i - j) <= 1 ? { k: 2 * i + j } : null);
      m.formula = (i, j) => `|i − j| ≤ 1: k = 2i + j = 2·${i} + ${j} = ${2 * i + j}`;
      m.fora = () => `|i − j| > 1, fora das três diagonais`;
    } else if (tipo === "esparsa") {
      m.ne = tuplas.length;
      m.pos = (i, j) => { const k = tuplas.findIndex((t) => t[0] === i && t[1] === j); return k < 0 ? null : { k }; };
    }
    m.valor = (i, j) => {
      if (tipo === "esparsa") { const p = m.pos(i, j); return p ? tuplas[p.k][2] : 0; }
      const p = m.pos(i, j);
      if (!p) return 0;
      const v = T[p.k];
      return p.troca && tipo === "antissimetrica" ? -v : v;
    };
    return m;
  }

  // -------------------------------------------------------------- quadros
  function percorre(m, so) {
    const q = [], n = m.n, c = m.c, b = m.base;
    const mat = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < c; j++) mat.push(m.valor(i, j));
    const ix = (i) => i + b;
    const nome = m.tipo === "linear" ? (b ? "V" : "vetor") : m.tipo === "esparsa" ? "Mesparsa" : "T";
    const quadro = (msg, o) => {
      o = o || {};
      q.push(Object.assign({ m, mat, nome, msg, extra: o.formula || null }, o));
    };
    const total = n * c;
    const intro = {
      linear: `A matriz ${n} × ${c} ocupa ${total} posições contíguas: as linhas ficam uma depois da outra no vetor. ` +
        (b ? "Em Pascal, os índices começam em 1." : "Em C, os índices começam em 0."),
      diagonal: `Só a diagonal é guardada: ${n} posições em vez de ${n}² = ${total}.`,
      triangular: `Só o triângulo inferior (i ≥ j) é guardado, linha por linha: ${m.ne} posições em vez de ${total}.`,
      simetrica: `Como S[i][j] = S[j][i], só o triângulo inferior é guardado: ${m.ne} posições em vez de ${total}.`,
      antissimetrica: `Como A[i][j] = −A[j][i], só o triângulo inferior é guardado (com a diagonal, que é nula): ${m.ne} posições em vez de ${total}.`,
      tridiagonal: `Só as três diagonais centrais são guardadas, linha por linha: 3·${n} − 2 = ${m.ne} posições em vez de ${total}.`,
      esparsa: `Só os elementos não nulos são guardados, como tuplas (i, j, valor), em qualquer ordem: ${m.ne} tuplas para uma matriz de ${total} elementos.`,
    }[m.tipo];
    if (!so) quadro(intro);
    const consulta = (i, j) => {
      const p = m.pos(i, j), v = m.valor(i, j);
      const ref = m.tipo === "linear" ? `M[${ix(i)}][${ix(j)}]` : `consulta(M, ${i}, ${j})`;
      if (m.tipo === "esparsa") {
        const ate = p ? p.k : m.ne - 1;
        const comps = ate + 1;
        quadro(p ? `${ref}: a busca compara a linha e a coluna das tuplas, uma a uma, e encontra (${i}, ${j}) na posição ${p.k}, ` +
          `com ${comps} comparaç${comps > 1 ? "ões" : "ão"}: devolve ${v}.`
          : `${ref}: a busca examina as ${m.ne} tuplas e não encontra (${i}, ${j}): o elemento é nulo, e consulta devolve 0.`,
        { sel: [i, j], k: p ? p.k : null, busca: ate, formula: `comparações: <b>${comps}</b>` });
        return;
      }
      if (!p) {
        quadro(`${ref}: ${m.fora(i, j)}; devolve 0, sem consultar o vetor.`, { sel: [i, j], k: null, formula: m.fora(i, j) });
        return;
      }
      let txt;
      if (m.tipo === "linear") txt = `${ref} = ${nome}[${p.k + b}] = ${v}.`;
      else if (p.troca) txt = `${ref}: i < j, acima da diagonal; o elemento é o de [${j}][${i}], ${m.tipo === "antissimetrica" ? "com o sinal trocado" : "que é igual"}: ` +
        `${m.tipo === "antissimetrica" ? "−" : ""}T[${p.k}] = ${v}.`;
      else txt = `${ref}: o elemento está no vetor, em T[${p.k}] = ${v}.`;
      quadro(txt, { sel: [i, j], k: p.k, espelho: p.troca ? [j, i] : null, formula: m.formula(i, j) });
    };
    if (so) { consulta(so[0], so[1]); return q; }
    for (let i = 0; i < n; i++) for (let j = 0; j < c; j++) consulta(i, j);
    quadro(m.tipo === "linear" ? `Todos os elementos foram mostrados, linha a linha, acessando-os pelo vetor.`
      : m.tipo === "esparsa" ? `Fim: cada consulta procura nas tuplas; quanto mais elementos não nulos, mais longa a busca.`
        : `Fim: a matriz completa foi mostrada, mas só ${m.ne} dos ${total} elementos estão na memória.`);
    return q;
  }

  // -------------------------------------------------------------- desenho
  function desenho(area, aoClicar) {
    const s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("class", "abb-svg mat-svg");
    s.setAttribute("role", "img");
    area.append(s);
    let geo = null;
    if (aoClicar) {
      s.classList.add("clicavel");
      s.addEventListener("click", (e) => {
        if (!geo) return;
        const p = s.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
        const r = p.matrixTransform(s.getScreenCTM().inverse());
        const j = Math.floor((r.x - X0) / CM), i = Math.floor((r.y - Y0) / CM);
        if (i >= 0 && i < geo.n && j >= 0 && j < geo.c) aoClicar(i, j);
      });
    }
    return function desenha(q) {
      const m = q.m, n = m.n, c = m.c, b = m.base, esp = m.tipo === "esparsa";
      const cw = esp ? 64 : CV, porLinha = esp ? 7 : POR_LINHA;
      const nlin = Math.ceil(m.ne / porLinha);
      const yv = Y0 + n * CM + 34;
      const largV = Math.min(m.ne, porLinha) * cw;
      const w = Math.max(X0 + c * CM + 20, 30 + largV + 20, 260);
      const h = yv + nlin * (CV + 22) + 4;
      geo = { n, c };
      s.setAttribute("viewBox", `0 0 ${w} ${h}`);
      s.style.maxWidth = Math.round(w * 1.3) + "px";
      const o = [];
      const posV = (k) => ({ x: 30 + (k % porLinha) * cw, y: yv + Math.floor(k / porLinha) * (CV + 22) });
      // índices da matriz
      for (let j = 0; j < c; j++) o.push(`<text class="mat-idx" x="${X0 + j * CM + CM / 2}" y="${Y0 - 9}">${j + b}</text>`);
      for (let i = 0; i < n; i++) o.push(`<text class="mat-idx" x="${X0 - 12}" y="${Y0 + i * CM + CM / 2}">${i + b}</text>`);
      o.push(`<text class="mat-nome" x="6" y="${Y0 - 9}">M</text>`);
      for (let i = 0; i < n; i++) for (let j = 0; j < c; j++) {
        const p = m.pos(i, j);
        const guardado = p && !p.troca;
        let cls = guardado ? (m.tipo === "linear" ? (i % 2 ? "impar" : "par") : "guardado") : p && p.troca ? "espelho" : "zero";
        if (q.sel && q.sel[0] === i && q.sel[1] === j) cls += " sel";
        if (q.espelho && q.espelho[0] === i && q.espelho[1] === j) cls += " origem";
        const v = q.mat[i * c + j];
        o.push(`<g class="mat-cel ${cls}"><rect x="${X0 + j * CM}" y="${Y0 + i * CM}" width="${CM}" height="${CM}"/>` +
          `<text x="${X0 + j * CM + CM / 2}" y="${Y0 + i * CM + CM / 2}">${v}</text></g>`);
      }
      // vetor
      o.push(`<text class="mat-nome" x="6" y="${yv - 12}">${q.nome}</text>`);
      for (let k = 0; k < m.ne; k++) {
        const p = posV(k);
        let cls = m.tipo === "linear" ? (Math.floor(k / c) % 2 ? "impar" : "par") : "guardado";
        if (q.k === k) cls += " sel";
        else if (esp && q.busca != null && k <= q.busca) cls += " examinado";
        const txt = esp ? `(${m.tuplas[k][0]},${m.tuplas[k][1]}) ${m.tuplas[k][2]}` : m.T[k];
        o.push(`<g class="mat-cel ${cls}"><rect x="${p.x}" y="${p.y}" width="${cw}" height="${CV}"/><text x="${p.x + cw / 2}" y="${p.y + CV / 2}">${txt}</text></g>`);
        o.push(`<text class="mat-idx" x="${p.x + cw / 2}" y="${p.y + CV + 9}">${k + b}</text>`);
      }
      // ligação entre a matriz e o vetor
      if (q.sel && q.k != null) {
        const a = q.espelho || q.sel;
        const x1 = X0 + a[1] * CM + CM / 2, y1 = Y0 + a[0] * CM + CM;
        const p = posV(q.k), x2 = p.x + cw / 2, y2 = p.y;
        o.push(`<path class="mat-liga" d="M${x1},${y1} C${x1},${(y1 + y2) / 2} ${x2},${(y1 + y2) / 2} ${x2},${y2}"/>`);
        if (q.espelho) {
          const xs = X0 + q.sel[1] * CM + CM / 2, ys = Y0 + q.sel[0] * CM + CM / 2;
          const xe = X0 + q.espelho[1] * CM + CM / 2, ye = Y0 + q.espelho[0] * CM + CM / 2;
          o.push(`<path class="mat-liga espelho" d="M${xs},${ys} Q${xe},${ys} ${xe},${ye}"/>`);
        }
      }
      s.innerHTML = o.join("");
    };
  }

  // ------------------------------------------------------------- montagem
  function parametros(tipo, tam, vals, tuplasTxt) {
    let n = tam[0] || 3, c = tam[1] || n;
    if (tipo !== "linear") c = n;
    const lim = { linear: 5, diagonal: 8, triangular: 5, simetrica: 5, antissimetrica: 5, tridiagonal: 6, esparsa: 6 }[tipo];
    n = Math.max(1, Math.min(lim, n)); c = Math.max(1, Math.min(lim, c));
    const ne = { linear: n * c, diagonal: n, triangular: (n * (n + 1)) / 2, simetrica: (n * (n + 1)) / 2,
      antissimetrica: (n * (n + 1)) / 2, tridiagonal: 3 * n - 2 }[tipo];
    let T = vals && vals.length >= ne ? vals.slice(0, ne) : AMOSTRA.slice(0, ne);
    if (tipo === "antissimetrica") T = T.map((v, k) => { for (let i = 0; i < n; i++) if (k === (i * (i + 1)) / 2 + i) return 0; return v; });
    let tuplas = null;
    if (tipo === "esparsa") {
      tuplas = tuplasTxt ? tuplasTxt.split(/\s+/).filter(Boolean).map((t) => t.split(/[,;:]/).map(Number))
        .filter((t) => t.length === 3 && t.every((x) => !isNaN(x)) && t[0] >= 0 && t[0] < n && t[1] >= 0 && t[1] < n && t[2] !== 0) : null;
      if (!tuplas || !tuplas.length) {
        tuplas = [];
        const usados = new Set();
        const quantas = Math.min(n * n, Math.max(2, Math.round(n * n / 4)));
        while (tuplas.length < quantas) {
          const i = Math.floor(Math.random() * n), j = Math.floor(Math.random() * n);
          if (!usados.has(i * n + j)) { usados.add(i * n + j); tuplas.push([i, j, 1 + Math.floor(Math.random() * 9)]); }
        }
      }
    }
    return { n, c, T, tuplas };
  }

  function cria(div) {
    let tipo = div.dataset.modo || "linear";
    let tam = numeros(div.dataset.tamanho || (tipo === "linear" ? "3 4" : "4"));
    let base = Number(div.dataset.base || 0);
    let vals = div.dataset.valores ? numeros(div.dataset.valores) : null;
    let tuplasTxt = tipo === "esparsa" ? div.dataset.valores || "" : null;
    let m, rep, entN, entC, selBase;
    const monta = () => {
      const p = parametros(tipo, tam, tipo === "esparsa" ? null : vals, tuplasTxt);
      m = modelo(tipo, p.n, p.c, p.T, base, p.tuplas);
    };
    const executa = (tocar) => { monta(); rep.define(percorre(m), tocar); };
    const completo = div.dataset.controles === "completo";
    rep = new Reprodutor(div, {
      desenha: null,
      formulario(f) {
        const st = el("select", "sim-sel", null, f);
        Object.entries(NOMES).forEach(([k, t]) => { const o = el("option", null, "matriz " + t, st); o.value = k; });
        st.value = tipo;
        const rn = el("label", "sim-rot", "", f);
        const tn = el("span", null, "N ", rn);
        entN = el("input", "sim-k", null, rn); entN.type = "number"; entN.min = 1; entN.max = 8; entN.value = tam[0] || 3;
        const rc = el("label", "sim-rot", " × ", f);
        entC = el("input", "sim-k", null, rc); entC.type = "number"; entC.min = 1; entC.max = 5; entC.value = tam[1] || 4;
        const rb = el("label", "sim-rot", "índices a partir de ", f);
        selBase = el("select", "sim-sel", null, rb);
        [["0", "0 (C)"], ["1", "1 (Pascal)"]].forEach(([k, t]) => { const o = el("option", null, t, selBase); o.value = k; });
        selBase.value = String(base);
        const ajusta = () => {
          const lin = st.value === "linear";
          tn.textContent = lin ? "linhas " : "N ";
          rc.style.display = rb.style.display = lin ? "" : "none";
        };
        ajusta();
        st.onchange = ajusta;
        botao(f, "Percorrer", () => {
          tipo = st.value; base = Number(selBase.value);
          tam = [Number(entN.value), Number(entC.value)];
          vals = tipo === "linear" ? Array.from({ length: 25 }, () => 10 + Math.floor(Math.random() * 90)) : null;
          tuplasTxt = null;
          executa(true);
        }, "sim-principal");
        el("span", "col-dica", "ou clique num elemento da matriz.", f);
      },
    });
    rep.op.desenha = desenho(rep.area, completo ? (i, j) => rep.define(percorre(m, [i, j]), false) : null);
    executa(false);
    return rep;
  }

  window.SimMatriz = { modelo, percorre, parametros };   // para testes
  montaTodos("sim-matriz", cria);
})();
