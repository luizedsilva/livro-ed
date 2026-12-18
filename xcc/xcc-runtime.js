// =========================================================================
// xcc-runtime.js — compila e executa programas em C no navegador.
//
// Usa o compilador xcc (https://github.com/tyfkda/xcc, licença MIT),
// compilado para WebAssembly (cc.wasm), e a biblioteca C dele (xcc-fs.json:
// cabeçalhos em /usr/include, wcrt0.a e wlibc.a em /usr/lib). O compilador
// e os programas que ele gera usam WASI (wasi_snapshot_preview1); este
// arquivo implementa as chamadas necessárias sobre um sistema de arquivos em
// memória, com a raiz "/" pré-aberta no descritor 3.
//
//   const cc = await XccRuntime.carregar(base);   // base: pasta de cc.wasm
//   (ou carregar({cc: "<base64>", fs: {...}}), com os dados de xcc-dados.js,
//   para páginas abertas do disco, em que o fetch não funciona)
//   const r = await cc.compilar(codigoC);          // {ok, wasm, mensagens}
//   const codigo = await cc.executar(r.wasm, {entrada, saida, erro, pedeEntrada});
//
// Funciona no navegador e no Node (para testes).
// =========================================================================
(function fabrica(raiz) {
  "use strict";

  const enc = new TextEncoder();
  const dec = new TextDecoder();

  // códigos de erro WASI
  const OK = 0, EBADF = 8, EEXIST = 20, EINVAL = 28, EISDIR = 31, ENOENT = 44, ENOSYS = 52, ENOTDIR = 54;

  class Fim extends Error {            // proc_exit / exit(n)
    constructor(codigo) { super("exit " + codigo); this.codigo = codigo; }
  }

  // ------------------------------------------------- sistema de arquivos
  class Arquivos {
    constructor(mapa) { this.arqs = new Map(mapa || []); }   // caminho -> Uint8Array
    le(c) { return this.arqs.get(c); }
    grava(c, d) { this.arqs.set(c, typeof d === "string" ? enc.encode(d) : d); }
    apaga(c) { return this.arqs.delete(c); }
    ehDir(c) {
      if (c === "/") return true;
      const p = c.endsWith("/") ? c : c + "/";
      for (const k of this.arqs.keys()) if (k.startsWith(p)) return true;
      return false;
    }
    copia() { return new Arquivos(this.arqs); }
  }

  function normaliza(caminho) {
    const partes = [];
    for (const p of caminho.split("/")) {
      if (p === "" || p === ".") continue;
      if (p === "..") partes.pop(); else partes.push(p);
    }
    return "/" + partes.join("/");
  }

  // ------------------------------------------------------------- processo
  // Executa um módulo WASI (_start) com argv, stdin, stdout e stderr.
  async function rodaWasi(wasm, arquivos, opcoes) {
    const o = opcoes || {};
    const args = (o.args || ["a.out"]).map((a) => enc.encode(a));
    let memoria = null;
    const fds = new Map();           // fd -> {caminho, pos, dir}
    fds.set(3, { caminho: "/", pos: 0, dir: true });
    let proximoFd = 4;
    let entrada = enc.encode(o.entrada || "");
    let posEntrada = 0;

    const u8 = () => new Uint8Array(memoria.buffer);
    const dv = () => new DataView(memoria.buffer);
    const str = (p, n) => dec.decode(new Uint8Array(memoria.buffer, p, n));
    const caminhoDe = (dirfd, p, n) => {
      const d = fds.get(dirfd);
      const rel = str(p, n);
      return normaliza(rel.startsWith("/") ? rel : (d ? d.caminho : "/") + "/" + rel);
    };
    const iovecs = (p, n) => {
      const v = dv(), lista = [];
      for (let i = 0; i < n; i++) lista.push([v.getUint32(p + 8 * i, true), v.getUint32(p + 8 * i + 4, true)]);
      return lista;
    };
    const filestat = (buf, tipo, tam) => {
      const v = dv();
      for (let i = 0; i < 64; i += 4) v.setUint32(buf + i, 0, true);
      v.setUint8(buf + 16, tipo);
      v.setBigUint64(buf + 24, 1n, true);
      v.setBigUint64(buf + 32, BigInt(tam), true);
    };
    const leStdin = (max) => {
      if (posEntrada >= entrada.length && o.pedeEntrada) {
        const linha = o.pedeEntrada();      // síncrono (prompt)
        if (linha != null) {
          entrada = enc.encode(linha + "\n");
          posEntrada = 0;
          if (o.eco) o.eco(linha + "\n");
        }
      }
      const k = Math.min(max, entrada.length - posEntrada);
      const r = entrada.subarray(posEntrada, posEntrada + k);
      posEntrada += k;
      return r;
    };

    const wasi = {
      args_sizes_get(pArgc, pTam) {
        dv().setUint32(pArgc, args.length, true);
        dv().setUint32(pTam, args.reduce((s, a) => s + a.length + 1, 0), true);
        return OK;
      },
      args_get(pArgv, pStr) {
        let d = 0;
        args.forEach((a, i) => {
          dv().setUint32(pArgv + 4 * i, pStr + d, true);
          u8().set(a, pStr + d);
          u8()[pStr + d + a.length] = 0;
          d += a.length + 1;
        });
        return OK;
      },
      environ_sizes_get(pN, pTam) { dv().setUint32(pN, 0, true); dv().setUint32(pTam, 0, true); return OK; },
      environ_get() { return OK; },
      fd_prestat_get(fd, buf) {
        if (fd !== 3) return EBADF;
        dv().setUint8(buf, 0);
        dv().setUint32(buf + 4, 1, true);
        return OK;
      },
      fd_prestat_dir_name(fd, p, n) {
        if (fd !== 3) return EBADF;
        if (n >= 1) u8()[p] = 47;   // "/"
        return OK;
      },
      fd_write(fd, pIov, nIov, pEscritos) {
        let total = 0;
        const d = fds.get(fd);
        for (const [p, n] of iovecs(pIov, nIov)) {
          const pedaco = u8().slice(p, p + n);
          if (fd === 1 || fd === 2) {
            const f = fd === 1 ? o.saida : (o.erro || o.saida);
            if (f) f(dec.decode(pedaco, { stream: true }));
          } else if (d && !d.dir) {
            const antigo = arquivos.le(d.caminho) || new Uint8Array(0);
            const novo = new Uint8Array(Math.max(antigo.length, d.pos + n));
            novo.set(antigo);
            novo.set(pedaco, d.pos);
            arquivos.grava(d.caminho, novo);
            d.pos += n;
          } else return EBADF;
          total += n;
        }
        dv().setUint32(pEscritos, total, true);
        return OK;
      },
      fd_read(fd, pIov, nIov, pLidos) {
        let total = 0;
        const d = fds.get(fd);
        for (const [p, n] of iovecs(pIov, nIov)) {
          let pedaco;
          if (fd === 0) {
            pedaco = leStdin(n);
          } else if (d && !d.dir) {
            const dados = arquivos.le(d.caminho) || new Uint8Array(0);
            pedaco = dados.subarray(d.pos, Math.min(dados.length, d.pos + n));
            d.pos += pedaco.length;
          } else return EBADF;
          u8().set(pedaco, p);
          total += pedaco.length;
          if (pedaco.length < n) break;
        }
        dv().setUint32(pLidos, total, true);
        return OK;
      },
      fd_seek(fd, desl, onde, pNova) {
        const d = fds.get(fd);
        if (!d || d.dir) return fd <= 2 ? OK : EBADF;
        const tam = (arquivos.le(d.caminho) || []).length;
        const x = Number(desl);
        d.pos = onde === 0 ? x : onde === 1 ? d.pos + x : tam + x;
        dv().setBigUint64(pNova, BigInt(d.pos), true);
        return OK;
      },
      fd_close(fd) { fds.delete(fd); return OK; },
      fd_fdstat_get(fd, buf) {
        const v = dv();
        for (let i = 0; i < 24; i += 4) v.setUint32(buf + i, 0, true);
        v.setUint8(buf, fd <= 2 ? 2 : (fds.get(fd) || {}).dir ? 3 : 4);
        return OK;
      },
      fd_filestat_get(fd, buf) {
        if (fd <= 2) { filestat(buf, 2, 0); return OK; }
        const d = fds.get(fd);
        if (!d) return EBADF;
        filestat(buf, d.dir ? 3 : 4, d.dir ? 0 : (arquivos.le(d.caminho) || []).length);
        return OK;
      },
      path_filestat_get(dirfd, flags, p, n, buf) {
        const c = caminhoDe(dirfd, p, n);
        const dados = arquivos.le(c);
        if (dados) { filestat(buf, 4, dados.length); return OK; }
        if (arquivos.ehDir(c)) { filestat(buf, 3, 0); return OK; }
        return ENOENT;
      },
      path_open(dirfd, dirflags, p, n, oflags, rb, ri, fdflags, pFd) {
        const c = caminhoDe(dirfd, p, n);
        const existe = arquivos.le(c) !== undefined;
        if (!existe && arquivos.ehDir(c)) {
          const fd = proximoFd++;
          fds.set(fd, { caminho: c, pos: 0, dir: true });
          dv().setUint32(pFd, fd, true);
          return OK;
        }
        if (oflags & 2) return ENOTDIR;                  // O_DIRECTORY
        if (existe && (oflags & 4)) return EEXIST;       // O_EXCL
        if (!existe && !(oflags & 1)) return ENOENT;     // sem O_CREAT
        if (!existe || (oflags & 8)) arquivos.grava(c, new Uint8Array(0)); // O_TRUNC
        const fd = proximoFd++;
        fds.set(fd, { caminho: c, pos: fdflags & 1 ? arquivos.le(c).length : 0, dir: false });
        dv().setUint32(pFd, fd, true);
        return OK;
      },
      path_unlink_file(dirfd, p, n) {
        const c = caminhoDe(dirfd, p, n);
        if (arquivos.ehDir(c) && !arquivos.le(c)) return EISDIR;
        return arquivos.apaga(c) ? OK : ENOENT;
      },
      random_get(p, n) {
        const b = new Uint8Array(memoria.buffer, p, n);
        if (raiz.crypto && raiz.crypto.getRandomValues) raiz.crypto.getRandomValues(b);
        else for (let i = 0; i < n; i++) b[i] = Math.floor(Math.random() * 256);
        return OK;
      },
      clock_time_get(id, prec, pT) {
        dv().setBigUint64(pT, BigInt(Date.now()) * 1000000n, true);
        return OK;
      },
      proc_exit(codigo) { throw new Fim(codigo); },
    };

    const modulo = await WebAssembly.compile(wasm);
    const imports = { wasi_snapshot_preview1: {} };
    for (const imp of WebAssembly.Module.imports(modulo)) {
      const tab = imports[imp.module] || (imports[imp.module] = {});
      if (imp.module === "wasi_snapshot_preview1" && wasi[imp.name]) tab[imp.name] = wasi[imp.name];
      else if (imp.kind === "function") tab[imp.name] = () => ENOSYS;
    }
    const inst = await WebAssembly.instantiate(modulo, imports);
    memoria = inst.exports.memory;
    try {
      inst.exports._start();
      return 0;
    } catch (e) {
      if (e instanceof Fim) return e.codigo;
      throw e;
    }
  }

  // ------------------------------------------------------------ compilador
  function decodifica64(s) {
    if (typeof atob === "function") {
      const b = atob(s), r = new Uint8Array(b.length);
      for (let i = 0; i < b.length; i++) r[i] = b.charCodeAt(i);
      return r;
    }
    return new Uint8Array(Buffer.from(s, "base64"));
  }

  class Xcc {
    // fsJson: {"/usr/include/stdio.h": "texto", "/usr/lib/wlibc.a": {"base64": "..."}}
    constructor(cc, fsJson) {
      this.base = new Arquivos();
      for (const [c, v] of Object.entries(fsJson)) {
        this.base.grava(c, typeof v === "string" ? v : decodifica64(v.base64));
      }
      this.base.grava("/usr/bin/cc", cc);
      this.cc = cc;
    }

    async compilar(codigo, nome) {
      nome = nome || "main.c";
      const arqs = this.base.copia();
      arqs.grava("/home/" + nome, codigo);
      let mensagens = "";
      const msg = (t) => { mensagens += t; };
      let codigoSaida;
      try {
        codigoSaida = await rodaWasi(this.cc, arqs, {
          // pilha de 1 MB (o padrão do xcc, 8 KB, não comporta vetores locais grandes)
          args: ["/usr/bin/cc", "--stack-size=1048576", "-o", "/home/a.wasm", "/home/" + nome],
          saida: msg, erro: msg,
        });
      } catch (e) {
        return { ok: false, wasm: null, mensagens: mensagens + "\nerro interno do compilador: " + e.message };
      }
      const wasm = arqs.le("/home/a.wasm");
      return { ok: codigoSaida === 0 && !!wasm, wasm, mensagens: mensagens.replace(/\/home\//g, "") };
    }

    executar(wasm, opcoes) {
      const o = Object.assign({ args: ["programa"] }, opcoes);
      return rodaWasi(wasm, new Arquivos(), o);
    }
  }

  async function carregar(base) {
    if (base && typeof base === "object") {            // dados já em memória
      return new Xcc(typeof base.cc === "string" ? decodifica64(base.cc) : base.cc, base.fs);
    }
    base = base || "";
    if (base && !base.endsWith("/")) base += "/";
    if (typeof process === "object" && process.versions && process.versions.node) {
      const fs = require("fs");                         // Node (testes)
      return new Xcc(fs.readFileSync(base + "cc.wasm"),
        JSON.parse(fs.readFileSync(base + "xcc-fs.json", "utf8")));
    }
    const [cc, fsJson] = await Promise.all([
      fetch(base + "cc.wasm").then((r) => r.arrayBuffer()),
      fetch(base + "xcc-fs.json").then((r) => r.json()),
    ]);
    return new Xcc(new Uint8Array(cc), fsJson);
  }

  // Código-fonte deste arquivo, para montar um worker a partir de um blob
  // (páginas abertas do disco não podem criar workers a partir de arquivos).
  const api = { carregar, Fim, fonte: "(" + fabrica + ")(self);\n" };
  if (typeof module === "object" && module.exports) module.exports = api;
  else raiz.XccRuntime = api;
})(typeof window !== "undefined" ? window : globalThis);
