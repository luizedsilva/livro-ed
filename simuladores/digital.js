// =========================================================================
// digital.js — simulador animado das árvores digitais (capítulo de árvores
// digitais).
//
// <div class="sim-digital"
//      data-modo="palavras|trie|patricia"
//      data-valores="es esse se"           chaves da árvore inicial
//      data-roteiro="inserir ser; buscar es"
//      data-bits="6"                        trie e patricia: bits da chave
//      data-codigo="livro|ascii"            trie e patricia: código das letras
//      data-controles="roteiro|completo">
//
// Modos:
//   palavras  árvore digital de caracteres, como a do livro (insere, busca,
//             retira e lista);
//   trie      árvore digital binária, com as chaves nos nós externos, como
//             descrita no texto;
//   patricia  árvore PATRICIA, como a do livro (insere, insereentre, busca e
//             retira).
// Nos modos binários, uma chave é uma letra (código da tabela do livro, ou os
// bits menos significativos do código ASCII, com data-codigo="ascii"), uma
// sequência de bits ou nome=bits, por exemplo K=100010.
// =========================================================================
(function () {
  "use strict";
  const { Reprodutor, el, botao, montaTodos } = window.SimBase;
  const SVGNS = "http://www.w3.org/2000/svg";
  const R = 15, DX = 38, DY = 50, MX = 26, CEL = 17;
  const LIVRO = { A: "010001", B: "010010", C: "010011", H: "011000", J: "100001",
    K: "100010", Q: "101000", S: "101011", W: "110110" };
  const copia = (o) => JSON.parse(JSON.stringify(o));
  const lado = (b) => (b === "1" ? "direita" : "esquerda");

  // linha de dígitos desenhada acima da árvore: os já usados, o atual e,
  // na comparação, o primeiro diferente
  function linha(rot, digitos, atual, extra) {
    const marca = {};
    for (let i = 0; i < atual && i < digitos.length; i++) marca[i] = "feito";
    if (atual >= 0 && atual < digitos.length) marca[atual] = "atual";
    Object.assign(marca, extra || {});
    return { rot, d: [...digitos], marca };
  }

  class Gerador {
    constructor(est, modo, nbits) {
      this.modo = modo; this.nbits = nbits;
      this.nos = copia(est.nos); this.raiz = est.raiz; this.prox = est.prox;
      this.q = []; this.rapido = false;
    }
    quadro(msg, cores, rotulos, linhas) {
      if (this.rapido) return;
      this.q.push({ modo: this.modo, nbits: this.nbits, nos: copia(this.nos), raiz: this.raiz, prox: this.prox,
        msg, cores: cores || {}, rotulos: rotulos || {}, linhas: linhas || [] });
    }
    novo(o) { const id = this.prox++; this.nos[id] = o; return id; }
    limpar() {
      this.nos = {}; this.raiz = null;
      if (this.modo === "palavras") this.raiz = this.novo({ c: "", fim: false, f: {} });
      this.quadro("Árvore vazia.");
    }

    // --------------------------------------------- palavras (árvore m-ária)
    inserePalavra(w) {
      const n = this.nos, cam = { [this.raiz]: "caminho" };
      this.quadro(`insere("${w}"): começa na raiz, com a primeira letra, '${w[0]}'.`,
        { [this.raiz]: "atual" }, {}, [linha("palavra", w, 0)]);
      let no = this.raiz;
      for (let i = 0; i < w.length; i++) {
        const c = w[i], resto = w.slice(i + 1);
        let f = n[no].f[c], msg, cor;
        if (f == null) {
          f = this.novo({ c, fim: !resto, f: {} });
          n[no].f[c] = f;
          cor = "novo";
          msg = `O nó corrente não tem o filho '${c}': o filho é criado` + (resto
            ? `, e o restante da palavra, "${resto}", é adicionado a partir dele.`
            : `; como '${c}' é a última letra, ele é marcado como fim de palavra (*).`);
        } else if (resto) {
          cor = "atual";
          msg = `O filho '${c}' já existe: continua com o restante, "${resto}", a partir dele.`;
        } else {
          cor = n[f].fim ? "achado" : "mudou";
          msg = `O filho '${c}' já existe, e '${c}' é a última letra: ` + (n[f].fim
            ? `ele já estava marcado como fim de palavra, e "${w}" já estava na árvore.`
            : `ele é marcado como fim de palavra (*). "${w}" é prefixo de outra palavra, e o nó tem filhos.`);
          n[f].fim = true;
        }
        this.quadro(msg, Object.assign({}, cam, { [f]: cor }), {}, [linha("palavra", w, i)]);
        cam[f] = "caminho";
        no = f;
      }
    }

    buscaPalavra(w) {
      const n = this.nos, cam = { [this.raiz]: "caminho" };
      this.quadro(`busca("${w}"): segue, a partir da raiz, o ramo de cada letra.`,
        { [this.raiz]: "atual" }, {}, [linha("palavra", w, 0)]);
      let no = this.raiz;
      for (let i = 0; i < w.length; i++) {
        const c = w[i], f = n[no].f[c];
        if (f == null) {
          this.quadro(`O nó não tem o filho '${c}': "${w}" não está na árvore.`,
            Object.assign({}, cam, { [no]: "remover" }), {}, [linha("palavra", w, i)]);
          return;
        }
        if (i === w.length - 1) {
          this.quadro(n[f].fim
            ? `'${c}' é a última letra, e o nó está marcado como fim de palavra: "${w}" está na árvore.`
            : `'${c}' é a última letra, mas o nó não está marcado como fim de palavra: "${w}" é só prefixo de outras palavras.`,
          Object.assign({}, cam, { [f]: n[f].fim ? "achado" : "remover" }), {}, [linha("palavra", w, i)]);
          return;
        }
        this.quadro(`Segue o ramo '${c}' e continua com "${w.slice(i + 1)}".`,
          Object.assign({}, cam, { [f]: "atual" }), {}, [linha("palavra", w, i)]);
        cam[f] = "caminho";
        no = f;
      }
    }

    listaPalavras() {
      const n = this.nos, lista = [], vis = {};
      this.quadro("lista: percorre a árvore, com os filhos de cada nó em ordem alfabética, acumulando as " +
        "letras do caminho; cada nó marcado como fim de palavra escreve uma palavra.", {});
      const vai = (no, s) => {
        vis[no] = "visitado";
        if (n[no].fim) {
          lista.push(s);
          this.quadro(`Fim de palavra: escreve "${s}".`, Object.assign({}, vis, { [no]: "achado" }));
        }
        Object.keys(n[no].f).sort().forEach((c) => vai(n[no].f[c], s + c));
      };
      vai(this.raiz, "");
      this.quadro(lista.length ? `As palavras, em ordem alfabética: ${lista.join(", ")}.` : "A árvore não tem palavras.", {});
    }

    retiraPalavra(w) {
      const n = this.nos, cam = { [this.raiz]: "caminho" }, pais = [this.raiz];
      this.quadro(`retira("${w}"): segue, a partir da raiz, o ramo de cada letra.`,
        { [this.raiz]: "atual" }, {}, [linha("palavra", w, 0)]);
      let no = this.raiz;
      for (let i = 0; i < w.length; i++) {
        const f = n[no].f[w[i]];
        if (f == null) {
          this.quadro(`O nó não tem o filho '${w[i]}': "${w}" não está na árvore, e nada muda.`,
            Object.assign({}, cam, { [no]: "remover" }), {}, [linha("palavra", w, i)]);
          return;
        }
        cam[f] = "caminho"; pais.push(f); no = f;
      }
      if (!n[no].fim) {
        this.quadro(`O nó de "${w}" não está marcado como fim de palavra: "${w}" não está na árvore, e nada muda.`,
          Object.assign({}, cam, { [no]: "remover" }), {}, [linha("palavra", w, w.length - 1)]);
        return;
      }
      n[no].fim = false;
      this.quadro(`O nó de "${w}" deixa de ser fim de palavra.`, Object.assign({}, cam, { [no]: "mudou" }), {},
        [linha("palavra", w, w.length - 1)]);
      for (let i = w.length; i >= 1; i--) {
        const f = pais[i], pai = pais[i - 1];
        if (n[f].fim || Object.keys(n[f].f).length) {
          this.quadro(`Na volta da recursão, o nó '${n[f].c}' ` + (n[f].fim ? "é fim de outra palavra" : "ainda tem filhos") +
            ` e fica na árvore; os nós acima dele também ficam.`, { [f]: "atual" });
          return;
        }
        this.quadro(`Na volta da recursão, o nó '${n[f].c}' não é fim de palavra e não tem filhos: ele é liberado.`,
          { [f]: "remover" });
        delete n[pai].f[n[f].c];
        delete n[f];
      }
      this.quadro(`"${w}" foi retirada.`, {});
    }

    // ------------------------------------------- trie (árvore digital binária)
    insereTrie(k) {
      const n = this.nos, L = (i) => [linha(k.nome, k.b, i)];
      if (this.raiz == null) {
        this.raiz = this.novo({ x: true, nome: k.nome, b: k.b });
        this.quadro(`A árvore está vazia: ${k.nome} vai para um nó externo, que é a raiz.`, { [this.raiz]: "novo" }, {}, L(-1));
        return;
      }
      let p = this.raiz, pai = null, s = null, i = 1;
      const cam = {};
      while (!n[p].x) {
        const b = k.b[i - 1];
        s = b === "1" ? "d" : "e";
        cam[p] = "caminho";
        if (n[p][s] == null) {
          const id = this.novo({ x: true, nome: k.nome, b: k.b });
          n[p][s] = id;
          this.quadro(`O bit ${i} de ${k.nome} é ${b}, mas o ramo ${b} está vazio (nenhuma chave começa com ` +
            `${k.b.slice(0, i)}): ${k.nome} entra num novo nó externo.`, Object.assign({}, cam, { [id]: "novo" }), {}, L(i - 1));
          return;
        }
        this.quadro(`O bit ${i} de ${k.nome} é ${b}: segue pela ${lado(b)}.`, Object.assign({}, cam, { [n[p][s]]: "atual" }), {}, L(i - 1));
        pai = p; p = n[p][s]; i++;
      }
      const x = n[p];
      if (x.b === k.b) {
        this.quadro(`A pesquisa chegou ao nó externo de ${x.nome}, que tem a mesma chave: a inserção é inválida.`,
          Object.assign({}, cam, { [p]: "achado" }), {}, L(-1));
        return;
      }
      let j = i;
      while (k.b[j - 1] === x.b[j - 1]) j++;
      const comp = [linha(k.nome, k.b, -1, { [j - 1]: "difere" }), linha(x.nome, x.b, -1, { [j - 1]: "difere" })];
      this.quadro(`A pesquisa termina no nó externo de ${x.nome}, que contém outra chave. As duas chaves são ` +
        `comparadas: o primeiro bit em que diferem é o ${j}.`, Object.assign({}, cam, { [p]: "remover" }), {}, comp);
      // cadeia de nós internos para os bits i..j, montada de baixo para cima
      const nk = this.novo({ x: true, nome: k.nome, b: k.b });
      const novos = { [nk]: "novo" };
      let sub = this.novo(k.b[j - 1] === "1" ? { e: p, d: nk } : { e: nk, d: p });
      novos[sub] = "novo";
      for (let t = j - 1; t >= i; t--) {
        sub = this.novo(k.b[t - 1] === "1" ? { e: null, d: sub } : { e: sub, d: null });
        novos[sub] = "novo";
      }
      if (pai == null) this.raiz = sub; else n[pai][s] = sub;
      const qt = j - i + 1;
      this.quadro((qt === 1
        ? `É criado um nó interno, para o bit ${j}, no lugar de ${x.nome}`
        : `São criados ${qt} nós internos, para os bits ${i} ${qt === 2 ? "e" : "a"} ${j}, no lugar de ${x.nome}; ${qt === 2 ? `no bit ${i}` : `nos bits ${i} a ${j - 1}`} ` +
          `as duas chaves são iguais, e ${qt === 2 ? "esse nó tem" : "cada um desses nós tem"} um só filho`) +
        `. No bit ${j}, ${k.nome} (bit ${k.b[j - 1]}) fica à ${lado(k.b[j - 1])} e ${x.nome} (bit ${x.b[j - 1]}), à ${lado(x.b[j - 1])}.`,
      Object.assign({}, cam, novos), {}, comp);
    }

    pesquisaTrie(k) {
      const n = this.nos, L = (i) => [linha(k.nome, k.b, i)];
      if (this.raiz == null) { this.quadro(`A árvore está vazia: ${k.nome} não está nela.`, {}, {}, L(-1)); return; }
      let p = this.raiz, i = 1;
      const cam = {};
      while (!n[p].x) {
        const b = k.b[i - 1], s = b === "1" ? "d" : "e";
        cam[p] = "caminho";
        if (n[p][s] == null) {
          this.quadro(`O bit ${i} de ${k.nome} é ${b}, mas o ramo ${b} está vazio: ${k.nome} não está na árvore.`,
            Object.assign({}, cam, { [p]: "remover" }), {}, L(i - 1));
          return;
        }
        this.quadro(`O bit ${i} de ${k.nome} é ${b}: segue pela ${lado(b)}.`, Object.assign({}, cam, { [n[p][s]]: "atual" }), {}, L(i - 1));
        p = n[p][s]; i++;
      }
      const x = n[p];
      this.quadro(x.b === k.b
        ? `Chegou ao nó externo de ${x.nome}, com a mesma chave: encontrada, depois de testar ${i - 1} bits.`
        : `Chegou ao nó externo de ${x.nome}, mas a chave guardada nele é outra: ${k.nome} não está na árvore.`,
      Object.assign({}, cam, { [p]: x.b === k.b ? "achado" : "remover" }), {},
      [linha(k.nome, k.b, -1), linha(x.nome, x.b, -1)]);
    }

    // ------------------------------------------------------------ PATRICIA
    bit(i, k) { return i === 0 ? "0" : k.b[i - 1]; }

    insere(k) {
      const n = this.nos, L = (i) => [linha(k.nome, k.b, -1, i > 0 ? { [i - 1]: "atual" } : {})];
      if (this.raiz == null) {
        this.raiz = this.novo({ x: true, nome: k.nome, b: k.b });
        this.quadro(`insere(${k.nome}): a árvore está vazia, e o nó externo de ${k.nome} é a raiz.`, { [this.raiz]: "novo" }, {}, L(0));
        return;
      }
      this.quadro(`insere(${k.nome}): primeiro, desce pela árvore como na pesquisa, até um nó externo.`, {}, {}, L(0));
      let p = this.raiz;
      const cam = {};
      while (!n[p].x) {
        const b = this.bit(n[p].index, k), f = b === "1" ? n[p].d : n[p].e;
        cam[p] = "caminho";
        this.quadro(`O nó testa o bit ${n[p].index}; o bit ${n[p].index} de ${k.nome} é ${b}: segue pela ${lado(b)}.`,
          Object.assign({}, cam, { [f]: "atual" }), { [f]: "p" }, L(n[p].index));
        p = f;
      }
      const x = n[p];
      let i = 1;
      while (i <= this.nbits && this.bit(i, k) === this.bit(i, x)) i++;
      if (i > this.nbits) {
        this.quadro(`${k.nome} e ${x.nome} são iguais em todos os bits: a chave já está na árvore, e nada muda.`,
          Object.assign({}, cam, { [p]: "achado" }), {}, [linha(k.nome, k.b, -1), linha(x.nome, x.b, -1)]);
        return;
      }
      const comp = [linha(k.nome, k.b, -1, { [i - 1]: "difere" }), linha(x.nome, x.b, -1, { [i - 1]: "difere" })];
      this.quadro(`Chegou ao nó externo de ${x.nome}. Comparando ${k.nome} e ${x.nome} bit a bit, o primeiro bit ` +
        `diferente é o ${i}. insereentre(raiz, ${k.nome}, ${i}) desce de novo, a partir da raiz, para achar o lugar ` +
        `do novo nó interno.`, Object.assign({}, cam, { [p]: "remover" }), {}, comp);
      this.insereEntre(k, this.raiz, i, null, null, {}, comp);
    }

    insereEntre(k, t, i, pai, s, cam, comp) {
      const n = this.nos;
      if (n[t].x || i < n[t].index) {
        const p = this.novo({ x: true, nome: k.nome, b: k.b });
        const b = this.bit(i, k);
        const novo = this.novo({ index: i, e: b === "1" ? t : p, d: b === "1" ? p : t });
        if (pai == null) this.raiz = novo; else n[pai][s] = novo;
        const antes = n[t].x ? `ao nó externo de ${n[t].nome}` : `ao nó que testa o bit ${n[t].index}, maior que ${i},`;
        this.quadro(`Chegou ${antes}: é aqui que entra o novo nó interno, que testa o bit ${i}. O bit ${i} de ` +
          `${k.nome} é ${b}: ${k.nome} fica à ${lado(b)}, e ${n[t].x ? n[t].nome : "a subárvore que estava aqui"}, ` +
          `à ${lado(b === "1" ? "0" : "1")}.`, Object.assign({}, cam, { [p]: "novo", [novo]: "novo" }), {}, comp);
        return;
      }
      const b = this.bit(n[t].index, k), lado2 = b === "1" ? "d" : "e";
      cam[t] = "caminho";
      this.quadro(`O nó testa o bit ${n[t].index}, menor que ${i}: desce pela ${lado(b)}, pois o bit ${n[t].index} de ` +
        `${k.nome} é ${b}.`, Object.assign({}, cam, { [n[t][lado2]]: "atual" }), {}, comp);
      this.insereEntre(k, n[t][lado2], i, t, lado2, cam, comp);
    }

    pesquisa(k) {
      const n = this.nos, L = (i) => [linha(k.nome, k.b, -1, i > 0 ? { [i - 1]: "atual" } : {})];
      if (this.raiz == null) { this.quadro(`busca(${k.nome}): a árvore está vazia, e ${k.nome} não está nela.`, {}, {}, L(0)); return; }
      let t = this.raiz;
      const cam = {};
      while (!n[t].x) {
        const b = this.bit(n[t].index, k), f = b === "1" ? n[t].d : n[t].e;
        cam[t] = "caminho";
        this.quadro(`O nó testa o bit ${n[t].index}; o bit ${n[t].index} de ${k.nome} é ${b}: segue pela ${lado(b)}.`,
          Object.assign({}, cam, { [f]: "atual" }), {}, L(n[t].index));
        t = f;
      }
      const x = n[t], ok = x.b === k.b;
      this.quadro(`Chegou ao nó externo de ${x.nome}, e a chave guardada é comparada com ${k.nome}: ` +
        (ok ? `são iguais: ${k.nome} está na árvore.` : `são diferentes: ${k.nome} não está na árvore.`),
      Object.assign({}, cam, { [t]: ok ? "achado" : "remover" }), {}, [linha(k.nome, k.b, -1), linha(x.nome, x.b, -1)]);
    }

    retira(k) {
      const n = this.nos, L = (i) => [linha(k.nome, k.b, -1, i > 0 ? { [i - 1]: "atual" } : {})];
      if (this.raiz == null) { this.quadro(`retira(${k.nome}): a árvore está vazia.`, {}, {}, L(0)); return; }
      this.quadro(`retira(${k.nome}): desce pela árvore como na busca, até um nó externo.`, {}, {}, L(0));
      let t = this.raiz, pai = null, avo = null;
      const cam = {};
      while (!n[t].x) {
        const b = this.bit(n[t].index, k), f = b === "1" ? n[t].d : n[t].e;
        cam[t] = "caminho";
        this.quadro(`O nó testa o bit ${n[t].index}; o bit ${n[t].index} de ${k.nome} é ${b}: segue pela ${lado(b)}.`,
          Object.assign({}, cam, { [f]: "atual" }), {}, L(n[t].index));
        avo = pai; pai = t; t = f;
      }
      const x = n[t];
      if (x.b !== k.b) {
        this.quadro(`Chegou ao nó externo de ${x.nome}, que tem outra chave: ${k.nome} não está na árvore, e nada muda.`,
          Object.assign({}, cam, { [t]: "remover" }), {}, [linha(k.nome, k.b, -1), linha(x.nome, x.b, -1)]);
        return;
      }
      if (pai == null) {
        this.quadro(`O nó externo de ${x.nome} é a raiz: ele é liberado, e a árvore fica vazia.`, { [t]: "remover" });
        delete n[t]; this.raiz = null;
        this.quadro(`${k.nome} foi retirada.`, {});
        return;
      }
      const irmao = n[pai].e === t ? n[pai].d : n[pai].e;
      this.quadro(`Chegou ao nó externo de ${x.nome}, que é liberado. O nó interno acima dele, que testa o bit ` +
        `${n[pai].index}, fica com um só filho e também é liberado: o outro filho sobe para o seu lugar.`,
      Object.assign({}, cam, { [t]: "remover", [pai]: "remover", [irmao]: "atual" }));
      if (avo == null) this.raiz = irmao;
      else if (n[avo].e === pai) n[avo].e = irmao; else n[avo].d = irmao;
      delete n[t]; delete n[pai];
      this.quadro(`${k.nome} foi retirada.`, { [irmao]: "mudou" });
    }
  }

  // ---------------------------------------------------------- informações
  function conta(q) {
    const n = q.nos;
    if (q.modo === "palavras") {
      let nos = 0, pal = 0;
      Object.values(n).forEach((o) => { nos++; if (o.fim) pal++; });
      return `${pal} ${pal === 1 ? "palavra" : "palavras"} &nbsp;·&nbsp; ${nos} nós (com a raiz)`;
    }
    let ext = 0, int = 0;
    Object.values(n).forEach((o) => (o.x ? ext++ : int++));
    return `${ext} ${ext === 1 ? "chave" : "chaves"} &nbsp;·&nbsp; <b>${int}</b> ${int === 1 ? "nó interno" : "nós internos"}`;
  }

  // -------------------------------------------------------------- desenho
  function desenho(area) {
    const s = document.createElementNS(SVGNS, "svg");
    s.setAttribute("class", "abb-svg dig-svg");
    s.setAttribute("role", "img");
    area.append(s);
    let atual = new Map(), vb = null, raf = 0;

    function layout(q) {
      const n = q.nos, pos = new Map(), arestas = [];
      const nl = q.linhas.length;
      const y0 = (nl ? 26 + nl * (CEL + 6) + (q.modo !== "palavras" ? 12 : 0) : 0) + 28;
      let maxP = 0, col = 0;
      if (q.raiz != null) {
        if (q.modo === "palavras") {
          // folhas em colunas sucessivas; cada nó acima do meio dos filhos
          const vai = (id, d) => {
            maxP = Math.max(maxP, d);
            const cs = Object.keys(n[id].f).sort();
            let x;
            if (!cs.length) x = col++;
            else {
              const xs = cs.map((c) => { arestas.push([id, n[id].f[c], c]); return vai(n[id].f[c], d + 1); });
              x = (xs[0] + xs[xs.length - 1]) / 2;
            }
            pos.set(id, { x: MX + x * DX, y: y0 + d * DY });
            return x;
          };
          vai(q.raiz, 0);
        } else {
          // em ordem: cada nó na sua coluna
          const vai = (id, d) => {
            if (id == null) return;
            maxP = Math.max(maxP, d);
            if (!n[id].x) { if (n[id].e != null) arestas.push([id, n[id].e, "0"]); vai(n[id].e, d + 1); }
            pos.set(id, { x: MX + col++ * DX, y: y0 + d * DY });
            if (!n[id].x) { if (n[id].d != null) arestas.push([id, n[id].d, "1"]); vai(n[id].d, d + 1); }
          };
          vai(q.raiz, 0);
        }
      }
      let larg = MX * 2 + Math.max(col - 1, 0) * DX;
      q.linhas.forEach((l) => { larg = Math.max(larg, MX + 60 + l.d.length * CEL + 20); });
      return { pos, arestas, y0, w: Math.max(larg, 300), h: y0 + maxP * DY + 34 };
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
      const o = [], n = q.nos, bin = q.modo !== "palavras";
      // linhas de dígitos (a chave em uso)
      let y = 14;
      if (q.linhas.length && bin) {
        for (let i = 0; i < q.linhas[0].d.length; i++)
          o.push(`<text class="dig-ind" x="${MX + 60 + i * CEL + CEL / 2}" y="${y + 6}">${i + 1}</text>`);
        y += 12;
      }
      q.linhas.forEach((l) => {
        o.push(`<text class="dig-nome" x="${MX + 52}" y="${y + CEL / 2 + 1}">${l.rot}</text>`);
        l.d.forEach((c, i) => {
          const x = MX + 60 + i * CEL;
          o.push(`<g class="dig-cel ${l.marca[i] || ""}"><rect x="${x}" y="${y}" width="${CEL}" height="${CEL}"/>` +
            `<text x="${x + CEL / 2}" y="${y + CEL / 2 + 1}">${c}</text></g>`);
        });
        y += CEL + 6;
      });
      alvo.arestas.forEach(([a, b, rot]) => {
        const p = pos.get(a), f = pos.get(b);
        if (!p || !f) return;
        const op = Math.min(p.a, f.a);
        o.push(`<line class="abb-aresta" x1="${p.x}" y1="${p.y}" x2="${f.x}" y2="${f.y}" style="opacity:${op}"/>`);
        if (q.modo !== "patricia") {
          const mx = (p.x + f.x) / 2, my = (p.y + f.y) / 2;
          const dx = f.x < p.x ? -8 : f.x > p.x ? 8 : 9;
          o.push(`<text class="dig-ramo" x="${mx + dx}" y="${my - 2}" style="opacity:${op}">${rot}</text>`);
        }
      });
      pos.forEach((p, id) => {
        const c = q.cores[id] || "", no = n[id];
        if (no.x) {
          const lw = Math.max(28, no.nome.length * 8 + 10);
          o.push(`<g class="abb-no dig-ext ${c}" style="opacity:${p.a}"><title>${no.nome} = ${no.b}</title>` +
            `<rect x="${p.x - lw / 2}" y="${p.y - 12}" width="${lw}" height="24"/><text x="${p.x}" y="${p.y}">${no.nome}</text></g>`);
        } else {
          const txt = q.modo === "patricia" ? no.index : q.modo === "palavras" && no.fim ? "*" : "";
          o.push(`<g class="abb-no ${c}${no.fim ? " dig-fim" : ""}" style="opacity:${p.a}"><circle cx="${p.x}" cy="${p.y}" r="${R}"/>` +
            `<text x="${p.x}" y="${p.y + (txt === "*" ? 4 : 0)}">${txt}</text></g>`);
        }
        if (q.rotulos[id]) o.push(`<text class="rn-rotulo" x="${p.x}" y="${p.y - R - 5}">${q.rotulos[id]}</text>`);
      });
      if (q.raiz == null) o.push(`<text class="abb-vazia" x="${w / 2}" y="${h - 30}">árvore vazia</text>`);
      return o.join("");
    }
  }

  // ------------------------------------------------------------- montagem
  function cria(div) {
    const modo = div.dataset.modo || "palavras";
    const nbits = Number(div.dataset.bits) || 6;
    const ascii = div.dataset.codigo === "ascii";

    // chave dos modos binários: {nome, b} ou {erro}
    const chave = (tok) => {
      let nome = tok, b = null;
      const m = tok.match(/^([^=]+)=([01]+)$/);
      if (m) { nome = m[1]; b = m[2]; }
      else if (/^[01]+$/.test(tok) && tok.length === nbits) b = tok;
      else if (/^[A-Za-z]$/.test(tok)) {
        nome = tok.toUpperCase();
        if (ascii) b = (nome.charCodeAt(0) % (1 << nbits)).toString(2).padStart(nbits, "0");
        else b = LIVRO[nome] || null;
        if (!b) return { erro: `A letra ${nome} não está na tabela do livro: escreva os bits, por exemplo ${nome}=010101.` };
      }
      if (!b || b.length !== nbits) return { erro: `"${tok}" não é uma chave de ${nbits} bits (use uma letra, os bits ou nome=bits).` };
      return { nome, b };
    };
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
        if (op === "listar") { if (modo === "palavras") g.listaPalavras(); continue; }
        if (modo === "palavras") {
          const w = String(x).toLowerCase();
          if (op === "inserir") g.inserePalavra(w); else if (op === "buscar") g.buscaPalavra(w);
          else if (op === "remover") g.retiraPalavra(w);
          continue;
        }
        const k = chave(String(x));
        if (k.erro) { g.quadro(k.erro); continue; }
        if (modo === "trie") { if (op === "inserir") g.insereTrie(k); else if (op === "buscar") g.pesquisaTrie(k); }
        else if (op === "inserir") g.insere(k); else if (op === "buscar") g.pesquisa(k);
        else if (op === "remover") g.retira(k);
      }
    };

    const g0 = new Gerador({ nos: {}, raiz: null, prox: 0 }, modo, nbits);
    g0.rapido = true;
    g0.limpar();
    aplica(g0, (div.dataset.valores || "").split(/\s+/).filter(Boolean).map((x) => ["inserir", x]));
    const estado = { nos: g0.nos, raiz: g0.raiz, prox: g0.prox };

    let rep;
    const executa = (lista, tocar) => {
      const g = new Gerador(rep.quadros.length ? rep.ultimo : estado, modo, nbits);
      g.quadro(modo === "palavras" ? "Árvore digital de caracteres."
        : modo === "trie" ? `Árvore digital binária (trie), com chaves de ${nbits} bits.` : `Árvore PATRICIA, com chaves de ${nbits} bits.`);
      aplica(g, lista);
      const f = g.q[g.q.length - 1];
      g.q.push(Object.assign({}, f, { msg: "Fim.", cores: {}, rotulos: {}, linhas: [] }));
      g.q.forEach((q) => { q.extra = conta(q); });
      rep.define(g.q, tocar);
    };

    rep = new Reprodutor(div, {
      desenha: null,
      formulario(f) {
        const ent = el("input", "sim-valor-ent", null, f);
        ent.type = "text";
        ent.placeholder = modo === "palavras" ? "palavras, ex.: casa caso" : "chaves, ex.: B J K=100010";
        ent.setAttribute("aria-label", modo === "palavras" ? "Palavras" : "Chaves");
        const faz = (op) => () => {
          const v = ent.value.split(/\s+/).filter(Boolean);
          if (v.length) executa(v.map((x) => [op, x]), true);
        };
        botao(f, "Inserir", faz("inserir"), "sim-principal");
        botao(f, "Buscar", faz("buscar"));
        if (modo !== "trie") botao(f, "Remover", faz("remover"));
        if (modo === "palavras") botao(f, "Listar", () => executa([["listar"]], true));
        el("span", "sim-sep", "|", f);
        botao(f, "Limpar", () => executa([["limpar"]], true));
        ent.addEventListener("keydown", (e) => { if (e.key === "Enter") faz("inserir")(); });
      },
    });
    rep.op.desenha = desenho(rep.area);
    executa(ops(div.dataset.roteiro), false);
    return rep;
  }

  window.SimDigital = { Gerador, LIVRO };   // para testes
  montaTodos("sim-digital", cria);
})();
