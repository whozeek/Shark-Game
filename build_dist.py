#!/usr/bin/env python3
"""Build dist/rush-hour-routes.html: three.js r187 (+ the post-processing add-ons it uses, one esbuild bundle) inlined, so there are no
external scripts (needed for offline play), and the game script minified with terser for faster loading.
usage: build_dist.py [bundle.js] [terser binary]
  bundle.js   the esbuild output of tools/three_r187 (default: tools/three_r187/three187.min.js, which is committed)
  terser      path to a terser binary (optional; without it the game script is inlined unminified)
Rebuild the bundle first if you change tools/three_r187/entry.js (recipe in tools/three_r187/README.md)."""
import os, subprocess, sys, tempfile
here = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(here, 'rush-hour-routes.html'), encoding='utf-8').read()
if any(a in ('-h', '--help') for a in sys.argv[1:]): sys.exit(__doc__)
bundle = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, 'tools', 'three_r187', 'three187.min.js')
terser = sys.argv[2] if len(sys.argv) > 2 else None
def minify(code):
    if not terser: return code
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as f:
        f.write(code); name = f.name
    try:
        r = subprocess.run([terser, name, '-c', '-m'], capture_output=True, text=True, encoding='utf-8')
        if r.returncode != 0 or not r.stdout.strip():
            print('terser failed, keeping unminified:', r.stderr[:200]); return code
        return r.stdout
    finally: os.unlink(name)
# the source file loads the bundle from tools/three_r187/ (r187 is module-only; see tools/three_r187/README.md); dist inlines it
TAG = '<script src="tools/three_r187/three187.min.js"></script>'
out = src
assert TAG in out, 'missing three.js bundle tag'
code = open(bundle, encoding='utf-8').read()   # already minified by esbuild: not run through terser again
assert '</script' not in code.lower()
out = out.replace(TAG, '<script>' + code + '</script>')
# minify the game script (the inline script that defines window.__rhr)
i = out.index('<script>', out.rindex('</script>', 0, out.index('window.__rhr=')) )
j = out.index('</script>', i)
game = out[i + 8:j]
out = out[:i + 8] + minify(game) + out[j:]
os.makedirs(os.path.join(here, 'dist'), exist_ok=True)
open(os.path.join(here, 'dist', 'rush-hour-routes.html'), 'w', encoding='utf-8').write(out)
print('built dist/rush-hour-routes.html', len(out), 'bytes (source', len(src), ')')
