// xcc-worker.js — compila e executa o programa fora da página, para que um
// laço infinito não trave o navegador (o botão Parar encerra o worker).
//
// Mensagens recebidas:  {dados}            (só no worker montado de um blob)
//                       {codigo, entrada}
// Mensagens enviadas:   {tipo: "pronto"}
//                       {tipo: "compilado", ok, mensagens, ms}
//                       {tipo: "saida", texto, erro}
//                       {tipo: "fim", codigo, ms}
//                       {tipo: "falha", mensagem}
//
// Por HTTP, este arquivo é o próprio worker. Numa página aberta do disco
// (file://), xcc-editor.js carrega este arquivo na página e monta o worker
// com o código de xccTrabalhador, de xcc-runtime.js e os dados de xcc-dados.js.
function xccTrabalhador(escopo, base) {
  "use strict";
  const LIMITE_SAIDA = 200000;          // caracteres
  let compilador = null;
  let avisaPronto;
  const pronto = new Promise((r) => { avisaPronto = r; });

  function carrega(origem) {
    escopo.XccRuntime.carregar(origem)
      .then((cc) => { compilador = cc; escopo.postMessage({ tipo: "pronto" }); avisaPronto(); })
      .catch((e) => {
        escopo.postMessage({ tipo: "falha", mensagem: "não foi possível carregar o compilador: " + e.message });
        avisaPronto();
      });
  }
  if (base != null) carrega(base);

  class Excesso extends Error {}

  escopo.onmessage = async (ev) => {
    if (ev.data.dados) { carrega(ev.data.dados); return; }
    await pronto;
    if (!compilador) return;
    const { codigo, entrada } = ev.data;
    const post = (m) => escopo.postMessage(m);
    try {
      let t = performance.now();
      const r = await compilador.compilar(codigo);
      post({ tipo: "compilado", ok: r.ok, mensagens: r.mensagens, ms: performance.now() - t });
      if (!r.ok) return;

      let escrito = 0;
      let buffer = "", ultimo = performance.now();
      const envia = () => { if (buffer) { post({ tipo: "saida", texto: buffer }); buffer = ""; } };
      const saida = (txt) => {
        escrito += txt.length;
        if (escrito > LIMITE_SAIDA) throw new Excesso();
        buffer += txt;
        const agora = performance.now();
        if (agora - ultimo > 50) { envia(); ultimo = agora; }
      };
      const erro = (txt) => { envia(); post({ tipo: "saida", texto: txt, erro: true }); };

      t = performance.now();
      let cod;
      try {
        cod = await compilador.executar(r.wasm, { entrada, saida, erro });
      } catch (e) {
        envia();
        if (e instanceof Excesso) {
          post({ tipo: "saida", texto: "\n[saída muito longa: execução interrompida]\n", erro: true });
        } else {
          // trap do WebAssembly: acesso fora da memória, divisão por zero, recursão sem fim...
          const m = String(e.message || e);
          const explica =
            /out of bounds/.test(m) ? "acesso a memória inválida (ponteiro nulo ou índice fora do vetor?)" :
            /divide by zero|integer divide/.test(m) ? "divisão inteira por zero" :
            /call stack|stack overflow|too much recursion/i.test(m) ? "estouro da pilha (recursão sem caso base?)" :
            /unreachable/.test(m) ? "o programa foi abortado" : m;
          post({ tipo: "saida", texto: "\n[erro de execução: " + explica + "]\n", erro: true });
        }
        cod = -1;
      }
      envia();
      post({ tipo: "fim", codigo: cod, ms: performance.now() - t });
    } catch (e) {
      post({ tipo: "falha", mensagem: String(e.message || e) });
    }
  };
}

// Executado como worker por HTTP: carrega o runtime da mesma pasta.
if (typeof WorkerGlobalScope !== "undefined" && self instanceof WorkerGlobalScope) {
  importScripts("xcc-runtime.js");
  xccTrabalhador(self, self.location.href.replace(/[^/]*$/, ""));
}
