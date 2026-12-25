/* =========================================================================
   Mini SK — 99b-ia-flutuante.js (16/12)
   🤖 BOTÃOZINHO FIXO DA IA: fica sempre na tela, em qualquer lugar do Mini SK
   (editor, Playground em tela cheia, Oficina, ferramentas…). Arraste para onde quiser.
   Tocar = a 🤖 IA abre por cima de tudo · tocar de novo (✖) = fecha.
   ========================================================================= */
(function () {
  'use strict';
  const css = document.createElement('style');
  css.textContent =
    'body.ia-flutua #side{position:fixed!important;top:0!important;right:0!important;bottom:0!important;left:auto!important;width:min(460px,100vw)!important;max-width:100vw!important;z-index:960!important;transform:none!important;display:flex!important;flex-direction:column;box-shadow:-6px 0 24px rgba(0,0,0,.45)}' +
    'body.ia-flutua .modal-wrap{z-index:985!important}body.ia-flutua #toast,body.ia-flutua .gate{z-index:990!important}' +
    '#ia-fab{position:fixed;z-index:970;width:50px;height:50px;border-radius:50%;border:2px solid #16a34a;background:#0f172a;color:#fff;font-size:22px;line-height:1;box-shadow:0 4px 14px rgba(0,0,0,.45);touch-action:none;cursor:grab;padding:0}' +
    '#ia-fab:active{transform:scale(.95)}';
  document.head.appendChild(css);
  const iaAberta = () => document.body.classList.contains('side-open') && document.body.dataset.lado === 'ai';
  function pintar() { const b = document.getElementById('ia-fab'); if (b) b.textContent = document.body.classList.contains('ia-flutua') && iaAberta() ? '✖' : '🤖'; }
  function alternar() {
    if (document.body.classList.contains('ia-flutua') && iaAberta()) {
      const x = document.getElementById('side-close'); if (x) x.click();
      document.body.classList.remove('ia-flutua');
    } else {
      document.body.classList.add('ia-flutua');
      if (!iaAberta()) { const b = document.querySelector('[data-open="ai"]'); if (b) b.click(); }
      setTimeout(() => { const t = document.querySelector('#side [data-side="ai"] textarea'); if (t) try { t.focus({ preventScroll: true }); } catch (e) {} }, 150);
    }
    pintar();
  }
  // se fechar a IA por outro lugar (✕ do painel, outro botão), o botão volta ao normal
  new MutationObserver(() => { if (!iaAberta() && document.body.classList.contains('ia-flutua')) document.body.classList.remove('ia-flutua'); pintar(); }).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-lado'] });
  function criar() {
    if (document.getElementById('ia-fab')) return;
    const b = document.createElement('button'); b.id = 'ia-fab'; b.type = 'button'; b.textContent = '🤖'; b.title = 'IA (arraste para mudar de lugar)'; b.setAttribute('aria-label', 'Abrir a IA');
    let pos = null; try { pos = JSON.parse(localStorage.getItem('ia-fab') || 'null'); } catch (e) {}
    const por = (x, y) => { b.style.left = Math.max(4, Math.min(innerWidth - 54, x)) + 'px'; b.style.top = Math.max(4, Math.min(innerHeight - 54, y)) + 'px'; };
    if (pos) por(pos.x, pos.y); else { b.style.right = '14px'; b.style.bottom = '84px'; }
    document.body.appendChild(b);
    let ini = null, mexeu = false;
    b.addEventListener('pointerdown', (e) => { ini = { x: e.clientX, y: e.clientY, l: b.offsetLeft, t: b.offsetTop }; mexeu = false; try { b.setPointerCapture(e.pointerId); } catch (x) {} });
    b.addEventListener('pointermove', (e) => { if (!ini) return; const dx = e.clientX - ini.x, dy = e.clientY - ini.y; if (!mexeu && Math.abs(dx) + Math.abs(dy) < 6) return; mexeu = true; b.style.right = 'auto'; b.style.bottom = 'auto'; por(ini.l + dx, ini.t + dy); });
    b.addEventListener('pointerup', () => { if (!ini) return; ini = null; if (mexeu) { try { localStorage.setItem('ia-fab', JSON.stringify({ x: b.offsetLeft, y: b.offsetTop })); } catch (e) {} return; } alternar(); });
    addEventListener('resize', () => { if (b.style.left) por(b.offsetLeft, b.offsetTop); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', criar); else criar();
})();
