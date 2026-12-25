/* =========================================================================
   Mini SK — 98k-versao-pronta.js (15/12-G) · 📦 VERSÃO PRONTA DO 🧩 MONTAR
   Depois de 🧩 Montar, o projeto fica com tudo misturado (fontes/, os .js,
   o hub, os arquivos velhos). Aqui:
   📦 Criar a versão pronta → pasta versao-pronta/ LIMPA, só com o que roda:
       index.html (o app: cartões → abre a ferramenta em tela cheia, igual
       ao Caça-Bug), ferramentas/<id>.js, ordem.txt, manifest + sw (vira PWA/APK).
   👁 Ver a versão pronta (Preview) · ⬇ Baixar (.zip)
   🧽 Deixar o projeto SÓ com a versão pronta → o resto vai para _antigo/
       (não apaga nada; dá para voltar). Pergunta antes.
   ========================================================================= */
(function (SK) {
  'use strict';
  const D = 'versao-pronta/';
  const fichas = () => {
    const ids = SK.fs.exists('ferramentas/ordem.txt') ? String(SK.fs.read('ferramentas/ordem.txt')).split('\n').map((x) => x.trim()).filter(Boolean) : [];
    const todos = SK.fs.list().filter((p) => /^ferramentas\/[^/]+\.js$/.test(p)).map((p) => p.slice(12, -3));
    return ids.filter((i) => todos.includes(i)).concat(todos.filter((i) => !ids.includes(i)));
  };
  // lê a ficha guardada no ferramentas/<id>.js
  function ficha(id) { const t = String(SK.fs.read('ferramentas/' + id + '.js') || ''); const i = t.indexOf('.push('); try { return JSON.parse(t.slice(i + 6, t.lastIndexOf(')'))); } catch (e) { return { id, nome: id, html: t }; } }
  // "tsx-para-html-10-12-a", "raio-x-pasta-10-12-a-2", "desmontador-backup-2" → mesma família
  const base = (id) => String(id).replace(/(-\d{1,2}-\d{1,2}(-[a-z]{1,2})?)?(-v?\d{1,2})?(-copia|-copy)?$/i, '').replace(/-+$/, '') || id;
  const peso = (id) => { const m = /-(\d{1,2})-(\d{1,2})(?:-([a-z]{1,2}))?/i.exec(id); return m ? (+m[2]) * 1e6 + (+m[1]) * 1e4 + (m[3] ? parseInt(m[3], 36) : 0) : 0; };
  function familias(ids) {
    const g = new Map(), marcas = new Map(), iguais = [];
    for (const id of ids.slice().sort((a, b) => a.length - b.length)) {
      const f = ficha(id), k = (f.html || '').length + ':' + (f.html || '').slice(0, 300) + (f.html || '').slice(-300);
      if (marcas.has(k)) { iguais.push([id, marcas.get(k)]); continue; } marcas.set(k, id);
      const b = base(id); if (!g.has(b)) g.set(b, []); g.get(b).push({ id, nome: f.nome || id, kb: Math.round((f.html || '').length / 1024), peso: peso(id) });
    }
    for (const l of g.values()) l.sort((a, b) => b.peso - a.peso || b.kb - a.kb); // a 1ª = a mais nova (ou a maior)
    return { grupos: [...g.entries()], iguais };
  }
  const nomeApp = () => String((SK.fs.project && SK.fs.project.name) || 'Minhas ferramentas').replace(/[<>"&]/g, '');
  function indexHTML(titulo, ids) {
    return '<!doctype html>\n<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<title>' + titulo + '</title>\n<link rel="manifest" href="manifest.json"><meta name="theme-color" content="#0f172a">\n' +
      '<style>html{height:100%;overflow:hidden;overscroll-behavior:auto}body{position:fixed;inset:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain}:root{--bg:#0f172a;--bg2:#16213a;--tx:#e6edf8;--mu:#94a3b8;--ln:#334155;--ac:#2563eb}@media (prefers-color-scheme:light){:root{--bg:#f8fafc;--bg2:#fff;--tx:#0f172a;--mu:#64748b;--ln:#cbd5e1}}\n' +
      'body{margin:0;background:var(--bg);color:var(--tx);font:15px/1.4 system-ui,sans-serif}header{padding:10px 14px;background:var(--bg2);border-bottom:1px solid var(--ln);position:sticky;top:0;z-index:2}h1{font-size:18px;margin:0 0 6px}\n' +
      '#busca{width:100%;box-sizing:border-box;font-size:16px;padding:8px 10px;border-radius:9px;border:1px solid var(--ln);background:var(--bg);color:var(--tx)}main{padding:10px 14px 40px;max-width:900px;margin:0 auto}\n' +
      '.c{display:block;width:100%;text-align:left;background:var(--bg2);color:var(--tx);border:1px solid var(--ln);border-radius:12px;padding:12px;margin:8px 0;font:inherit;cursor:pointer}.c b{font-size:16px}.c small{display:block;color:var(--mu);margin-top:3px}\n' +
      '#tela{position:fixed;inset:0;background:var(--bg);display:none;flex-direction:column;z-index:5}#tela.on{display:flex}.bar{display:flex;gap:8px;align-items:center;padding:6px 8px;background:var(--bg2);border-bottom:1px solid var(--ln)}\n' +
      '.bar button,.bar label{font:15px system-ui;padding:8px 12px;border-radius:9px;border:1px solid var(--ln);background:var(--bg);color:var(--tx);cursor:pointer}#nome{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#quadros{flex:1;position:relative}#quadros iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#fff}</style></head><body>\n' +
      '<header><h1>🧰 ' + titulo + '</h1><input id="busca" type="search" placeholder="🔍 Procurar ferramenta"></header>\n<main id="lista"></main>\n' +
      '<div id="tela"><div class="bar"><button id="volta">← Voltar</button><b id="nome"></b><label id="lb-arq" hidden>📂 Arquivo<input type="file" id="arq" hidden></label><button id="rec" title="Recarregar">⟳</button></div><div id="quadros"></div></div>\n' +
      ids.map((i) => '<script src="ferramentas/' + i + '.js"></script>').join('\n') + '\n' +
      '<script>\n(function(){var L=window.CB_FERRAMENTAS||[],vivos={},atual=null,$=function(i){return document.getElementById(i)};\n' +
      'function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[c]})}\n' +
      'function pintar(){var q=$("busca").value.trim().toLowerCase();$("lista").innerHTML=L.map(function(t,i){return(!q||(t.nome+" "+(t.desc||"")).toLowerCase().indexOf(q)>=0)?\'<button class="c" data-i="\'+i+\'"><b>\'+esc(t.icone||"🧰")+" "+esc(t.nome)+"</b><small>"+esc(t.desc||"")+"</small></button>":""}).join("")||"<p>Nenhuma ferramenta.</p>"}\n' +
      'function semChiclete(h){var t="<style>html{height:100%;overflow:hidden;overscroll-behavior:auto}body{position:fixed;inset:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain}<\\/style>",m=/<head[^>]*>/i.exec(h);return m?h.slice(0,m.index+m[0].length)+t+h.slice(m.index+m[0].length):t+h}\n' +
      'function abrir(i){atual=L[i];$("nome").textContent=(atual.icone||"")+" "+atual.nome;for(var k in vivos)vivos[k].style.display=(k==atual.id?"":"none");if(!vivos[atual.id]){var f=document.createElement("iframe");f.setAttribute("allow","clipboard-read; clipboard-write; microphone; camera; fullscreen");f.srcdoc=semChiclete(atual.html);$("quadros").appendChild(f);vivos[atual.id]=f}$("lb-arq").hidden=!atual.alimenta;$("tela").className="on";try{history.pushState({t:1},"")}catch(e){}}\n' +
      'function fechar(){$("tela").className=""}\n' +
      '$("lista").onclick=function(e){var c=e.target.closest("[data-i]");if(c)abrir(+c.dataset.i)};$("busca").oninput=pintar;$("volta").onclick=function(){fechar();try{history.back()}catch(e){}};\n' +
      'addEventListener("popstate",fechar);$("rec").onclick=function(){var f=atual&&vivos[atual.id];if(f)f.srcdoc=f.srcdoc};\n' +
      '$("arq").onchange=function(e){var f=e.target.files[0];e.target.value="";if(!f||!atual)return;try{vivos[atual.id].contentWindow.__hub.abrir(f,"A")}catch(er){alert("Esta ferramenta não aceitou o arquivo: "+er.message)}};\n' +
      'pintar();if("serviceWorker" in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register("sw.js").catch(function(){});})();\n<\/script>\n</body></html>\n';
  }
  const SW = (v, ids) => "const CACHE='versao-pronta-" + v + "';const B=['./','./index.html','./manifest.json'" + ids.map((i) => ",'./ferramentas/" + i + ".js'").join('') + "];\n" +
    "self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(B)).then(()=>self.skipWaiting()))});\n" +
    "self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});\n" +
    "self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(k=>k.put(e.request,c))}return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('./index.html'))))});\n";
  function criar(escolhidos) {
    if (!SK.fs.project) throw new Error('Abra um projeto primeiro.');
    const ids = escolhidos || fichas(); if (!ids.length) throw new Error('Ainda não tem ferramenta montada. Toque 🧩 Montar agora primeiro.');
    for (const p of SK.fs.list().filter((x) => x.startsWith(D))) SK.fs.remove(p);
    const titulo = nomeApp();
    SK.fs.write(D + 'index.html', indexHTML(titulo, ids), { silent: true });
    for (const i of ids) {
      const f = ficha(i); let n = String(f.nome || i);
      // nome aleatório ("download (3)") → o de dentro (<title>); tira versão e (2) do nome que aparece
      try { const limpo = n.replace(/\s*\(\d+\)\s*$/, '').replace(/[-_ ]\d{1,2}[-_]\d{1,2}([-_][a-z]{1,2})?$/i, '').trim(); if (window.SKNome && (!limpo || /^(download|downloads|file|arquivo|untitled|sem[\s_-]?t[ií]tulo|sem[\s_-]?nome|pasted.*|code|c[oó]digo|index|page|p[aá]gina|novo|new|copy|c[oó]pia|documento|teste|test)$/i.test(limpo) || /^[a-f0-9]{8,}$/i.test(limpo) || /^\d+$/.test(limpo))) { const d = SKNome.deDentro(f.html || '', 'html'); if (d) n = d.nome; } } catch (e) {}
      n = n.replace(/\s*\(\d+\)\s*$/, '').replace(/[-_ ]\d{1,2}[-_]\d{1,2}([-_][a-z]{1,2})?([-_ ]\d)?$/i, '').replace(/(\w)[-_](?=\w)/g, '$1 ').trim() || i;
      f.nome = n;
      SK.fs.write(D + 'ferramentas/' + i + '.js', '/* ' + n + ' — versão pronta (veio de ferramentas/' + i + '.js) */\n(window.CB_FERRAMENTAS = window.CB_FERRAMENTAS || []).push(' + JSON.stringify(f).replace(/<\/script/gi, '<\\/script') + ');\n', { silent: true });
    }
    SK.fs.write(D + 'ferramentas/ordem.txt', ids.join('\n') + '\n', { silent: true });
    SK.fs.write(D + 'manifest.json', JSON.stringify({ name: titulo, short_name: titulo.slice(0, 12), start_url: './index.html', scope: './', display: 'standalone', background_color: '#0f172a', theme_color: '#0f172a', icons: [] }, null, 1), { silent: true });
    SK.fs.write(D + 'sw.js', SW(Date.now().toString(36), ids), { silent: true });
    SK.fs.write(D + 'LEIA-ME.md', '# ' + titulo + ' — versão pronta\n\nSó o que roda: `index.html` (abre as ferramentas em tela cheia) + `ferramentas/` (uma por arquivo).\n\n- Para mudar uma ferramenta: mude o HTML original em `fontes/` (no projeto de trabalho), 🧩 Montar de novo e 📦 Criar a versão pronta de novo.\n- Para APK: Mini SK → 📦 APK com esta pasta.\n');
    SK.emit('fs-change', { type: 'import' }); try { SK.tree.render(); } catch (e) {}
    return ids.length;
  }
  function ver() {
    if (!SK.fs.exists(D + 'index.html')) throw new Error('Crie a versão pronta primeiro (📦).');
    try { SK.editor.open(D + 'index.html', { noFocus: true }); } catch (e) {}
    try { SK.preview.show(D + 'index.html'); } catch (e) {}
  }
  async function baixar() {
    const ps = SK.fs.list().filter((p) => p.startsWith(D)); if (!ps.length) throw new Error('Crie a versão pronta primeiro (📦).');
    const ents = ps.map((p) => ({ name: nomeApp().replace(/[^\w-]+/g, '-') + '/' + p.slice(D.length), data: SK.fs.read(p) }));
    const blob = await SK.zip.write(ents); SK.download(nomeApp().replace(/[^\w-]+/g, '-') + '-versao-pronta.zip', blob, 'application/zip');
  }
  async function soAPronta() {
    const ps = SK.fs.list().filter((p) => p.startsWith(D)); if (!ps.length) throw new Error('Crie a versão pronta primeiro (📦).');
    const resto = SK.fs.list().filter((p) => !p.startsWith(D) && !p.startsWith('_antigo/') && !p.startsWith('.sk/'));
    if (!(await SK.confirm('🧽 Deixar o projeto SÓ com a versão pronta?\n\n• ' + resto.length + ' arquivo(s) antigos vão para a pasta _antigo/ (NÃO apaga nada).\n• A versão pronta passa a ficar na raiz do projeto.\n\nPara voltar: os arquivos estão em _antigo/.', { okText: 'Deixar só a versão pronta' }))) return false;
    if (SK.checkpoints) await SK.checkpoints.auto('Antes de deixar só a versão pronta');
    const carimbo = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
    for (const p of resto) SK.fs.rename(p, '_antigo/' + carimbo + '/' + p);
    for (const p of ps) SK.fs.rename(p, p.slice(D.length));
    SK.emit('fs-change', { type: 'import' }); try { SK.tree.render(); } catch (e) {}
    return resto.length;
  }
  function ligar(box) {
    const sec = box.querySelector('#mt-sec'); if (!sec || sec.querySelector('#vp-sec')) return;
    sec.insertAdjacentHTML('beforeend', '<div id="vp-sec" style="border-top:1px dashed var(--bd,rgba(127,127,127,.35));margin-top:8px;padding-top:8px">' +
      '<b>📦 Versão pronta</b> <span class="muted small">— uma pasta limpa, só com o que roda (o app com os cartões + as ferramentas). Sem fontes/, sem hub, sem bagunça.</span>' +
      '<div class="row wrap" style="margin-top:6px"><button class="btn primary" id="vp-criar">📦 Criar a versão pronta</button><button class="btn" id="vp-ver">👁 Ver</button><button class="btn" id="vp-zip">⬇ Baixar (.zip)</button><button class="btn" id="vp-so">🧽 Deixar só a versão pronta</button></div>' +
      '<div id="vp-res" class="small" style="margin-top:6px;white-space:pre-wrap"></div></div>');
    const res = (t) => { sec.querySelector('#vp-res').textContent = t; };
    sec.querySelector('#vp-criar').onclick = () => {
      try {
        const ids = fichas(); if (!ids.length) throw new Error('Ainda não tem ferramenta montada. Toque 🧩 Montar agora primeiro.');
        const F = familias(ids), E = SK.esc, varias = F.grupos.filter(([, l]) => l.length > 1), uma = F.grupos.filter(([, l]) => l.length === 1);
        const cx = sec.querySelector('#vp-res');
        cx.innerHTML = '<b>Escolha o que entra na versão pronta</b> (' + ids.length + ' montadas' + (F.iguais.length ? ', ' + F.iguais.length + ' igualzinha(s) já ficam de fora' : '') + ')' +
          (varias.length ? '<p class="small">🔁 <b>Com várias versões</b> — marquei a mais nova (ou a maior). Troque se quiser:</p>' + varias.map(([b, l]) => '<div style="border:1px solid var(--bd,rgba(127,127,127,.35));border-radius:8px;padding:6px;margin:4px 0"><b>' + E(b) + '</b>' + l.map((x, i) => '<label style="display:block;padding:3px 0"><input type="radio" name="vp-' + E(b) + '" value="' + E(x.id) + '"' + (i ? '' : ' checked') + '> ' + E(x.nome) + ' <span class="muted">(' + x.kb + ' KB)</span></label>').join('') + '<label style="display:block;padding:3px 0"><input type="radio" name="vp-' + E(b) + '" value=""> ✖ nenhuma</label></div>').join('') : '') +
          '<p class="small">🧰 <b>As outras</b> (desmarque o que não quer):</p>' + uma.map(([, l]) => '<label style="display:block;padding:3px 0"><input type="checkbox" class="vp-um" value="' + E(l[0].id) + '" checked> ' + E(l[0].nome) + '</label>').join('') +
          '<button class="btn primary" id="vp-ok" style="width:100%;margin-top:8px">📦 Criar com as escolhidas</button>';
        cx.style.whiteSpace = 'normal';
        cx.querySelector('#vp-ok').onclick = () => {
          const sel = [...cx.querySelectorAll('input[type=radio]:checked')].map((i) => i.value).filter(Boolean).concat([...cx.querySelectorAll('.vp-um:checked')].map((i) => i.value));
          const ordem = ids.filter((i) => sel.includes(i));
          try { const n = criar(ordem); cx.style.whiteSpace = 'pre-wrap'; res('✅ Pasta versao-pronta/ criada com ' + n + ' ferramenta(s) (de ' + ids.length + '). Só: index.html + ferramentas/ + manifest + sw. Toque 👁 Ver.'); } catch (e) { res('⚠ ' + e.message); }
        };
      } catch (e) { res('⚠ ' + e.message); }
    };
    sec.querySelector('#vp-velho') && 0;
    if (0) sec.querySelector('#vp-criar').onclick = () => { try { const n = criar(); res('✅ Pasta versao-pronta/ criada com ' + n + ' ferramenta(s): index.html + ferramentas/ + manifest + sw. Toque 👁 Ver.'); } catch (e) { res('⚠ ' + e.message); } };
    sec.querySelector('#vp-ver').onclick = () => { try { ver(); res('👁 A versão pronta abriu no Preview. Toque num cartão: a ferramenta abre em tela cheia; ← Voltar volta.'); } catch (e) { res('⚠ ' + e.message); } };
    sec.querySelector('#vp-zip').onclick = () => baixar().then(() => res('⬇ Baixei o .zip da versão pronta.')).catch((e) => res('⚠ ' + e.message));
    sec.querySelector('#vp-so').onclick = () => soAPronta().then((n) => { if (n !== false) res('🧽 Pronto: o projeto agora é só a versão pronta. Os ' + n + ' arquivo(s) antigos estão em _antigo/.'); }).catch((e) => res('⚠ ' + e.message));
  }
  // entra junto com a seção do 🧩 Montar (painel 🧩 Modularizar)
  if (SK.montarPainel && SK.montarPainel.ligar) {
    const orig = SK.montarPainel.ligar;
    SK.montarPainel.ligar = function (box) { const r = orig.apply(this, arguments); try { ligar(box); } catch (e) {} return r; };
    const b = document.getElementById('mt-sec'); if (b) ligar(b.parentElement);
  }
  // o 🧩 Montar passa a usar o nome de DENTRO do HTML (<title>) quando o arquivo tem nome aleatório
  if (SK.montar && SK.montar.receitaAuto && window.SKNome) {
    const ra = SK.montar.receitaAuto;
    SK.montar.receitaAuto = function () {
      return ra.apply(this, arguments).map((x) => {
        try { const t = SK.fs.read(x.fonte) || ''; const d = SKNome.deDentro(t, 'html'); const m = /<meta[^>]+name=["']description["'][^>]+content=["']([^"']{3,160})/i.exec(t);
          if (d && (SKNome.aleatorio(x.fonte) || /^\(?\d|copy|c[oó]pia|\(\d+\)/i.test(x.nome))) x.nome = d.nome; if (m && !x.desc) x.desc = m[1]; } catch (e) {}
        return x;
      });
    };
  }
  SK.versaoPronta = { criar, ver, baixar, soAPronta, ligar, indexHTML };
})(window.SK);
