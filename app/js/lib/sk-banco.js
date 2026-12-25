/* =========================================================================
   sk-banco.js (13/12-A) · 🗄 BANCO + 🔐 COFRE para os seus apps em HTML
   Tabelas FIXAS (uma para cada coisa: clientes, processos, modelos…), no próprio
   aparelho (IndexedDB) — funciona em PWA, APK e sem internet.
   No Playground do Mini SK funciona igual (passa pelo Mini SK, que guarda).

   const db = SKBanco.abrir('juridico');                 // o nome do seu app
   const id = await db.tabela('clientes').inserir({ nome: 'João', cpf: '…' });
   await db.tabela('clientes').listar();                 // todas as linhas
   await db.tabela('clientes').pegar(id);
   await db.tabela('clientes').atualizar(id, { fone: '…' });   // junta com o que já tinha
   await db.tabela('clientes').apagar(id);
   await db.tabela('clientes').procurar('joão');         // procura o texto em qualquer campo
   await db.tabelas();  await db.exportar();  await db.importar(objeto)

   🔐 Cofre (segredos com senha — a senha nunca é guardada):
   await SKCofre.guardar('juridico', 'chave-gemini', 'sua chave', 'minha senha');
   await SKCofre.abrir('juridico', 'chave-gemini', 'minha senha');   // devolve o segredo
   await SKCofre.lista('juridico');
   ========================================================================= */
(function (G) {
  'use strict';
  if (G.SKBanco) return;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  // dentro do quadro isolado do Playground a origem é "null": aí quem guarda é o Mini SK
  let podeDireto = true;
  try { podeDireto = !!G.indexedDB && (G.parent === G || G.origin !== 'null'); } catch (e) { podeDireto = false; }

  // ── modo direto: IndexedDB, uma "store" (tabela de verdade) para cada tabela ──
  const conexoes = {};
  function abrirIDB(app, tabela) {
    const nome = 'skbanco-' + app;
    return new Promise((ok, erro) => {
      const r = G.indexedDB.open(nome);
      r.onerror = () => erro(r.error);
      r.onsuccess = () => {
        const db = r.result;
        if (!tabela || db.objectStoreNames.contains(tabela)) return ok(db);
        const v = db.version + 1; db.close();
        const r2 = G.indexedDB.open(nome, v);
        r2.onupgradeneeded = () => { if (!r2.result.objectStoreNames.contains(tabela)) r2.result.createObjectStore(tabela, { keyPath: 'id' }); };
        r2.onsuccess = () => ok(r2.result); r2.onerror = () => erro(r2.error);
        r2.onblocked = () => erro(new Error('o banco está aberto em outra aba — feche e tente de novo'));
      };
    });
  }
  async function op(app, operacao, tabela, args) {
    if (operacao === 'tabelas' || operacao === 'exportar') {
      const db = await abrirIDB(app); const nomes = [...db.objectStoreNames];
      if (operacao === 'tabelas') { db.close(); return nomes; }
      const out = {}; for (const t of nomes) out[t] = await new Promise((ok, erro) => { const q = db.transaction(t).objectStore(t).getAll(); q.onsuccess = () => ok(q.result); q.onerror = () => erro(q.error); });
      db.close(); return out;
    }
    if (/^(criarTabela|apagarTabela)$/.test(operacao) && !/^[\w\-À-ú ]{1,60}$/.test(tabela || '')) throw new Error('nome de tabela inválido: ' + tabela);
    if (operacao === 'criarTabela') { (await abrirIDB(app, tabela)).close(); return true; }
    if (operacao === 'apagarTabela') {
      const nomeDB = 'skbanco-' + app; const db0 = await abrirIDB(app); const tem = db0.objectStoreNames.contains(tabela); const v = db0.version + 1; db0.close();
      if (!tem) return false;
      return new Promise((ok, erro) => { const r = G.indexedDB.open(nomeDB, v); r.onupgradeneeded = () => r.result.deleteObjectStore(tabela); r.onsuccess = () => { r.result.close(); ok(true); }; r.onerror = () => erro(r.error); r.onblocked = () => erro(new Error('o banco está aberto em outra aba — feche e tente de novo')); });
    }
    if (operacao === 'apagarApp') return new Promise((ok) => { const q = G.indexedDB.deleteDatabase('skbanco-' + app); q.onsuccess = q.onerror = q.onblocked = () => ok(true); });
    if (!/^[\w\-À-ú ]{1,60}$/.test(tabela || '')) throw new Error('nome de tabela inválido: ' + tabela);
    const db = await abrirIDB(app, tabela);
    const modo = /^(listar|pegar|procurar)$/.test(operacao) ? 'readonly' : 'readwrite';
    const st = db.transaction(tabela, modo).objectStore(tabela);
    const p = (q) => new Promise((ok, erro) => { q.onsuccess = () => ok(q.result); q.onerror = () => erro(q.error); });
    try {
      if (operacao === 'listar') return await p(st.getAll());
      if (operacao === 'pegar') return (await p(st.get(args[0]))) || null;
      if (operacao === 'inserir') { const o = Object.assign({}, args[0]); o.id = o.id || uid(); o.criado = o.criado || Date.now(); o.mudado = Date.now(); await p(st.put(o)); return o.id; }
      if (operacao === 'atualizar') { const v = await p(st.get(args[0])); if (!v) throw new Error('não achei a linha ' + args[0]); const o = Object.assign(v, args[1], { id: args[0], mudado: Date.now() }); await p(st.put(o)); return o; }
      if (operacao === 'apagar') { await p(st.delete(args[0])); return true; }
      if (operacao === 'limpar') { await p(st.clear()); return true; }
      if (operacao === 'procurar') { const q = String(args[0] || '').toLowerCase(); return (await p(st.getAll())).filter((o) => JSON.stringify(o).toLowerCase().includes(q)); }
      if (operacao === 'guardarVarios') { for (const o of args[0]) { o.id = o.id || uid(); await p(st.put(o)); } return args[0].length; }
      throw new Error('operação desconhecida: ' + operacao);
    } finally { db.close(); }
  }

  // ── modo ponte: dentro do Playground (caixa isolada), quem guarda é o Mini SK ──
  let n = 0; const esperando = {};
  if (!podeDireto) G.addEventListener('message', (e) => { const d = e.data; if (!d || !d.skBancoR || !esperando[d.n]) return; const w = esperando[d.n]; delete esperando[d.n]; d.ok ? w.ok(d.r) : w.erro(new Error(d.erro)); });
  function ponte(app, operacao, tabela, args) {
    return new Promise((ok, erro) => { const id = ++n; esperando[id] = { ok, erro }; G.parent.postMessage({ skBanco: 1, n: id, app, op: operacao, tabela, args }, '*'); setTimeout(() => { if (esperando[id]) { delete esperando[id]; erro(new Error('o banco não respondeu (abra pelo Playground do Mini SK ou pelo app instalado)')); } }, 8000); });
  }
  const chamar = (app, o, t, a) => podeDireto ? op(app, o, t, a || []) : ponte(app, o, t, a || []);

  function abrir(app) {
    app = String(app || 'meu-app').replace(/[^\w\-]+/g, '-');
    const tabela = (t) => ({
      listar: () => chamar(app, 'listar', t), pegar: (id) => chamar(app, 'pegar', t, [id]), inserir: (o) => chamar(app, 'inserir', t, [o]),
      atualizar: (id, o) => chamar(app, 'atualizar', t, [id, o]), apagar: (id) => chamar(app, 'apagar', t, [id]), limpar: () => chamar(app, 'limpar', t),
      procurar: (txt) => chamar(app, 'procurar', t, [txt])
    });
    return {
      app, tabela, tabelas: () => chamar(app, 'tabelas'),
      criarTabela: (t) => chamar(app, 'criarTabela', t), apagarTabela: (t) => chamar(app, 'apagarTabela', t), exportar: () => chamar(app, 'exportar'),
      importar: async (obj) => { let q = 0; for (const t of Object.keys(obj || {})) if (Array.isArray(obj[t])) q += await chamar(app, 'guardarVarios', t, [obj[t]]); return q; },
      apagarTudo: () => chamar(app, 'apagarApp')
    };
  }
  G.SKBanco = { abrir, _op: op, direto: podeDireto };

  // ── 🔐 Cofre: o segredo é trancado AQUI (AES-GCM + PBKDF2 200 mil voltas) antes de ir para o banco ──
  const te = new TextEncoder(), td = new TextDecoder();
  const b64 = (u8) => btoa(String.fromCharCode.apply(null, u8)), de64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function chave(senha, sal) { const k = await crypto.subtle.importKey('raw', te.encode(senha), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: 200000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
  G.SKCofre = {
    async guardar(app, nome, segredo, senha) {
      if (!senha || senha.length < 4) throw new Error('use uma senha de pelo menos 4 letras');
      const sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      const dado = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await chave(senha, sal), te.encode(segredo)));
      const t = abrir(app).tabela('_cofre'); const velho = await t.pegar(nome); if (velho) await t.apagar(nome);
      return t.inserir({ id: nome, sal: b64(sal), iv: b64(iv), dado: b64(dado) });
    },
    async abrir(app, nome, senha) {
      const r = await abrir(app).tabela('_cofre').pegar(nome); if (!r) return null;
      try { return td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: de64(r.iv) }, await chave(senha, de64(r.sal)), de64(r.dado))); }
      catch (e) { throw new Error('senha errada'); }
    },
    async lista(app) { return (await abrir(app).tabela('_cofre').listar()).map((r) => r.id); },
    apagar: (app, nome) => abrir(app).tabela('_cofre').apagar(nome)
  };
})(typeof window !== 'undefined' ? window : self);
