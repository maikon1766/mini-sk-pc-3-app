/* =========================================================================
   nome-por-dentro.js (13/12-A) · 🏷 dá nome certo para arquivo de nome aleatório
   "file_123.html", "download (3).html", "Pasted-17349…", "a8f3c2e1….jsx", "code.js"…
   viram o nome que está DENTRO do código:
     // arquivo: painel.js   ·   <title>Calculadora de prazos</title>   ·   <h1>…</h1>
     export default function Agenda()   ·   """Organizar processo"""  ·  # Resumo
   E acha os iguaizinhos (mesmo código, mesmo que o nome seja outro).
   SKNome.aleatorio(nome) · SKNome.deDentro(texto, ext) · SKNome.sugerir(nome, texto)
   SKNome.marca(texto) → "impressão digital" do conteúdo (para tirar repetidos)
   ========================================================================= */
(function (G) {
  'use strict';
  const RUINS = /^(file|files|arquivo|download|downloads|untitled|sem[\s_-]?t[ií]tulo|sem[\s_-]?nome|code|codigo|c[oó]digo|pasted|paste|colado|image|novo|nova|new|temp|tmp|copy|c[oó]pia|documento|doc|script|index|main|app|teste|test|component|componente|page|pagina|p[aá]gina|output|saida|sa[ií]da|result|resultado|claude|gemini|chatgpt|gpt|artifact|artefato|replit|v\d+)?$/i;
  function aleatorio(nome) {
    const base = String(nome || '').split(/[\\/]/).pop().replace(/\.[^.]+$/, '');
    const s = base.replace(/\s*\(\d+\)\s*$/, '').replace(/[\s_-]*(c[oó]pia|copy)( de)?[\s_-]*/gi, '').replace(/[\s_.-]*\d+$/, '').trim();
    if (!s) return true;
    if (RUINS.test(s)) return true;
    if (/^pasted[\s_-]/i.test(base) || /^(img|vid|scr|screenshot)[\s_-]?\d/i.test(base)) return true;
    if (/^[a-f0-9]{8,}([-_][a-f0-9]{4,})*$/i.test(base)) return true;          // hash / uuid
    if (/^[A-Za-z0-9_-]{16,}$/.test(base) && /\d/.test(base) && /[a-z]/.test(base) && /[A-Z]/.test(base)) return true; // id aleatório
    if (/^\d[\d\s_.-]{5,}$/.test(base)) return true;                              // só números / data
    return false;
  }
  const limpa = (s) => String(s).replace(/&[a-z]+;|&#\d+;/gi, ' ').replace(/[\u{1F000}-\u{1FFFF}☀-➿️]/gu, '').replace(/[<>:"/\\|?*\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
  function deDentro(t, ext) {
    t = String(t || '').slice(0, 200000); ext = String(ext || '').toLowerCase();
    let m;
    if ((m = /^[ \t]*(?:\/\/|#|<!--|\/\*+|\*)\s*(?:arquivo|file|filename|nome)\s*[:=]\s*([^\s*>]+)/im.exec(t.slice(0, 3000)))) return { nome: m[1].split(/[\\/]/).pop(), de: 'cabeçalho "arquivo:"', comExt: /\.\w+$/.test(m[1]) };
    if ((m = /<title[^>]*>\s*([^<]{2,90}?)\s*<\/title>/i.exec(t)) && limpa(m[1])) return { nome: limpa(m[1]), de: '<title>' };
    if (/^(jsx|tsx|js|ts|mjs)$/.test(ext) || /export\s+default|function\s+[A-Z]/.test(t)) {
      if ((m = /export\s+default\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]{2,})/.exec(t)) || (m = /export\s+default\s+class\s+([A-Za-z_$][\w$]{2,})/.exec(t)) || (m = /export\s+default\s+([A-Z][\w$]{2,})\s*;?\s*$/m.exec(t)) || (m = /^(?:export\s+)?(?:const|function|class)\s+([A-Z][\w$]{2,})\b/m.exec(t))) {
        if (!/^(App|Main|Index|Page|Component|Home)$/.test(m[1])) return { nome: m[1], de: 'nome do componente' };
      }
    }
    if ((m = /<h1[^>]*>\s*([^<{]{2,70}?)\s*<\/h1>/i.exec(t)) && limpa(m[1])) return { nome: limpa(m[1]), de: '<h1>' };
    if (ext === 'py' && ((m = /^\s*(?:"""|''')\s*([^\n"']{3,70})/.exec(t)) || (m = /^\s*#(?!!)\s*([^\n=\-#][^\n]{2,70})/.exec(t)))) return { nome: limpa(m[1].replace(/[-—:].*$/, '')) || limpa(m[1]), de: 'comentário do topo' };
    if ((m = /^\s*\/\*\*?\s*\n?\s*\*?\s*([^\n*]{3,70})/.exec(t)) || (m = /^\s*\/\/\s*([^\n]{3,70})/.exec(t))) { const n = limpa(m[1].replace(/[—–-]\s.*$/, '').replace(/[=─━]{2,}.*/, '')); if (n && n.length > 2 && !/^(use strict|eslint|@ts|jshint)/i.test(n)) return { nome: n, de: 'comentário do topo' }; }
    if ((m = /^\s*(?:export\s+)?(?:async\s+)?function\s+([a-zA-Z_$][\w$]{3,})/m.exec(t))) return { nome: m[1], de: 'primeira função' };
    return null;
  }
  // nome novo (com a extensão certa) ou null se não precisa / não achou
  function sugerir(nome, texto) {
    const base = String(nome || '').split(/[\\/]/).pop(), ext = (/\.([^.]+)$/.exec(base) || [, ''])[1];
    if (!aleatorio(base)) return null;
    const d = deDentro(texto, ext); if (!d) return null;
    let n = d.nome; if (!d.comExt) n = n.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w\s-]+/g, ' ').trim().replace(/\s+/g, '-').replace(/-+/g, '-').toLowerCase().slice(0, 50) + (ext ? '.' + ext : '');
    if (!n || n.replace(/\.[^.]+$/, '') === base.replace(/\.[^.]+$/, '')) return null;
    return { nome: n, titulo: d.comExt ? d.nome.replace(/\.[^.]+$/, '') : d.nome, de: d.de };
  }
  // impressão digital: igual mesmo com espaços/quebras de linha diferentes no fim das linhas
  function marca(t) {
    const s = String(t || '').replace(/\r\n?/g, '\n').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
    let h1 = 0x811c9dc5, h2 = 0; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = (h2 * 31 + c) | 0; }
    return s.length + ':' + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
  }
  G.SKNome = { aleatorio, deDentro, sugerir, marca };
})(typeof window !== 'undefined' ? window : self);
