#!/usr/bin/env python3
"""Rebuilds the FILES list in sw.js from the built pages (so nothing the pages load can be left out of the
offline cache) and bumps the labfull-vN cache name. build.py runs this; you rarely need to run it alone."""
import re, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
pages = ['index.html', 'hoops/index.html', 'hoops/street.html', 'soccer/index.html', 'soccer/street.html', 'town/index.html']
extra = ['./', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'townlink.js']  # not linked by a page tag
extra += sorted('fonts/' + f for f in os.listdir('fonts') if f.endswith('.woff2'))  # loaded by ui4.css
old = open('sw.js').read()
m = re.search(r"const CACHE='labfull-v(\d+)',FILES=(\[.*?\]);", old, re.S)
files = []
def add(f):
    if f not in files and (f == './' or os.path.isfile(f)): files.append(f)
for e in extra: add(e)
for p in pages:
    add(p)
    d = os.path.dirname(p)
    for ref in re.findall(r'(?:src|href)="([^"#?:]+)"', open(p).read()):
        if not ref.startswith(('http', '//', 'data')): add(os.path.normpath(os.path.join(d, ref)))
for p in os.listdir('hoops'):
    if p.startswith('icon'): add('hoops/' + p)
for p in os.listdir('soccer'):
    if p.startswith('icon'): add('soccer/' + p)
v = int(m.group(1)) + 1
js = '[' + ', '.join('"%s"' % f for f in files) + ']'
open('sw.js', 'w').write(old[:m.start()] + "const CACHE='labfull-v%d',FILES=%s;" % (v, js) + old[m.end():])
print('sw.js: %d files cached, cache name v%d' % (len(files), v))
