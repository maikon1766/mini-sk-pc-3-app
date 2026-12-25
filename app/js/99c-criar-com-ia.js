/* =========================================================================
   Mini SK — 99c-criar-com-ia.js (16/12)
   ✨ CRIAR PROJETO DO ZERO COM A IA (igual o "novo app" da Replit):
   você conta o app que quer → o Mini SK cria um projeto novo e vazio →
   manda o pedido para a 🤖 IA, que devolve todos os arquivos (modular) →
   toque em "Aplicar todos os arquivos" e o projeto aparece na árvore.
   O botão fica: na 🤖 IA (em cima da conversa) e em 🗂 Projetos.
   ========================================================================= */
(function (SK) {
  'use strict';
  const PEDIDO = (ideia, nome) =>
    'CRIE DO ZERO um projeto completo e FUNCIONANDO chamado "' + nome + '".\n\nO QUE EU QUERO:\n' + ideia + '\n\n' +
    'REGRAS:\n' +
    '- HTML + CSS + JavaScript puro, MODULAR: index.html, css/app.css e a pasta js/ com um arquivo por parte (ex.: js/00-base.js, js/10-tela.js…). Nada de um arquivo gigante.\n' +
    '- Abre direto no navegador, sem servidor, sem Replit, sem npm. Biblioteca de fora só se for indispensável (de cdnjs.cloudflare.com, com versão fixa).\n' +
    '- Tudo em português do Brasil. Funciona no celular e no computador (tela estreita e larga).\n' +
    '- Só dois temas simples: escuro e claro, com um botão para trocar.\n' +
    '- No CSS: html{height:100%;overflow:hidden;overscroll-behavior:auto}body{position:fixed;inset:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain}. NÃO use nada que trave a rolagem (nada de body position:fixed nem html overflow:hidden).\n' +
    '- Os dados ficam guardados no aparelho (localStorage ou IndexedDB), com botões para baixar e trazer um backup .json.\n' +
    '- Mande CADA arquivo INTEIRO num bloco ```linguagem filepath:caminho```. Comece pelo index.html. Não corte nenhum arquivo no meio.\n' +
    '- No fim, mande também o .sk/diario.md (bloco filepath) dizendo o que o app faz, o que já funciona e o que falta.\n' +
    '- Não diga que vai fazer: FAÇA nesta resposta.';

  function perguntar() {
    return new Promise((ok) => {
      const w = document.createElement('div'); w.className = 'modal-wrap'; w.style.zIndex = '985';
      w.innerHTML = '<div class="modal" role="dialog" aria-modal="true" style="max-width:560px;width:100%">' +
        '<h3>✨ Criar projeto do zero com a IA</h3>' +
        '<p class="muted small">Conte o app que você quer, do seu jeito (pode ditar). A 🤖 IA cria todos os arquivos.</p>' +
        '<label class="small">Nome do projeto</label><input class="inp" id="cz-nome" spellcheck="false" value="Meu app ' + new Date().toLocaleDateString('pt-BR').replace(/\//g, '-') + '">' +
        '<label class="small" style="margin-top:8px;display:block">O que o app faz?</label>' +
        '<textarea class="inp" id="cz-ideia" rows="7" style="width:100%;min-height:140px;resize:vertical" placeholder="Ex.: um app para eu guardar os prazos dos meus processos, com aviso de quantos dias faltam, busca e lista por cliente."></textarea>' +
        '<div class="row end" style="margin-top:10px"><button class="btn" data-x="no">Cancelar</button><button class="btn primary" data-x="ok">✨ Criar</button></div></div>';
      document.body.appendChild(w);
      setTimeout(() => SK.$('#cz-ideia', w).focus(), 30);
      w.addEventListener('click', (e) => {
        const x = e.target.closest('[data-x]'); if (!x && e.target !== w) return;
        if (x && x.dataset.x === 'ok') {
          const nome = SK.$('#cz-nome', w).value.trim(), ideia = SK.$('#cz-ideia', w).value.trim();
          if (!ideia) { SK.toast('Conte primeiro o que o app faz.', 'warn'); return; }
          w.remove(); ok({ nome: nome || 'Meu app', ideia });
        } else { w.remove(); ok(null); }
      });
    });
  }

  async function criar() {
    const r = await perguntar(); if (!r) return;
    let nome = r.nome;
    try {
      const existentes = (await SK.fs.listProjects()).map((p) => p.name);
      let n = 2; while (existentes.includes(nome)) nome = r.nome + ' (' + n++ + ')';
      await SK.fs.create(nome, { '.sk/diario.md': '# Diário do projeto\n\n## Objetivo\n' + r.ideia + '\n\n## Já funciona\n- (a IA vai preencher)\n\n## Falta\n- \n' });
    } catch (e) { SK.toast('Não consegui criar o projeto: ' + e.message, 'error'); return; }
    SK.app.openSide('ai');
    setTimeout(() => {
      const inp = document.getElementById('ai-in'), env = document.getElementById('ai-send');
      if (!inp || !env) { SK.toast('Abra a 🤖 IA e cole o pedido.', 'warn'); return; }
      try { if (SK.ai && SK.ai.recarregarMemoria) SK.ai.recarregarMemoria(); } catch (e) {}
      inp.value = PEDIDO(r.ideia, nome); inp.dispatchEvent(new Event('input'));
      env.click();
      SK.toast('✨ Projeto "' + nome + '" criado. Quando a IA terminar, toque em "Aplicar todos os arquivos".', 'ok');
    }, 400);
  }

  const botao = (cls) => { const b = document.createElement('button'); b.className = cls; b.type = 'button'; b.textContent = '✨ Projeto do zero com a IA'; b.title = 'Conte o app que você quer e a IA cria todos os arquivos'; b.style.cssText = 'border:2px solid #16a34a'; b.onclick = criar; b.dataset.cz = '1'; return b; };
  // põe o botão na 🤖 IA (ao lado de "Limpar conversa") e em 🗂 Projetos (ao lado de "Novo"), sempre que essas telas aparecem
  function colocar() {
    const lim = document.getElementById('ai-clear');
    if (lim && !lim.parentNode.querySelector('[data-cz]')) lim.parentNode.insertBefore(botao('btn small'), lim);
    const nv = document.getElementById('pj-new');
    if (nv && !nv.parentNode.querySelector('[data-cz]')) nv.parentNode.insertBefore(botao('btn small primary'), nv.nextSibling);
  }
  let t = 0; new MutationObserver(() => { clearTimeout(t); t = setTimeout(colocar, 60); }).observe(document.body, { childList: true, subtree: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', colocar); else colocar();
  SK.criarComIA = criar;
})(window.SK);
