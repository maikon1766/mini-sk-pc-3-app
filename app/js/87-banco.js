/* =========================================================================
   Mini SK — 87-banco.js (13/12-E) · 🗄 BANCO DE DADOS, tudo dentro do Mini SK
   (sem janelinha: veio do "Banco + Chat IA", agora feito em JS aqui dentro)
   Três lugares para guardar:
     🟢 Neon       — endereço postgresql://… (vai direto do celular)
     🟩 Supabase   — endereço do projeto + token sbp_… (no celular, se o navegador
                     bloquear: programa do PC, ou o 🔀 proxy só para testar)
     📱 Aparelho   — o banco dos seus apps (SKBanco), sem internet
   O que faz: ver tabelas e linhas · 🤖 a IA lê as tabelas que existem e monta
   o comando certo para CRIAR, MUDAR ou APAGAR (você confere e toca ▶ Rodar) ·
   ▶ comando SQL (o que apaga pede CONFIRMO) · 🧩 criar as 33 tabelas fixas do
   SK Jurídico + Meu Chat · ⬇ backup · 🔐 guardar o endereço/token no Cofre.
   As regras que a IA recebe aparecem e você pode mudar (nada escondido).
   ========================================================================= */
(function (SK) {
  'use strict';
  const E = SK.esc;
  const CDN = 'https://cdn.jsdelivr.net/npm/@neondatabase/serverless@0.10.4/+esm';
  const PREF = 'banco2';
  let q = null, tipo = '', W = null, atual = null, pag = 0, ultimas = [], esquemaCache = null;
  const POR = 50, APP_LOCAL = () => (SK.pref.get(PREF + ':app', '') || 'juridico');

  // ── SQL: separa pelo ; de fora (respeita 'texto', $f$…$f$ e -- comentários) ──
  function separar(t) {
    const out = []; let cur = '', i = 0, qq = null;
    while (i < t.length) {
      const c = t[i];
      if (qq) { if (qq === "'" ? c === "'" : t.startsWith(qq, i)) { cur += qq; i += qq.length; qq = null; continue; } cur += c; i++; continue; }
      if (c === "'") { qq = "'"; cur += c; i++; continue; }
      if (c === '-' && t[i + 1] === '-') { const f = t.indexOf('\n', i); i = f < 0 ? t.length : f; continue; }
      if (c === '$') { const m = t.slice(i).match(/^\$[A-Za-z_]*\$/); if (m) { qq = m[0]; cur += qq; i += qq.length; continue; } }
      if (c === ';') { if (cur.trim()) out.push(cur.trim()); cur = ''; i++; continue; }
      cur += c; i++;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  const nome = (n) => '"' + String(n).replace(/"/g, '""') + '"';
  const MUDA = /\b(insert|update|delete|drop|alter|truncate|create|grant|revoke|rename|comment|vacuum|reindex)\b/i;
  const PERIGOSO = /\b(drop|delete|truncate|update)\b|\balter\s+table\b[\s\S]*\b(drop|rename|type)\b/i;
  function traduzir(e) {
    const t = String((e && e.message) || e);
    if (/password authentication failed|28P01/i.test(t)) return 'A senha do endereço está errada (copie de novo, com o 👁).';
    if (/does not exist/i.test(t) && /relation|table/i.test(t)) return 'Essa tabela não existe.';
    if (/syntax error/i.test(t)) return 'O comando tem um erro de escrita: ' + t;
    if (/JWT|Unauthorized|401/i.test(t)) return 'Token recusado (confira o token sbp_… do Supabase).';
    if (/Failed to fetch|NetworkError|CORS|bloqueou|Load failed/i.test(t)) return 'Sem conexão ou o navegador bloqueou: ' + t;
    return t;
  }

  // ── ligar ──
  async function ligarNeon(conn) {
    if (/supabase\.(co|com)/i.test(conn)) throw new Error('Esse endereço é do Supabase. Escolha "🟩 Supabase" e use o endereço do projeto + token.');
    const m = await import(CDN); const s = m.neon(conn, { disableWarningInBrowsers: true }); return (texto, p) => s(texto, p || []);
  }
  async function buscarSupa(url, op) {
    try { return await fetch(url, op); } catch (e) {
      if (window.miniskPC && window.miniskPC.supabase) { const r = await window.miniskPC.supabase(url, op.headers.Authorization, op.body); if (r.erro) throw new Error(r.erro); return { ok: r.status < 300, status: r.status, text: async () => r.texto }; }
      if (SK.pref.get(PREF + ':proxy', false)) return fetch('https://corsproxy.io/?' + encodeURIComponent(url), op);
      throw new Error('o navegador bloqueou o Supabase aqui. Use o Mini SK do PC, ou ligue "🔀 proxy para testar" (o token passa por lá: depois gere outro).');
    }
  }
  function ligarSupabase(url, tok) {
    const ref = (String(url).match(/https?:\/\/([a-z0-9]+)\.supabase\.(co|in)/i) || [])[1]; if (!ref) throw new Error('O endereço do projeto deve ser https://xxxx.supabase.co (Project Settings → API → URL).');
    if (!/^sbp_/.test(tok)) throw new Error('O token pessoal começa com sbp_ (supabase.com → Account → Access Tokens).');
    return async (texto, p) => {
      if (p && p.length) texto = texto.replace(/\$(\d+)/g, (_, n) => { const v = p[n - 1]; return v == null ? 'null' : typeof v === 'number' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'"; });
      const r = await buscarSupa('https://api.supabase.com/v1/projects/' + ref + '/database/query', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify({ query: texto }) });
      const t = await r.text(); let j; try { j = JSON.parse(t); } catch (e) { j = t; }
      if (!r.ok) throw new Error((j && (j.message || j.error)) || ('Supabase ' + r.status + ': ' + String(t).slice(0, 200)));
      return Array.isArray(j) ? j : [];
    };
  }

  // ── 📱 aparelho: o banco dos apps (SKBanco). A IA manda ações em JSON. ──
  const local = () => window.SKBanco.abrir(APP_LOCAL());
  async function esquemaLocal() {
    const db = local(), ts = (await db.tabelas()).filter((t) => t !== '_cofre' && t !== '_esquema');
    const esq = {}; try { (await db.tabela('_esquema').listar()).forEach((x) => { esq[x.id] = x.campos || []; }); } catch (e) {}
    const l = []; for (const t of ts) { const rs = await db.tabela(t).listar(); l.push('- ' + t + ' [' + rs.length + ' linhas] campos: ' + ((esq[t] && esq[t].join(', ')) || Object.keys(rs[0] || {}).join(', ') || '(nenhum ainda)') + (rs[0] ? '\n    exemplo: ' + JSON.stringify(rs[0]).slice(0, 300) : '')); }
    return l.length ? 'Banco do aparelho, app "' + APP_LOCAL() + '":\n' + l.join('\n') : '(o app "' + APP_LOCAL() + '" ainda não tem tabelas)';
  }
  async function rodarLocal(acoes) {
    const db = local(), feito = [];
    for (const a of acoes) {
      const t = String(a.tabela || '').trim();
      if (a.acao === 'criar_tabela') { await db.criarTabela(t); if (Array.isArray(a.campos)) { const e = db.tabela('_esquema'); if (await e.pegar(t)) await e.apagar(t); await e.inserir({ id: t, campos: a.campos }); } feito.push('🧩 tabela ' + t + ' criada'); }
      else if (a.acao === 'acrescentar_campo') { const e = db.tabela('_esquema'); const v = (await e.pegar(t)) || { id: t, campos: [] }; const c = [].concat(a.campos || a.campo || []); v.campos = Array.from(new Set((v.campos || []).concat(c))); if (await e.pegar(t)) await e.apagar(t); await e.inserir(v); feito.push('➕ campo(s) ' + c.join(', ') + ' em ' + t); }
      else if (a.acao === 'apagar_tabela') { await db.apagarTabela(t); try { await db.tabela('_esquema').apagar(t); } catch (e) {} feito.push('🗑 tabela ' + t + ' apagada'); }
      else if (a.acao === 'inserir') { for (const l of [].concat(a.linhas || a.linha || [])) await db.tabela(t).inserir(l); feito.push('➕ ' + [].concat(a.linhas || a.linha || []).length + ' linha(s) em ' + t); }
      else if (a.acao === 'apagar_linhas') { const rs = await db.tabela(t).listar(); let n = 0; for (const r of rs) if (Object.keys(a.onde || {}).every((k) => String(r[k]) === String(a.onde[k]))) { await db.tabela(t).apagar(r.id); n++; } feito.push('🗑 ' + n + ' linha(s) de ' + t); }
      else if (a.acao === 'mudar_linhas') { const rs = await db.tabela(t).listar(); let n = 0; for (const r of rs) if (Object.keys(a.onde || {}).every((k) => String(r[k]) === String(a.onde[k]))) { await db.tabela(t).atualizar(r.id, a.valores || {}); n++; } feito.push('✏️ ' + n + ' linha(s) de ' + t); }
      else throw new Error('ação desconhecida: ' + a.acao);
    }
    return feito;
  }
  const ehPerigosoLocal = (acoes) => acoes.some((a) => /apagar|mudar/.test(a.acao));

  // ── esquema (é isso que a IA lê) ──
  async function esquema() {
    if (tipo === 'aparelho') return esquemaLocal();
    if (!q) return '';
    if (esquemaCache) return esquemaCache;
    const r = await q("select table_name, column_name, data_type, is_nullable from information_schema.columns where table_schema = 'public' order by table_name, ordinal_position");
    const cols = {}; r.forEach((x) => (cols[x.table_name] = cols[x.table_name] || []).push(x));
    const l = [];
    for (const [t, cs] of Object.entries(cols)) {
      let n = '?', ex = ''; try { n = (await q('select count(*)::int as n from ' + nome(t)))[0].n; } catch (e) {}
      try { const e1 = await q('select ' + cs.map((c) => 'left(' + nome(c.column_name) + '::text, 80) as ' + nome(c.column_name)).join(', ') + ' from ' + nome(t) + ' limit 1'); if (e1[0]) ex = '\n    exemplo: ' + JSON.stringify(e1[0]).slice(0, 300); } catch (e) {}
      l.push('- ' + t + ' [' + n + ' linhas] (' + cs.map((c) => c.column_name + ' ' + c.data_type + (c.is_nullable === 'NO' ? ' not null' : '')).join(', ') + ')' + ex);
    }
    esquemaCache = l.length ? 'Banco (' + (tipo === 'supabase' ? 'Supabase' : 'Postgres/Neon') + '), tabelas do schema public:\n' + l.join('\n') : '(o banco ainda não tem tabelas)';
    return esquemaCache;
  }

  // ── regras da IA (aparecem e você pode mudar) ──
  const REGRAS_SQL = 'Você é o ajudante de BANCO DE DADOS de um advogado que NÃO sabe programar e NÃO lê inglês.\nResponda SOMENTE com JSON: {"explicacao":"em português simples, 1 a 4 frases","sql":"o comando (vários separados por ; e quebra de linha)","perigo":false}\n"perigo": true se apaga, zera ou troca dados.\nRegras (PostgreSQL):\n- Tabela nova: "create table if not exists", com "id bigserial primary key" e "criado timestamptz not null default now()".\n- Campo novo: "alter table ... add column if not exists ...".\n- Uma tabela FIXA para cada coisa (clientes, processos, prazos…). Nunca uma tabela "gaveta" com tudo misturado.\n- Nomes em português, minúsculos, sem acento, com _ . Datas timestamptz ou date; dinheiro numeric(12,2); coisas variadas jsonb.\n- ANTES de criar, veja se já existe tabela igual ou parecida: se existir, use ela ou só acrescente o campo. Nunca crie duplicada.\n- Apagar tabela (drop) ou linhas (delete) SÓ se o pedido disser claramente.\n- Nunca mexa em tabelas do sistema nem em senhas/usuários.\nSe não der para fazer, "sql": "" e explique.';
  const REGRAS_LOCAL = 'Você é o ajudante do BANCO DO APARELHO (IndexedDB) de um advogado que NÃO sabe programar.\nResponda SOMENTE com JSON: {"explicacao":"em português simples","acoes":[...],"perigo":false}\nAções possíveis:\n{"acao":"criar_tabela","tabela":"clientes","campos":["nome","cpf","telefone"]}\n{"acao":"acrescentar_campo","tabela":"clientes","campos":["email"]}\n{"acao":"apagar_tabela","tabela":"x"}\n{"acao":"inserir","tabela":"clientes","linhas":[{"nome":"…"}]}\n{"acao":"mudar_linhas","tabela":"clientes","onde":{"cpf":"…"},"valores":{"telefone":"…"}}\n{"acao":"apagar_linhas","tabela":"clientes","onde":{"id":"…"}}\nRegras: uma tabela FIXA para cada coisa; nomes minúsculos sem acento com _; veja as tabelas que já existem antes de criar (nunca duplicada); apagar SÓ se o pedido disser claramente ("perigo": true).';
  const regras = () => SK.pref.get(PREF + ':regras:' + (tipo === 'aparelho' ? 'local' : 'sql'), '') || (tipo === 'aparelho' ? REGRAS_LOCAL : REGRAS_SQL);

  // ── tela ──
  const $ = (s) => W && W.querySelector(s);
  const st = (t, ok) => { const el = $('#b2-st'); if (el) { el.textContent = t; el.style.color = ok === true ? 'var(--ok,#22c55e)' : ok === false ? 'var(--err,#ef4444)' : ''; } };
  function grade(rows) {
    if (!rows || !rows.length) return '<p class="small muted" style="padding:6px">(vazio)</p>';
    const cols = Object.keys(rows[0]); const cel = (v) => { if (v == null) return '<span class="muted">—</span>'; if (typeof v === 'object') v = JSON.stringify(v); v = String(v); return E(v.length > 300 ? v.slice(0, 300) + '…' : v); };
    return '<div style="overflow:auto;max-height:50vh"><table class="b2-t"><tr>' + cols.map((c) => '<th>' + E(c) + '</th>').join('') + '</tr>' + rows.map((r) => '<tr>' + cols.map((c) => '<td>' + cel(r[c]) + '</td>').join('') + '</tr>').join('') + '</table></div>';
  }
  const CARD = 'border:1px solid var(--line,#333);border-radius:12px;padding:10px;margin:8px 0';
  function abrir() {
    if (document.getElementById('banco-wrap')) return;
    W = document.createElement('div'); W.id = 'banco-wrap'; W.className = 'modal-wrap'; W.style.padding = '0';
    const g = SK.pref.get(PREF, {}) || {};
    W.innerHTML = '<style>#banco-wrap .b2-t{border-collapse:collapse;font-size:12px}#banco-wrap .b2-t td,#banco-wrap .b2-t th{border:1px solid var(--line,#333);padding:3px 6px;text-align:left;vertical-align:top;max-width:260px}#banco-wrap textarea,#banco-wrap input,#banco-wrap select{width:100%;box-sizing:border-box;font-size:16px;margin:4px 0}#banco-wrap textarea{min-height:90px;font-family:ui-monospace,monospace;font-size:14px}#banco-wrap .b2-l{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:4px 0}#banco-wrap .b2-tab{display:flex;justify-content:space-between;padding:8px;border-bottom:1px solid var(--line,#333);cursor:pointer}</style>' +
      '<div style="position:absolute;inset:0;display:flex;flex-direction:column;background:var(--bg)">' +
      '<div class="panel-head" style="display:flex;align-items:center;gap:8px;padding:6px 10px"><b style="flex:1">🗄 Banco de Dados</b>' +
      '<button class="btn small" data-a="ligarproj" title="A IA desenha as tabelas, cria no banco e entrega o projeto já ligado (login + motor)">🔗 Ligar o projeto</button>' +
      '<button class="icon-btn" data-a="fechar" aria-label="Fechar">✕</button></div>' +
      '<div style="flex:1;overflow:auto;padding:8px 12px 40px">' +
      '<div style="' + CARD + '"><b>🔌 Onde guardar</b>' +
        '<select id="b2-tipo"><option value="neon">🟢 Neon (endereço postgresql://…)</option><option value="supabase">🟩 Supabase (endereço do projeto + token sbp_…)</option><option value="aparelho">📱 Aparelho (banco dos apps, sem internet)</option></select>' +
        '<div id="b2-neon"><input id="b2-conn" type="password" placeholder="postgresql://USUARIO-E-SENHA@ep-xxxx.neon.tech/neondb?sslmode=require" autocomplete="off"></div>' +
        '<div id="b2-supa" hidden><input id="b2-supa-url" placeholder="https://xxxxxxxx.supabase.co"><input id="b2-supa-tok" type="password" placeholder="Token pessoal sbp_… (supabase.com → Account → Access Tokens)" autocomplete="off"><p class="small muted">⚠️ O token pessoal manda em TODOS os seus projetos do Supabase. Se vazar, apague em Access Tokens.</p><label class="small"><input type="checkbox" id="b2-proxy" style="width:auto"> 🔀 Se o navegador bloquear, usar o proxy grátis (só para testar: o token passa por lá)</label></div>' +
        '<div id="b2-local" hidden><input id="b2-app" placeholder="nome do app (ex.: juridico)"><p class="small muted">É o mesmo banco que seus apps usam com <code>SKBanco.abrir("' + E(APP_LOCAL()) + '")</code> no ▶️ Playground, no PWA e no APK.</p></div>' +
        '<div class="b2-l"><button class="btn primary" data-a="ligar">🔌 Conectar</button><button class="btn" data-a="olho">👁</button><label class="small"><input type="checkbox" id="b2-lembrar" style="width:auto"> lembrar neste aparelho</label></div>' +
        '<div class="b2-l"><button class="btn small" data-a="cofre-guardar">🔐 Guardar no Cofre (com senha)</button><button class="btn small" data-a="cofre-abrir">🔓 Pegar do Cofre</button></div>' +
        '<div id="b2-st" class="small"></div></div>' +
      '<div id="b2-area" hidden>' +
        '<div style="' + CARD + '"><div class="b2-l"><b style="flex:1">📋 Tabelas</b><button class="btn small" data-a="listar">⟳</button><button class="btn small" data-a="backup">⬇ Backup</button><button class="btn small" data-a="esq-md">📐 Esquema</button><button class="btn small" data-a="esq-chat" title="Manda o esquema para a 🤖 IA do Mini SK (você vê o que vai)">💬 Para a IA</button></div><div id="b2-tabs"></div></div>' +
        '<div style="' + CARD + '" id="b2-ver" hidden><div class="b2-l"><b id="b2-ver-nome" style="flex:1"></b><button class="btn small" data-a="ant">◀</button><span id="b2-pag" class="small"></span><button class="btn small" data-a="prox">▶</button><button class="btn small" data-a="json">⬇ JSON</button><button class="btn small" data-a="fecharver">✕</button></div><p id="b2-cols" class="small muted"></p><div id="b2-grade"></div></div>' +
        '<div style="' + CARD + '"><b>🤖 Pedir à IA (criar, mudar ou apagar falando)</b><p class="small muted">Ex.: <i>"quero uma tabela de clientes com nome, CPF e telefone"</i> · <i>"apague a tabela teste"</i>. A IA vê as tabelas que já existem e monta o comando. Você confere e toca ▶ Rodar. Usa a chave da 🤖 IA do Mini SK.</p>' +
          '<textarea id="b2-pedido" placeholder="O que você quer no banco?" style="min-height:60px;font-family:inherit;font-size:16px"></textarea>' +
          '<details><summary class="small">📜 Regras que a IA recebe (pode mudar)</summary><textarea id="b2-regras" style="min-height:160px"></textarea><div class="b2-l"><button class="btn small" data-a="regras-salvar">💾 Guardar regras</button><button class="btn small" data-a="regras-volta">↺ Voltar às de fábrica</button></div></details>' +
          '<div class="b2-l"><button class="btn primary" data-a="montar">🤖 Montar o comando</button></div><div id="b2-resp"></div></div>' +
        '<div style="' + CARD + '" id="b2-sqlcard"><b>▶ Comando (SQL)</b><p class="small muted">Consultar: <code>select * from clientes limit 20</code>. O que apaga ou troca dados pede <b>CONFIRMO</b>.</p><textarea id="b2-sql" spellcheck="false" autocapitalize="off"></textarea><div class="b2-l"><button class="btn primary" data-a="rodar">▶ Rodar</button></div><div id="b2-res"></div></div>' +
        '<div style="' + CARD + '" id="b2-appscard"><b>🧩 Criar as tabelas fixas dos meus apps (SK Jurídico + Meu Chat)</b><p class="small muted">33 tabelas no formato do Replit: login, configurações, modelos, ementas, conversas, memória, clientes, processos, prazos, audiências, transcrições, chaves… <b>Não apaga nada</b>: só cria o que falta.</p><div class="b2-l"><button class="btn primary" data-a="apps">🧩 Criar as tabelas</button><button class="btn small" data-a="apps-sql">⬇ .sql</button></div><div id="b2-apps-st" class="small"></div></div>' +
      '</div></div></div>';
    document.body.appendChild(W);
    $('#b2-tipo').value = g.tipo || 'neon'; $('#b2-conn').value = g.conn || ''; $('#b2-supa-url').value = g.url || ''; $('#b2-supa-tok').value = g.tok || ''; $('#b2-app').value = APP_LOCAL();
    $('#b2-lembrar').checked = !!(g.conn || g.tok); $('#b2-proxy').checked = SK.pref.get(PREF + ':proxy', false);
    $('#b2-proxy').onchange = (e) => SK.pref.set(PREF + ':proxy', e.target.checked);
    $('#b2-tipo').onchange = campos; campos();
    try { const p = localStorage.getItem('sk:sqlPronto'); if (p) { $('#b2-sql').value = p; localStorage.removeItem('sk:sqlPronto'); st('📐 O comando do 📐 Esquema do projeto já está em ▶ Comando. Conecte e toque ▶ Rodar.'); } } catch (e) {}
    if (q && tipo) { $('#b2-tipo').value = tipo; campos(); $('#b2-area').hidden = false; st('🟢 Ainda conectado.', true); listar(); }
    W.addEventListener('click', clique);
  }
  function campos() {
    const t = $('#b2-tipo').value;
    $('#b2-neon').hidden = t !== 'neon'; $('#b2-supa').hidden = t !== 'supabase'; $('#b2-local').hidden = t !== 'aparelho';
    $('#b2-sqlcard').hidden = $('#b2-appscard').hidden = t === 'aparelho';
    $('#b2-regras').value = SK.pref.get(PREF + ':regras:' + (t === 'aparelho' ? 'local' : 'sql'), '') || (t === 'aparelho' ? REGRAS_LOCAL : REGRAS_SQL);
  }
  async function ligar() {
    const t = $('#b2-tipo').value; st('⏳ Conectando…'); esquemaCache = null;
    try {
      if (t === 'neon') { const c = $('#b2-conn').value.trim(); if (!/^postgres(ql)?:\/\//i.test(c)) throw new Error('Cole o endereço que começa com postgresql://'); q = await ligarNeon(c); }
      else if (t === 'supabase') q = ligarSupabase($('#b2-supa-url').value.trim(), $('#b2-supa-tok').value.trim());
      else { if (!window.SKBanco) throw new Error('O banco do aparelho não carregou.'); SK.pref.set(PREF + ':app', ($('#b2-app').value.trim() || 'juridico').replace(/[^\w\-]+/g, '-')); q = null; }
      tipo = t;
      if (t !== 'aparelho') { const v = await q('select current_database() as db, version() as v'); st('🟢 Conectado: banco "' + v[0].db + '" (' + String(v[0].v).split(' ').slice(0, 2).join(' ') + ')', true); }
      else st('🟢 Banco do aparelho, app "' + APP_LOCAL() + '".', true);
      if ($('#b2-lembrar').checked && t !== 'aparelho') SK.pref.set(PREF, { tipo: t, conn: $('#b2-conn').value.trim(), url: $('#b2-supa-url').value.trim(), tok: $('#b2-supa-tok').value.trim() });
      else SK.pref.set(PREF, { tipo: t, url: $('#b2-supa-url').value.trim() });
      $('#b2-area').hidden = false; listar();
    } catch (e) { q = null; tipo = ''; $('#b2-area').hidden = true; st('🔴 Não conectou: ' + traduzir(e), false); }
  }
  async function listar() {
    const el = $('#b2-tabs'); if (!el) return; el.innerHTML = '<p class="small muted">⏳ Lendo as tabelas…</p>';
    try {
      let l = [];
      if (tipo === 'aparelho') { const db = local(); for (const t of (await db.tabelas()).filter((x) => x !== '_esquema')) l.push([t, (await db.tabela(t).listar()).length]); }
      else { const t = await q("select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by table_name"); for (const r of t.slice(0, 80)) { let n = '?'; try { n = (await q('select count(*)::int as n from ' + nome(r.table_name)))[0].n; } catch (e) {} l.push([r.table_name, n]); } }
      el.innerHTML = l.length ? l.map(([n, c]) => '<div class="b2-tab" data-t="' + E(n) + '"><b>' + E(n) + '</b><span class="small muted">' + c + ' linha(s) ›</span></div>').join('') : '<p class="small muted">Nenhuma tabela ainda. Peça à 🤖 IA: "crie uma tabela de clientes…"</p>';
    } catch (e) { el.innerHTML = '<p class="small" style="color:var(--err,#ef4444)">' + E(traduzir(e)) + '</p>'; }
  }
  async function ver() {
    $('#b2-ver').hidden = false; $('#b2-ver-nome').textContent = '📄 ' + atual; $('#b2-grade').innerHTML = '<p class="small muted">⏳</p>';
    try {
      if (tipo === 'aparelho') { const rs = await local().tabela(atual).listar(); ultimas = atual === '_cofre' ? rs.map((r) => ({ nome: r.id, segredo: '🔐 trancado' })) : rs.slice(pag * POR, pag * POR + POR); $('#b2-cols').textContent = ''; }
      else {
        const cols = await q("select column_name, data_type from information_schema.columns where table_schema = 'public' and table_name = $1 order by ordinal_position", [atual]);
        $('#b2-cols').textContent = 'Colunas: ' + cols.map((c) => c.column_name + ' (' + c.data_type + ')').join(' · ');
        const sel = cols.length ? cols.map((c) => 'left(' + nome(c.column_name) + '::text, 300) as ' + nome(c.column_name)).join(', ') : '*';
        ultimas = await q('select ' + sel + ' from ' + nome(atual) + ' limit ' + POR + ' offset ' + (pag * POR));
      }
      $('#b2-pag').textContent = 'pág. ' + (pag + 1); $('#b2-grade').innerHTML = grade(ultimas);
    } catch (e) { $('#b2-grade').innerHTML = '<p class="small" style="color:var(--err,#ef4444)">' + E(traduzir(e)) + '</p>'; }
  }
  async function tudoDe(t) {
    if (tipo === 'aparelho') return local().tabela(t).listar();
    const out = []; let n = 0, P = 200;
    while (n < 200000) {
      let l; try { l = await q('select * from ' + nome(t) + ' limit ' + P + ' offset ' + n); }
      catch (e) { if (/too large|67108864/i.test(String(e && e.message)) && P > 1) { P = Math.max(1, Math.floor(P / 4)); continue; } throw e; }
      out.push(...l); n += l.length; if (l.length < P) break;
    }
    return out;
  }
  async function confirmo(texto) {
    const r = await SK.prompt('✋ Isso MUDA ou APAGA dados. Se apagar, só volta pelo ⬇ Backup.\n\n' + String(texto).slice(0, 1500) + '\n\nPara rodar, escreva CONFIRMO:', '', { okText: 'Rodar' });
    return r != null && r.trim().toUpperCase() === 'CONFIRMO';
  }
  async function rodar(texto, alvo) {
    if (!q) { SK.toast('Conecte primeiro.', 'warn'); return { ok: false }; }
    const partes = separar(String(texto)); if (!partes.length) return { ok: false, erro: 'comando vazio' };
    const muda = partes.some((p) => MUDA.test(p)), perigo = PERIGOSO.test(texto);
    if ((perigo || (muda && !partes.every((p) => /^\s*(create\s+(table|index|unique\s+index)\s+if\s+not\s+exists|create\s+extension\s+if\s+not\s+exists|alter\s+table\s+\S+\s+add\s+column\s+if\s+not\s+exists|insert)\b/i.test(p)))) && !(await confirmo(texto))) { alvo.innerHTML = '<p class="small muted">Cancelado. Nada mudou.</p>'; return { ok: false, cancelado: true }; }
    alvo.innerHTML = '<p class="small muted">⏳</p>';
    try {
      let ult = []; for (const p of partes) ult = await q(p);
      alvo.innerHTML = Array.isArray(ult) && ult.length ? grade(ult) : '<p class="small" style="color:var(--ok,#22c55e)">✅ Feito.</p>';
      if (muda) { esquemaCache = null; listar(); }
      return { ok: true };
    } catch (e) { alvo.innerHTML = '<p class="small" style="color:var(--err,#ef4444)">' + E(traduzir(e)) + '</p>'; return { ok: false, erro: String(e.message || e) }; }
  }
  const lerJSON = (t) => { t = String(t || '').replace(/```(?:json)?/gi, ''); const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b < a) throw new Error('A IA não respondeu no formato certo. Toque de novo.'); return JSON.parse(t.slice(a, b + 1)); };
  async function montar(pedido, erroAnt) {
    const box = $('#b2-resp');
    if (!tipo) { box.innerHTML = '<p class="small">Conecte primeiro.</p>'; return; }
    pedido = String(pedido || '').trim(); if (!pedido) { box.innerHTML = '<p class="small">Escreva (ou fale pelo teclado) o que você quer.</p>'; return; }
    if (!SK.ai || !SK.ai.chat) { box.innerHTML = '<p class="small">A 🤖 IA do Mini SK não carregou.</p>'; return; }
    box.innerHTML = '<p class="small muted">⏳ Lendo as tabelas e pedindo à IA…</p>';
    try {
      let msg = 'Tabelas que já existem:\n' + (await esquema()) + '\n\nPedido: ' + pedido;
      if (erroAnt) msg += '\n\nO comando anterior deu ERRO:\n' + erroAnt.cmd + '\nErro: ' + erroAnt.erro + '\nCorrija.';
      const txt = await SK.ai.chat([{ role: 'user', content: msg }], regras(), () => {});
      const j = lerJSON(txt);
      if (tipo === 'aparelho') {
        const acoes = Array.isArray(j.acoes) ? j.acoes : [], perigo = !!j.perigo || ehPerigosoLocal(acoes);
        box.innerHTML = '<div style="' + CARD + '"><p><b>🧠 O que vai acontecer:</b> ' + E(j.explicacao || '') + '</p>' + (acoes.length ? (perigo ? '<p class="small" style="color:var(--err,#ef4444)">✋ APAGA ou MUDA dados: vai pedir CONFIRMO.</p>' : '<p class="small" style="color:var(--ok,#22c55e)">🛡 Não apaga nada.</p>') + '<textarea id="b2-ia-cmd">' + E(JSON.stringify(acoes, null, 1)) + '</textarea><div class="b2-l"><button class="btn primary" id="b2-ia-rodar">▶ Rodar</button><button class="btn" id="b2-ia-outra">🔁 De outro jeito</button></div><div id="b2-ia-fim"></div>' : '') + '</div>';
        const bR = $('#b2-ia-rodar'); if (bR) bR.onclick = async () => { const fim = $('#b2-ia-fim'); let ac; try { ac = JSON.parse($('#b2-ia-cmd').value); } catch (e) { fim.textContent = '❌ O texto das ações ficou estragado.'; return; } if (ehPerigosoLocal(ac) && !(await confirmo(JSON.stringify(ac, null, 1)))) { fim.textContent = 'Cancelado. Nada mudou.'; return; } try { fim.innerHTML = '<p class="small" style="color:var(--ok,#22c55e)">✅ ' + E((await rodarLocal(ac)).join(' · ')) + '</p>'; listar(); } catch (e) { fim.innerHTML = '<p class="small" style="color:var(--err,#ef4444)">❌ ' + E(e.message) + '</p>'; } };
      } else {
        const sql = String(j.sql || '').trim(), perigo = !!j.perigo || PERIGOSO.test(sql);
        box.innerHTML = '<div style="' + CARD + '"><p><b>🧠 O que vai acontecer:</b> ' + E(j.explicacao || '') + '</p>' + (sql ? (perigo ? '<p class="small" style="color:var(--err,#ef4444)">✋ Este comando APAGA ou MUDA dados: vai pedir CONFIRMO.</p>' : '<p class="small" style="color:var(--ok,#22c55e)">🛡 Não apaga nada.</p>') + '<textarea id="b2-ia-cmd" spellcheck="false">' + E(sql) + '</textarea><div class="b2-l"><button class="btn primary" id="b2-ia-rodar">▶ Rodar</button><button class="btn" id="b2-ia-outra">🔁 De outro jeito</button></div><div id="b2-ia-fim"></div>' : '') + '</div>';
        const bR = $('#b2-ia-rodar'); if (bR) bR.onclick = async () => { const t = $('#b2-ia-cmd').value; const res = await rodar(t, $('#b2-ia-fim')); if (!res.ok && res.erro) { $('#b2-ia-fim').insertAdjacentHTML('beforeend', '<button class="btn" id="b2-ia-corr">🤖 Pedir para a IA corrigir</button>'); $('#b2-ia-corr').onclick = () => montar(pedido, { cmd: t, erro: res.erro }); } };
      }
      const bO = $('#b2-ia-outra'); if (bO) bO.onclick = () => montar(pedido + '\n(Faça de outro jeito, mais simples.)');
    } catch (e) { box.innerHTML = '<p class="small" style="color:var(--err,#ef4444)">⚠ ' + E(e.message) + '</p>'; }
  }
  async function clique(e) {
    const b = e.target.closest('[data-a]'); const tb = e.target.closest('[data-t]');
    if (tb) { atual = tb.dataset.t; pag = 0; return ver(); }
    if (!b) return;
    const a = b.dataset.a;
    try {
      if (a === 'fechar') { W.remove(); W = null; }
      else if (a === 'ligarproj') { if (SK.ligar) SK.ligar.abrir(); }
      else if (a === 'olho') ['#b2-conn', '#b2-supa-tok'].forEach((s) => { const f = $(s); f.type = f.type === 'password' ? 'text' : 'password'; });
      else if (a === 'ligar') ligar();
      else if (a === 'listar') { esquemaCache = null; listar(); }
      else if (a === 'ant') { if (pag > 0) { pag--; ver(); } }
      else if (a === 'prox') { if (ultimas.length === POR) { pag++; ver(); } }
      else if (a === 'fecharver') $('#b2-ver').hidden = true;
      else if (a === 'json') SK.download(atual + '.json', JSON.stringify(await tudoDe(atual), null, 1), 'application/json');
      else if (a === 'backup') {
        const out = { feito: new Date().toISOString(), onde: tipo, tabelas: {} };
        const ts = tipo === 'aparelho' ? (await local().tabelas()).filter((x) => x !== '_cofre') : (await q("select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE'")).map((r) => r.table_name);
        for (const t of ts) { st('⏳ ' + t + '…', true); out.tabelas[t] = await tudoDe(t); }
        SK.download('backup-banco-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(out), 'application/json'); st('🟢 Backup baixado (' + ts.length + ' tabela(s)). Guarde no HD.', true);
      }
      else if (a === 'esq-md') SK.download('esquema-do-banco.md', '# 📐 Esquema do banco\n\n' + (await esquema()) + '\n', 'text/markdown');
      else if (a === 'esq-chat') { const s = await esquema(); if (SK.ferramentas && SK.ferramentas.mandarParaIA) SK.ferramentas.mandarParaIA('📐 Esquema do banco', 'Estas são as tabelas do meu banco:\n\n' + s); else { SK.copy(s); SK.toast('📋 Esquema copiado.', 'ok'); } }
      else if (a === 'regras-salvar') { SK.pref.set(PREF + ':regras:' + (tipo === 'aparelho' || $('#b2-tipo').value === 'aparelho' ? 'local' : 'sql'), $('#b2-regras').value); SK.toast('💾 Regras guardadas.', 'ok'); }
      else if (a === 'regras-volta') { SK.pref.set(PREF + ':regras:' + ($('#b2-tipo').value === 'aparelho' ? 'local' : 'sql'), ''); campos(); }
      else if (a === 'montar') montar($('#b2-pedido').value);
      else if (a === 'rodar') rodar($('#b2-sql').value, $('#b2-res'));
      else if (a === 'apps-sql') SK.download('tabelas-dos-apps.sql', window.SK_TABELAS_APPS_SQL || '', 'text/plain');
      else if (a === 'apps') {
        const el = $('#b2-apps-st'); if (!q) { el.textContent = 'Conecte primeiro.'; return; }
        const cmds = separar(window.SK_TABELAS_APPS_SQL || ''); if (!cmds.length) { el.textContent = 'O arquivo das tabelas não carregou.'; return; }
        let n = 0; for (const c of cmds) { el.textContent = '⏳ ' + (++n) + ' de ' + cmds.length + '…'; await q(c); }
        const t = await q("select count(*)::int as n from information_schema.tables where table_schema = 'public'");
        el.textContent = '✅ Pronto: ' + cmds.length + ' comandos. O banco tem agora ' + t[0].n + ' tabelas. Nada foi apagado.'; esquemaCache = null; listar();
      }
      else if (a === 'cofre-guardar' || a === 'cofre-abrir') {
        if (!window.SKCofre) return SK.toast('O Cofre não carregou.', 'error');
        const t = $('#b2-tipo').value; if (t === 'aparelho') return SK.toast('O banco do aparelho não precisa de senha.', 'warn');
        const senha = await SK.prompt(a === 'cofre-guardar' ? 'Senha para trancar (você vai precisar dela para abrir; ela não fica guardada):' : 'Senha do Cofre:', '', { okText: 'OK', senha: true });
        if (!senha) return;
        if (a === 'cofre-guardar') {
          const dado = t === 'neon' ? $('#b2-conn').value.trim() : JSON.stringify({ url: $('#b2-supa-url').value.trim(), tok: $('#b2-supa-tok').value.trim() });
          if (!dado || dado === '{"url":"","tok":""}') return SK.toast('Preencha antes.', 'warn');
          await SKCofre.guardar('minisk', 'banco-' + t, dado, senha); SK.toast('🔐 Trancado no Cofre. Pode desmarcar "lembrar".', 'ok');
        } else {
          const v = await SKCofre.abrir('minisk', 'banco-' + t, senha); if (v == null) return SK.toast('Nada guardado no Cofre para ' + t + '.', 'warn');
          if (t === 'neon') $('#b2-conn').value = v; else { const o = JSON.parse(v); $('#b2-supa-url').value = o.url || ''; $('#b2-supa-tok').value = o.tok || ''; }
          SK.toast('🔓 Preenchido. Toque 🔌 Conectar.', 'ok');
        }
      }
    } catch (er) { SK.toast(traduzir(er), 'error'); }
  }
  SK.banco = { abrir, esquema, rodar: (t) => q ? rodar(t, document.createElement('div')) : Promise.resolve({ ok: false }), ligado: () => !!tipo, separar };
  document.addEventListener('DOMContentLoaded', () => { const b = document.getElementById('btn-banco'); if (b) { b.onclick = abrir; b.title = 'Banco de Dados (Neon, Supabase ou do aparelho): ver tabelas, a IA cria/muda/apaga, backup'; } });
})(window.SK);
