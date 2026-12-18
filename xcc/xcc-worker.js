// xcc-worker.js — compila e executa o programa fora da página, para que um
// laço infinito não trave o navegador (o botão Parar encerra o worker).
//
// Mensagens recebidas:  {codigo, entrada}
// Mensagens enviadas:   {tipo: "pronto"}
//                       {tipo: "compilado", ok, mensagens, ms}
//                       {tipo: "saida", texto, erro}
//                       {tipo: "fim", codigo, ms}
//                       {tipo: "falha", mensagem}
importScripts("xcc-runtime.js");

const LIMITE_SAIDA = 200000;          // caracteres
let compilador = null;

const pronto = XccRuntime.carregar(self.location.href.replace(/[^/]*$/, ""))
  .then((cc) => { compilador = cc; postMessage({ tipo: "pronto" }); })
  .catch((e) => postMessage({ tipo: "falha", mensagem: "não foi possível carregar o compilador: " + e.message }));

class Excesso extends Error {}

onmessage = async (ev) => {
  await pronto;
  if (!compilador) return;
  const { codigo, entrada } = ev.data;
  try {
    let t = performance.now();
    const r = await compilador.compilar(codigo);
    postMessage({ tipo: "compilado", ok: r.ok, mensagens: r.mensagens, ms: performance.now() - t });
    if (!r.ok) return;

    let escrito = 0;
    let buffer = "", ultimo = performance.now();
    const envia = () => { if (buffer) { postMessage({ tipo: "saida", texto: buffer }); buffer = ""; } };
    const saida = (txt) => {
      escrito += txt.length;
      if (escrito > LIMITE_SAIDA) throw new Excesso();
      buffer += txt;
      const agora = performance.now();
      if (agora - ultimo > 50) { envia(); ultimo = agora; }
    };
    const erro = (txt) => { envia(); postMessage({ tipo: "saida", texto: txt, erro: true }); };

    t = performance.now();
    let cod;
    try {
      cod = await compilador.executar(r.wasm, { entrada, saida, erro });
    } catch (e) {
      envia();
      if (e instanceof Excesso) {
        postMessage({ tipo: "saida", texto: "\n[saída muito longa: execução interrompida]\n", erro: true });
        cod = -1;
      } else {
        // trap do WebAssembly: acesso fora da memória, divisão por zero, recursão sem fim...
        const m = String(e.message || e);
        const explica =
          /out of bounds/.test(m) ? "acesso a memória inválida (ponteiro nulo ou índice fora do vetor?)" :
          /divide by zero|integer divide/.test(m) ? "divisão inteira por zero" :
          /call stack|stack overflow|too much recursion/i.test(m) ? "estouro da pilha (recursão sem caso base?)" :
          /unreachable/.test(m) ? "o programa foi abortado" : m;
        postMessage({ tipo: "saida", texto: "\n[erro de execução: " + explica + "]\n", erro: true });
        cod = -1;
      }
    }
    envia();
    postMessage({ tipo: "fim", codigo: cod, ms: performance.now() - t });
  } catch (e) {
    postMessage({ tipo: "falha", mensagem: String(e.message || e) });
  }
};
