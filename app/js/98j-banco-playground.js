/* =========================================================================
   Mini SK — 98j-banco-playground.js (13/12-D)
   🗄 Banco + 🔐 Cofre para os apps do ▶️ Playground (e para levar no projeto):
   - O Playground roda numa caixa isolada; o SKBanco de dentro pede, e o Mini SK
     guarda de verdade (IndexedDB "skbanco-<app>"), uma tabela fixa para cada coisa.
   - 🗄 Ver os bancos: apps → tabelas → linhas; ⬇ exportar; 🗑 apagar (pergunta antes).
   - ➕ Pôr no projeto: cria lib/sk-banco.js e liga no index.html.
   - 📘 Exemplo: um app pequeno de clientes usando banco + cofre.
   ========================================================================= */
(function (SK) {
  'use strict';
  const SRC = window.SK_BANCO_SRC || '';
  const E = SK.esc;

  // ── a ponte: pedidos que vêm do quadro do Playground ──
  window.addEventListener('message', async (e) => {
    const d = e.data; if (!d || !d.skBanco || !e.source) return;
    const fr = document.getElementById('pg-frame'), big = document.getElementById('pg-big-frame');
    if (e.source !== (fr && fr.contentWindow) && e.source !== (big && big.contentWindow)) return;
    let r, ok = true, erro = '';
    try { r = await window.SKBanco._op(String(d.app || 'meu-app').replace(/[^\w\-]+/g, '-'), d.op, d.tabela, d.args || []); }
    catch (x) { ok = false; erro = x.message || String(x); }
    try { e.source.postMessage({ skBancoR: 1, n: d.n, ok, r, erro }, '*'); } catch (x) {}
  });

  // ── 🗄 painel ──
  async function painel() {
    const w = document.createElement('div'); w.className = 'modal-wrap';
    w.innerHTML = '<div class="modal" style="max-width:720px;width:100%"><div class="panel-head" style="display:flex;gap:6px;align-items:center"><b style="flex:1">🗄 Banco + 🔐 Cofre dos apps</b><button class="icon-btn" data-x="1">✕</button></div>' +
      '<div style="padding:10px;max-height:75vh;overflow:auto" id="bpCorpo"><p class="small muted">⏳ Lendo…</p></div></div>';
    document.body.appendChild(w);
    const corpo = w.querySelector('#bpCorpo');
    const pintar = async () => {
      let apps = [];
      try { apps = (await indexedDB.databases()).map((d) => d.name).filter((n) => n && n.startsWith('skbanco-')).map((n) => n.slice(8)); } catch (x) {}
      const linhas = [];
      for (const a of apps) { const db = SKBanco.abrir(a), ts = await db.tabelas(); const qs = []; for (const t of ts) qs.push(t + ' (' + (await db.tabela(t).listar()).length + ')'); linhas.push([a, ts, qs]); }
      corpo.innerHTML = '<p class="small">Os apps do Playground (e o app instalado) guardam aqui, com <b>uma tabela para cada coisa</b>. Use no seu código: <code>SKBanco.abrir("juridico").tabela("clientes").inserir({…})</code>. Segredos (chaves de IA): <code>SKCofre.guardar(app, nome, segredo, senha)</code>.</p>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0"><button class="btn primary" data-a="exemplo">📘 Abrir o exemplo no Playground</button><button class="btn" data-a="proj">➕ Pôr o banco no projeto</button><button class="btn" data-a="lib">⬇ sk-banco.js</button></div>' +
        (linhas.length ? linhas.map(([a, ts, qs]) => '<div style="border:1px solid var(--line,#333);border-radius:10px;padding:8px;margin:6px 0"><b>📦 ' + E(a) + '</b><div class="small muted">' + (qs.join(' · ') || 'sem tabelas ainda') + '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">' + ts.map((t) => '<button class="btn" data-ver="' + E(a) + '|' + E(t) + '">👁 ' + E(t) + '</button>').join('') + '<button class="btn" data-exp="' + E(a) + '">⬇ Exportar</button><button class="btn" data-imp="' + E(a) + '">⬆ Importar</button><button class="btn" data-del="' + E(a) + '">🗑</button></div></div>').join('')
          : '<p class="small muted">Nenhum app guardou nada ainda. Toque 📘 para ver um exemplo funcionando.</p>') + '<div id="bpVer"></div>';
    };
    await pintar();
    w.addEventListener('click', async (e) => {
      if (e.target.closest('[data-x]') || e.target === w) return w.remove();
      const b = e.target.closest('button'); if (!b) return;
      try {
        if (b.dataset.a === 'exemplo') { w.remove(); abrirExemplo(); }
        if (b.dataset.a === 'proj') porNoProjeto();
        if (b.dataset.a === 'lib') SK.download('sk-banco.js', SRC, 'text/javascript');
        if (b.dataset.ver) { const [a, t] = b.dataset.ver.split('|'); const l = await SKBanco.abrir(a).tabela(t).listar(); corpo.querySelector('#bpVer').innerHTML = '<b>' + E(a) + ' → ' + E(t) + '</b> (' + l.length + ')<pre style="white-space:pre-wrap;font-size:12px;max-height:40vh;overflow:auto">' + E(t === '_cofre' ? l.map((r) => '🔐 ' + r.id + ' (trancado)').join('\n') : JSON.stringify(l.slice(0, 200), null, 1)) + '</pre>'; }
        if (b.dataset.exp) { const o = await SKBanco.abrir(b.dataset.exp).exportar(); SK.download('banco-' + b.dataset.exp + '.json', JSON.stringify(o, null, 1), 'application/json'); }
        if (b.dataset.imp) { const a = b.dataset.imp; const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json'; inp.onchange = async () => { try { const q = await SKBanco.abrir(a).importar(JSON.parse(await inp.files[0].text())); SK.toast('⬆ ' + q + ' linha(s) importadas.', 'ok'); pintar(); } catch (x) { SK.toast(x.message, 'error'); } }; inp.click(); }
        if (b.dataset.del && confirm('Apagar TODO o banco do app "' + b.dataset.del + '"?\nNão dá para desfazer — se quiser, exporte antes.')) { await SKBanco.abrir(b.dataset.del).apagarTudo(); SK.toast('🗑 Apagado.'); pintar(); }
      } catch (x) { SK.toast(x.message, 'error'); }
    });
  }
  function porNoProjeto() {
    if (!SK.fs.project) return SK.toast('Abra um projeto primeiro.', 'warn');
    SK.fs.write('lib/sk-banco.js', SRC);
    const idx = SK.fs.list().find((p) => /(^|\/)index\.html?$/i.test(p) && p.split('/').length <= 2);
    if (idx) {
      const r = SK.fs.get(idx), dir = idx.includes('/') ? idx.slice(0, idx.lastIndexOf('/') + 1) : '';
      const src = (dir ? '../'.repeat(dir.split('/').length - 1) : '') + 'lib/sk-banco.js';
      if (r && r.text != null && !/sk-banco\.js/.test(r.text)) SK.fs.write(idx, /<head[^>]*>/i.test(r.text) ? r.text.replace(/<head[^>]*>/i, (m) => m + '\n<script src="' + src + '"></script>') : '<script src="' + src + '"></script>\n' + r.text);
    }
    SK.toast('➕ lib/sk-banco.js no projeto' + (idx ? ' e ligado no ' + idx : ' (ponha <script src="lib/sk-banco.js"> na sua página)') + '.', 'ok');
  }
  const EXEMPLO = '<!-- 📘 Exemplo: app de clientes com banco (tabelas fixas) e cofre -->\n<div style="max-width:560px;margin:20px auto;font-family:sans-serif;padding:0 14px">\n  <h2>👥 Clientes</h2>\n  <input id="nome" placeholder="Nome"> <input id="cpf" placeholder="CPF">\n  <button onclick="salvar()">💾 Guardar</button>\n  <input id="busca" placeholder="🔍 procurar" oninput="pintar()" style="display:block;margin:10px 0;width:100%">\n  <ul id="lista"></ul>\n  <h3>🔐 Cofre</h3>\n  <input id="segredo" placeholder="chave de IA (fica trancada)"> <input id="senha" type="password" placeholder="senha">\n  <button onclick="trancar()">Trancar</button> <button onclick="destrancar()">Abrir</button> <span id="cofre"></span>\n</div>\n<script>\nconst db = SKBanco.abrir("juridico");          // o nome do app\nconst clientes = db.tabela("clientes");       // uma tabela só para clientes\nasync function salvar() {\n  await clientes.inserir({ nome: nome.value, cpf: cpf.value });\n  nome.value = cpf.value = ""; pintar();\n}\nasync function pintar() {\n  const l = busca.value ? await clientes.procurar(busca.value) : await clientes.listar();\n  lista.innerHTML = l.map(c => `<li>${c.nome} — ${c.cpf} <button onclick="apagar(\'${c.id}\')">🗑</button></li>`).join("");\n}\nasync function apagar(id) { await clientes.apagar(id); pintar(); }\nasync function trancar() { await SKCofre.guardar("juridico", "chave-ia", segredo.value, senha.value); segredo.value = ""; cofre.textContent = "🔐 trancado"; }\nasync function destrancar() { try { cofre.textContent = "🔓 " + (await SKCofre.abrir("juridico", "chave-ia", senha.value) || "(vazio)").slice(0, 6) + "…"; } catch (e) { cofre.textContent = "❌ " + e.message; } }\npintar();\n</script>';
  function abrirExemplo() {
    try { SK.app.openSide('play'); } catch (e) {}
    let n = 0; const t = setInterval(() => { if (SK.playground && SK.playground.carregar && document.getElementById('pg-frame')) { clearInterval(t); SK.playground.carregar(EXEMPLO, 'exemplo-banco-cofre.html'); SK.toast('📘 Exemplo aberto. Guarde um cliente e veja em 🗄.', 'ok'); } else if (++n > 30) { clearInterval(t); SK.download('exemplo-banco-cofre.html', '<!doctype html><meta charset=utf-8><script src="sk-banco.js"></script>' + EXEMPLO, 'text/html'); } }, 150);
  }

  SK.bancoApps = { painel, porNoProjeto, abrirExemplo };
  document.addEventListener('DOMContentLoaded', () => {
    const b = document.getElementById('btn-banco'); if (!b || document.getElementById('btn-banco-apps')) return;
    const n = document.createElement('button'); n.className = 'icon-btn'; n.id = 'btn-banco-apps'; n.textContent = '🗄'; n.title = 'Banco + Cofre dos apps (Playground e projeto)'; n.setAttribute('aria-label', 'Banco dos apps'); n.onclick = painel; b.after(n);
  });
})(window.SK);
