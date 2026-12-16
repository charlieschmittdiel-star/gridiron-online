#!/usr/bin/env python3
"""Makes online/hoops.html and online/soccer.html (Hardwood Lab and Pitch Lab online) from the built game pages.

Each is the game's own built page (hoops/index.html, soccer/index.html) plus: a <base> so every address on the page
starts from the game's folder (so it loads the same bundle, styles and saves as the game), the online panel's styles,
a little script that sees every key first, and the online scripts at the end. Run it after build.py whenever the
markup of hoops/index.src.html or soccer/index.src.html changes (a change in the game's scripts needs nothing: the
online page loads the game's own bundle). From the repo root:  python3 build/online-pages.py
Football's online page (online/football.html) is still kept by hand: see online/README.md.
"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAMES = [('hoops', 'Hardwood Lab', '#0b1020'), ('soccer', 'Pitch Lab', '#0b1a10')]

STYLE = """<style>
/* the online panel (online/court.js). Under the access-code screens (z-index 100 and up) on purpose. */
#golp{position:fixed;left:8px;top:8px;z-index:50;max-width:min(560px,calc(100vw - 110px));font:13px/1.35 system-ui,sans-serif;color:#e8eef8}
#golp>button,#golp .golrow,#golp .gols,#golp .golsub{background:#121a2cee;border:1px solid #34456a;border-radius:10px;padding:6px 10px}
#golp .golrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#golp .golsub{margin-top:4px;color:#9fb0cc;font-size:12px}
#golp .gols{margin-top:4px}#golp .gols.ok{color:#8ee6a6}#golp .gols.bad{color:#ff9b8f}
#golp button,#golp input{font:inherit;border-radius:8px;border:1px solid #34456a;background:#1e2a44;color:#e8eef8;padding:5px 10px;cursor:pointer}
#golp>button{font-weight:700;padding:6px 14px}
#golp .golpill{font-weight:600;padding:5px 12px;color:#f5c542}
#golp .golbig{background:#2f6fd0;border-color:#4f8ff0;font-weight:700}
#golp input{width:8.5em;cursor:text}#golp .golci{width:5em;text-transform:uppercase;letter-spacing:.15em}
#golp .golcode{font:700 17px/1 ui-monospace,monospace;letter-spacing:.2em;color:#f5c542}
#golp .golkb{color:#9fb0cc;font-size:12px}#golp .golvia{color:#8ee6a6;cursor:help}#golp .golvia.golrl{color:#fcd34d}
#golp .golcl{gap:5px}#golp .golcl button{padding:3px 8px}#golp .golev{cursor:pointer;gap:6px}#golp .golev input{width:auto;margin:0}
#golov{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);z-index:6;background:#000b;color:#fff;padding:10px 18px;border-radius:10px;font:700 18px system-ui,sans-serif;pointer-events:none}
/* watching: the court and the scoreboard only. Your own game's menus and buttons stay hidden (they would do nothing). */
body.golw #ui,body.golw #modal,body.golw #gtop,body.golw:not(.golp2) #tch{display:none!important}
body.golw #cv{pointer-events:none}
/* quick chat and who came and went (online/social.js), at the right */
#golchat{position:fixed;right:10px;top:56px;z-index:50;display:flex;flex-direction:column;align-items:flex-end;gap:5px;pointer-events:none;font:600 14px/1.3 system-ui,sans-serif}
#golchat .golt{background:#121a2cee;border:1px solid #34456a;color:#e8eef8;border-radius:10px;padding:5px 11px;max-width:min(320px,60vw);transition:opacity .4s,transform .4s}
#golchat .golt.chat{border-color:#f5c542;color:#fff}#golchat .golt.note{color:#9fb0cc;font-weight:500;font-size:12px}
#golchat .golt.out{opacity:0;transform:translateX(12px)}
/* playing as Player 2 (online/cp2.js): who you are and your keys, along the bottom */
#gp2bar{position:fixed;left:50%;transform:translateX(-50%);bottom:8px;z-index:50;max-width:calc(100vw - 340px);min-width:260px;font:13px/1.35 system-ui,sans-serif;color:#e8eef8;background:#121a2cee;border:1px solid #38bdf8;border-radius:10px;padding:6px 10px;display:none;pointer-events:none;text-align:center}
#gp2bar .gp2h{color:#7dd3fc;font-weight:700}#gp2bar .gp2k{color:#cbd5e1;font-size:12px;margin-top:2px}
@media (max-width:700px){#gp2bar{bottom:auto;top:56px;max-width:calc(100vw - 20px)}}
</style>
"""

def make(game, name, theme):
    src = open(os.path.join(ROOT, game, 'index.html'), encoding='utf-8').read()
    out = src
    if '<base ' in out:
        sys.exit(f'{game}/index.html already has a <base>: check it by hand')
    out = out.replace('<meta charset="utf-8">', f'<meta charset="utf-8">\n<base href="../{game}/">', 1)
    out = re.sub(r'<title>[^<]*</title>', f'<title>{name} Online</title>', out, count=1)
    out = out.replace('</head>', STYLE + '</head>', 1)
    bundle = '<script src="index.bundle.js"></script>'
    if bundle not in out:
        sys.exit(f'{game}/index.html: no {bundle}')
    first = (f'<!-- {name} online: watch a friend\'s game, or play it as Player 2. Made by build/online-pages.py from '
             f'{game}/index.html (do not edit by hand). The <base> above makes every address on this page start from the game\'s '
             f'folder; see online/README.md. -->\n'
             f'<script>const NET_GAME=\'{game}-\',GOL_PAGE=\'../online/{game}.html\',GOL_SPORT=\'{game}\';\n'
             '/* online: first in line for every key, ahead of the game\'s own handlers (golKeyFirst is in online/court.js) */\n'
             "['keydown','keyup','keypress'].forEach(t=>addEventListener(t,e=>{if(typeof golKeyFirst=='function')golKeyFirst(e)},true))</script>\n")
    after = ''.join(f'<script src="../online/{f}"></script>\n' for f in
                    ['vendor/peerjs.min.js', 'net.js', 'court.js', 'cp2.js', 'rejoin.js', 'social.js'])
    out = out.replace(bundle, first + bundle + '\n' + after, 1)
    path = os.path.join(ROOT, 'online', game + '.html')
    open(path, 'w', encoding='utf-8').write(out)
    print('wrote', os.path.relpath(path, ROOT), len(out), 'bytes')

for g in GAMES:
    make(*g)
