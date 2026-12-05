#!/usr/bin/env python3
"""Inject the invented-world modules into rush-hour-routes.html (like tools/geo/inject.py does for CT_DATA).
Usage: python3 tools/world/inject_world.py [path/to/rush-hour-routes.html]
The region between the WORLD_INJECT markers is replaced; on the first run the block is inserted just before `ctSetMode(ctGetMode());`."""
import os, sys
here = os.path.dirname(os.path.abspath(__file__))
html = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '..', '..', 'rush-hour-routes.html')
FILES = ['world_gen.js', 'world_layout.js', 'world_world.js', 'world_arch.js', 'world_ramp.js', 'world_data.js', 'world_k.js', 'world_game.js']
BEGIN, END = '/* WORLD_INJECT:BEGIN */', '/* WORLD_INJECT:END */'
parts = []
for f in FILES:
    s = open(os.path.join(here, f), encoding='utf-8').read()
    assert '</script' not in s, f
    parts.append(s.rstrip() + '\n')
block = BEGIN + '\n' + '\n'.join(parts) + END + '\n'
src = open(html, encoding='utf-8').read()
if BEGIN in src:
    a = src.index(BEGIN); b = src.index(END) + len(END) + 1
    src = src[:a] + block + src[b:]
else:
    anchor = 'ctSetMode(ctGetMode());'
    assert src.count(anchor) == 1
    src = src.replace(anchor, block + anchor)
open(html, 'w', encoding='utf-8').write(src)
print('injected %d bytes into %s' % (len(block.encode('utf-8')), os.path.basename(html)))
