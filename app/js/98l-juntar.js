/* =========================================================================
   Mini SK — 98l-juntar.js (15/12-H) · 🧱 JUNTAR DE VERDADE (molde Caça-Bug)
   Pega POUCAS ferramentas (3 a 8 é o ideal) e faz UM app, no visual do Caça-Bug:
     app-junto/index.html  ← barra de cima + telas + menu embaixo
     app-junto/css/app.css ← o visual (cores do Caça-Bug), uma vez só
     app-junto/js/app.js   ← o motor: menu, tema, abre as telas
     app-junto/telas/<id>.js ← CADA ferramenta: o CSS dela (isolado), o HTML
                               dela e o código dela numa "caixa" (função).
   Não é prateleira nem janelinha: cada ferramenta vira uma tela do app.
   ========================================================================= */
(function (SK) {
  'use strict';
  const D = 'app-junto/';
  const slug = (s) => String(s || 'tela').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'tela';
  const CSS_APP = `/* Visual do app — molde Caça-Bug (cores do Mini SK). Mude aqui e vale para tudo. */
:root{--bg:#0f1420;--card:#161d2e;--linha:#26304a;--txt:#e6ebf5;--muted:#93a0b8;--acc:#7c8cff;--bom:#4ade80;--ruim:#f87171;--raio:12px;--barra:#111827}
:root[data-tema="claro"]{--bg:#f6f7fb;--card:#fff;--linha:#d6dbe7;--txt:#141a2a;--muted:#5d6782;--acc:#4f5bd5;--barra:#eef0f6}
*{box-sizing:border-box}html,body{height:100%;margin:0;overscroll-behavior:contain}
body{background:var(--bg);color:var(--txt);font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;display:flex;flex-direction:column}
[hidden]{display:none!important}
#topo{display:flex;align-items:center;gap:10px;padding:10px 14px;padding-top:max(10px,env(safe-area-inset-top));border-bottom:1px solid var(--linha);background:var(--barra)}
#logo{font-weight:700;font-size:16px;white-space:nowrap}#titulo{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--muted);font-size:14px}
#tema{background:none;border:1px solid var(--linha);color:var(--txt);border-radius:10px;padding:6px 10px;font-size:15px}
#corpo{flex:1;overflow:auto;-webkit-overflow-scrolling:touch}
#lista{padding:14px;max-width:900px;margin:0 auto;display:flex;flex-direction:column;gap:10px}
.card{background:var(--card);border:1px solid var(--linha);border-radius:var(--raio);padding:12px 14px;display:flex;flex-direction:column;gap:4px;text-align:left;color:var(--txt);font:inherit}
.muted{color:var(--muted)}.small{font-size:13px}
.busca{width:100%;font-size:16px;padding:9px 12px;border-radius:10px;border:1px solid var(--linha);background:var(--card);color:var(--txt)}
.tela-host{min-height:100%}
#abas{display:flex;border-top:1px solid var(--linha);background:var(--barra);padding-bottom:env(safe-area-inset-bottom)}
#abas button{flex:1;background:none;border:0;color:var(--muted);padding:7px 2px 6px;font-size:19px;display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0}
#abas button span{font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
#abas button.ativa{color:var(--txt);background:color-mix(in srgb,var(--acc) 18%,transparent)}
`;
  const INDEX = (nome, ids) => '<!doctype html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<title>' + nome + '</title>\n<link rel="manifest" href="manifest.json">\n<link rel="stylesheet" href="css/app.css">\n</head>\n<body>\n' +
    '  <header id="topo"><span id="logo"></span><span id="titulo"></span><button id="tema" title="Claro / escuro">🌓</button></header>\n' +
    '  <main id="corpo"><div id="lista" hidden></div><div id="telas"></div></main>\n  <nav id="abas"></nav>\n' +
    '  <script>window.SK_APP_NOME = ' + JSON.stringify(nome) + ';</script>\n' +
    ids.map((i) => '  <script src="telas/' + i + '.js"></script>').join('\n') + '\n  <script src="js/app.js"></script>\n</body>\n</html>\n';

  // ── converte UMA ferramenta (HTML inteiro) numa tela ──
  function converter(f) {
    // o 🧩 Montar troca o JSZip da internet por lib/jszip.min.js; no app juntado volta o da internet (cdnjs)
    const d = new DOMParser().parseFromString(String(f.html || '').split('lib/jszip.min.js').join('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'), 'text/html');
    const libs = [], codigo = [], avisos = [];
    let css = '';
    d.querySelectorAll('link[rel~="stylesheet"][href]').forEach((l) => { css += '@import url("' + l.getAttribute('href') + '");\n'; l.remove(); });
    d.querySelectorAll('style').forEach((s) => { css += s.textContent + '\n'; s.remove(); });
    let modulo = false;
    // o que estava no <head> e não é meta/título/estilo/script (ex.: <template id>) vai para o começo da tela
    if (d.head && d.body) [...d.head.children].reverse().forEach((el) => { if (!/^(META|TITLE|LINK|STYLE|SCRIPT|BASE)$/.test(el.tagName)) d.body.prepend(el); });
    const comId = [];
    d.querySelectorAll('script').forEach((s) => {
      if (s.id && !s.src) { const c = d.createElement('script'); for (const a of s.attributes) c.setAttribute(a.name, a.value); c.textContent = s.textContent; comId.push(c); } // a ferramenta lê o próprio script pelo id (fica parado na tela)
      const tp = (s.getAttribute('type') || '').toLowerCase();
      if (s.src || s.getAttribute('src')) { if (tp === 'module') modulo = true; else libs.push(s.getAttribute('src')); }
      else if (!tp || /javascript|babel/.test(tp)) { if (/^\s*import\s[\s\S]*?from\s|^\s*export\s/m.test(s.textContent) || tp === 'text/babel') modulo = true; else codigo.push(s.textContent); }
      else if (tp === 'module') modulo = true;
      s.remove();
    });
    // CSS: :root e html/body passam a ser a própria tela (o "sobrenome" vem do shadow DOM)
    css = css.replace(/:root\b/g, ':host').replace(/(^|[\s,{}])(html|body)(?=\s*[,{.:#[>~+\s])/g, '$1.tela-raiz').replace(/\.tela-raiz\s+\.tela-raiz/g, '.tela-raiz');
    // atributos on*: "document." vira "a tela onde o botão está"
    const usados = new Set();
    d.querySelectorAll('*').forEach((el) => { for (const a of [...el.attributes]) if (/^on/i.test(a.name)) { el.setAttribute(a.name, a.value.replace(/\bdocument\./g, 'this.getRootNode().')); (a.value.match(/[A-Za-z_$][\w$]*(?=\s*\()/g) || []).forEach((n) => usados.add(n)); } });
    let corpoOnload = d.body && d.body.getAttribute('onload'); if (corpoOnload) codigo.push('window.addEventListener("load", function(){' + corpoOnload + '});');
    if (d.body) comId.forEach((c) => d.body.appendChild(c));
    const html = d.body ? d.body.innerHTML : '';
    let js = codigo.join('\n;\n');
    // tudo que o HTML chama por onclick="nome()" precisa estar no window
    const decl = new Set(); js.replace(/(?:^|[\s;{}])(?:async\s+)?function\s+([A-Za-z_$][\w$]*)|(?:^|[\s;{}])(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/g, (m, a, b) => { decl.add(a || b); return m; });
    const exp = [...decl].filter((n) => usados.has(n) || /^(?:async\s+)?function/.test('')); // só o que o HTML usa
    const expTodos = [...new Set([...decl].filter((n) => usados.has(n)))];
    if (modulo) avisos.push('usa import/module: fica como página dentro da tela');
    return { libs, css, html, js, exporta: expTodos, modulo, avisos };
  }
  function telaJS(f, c) {
    const cab = '/* tela: ' + String(f.nome).replace(/\*\//g, '') + ' — veio de ' + String(f.de || f.id).replace(/\*\//g, '') + '\n   Para mudar o VISUAL desta tela: css. O CONTEÚDO: html. O que ela FAZ: dentro de rodar(). */\n';
    const base = 'id: ' + JSON.stringify(f.id) + ', nome: ' + JSON.stringify(f.nome) + ', icone: ' + JSON.stringify(f.icone || '🧰') + ', desc: ' + JSON.stringify(f.desc || '');
    if (c.modulo) // não dá para pôr numa caixa: a tela mostra a página inteira dela
      return cab + '(window.SK_TELAS = window.SK_TELAS || []).push({ ' + base + ',\n  css: ".tela-raiz{height:calc(100vh - 120px)}iframe{width:100%;height:100%;border:0;background:#fff}",\n  html: "<iframe></iframe>",\n  rodar: function (document, window, corpo) { corpo.querySelector("iframe").srcdoc = ' + JSON.stringify(f.html).replace(/<\/script/gi, '<\\/script') + '; }\n});\n';
    return cab + '(window.SK_TELAS = window.SK_TELAS || []).push({ ' + base + ',\n' +
      '  libs: ' + JSON.stringify(c.libs) + ',\n' +
      '  css: ' + JSON.stringify(c.css) + ',\n' +
      '  html: ' + JSON.stringify(c.html) + ',\n' +
      '  rodar: function (document, window, corpo) {\n' + c.js + '\n;' + c.exporta.map((n) => 'try { window.' + n + ' = ' + n + '; } catch (e) {}').join(' ') + '\n  }\n});\n';
  }
  function fichasDisponiveis() {
    const pasta = SK.fs.list().some((p) => p.startsWith('versao-pronta/ferramentas/')) ? 'versao-pronta/ferramentas/' : 'ferramentas/';
    return SK.fs.list().filter((p) => p.startsWith(pasta) && /^[^/]+\.js$/.test(p.slice(pasta.length))).map((p) => {
      const t = String(SK.fs.read(p) || ''); const i = t.indexOf('.push(');
      try { const f = JSON.parse(t.slice(i + 6, t.lastIndexOf(')'))); f.de = p; return f; } catch (e) { return null; }
    }).filter((f) => f && f.html);
  }
  function juntar(ids) {
    const todas = fichasDisponiveis(), escolhidas = ids.map((i) => todas.find((f) => f.id === i)).filter(Boolean);
    if (!escolhidas.length) throw new Error('Escolha pelo menos uma ferramenta.');
    for (const p of SK.fs.list().filter((x) => x.startsWith(D))) SK.fs.remove(p);
    const nome = String((SK.fs.project && SK.fs.project.name) || 'Meu app').replace(/[<>"&]/g, ''), rel = [], idsT = [];
    const EMO = /^\s*((?:\p{Extended_Pictographic}|\p{Emoji_Presentation})(?:\uFE0F|\u200D\p{Extended_Pictographic})*)\s*/u;
    for (const f of escolhidas) {
      // nome limpo ("Juntador-Plus-10-12-B" → "Juntador Plus") e o ícone do título da própria ferramenta
      const tit = ((/<title[^>]*>\s*([^<]{2,90}?)\s*<\/title>/i.exec(f.html || '') || [])[1] || '').trim();
      const ev = EMO.exec(tit) || EMO.exec(((/<h1[^>]*>\s*([^<]{2,90})/i.exec(f.html || '') || [])[1] || ''));
      if ((!f.icone || f.icone === '🧰') && ev) f.icone = ev[1];
      f.nome = String(f.nome || f.id).replace(/\s*\(\d+\)\s*$/, '').replace(/[-_ ]\d{1,2}[-_]\d{1,2}([-_][a-z]{1,2})?([-_ ]\d)?$/i, '').replace(/(\w)[-_](?=\w)/g, '$1 ').trim() || f.id;
      if (f.nome.length <= 2 && tit) f.nome = tit.replace(EMO, '').trim() || f.nome;
      const c = converter(f); const id = slug(f.id || f.nome); idsT.push(id); f.id = id;
      SK.fs.write(D + 'telas/' + id + '.js', telaJS(f, c), { silent: true });
      rel.push((c.modulo ? '🪟 ' : '✅ ') + f.nome + (c.libs.length ? ' · libs: ' + c.libs.length : '') + (c.exporta.length ? ' · funções do HTML: ' + c.exporta.join(', ') : '') + (c.avisos.length ? ' · ' + c.avisos.join('; ') : ''));
    }
    SK.fs.write(D + 'index.html', INDEX(nome, idsT), { silent: true });
    SK.fs.write(D + 'css/app.css', CSS_APP, { silent: true });
    SK.fs.write(D + 'js/app.js', window.SK_JUNTO_APP_SRC || '', { silent: true });
    SK.fs.write(D + 'manifest.json', JSON.stringify({ name: nome, short_name: nome.slice(0, 12), start_url: './index.html', scope: './', display: 'standalone', background_color: '#0f1420', theme_color: '#0f1420', icons: [] }, null, 1), { silent: true });
    SK.fs.write(D + 'LEIA-ME.md', '# ' + nome + ' — app juntado (molde Caça-Bug)\n\n- `index.html`: barra de cima, telas, menu embaixo.\n- `css/app.css`: o visual de TODO o app (cores, tema claro/escuro).\n- `js/app.js`: o motor (menu, tema, abrir telas). Não precisa mexer.\n- `telas/<id>.js`: cada ferramenta. Dentro: `css` (visual só dela), `html` (o que aparece) e `rodar()` (o que ela faz).\n\nPara acrescentar outra ferramenta: Mini SK → 🧩 Modularizar → 🧱 Juntar de verdade, marque mais uma.\n\n' + rel.map((r) => '- ' + r).join('\n') + '\n');
    SK.emit('fs-change', { type: 'import' }); try { SK.tree.render(); } catch (e) {}
    return rel;
  }
  function ligar(box) {
    const sec = box.querySelector('#vp-sec'); if (!sec || sec.querySelector('#jt-sec')) return;
    sec.insertAdjacentHTML('beforeend', '<div id="jt-sec" style="border-top:1px dashed var(--bd,rgba(127,127,127,.35));margin-top:10px;padding-top:8px">' +
      '<b>🧱 Juntar de verdade (estilo Caça-Bug)</b> <span class="muted small">— poucas ferramentas (3 a 8) viram UM app: menu embaixo, cada uma é uma tela (não prateleira, não janelinha), o CSS de uma não estraga o da outra.</span>' +
      '<div class="row wrap" style="margin-top:6px"><button class="btn primary" id="jt-escolher">🧱 Escolher e juntar</button><button class="btn" id="jt-ver">👁 Ver o app</button><button class="btn" id="jt-zip">⬇ Baixar (.zip)</button></div><div id="jt-res" class="small" style="margin-top:6px"></div></div>');
    const res = sec.querySelector('#jt-res'), E = SK.esc;
    sec.querySelector('#jt-escolher').onclick = () => {
      const L = fichasDisponiveis(); if (!L.length) { res.textContent = '⚠ Monte primeiro (🧩 Montar agora) ou crie a 📦 versão pronta.'; return; }
      res.innerHTML = '<p>Marque as que vão para o app (ideal: 3 a 8). A ordem do menu é a ordem desta lista.</p>' + L.map((f) => '<label style="display:block;padding:4px 0"><input type="checkbox" class="jt-c" value="' + E(f.id) + '"> ' + E((f.icone || '🧰') + ' ' + f.nome) + '</label>').join('') + '<button class="btn primary" id="jt-ok" style="width:100%;margin-top:6px">🧱 Juntar as marcadas</button>';
      res.querySelector('#jt-ok').onclick = () => {
        const ids = [...res.querySelectorAll('.jt-c:checked')].map((c) => c.value);
        if (ids.length > 12 && !confirm('São ' + ids.length + '. Com muitas fica mais pesado e mais fácil dar erro. Juntar mesmo assim?')) return;
        try { const r = juntar(ids); res.innerHTML = '✅ App criado em <b>app-junto/</b>:<br>' + r.map(E).join('<br>') + '<br><span class="muted">✅ = virou tela de verdade · 🪟 = usa "import" e ficou como página dentro da tela.</span> Toque 👁 Ver o app.'; } catch (e) { res.textContent = '⚠ ' + e.message; }
      };
    };
    sec.querySelector('#jt-ver').onclick = () => { if (!SK.fs.exists(D + 'index.html')) { res.textContent = '⚠ Junte primeiro (🧱).'; return; } try { SK.editor.open(D + 'index.html', { noFocus: true }); } catch (e) {} try { SK.preview.show(D + 'index.html'); } catch (e) {} };
    sec.querySelector('#jt-zip').onclick = async () => { const ps = SK.fs.list().filter((p) => p.startsWith(D)); if (!ps.length) { res.textContent = '⚠ Junte primeiro (🧱).'; return; } const n = String((SK.fs.project && SK.fs.project.name) || 'app').replace(/[^\w-]+/g, '-'); SK.download(n + '-app-junto.zip', await SK.zip.write(ps.map((p) => ({ name: n + '/' + p.slice(D.length), data: SK.fs.read(p) }))), 'application/zip'); };
  }
  if (SK.montarPainel && SK.montarPainel.ligar) {
    const orig = SK.montarPainel.ligar;
    SK.montarPainel.ligar = function (box) { const r = orig.apply(this, arguments); try { ligar(box); } catch (e) {} return r; };
    const b = document.getElementById('vp-sec'); if (b) ligar(b.closest('#mt-sec').parentElement);
  }
  SK.juntar = { juntar, converter, fichasDisponiveis };
})(window.SK);
