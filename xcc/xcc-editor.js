// xcc-editor.js — transforma cada <div class="xcc"><pre>código C</pre></div>
// num editor (CodeMirror 5, modo text/x-csrc) com os botões Executar,
// Parar e Restaurar, a entrada do programa (stdin) e o terminal.
//
// Atributos do div: data-entrada (stdin inicial), data-altura (CSS).
// Todos os editores da página compartilham um worker (xcc-worker.js),
// carregado da mesma pasta deste arquivo.
(function () {
  "use strict";

  const BASE = (document.currentScript && document.currentScript.src || "").replace(/[^/]*$/, "");
  let worker = null, ativo = null;   // ativo: editor cuja execução está em curso

  const DO_DISCO = location.protocol === "file:";

  function script(nome) {
    return new Promise((ok, falha) => {
      const s = document.createElement("script");
      s.src = BASE + nome;
      s.onload = ok;
      s.onerror = () => falha(new Error("não foi possível carregar " + nome));
      document.head.append(s);
    });
  }

  // Por HTTP, o worker é o arquivo xcc-worker.js. Numa página aberta do disco
  // (file://), o navegador não cria workers a partir de arquivos nem deixa
  // usar fetch: os scripts são carregados na página e o worker é montado a
  // partir de um blob, recebendo os dados do compilador por mensagem.
  async function novoWorker() {
    if (!DO_DISCO) {
      worker = new Worker(BASE + "xcc-worker.js");
    } else {
      if (!window.XCC_DADOS) {
        await Promise.all([script("xcc-runtime.js"), script("xcc-worker.js"), script("xcc-dados.js")]);
      }
      const fonte = window.XccRuntime.fonte + "\n(" + window.xccTrabalhador + ")(self);\n";
      const url = URL.createObjectURL(new Blob([fonte], { type: "text/javascript" }));
      worker = new Worker(url);
      worker.postMessage({ dados: window.XCC_DADOS });
    }
    worker.onmessage = (ev) => { if (ativo) ativo.mensagem(ev.data); };
    worker.onerror = (ev) => {
      if (ativo) ativo.mensagem({ tipo: "falha", mensagem: ev.message || "erro no worker" });
    };
  }

  function el(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto != null) e.textContent = texto;
    return e;
  }

  function monta(div) {
    if (div.dataset.montado) return;
    div.dataset.montado = "1";
    const pre = div.querySelector("pre");
    const original = (pre ? pre.textContent : "").replace(/\n+$/, "");
    const entradaInicial = div.dataset.entrada || "";
    // código de outros blocos, compilado antes deste (atributo inclui)
    const prefixo = div.dataset.inclui ? div.dataset.inclui.replace(/\n*$/, "\n") : "";
    const linhasPrefixo = prefixo ? prefixo.split("\n").length - 1 : 0;
    div.textContent = "";

    // barra
    const barra = el("div", "xcc-barra");
    const executar = el("button", "xcc-executar", "▶ Executar");
    const parar = el("button", "xcc-parar", "■ Parar");
    const restaurar = el("button", "xcc-restaurar", "↺ Restaurar");
    const copiar = el("button", "xcc-copiar", "⧉ Copiar");
    const estado = el("span", "xcc-estado");
    executar.title = "Compilar e executar (Ctrl+Enter)";
    restaurar.title = "Voltar ao código original do livro";
    copiar.title = "Copiar o programa que está no editor";
    parar.disabled = true;
    barra.append(executar, parar, restaurar, copiar, estado);
    copiar.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(editor.getValue());
        copiar.textContent = "✓ Copiado";
      } catch (e) {
        copiar.textContent = "Não copiou";
      }
      setTimeout(() => { copiar.textContent = "⧉ Copiar"; }, 1500);
    });

    // editor
    const areaEditor = el("div", "xcc-editor");
    div.append(barra);
    if (prefixo) {
      const nota = el("div", "xcc-inclui", "Na compilação, as declarações e funções apresentadas antes, no texto (" +
        linhasPrefixo + " linhas, ocultas aqui), entram no lugar do comentário “incluir aqui”.");
      div.append(nota);
    }
    div.append(areaEditor);
    let editor;
    if (window.CodeMirror) {
      editor = CodeMirror(areaEditor, {
        value: original, mode: "text/x-csrc", lineNumbers: true,
        indentUnit: 4, tabSize: 4, matchBrackets: true, viewportMargin: Infinity,
        extraKeys: { "Ctrl-Enter": () => roda(), "Cmd-Enter": () => roda() },
      });
      if (div.dataset.altura) editor.setSize(null, div.dataset.altura);
    } else {                         // sem CodeMirror: textarea simples
      const ta = el("textarea", "xcc-textarea");
      ta.value = original;
      ta.rows = Math.min(30, original.split("\n").length + 1);
      areaEditor.append(ta);
      editor = { getValue: () => ta.value, setValue: (v) => { ta.value = v; }, clearGutter() {}, removeLineClass() {}, addLineClass() {}, lineCount: () => 0 };
    }

    // entrada e terminal
    const rotEntrada = el("label", "xcc-rotulo", "Entrada do programa (o que seria digitado no teclado):");
    const entrada = el("textarea", "xcc-entrada");
    entrada.rows = Math.max(1, Math.min(4, entradaInicial.split("\n").length));
    entrada.value = entradaInicial;
    entrada.spellcheck = false;
    rotEntrada.append(entrada);
    const terminal = el("pre", "xcc-terminal");
    terminal.setAttribute("aria-live", "polite");
    div.append(rotEntrada, terminal);

    let marcadas = [];
    function limpaMarcas() {
      marcadas.forEach((l) => editor.removeLineClass(l, "background", "xcc-linha-erro"));
      marcadas = [];
    }
    // as linhas das mensagens contam o código incluído: desconta
    // O código incluído entra logo depois da linha com o comentário
    // "incluir aqui" (ou no começo, se não houver esse comentário).
    let ponto = 0;
    function monta() {
      const linhas = editor.getValue().split("\n");
      if (!prefixo) return linhas.join("\n");
      const k = linhas.findIndex((l) => /incluir aqui/i.test(l));
      ponto = k + 1;
      return linhas.slice(0, ponto).join("\n") + (ponto ? "\n" : "") + prefixo + linhas.slice(ponto).join("\n");
    }
    function ajustaLinhas(msgs) {
      if (!linhasPrefixo) return msgs;
      return msgs.replace(/main\.c\((\d+)\)/g, (t, n) => {
        n = Number(n);
        if (n <= ponto) return t;
        if (n <= ponto + linhasPrefixo) return "código incluído(" + (n - ponto) + ")";
        return "main.c(" + (n - linhasPrefixo) + ")";
      });
    }
    function marcaErros(msgs) {
      const re = /main\.c\((\d+)\)/g;
      let m;
      while ((m = re.exec(msgs))) {
        const l = Number(m[1]) - 1;
        if (l >= 0 && l < editor.lineCount()) { editor.addLineClass(l, "background", "xcc-linha-erro"); marcadas.push(l); }
      }
    }
    function escreve(txt, classe) {
      const s = el("span", classe, txt);
      terminal.append(s);
      terminal.scrollTop = terminal.scrollHeight;
    }
    function termina(texto) {
      ativo = null;
      executar.disabled = false;
      parar.disabled = true;
      estado.textContent = texto || "";
    }

    const api = {
      mensagem(m) {
        if (m.tipo === "pronto") estado.textContent = "compilando…";
        else if (m.tipo === "compilado") {
          if (!m.ok) {
            escrever_erro_compilacao(ajustaLinhas(m.mensagens));
            termina("erro de compilação");
          } else {
            if (m.mensagens) escreve(ajustaLinhas(m.mensagens), "xcc-aviso");
            estado.textContent = "executando…";
          }
        } else if (m.tipo === "saida") escreve(m.texto, m.erro ? "xcc-erro" : null);
        else if (m.tipo === "fim") {
          if (m.codigo !== 0) escreve("\n[programa terminou com código " + m.codigo + "]", "xcc-info");
          termina("concluído em " + Math.round(m.ms) + " ms");
        } else if (m.tipo === "falha") {
          escreve(m.mensagem + "\n", "xcc-erro");
          termina("falha");
        }
      },
    };
    function escrever_erro_compilacao(msgs) {
      escreve("Erro de compilação:\n" + msgs, "xcc-erro");
      marcaErros(msgs);
    }

    async function roda() {
      if (ativo) return;
      ativo = api;
      limpaMarcas();
      terminal.textContent = "";
      terminal.classList.add("xcc-visivel");
      executar.disabled = true;
      parar.disabled = false;
      estado.textContent = "carregando o compilador…";
      let e = entrada.value;
      if (e && !e.endsWith("\n")) e += "\n";
      try {
        if (!worker) await novoWorker();
      } catch (erro) {
        worker = null;
        api.mensagem({ tipo: "falha", mensagem: "Não foi possível iniciar o compilador (" +
          (erro.message || erro) + ").\nAbra o livro pelo site ou com quarto preview." });
        return;
      }
      worker.postMessage({ codigo: monta(), entrada: e });
    }
    executar.onclick = roda;
    parar.onclick = () => {
      if (!ativo) return;
      if (worker) worker.terminate();
      worker = null;
      escreve("\n[execução interrompida]", "xcc-info");
      termina("interrompido");
    };
    restaurar.onclick = () => {
      editor.setValue(original);
      entrada.value = entradaInicial;
      limpaMarcas();
    };
  }

  function montaTodos() { document.querySelectorAll("div.xcc").forEach(monta); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montaTodos);
  else montaTodos();
  window.XccEditor = { monta, montaTodos };
})();
