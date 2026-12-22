#!/usr/bin/env python3
"""Makes online/hoops.html, online/soccer.html (Hardwood Lab and Pitch Lab online) and online/hoops-league.html,
online/soccer-league.html (their Online franchise) from the built game pages.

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
#gp2bar.glb{pointer-events:auto}#gp2bar select,#gp2bar button,#p2sub button,#p2sb button{font:inherit;border-radius:8px;border:1px solid #34456a;background:#1e2a44;color:#e8eef8;padding:5px 10px;cursor:pointer}
/* Player 2's bench and timeout buttons (online/clobby.js) */
#p2sb{position:fixed;right:10px;bottom:10px;z-index:51;display:flex;gap:6px;font:600 13px/1.3 system-ui,sans-serif}#p2sb[hidden],#p2sub[hidden]{display:none}
#p2sub{position:fixed;right:10px;bottom:52px;z-index:52;font:13px/1.35 system-ui,sans-serif;color:#e8eef8;background:#121a2cf5;border:1px solid #38bdf8;border-radius:10px;padding:10px;max-width:calc(100vw - 20px);max-height:70vh;overflow:auto}
#p2sub .p2c{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px}#p2sub .p2c button{display:block;width:100%;text-align:left;margin-bottom:4px;white-space:nowrap}#p2sub .on{border-color:#f5c542}#p2sub i{color:#9fb0cc;font-style:normal}
/* a league game (online/cmatch.js) */
#cmtov{position:fixed;inset:0;z-index:60;background:#0b1020;color:#e8eef8;display:flex;align-items:center;justify-content:center;text-align:center;font:18px/1.4 system-ui,sans-serif}#cmtov[hidden]{display:none}#cmtov b{font-size:26px}
@media (max-width:700px){#gp2bar{bottom:auto;top:56px;max-width:calc(100vw - 20px)}}
</style>
"""

LEAGUE = """<style>
/* Online franchise (online/crt.js, crt-ui.js). Under the access-code screens (z-index 100 and up) on purpose. */
#crov{position:fixed;inset:0;z-index:60;overflow:auto;background:#0b1020;color:#e8eef8;font:15px/1.5 system-ui,sans-serif}#crov[hidden]{display:none}#crov.pop{background:#0b1020d9}
#crov .crin{max-width:860px;margin:0 auto;padding:24px 20px 60px}#crov.pop .crin{max-width:480px;margin-top:12vh;padding:20px 24px 24px;background:#121a2c;border:1px solid #34456a;border-radius:14px}
#crov h1{font-size:28px;line-height:1.2;margin:8px 0}#crov h2{font-size:18px;margin:18px 0 8px}#crov a{color:#93c5fd}
#crov button,#crov input,#crov select,#crfr button{font:inherit;border-radius:9px;border:1px solid #34456a;background:#1e2a44;color:#e8eef8;padding:8px 14px}#crov button,#crfr button{cursor:pointer}#crov button:disabled{opacity:.45;cursor:default}
#crov .go{background:#2f6fd0;border-color:#4f8ff0;font-weight:700}#crov .crtwo{display:grid;grid-template-columns:1fr 1fr;gap:28px}#crov .crset{display:flex;flex-wrap:wrap;gap:14px;align-items:end}#crov .crset label{display:grid;gap:4px}
.crcode{font:700 1.2em/1.2 ui-monospace,monospace!important;letter-spacing:.18em;color:#f5c542!important;text-transform:uppercase}#crov input.crcode{width:6.5em}#crov .crbig{font:800 60px/1.1 ui-monospace,monospace;letter-spacing:.18em;color:#f5c542;margin:16px 0}
#crst{min-height:1.5em}#crst.bad,.crnote.bad{color:#ff9b8f}#crst.ok{color:#8ee6a6}#crov .dim,#ui .dim{color:#9fb0cc}#crov .row{display:flex;gap:8px;flex-wrap:wrap}
.crsv{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:8px 0;border-top:1px solid #24304c}.crsv span{flex:1;min-width:150px}.crsv small{display:block;color:#9fb0cc}
.crg{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px}#crov .crg button{display:grid;grid-template-columns:44px 1fr;column-gap:10px;text-align:left;padding:8px;background:#121a2c}.crg i{grid-row:1/3;width:44px;height:44px;box-sizing:border-box;border:3px solid;border-radius:50%;display:flex;align-items:center;justify-content:center;font:800 12px/1 system-ui;color:#fff;text-shadow:0 0 3px #000,0 1px 2px #000}.crg b{font-size:14px;line-height:1.25;align-self:end}.crg small{color:#9fb0cc}
#crpill{position:fixed;right:10px;bottom:10px;z-index:50;font:600 13px/1.3 system-ui,sans-serif;background:#121a2cee;border:1px solid #34456a;color:#e8eef8;border-radius:999px;padding:7px 14px;cursor:pointer;max-width:70vw;margin:0}#crpill.me{border-color:#f5c542;color:#f5c542}#crpill.bad{color:#ff9b8f}#crpill[hidden]{display:none}
#crtoast{position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:70;display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none;width:min(560px,92vw)}#crtoast>div{font:600 14px/1.35 system-ui,sans-serif;background:#121a2c;border:1px solid #4f8ff0;color:#e8eef8;border-radius:10px;padding:8px 14px;text-align:center}#crtoast>.bad{border-color:#b4533f;color:#ffd5cc}
#crfr{position:fixed;inset:0;z-index:55;background:#0b1020;display:flex;flex-direction:column}#crfr iframe{flex:1;border:0;width:100%}.crbar{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:6px 12px;font:14px/1.3 system-ui,sans-serif;color:#e8eef8}
#ui .cols>.card{overflow-x:auto}#ui .crb{white-space:normal;min-width:190px}#ui .crb button{margin:2px}
#crchat{max-height:260px;overflow:auto;overflow-wrap:anywhere}#crchat p{margin:0 0 5px}#ui .crw{margin:6px 0}#ui .crck{display:block;margin:10px 0}#ui #crsayi{flex:1;min-width:0}
@media (max-width:640px){#crov .crtwo{grid-template-columns:1fr;gap:0}}
</style>
"""

def make(game, name, theme, league=False):
    src = open(os.path.join(ROOT, game, 'index.html'), encoding='utf-8').read()
    out = src
    if '<base ' in out:
        sys.exit(f'{game}/index.html already has a <base>: check it by hand')
    out = out.replace('<meta charset="utf-8">', f'<meta charset="utf-8">\n<base href="../{game}/">', 1)
    out = re.sub(r'<title>[^<]*</title>', f'<title>{name} Online{" franchise" if league else ""}</title>', out, count=1)
    out = out.replace('</head>', (LEAGUE if league else STYLE) + '</head>', 1)
    bundle = '<script src="index.bundle.js"></script>'
    if bundle not in out:
        sys.exit(f'{game}/index.html: no {bundle}')
    what = 'Online franchise: one league, everybody runs a team' if league else "watch a friend's game, or play it as Player 2"
    first = (f'<!-- {name} online: {what}. Made by build/online-pages.py from '
             f'{game}/index.html (do not edit by hand). The <base> above makes every address on this page start from the game\'s '
             f'folder; see online/README.md. -->\n'
             f'<script>const NET_GAME=\'{game}{"lg" if league else ""}-\',GOL_PAGE=\'../online/{game}.html\',GOL_SPORT=\'{game}\'{",NET_LIMIT=8" if league else ""};\n')
    if not league:
        first += ('/* online: first in line for every key, ahead of the game\'s own handlers (golKeyFirst is in online/court.js) */\n'
                  "['keydown','keyup','keypress'].forEach(t=>addEventListener(t,e=>{if(typeof golKeyFirst=='function')golKeyFirst(e)},true))")
    first += '</script>\n<script src="../online/crt-box.js"></script>\n'
    after = ''.join(f'<script src="../online/{f}"></script>\n' for f in ['vendor/peerjs.min.js', 'net.js'] +
                    (['crt.js', 'crt-ui.js'] if league else ['court.js', 'cp2.js', 'rejoin.js', 'social.js', 'clobby.js', 'cmatch.js']))
    out = out.replace(bundle, first + bundle + '\n' + after, 1)
    path = os.path.join(ROOT, 'online', game + ('-league' if league else '') + '.html')
    open(path, 'w', encoding='utf-8').write(out)
    print('wrote', os.path.relpath(path, ROOT), len(out), 'bytes')

for g in GAMES:
    make(*g)
    make(*g, league=True)
