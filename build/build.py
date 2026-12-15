#!/usr/bin/env python3
"""Bundles and minifies each page's scripts, then refreshes the offline cache list in sw.js.

Source of truth: the *.src.html pages (they list every script, in order, and still work if opened directly
for debugging). This script writes the real pages (index.html etc.) with the scripts swapped for one bundle each.

  cd build && npm install        (once)
  python3 build/build.py         (from the repo root, or `npm run build` inside build/)
"""
import os, re, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
TERSER = os.path.join(ROOT, 'build', 'node_modules', '.bin', 'terser')
PAGES = ['index', 'hoops/index', 'hoops/street', 'soccer/index', 'soccer/street', 'town/index']
SCRIPT = re.compile(r'<script src="([^"]+)"></script>')

def build_page(p):
    src = open(p + '.src.html').read()
    tags = list(SCRIPT.finditer(src))
    first, last = tags[0].start(), tags[-1].end()
    if SCRIPT.sub('', src[first:last]).strip():
        sys.exit('%s: something other than script tags sits inside the script list' % p)
    d = os.path.dirname(p)
    parts = []
    for t in tags:
        f = os.path.normpath(os.path.join(d, t.group(1)))
        code = open(f, encoding='utf-8').read()
        if not re.match(r"\s*(//[^\n]*\n\s*)*(['\"])use strict\2", code):
            sys.exit('%s is not strict-mode; the bundle is strict, so it cannot be merged in safely' % f)
        parts.append(code.rstrip() + '\n;')
    name = os.path.basename(p) + '.bundle.js'
    out = os.path.join(d, name)
    raw = os.path.join(ROOT, 'build', '.raw.js')
    open(raw, 'w', encoding='utf-8').write("'use strict';\n" + '\n'.join(parts))
    subprocess.run([TERSER, raw, '--compress', '--mangle', '--format', 'ascii_only=false', '-o', out], check=True)
    os.remove(raw)
    html = src[:first] + '<script src="%s"></script>' % name + src[last:]
    open(p + '.html', 'w').write(html)
    print('%-16s %3d scripts -> %s  %6.0f KB (was %.0f KB)' % (p, len(tags), out, os.path.getsize(out) / 1024,
          sum(os.path.getsize(os.path.normpath(os.path.join(d, t.group(1)))) for t in tags) / 1024))

for p in PAGES:
    build_page(p)
subprocess.run([sys.executable, os.path.join(ROOT, 'build', 'gen-sw.py')], check=True)
