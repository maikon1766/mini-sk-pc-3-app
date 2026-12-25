# MONTAR — transforma as ferramentas HTML do Mini SK em JS (igual ao Caça-Bug).
#
# O que ele faz:
#   pega TODO ferramentas/*.html e ferramentas/cloud/*.html
#   e guarda tudo dentro de UM arquivo JS: js/lib/ferr-embutidas.js
#   O Mini SK abre a ferramenta a partir desse JS (não abre o .html solto).
#
# Quando rodar: TODA VEZ que você trocar, consertar ou acrescentar uma ferramenta .html.
#   Se não rodar, o Mini SK continua usando a cópia VELHA que está no JS.
#
# Como rodar (Termux ou PC), dentro da pasta do Mini SK:
#   python ferramentas/montar.py
#
# Ferramenta nova: ponha o .html em ferramentas/cloud/ e rode. Para ela aparecer na
# lista do 🧰, acrescente uma linha na LISTA de js/87c-ferramentas.js (id = nome do arquivo sem .html).
import json, os, re, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAIDA = os.path.join(RAIZ, 'js', 'lib', 'ferr-embutidas.js')

def limpar(t):
    # 1) "sem-cache": dentro do Mini SK ele apagava o cache e o PWA do PRÓPRIO Mini SK -> sai
    t = re.sub(r'<script id="sem-cache">.*?</script>', '', t, flags=re.S)
    # 2) "guarda" com interruptor compartilhado: uma página que travou deixava TODAS esticando -> sai
    t = re.sub(r'<script id="tela-firme-guarda">.*?</script>', '', t, flags=re.S)
    return t

F = {}
for pasta in ('ferramentas', 'ferramentas/cloud'):
    p = os.path.join(RAIZ, pasta)
    if not os.path.isdir(p):
        continue
    for nome in sorted(os.listdir(p)):
        if nome.endswith('.html'):
            cam = pasta + '/' + nome
            F[cam] = limpar(open(os.path.join(p, nome), encoding='utf-8').read())
            print('  ✔', cam)

js = '/* Ferramentas do Mini SK embutidas em JS (gerado por ferramentas/montar.py — não edite aqui). */\n'
js += 'window.SK_FERR = ' + json.dumps(F, ensure_ascii=False).replace('</script', '<\\/script') + ';\n'
open(SAIDA, 'w', encoding='utf-8').write(js)
print('\n✅ Montado:', len(F), 'ferramentas em js/lib/ferr-embutidas.js (%d KB)' % (len(js.encode()) // 1024))
