"""Puts the recorded walks into the scene: body.js + src/world/gaits.js -> walkers.js"""
import re, json, pathlib
here = pathlib.Path(__file__).parent
src = (here.parent / 'src/world/gaits.js').read_text()
walks = json.loads(re.search(r'WALKS = (\[.*?\]);', src, re.S).group(1))[1:9]
out = [[w['v'], w['stride'], w['n'], w['d']] for w in walks]
(here / 'walkers.js').write_text((here / 'body.js').read_text().replace('/*WALKS*/[]', json.dumps(out)))
