// usage: node render.js <outdir> <nworkers> [startFrame endFrame]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const out = process.argv[2], NW = +process.argv[3] || 3;
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b0 = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p0 = await b0.newPage(); await p0.goto('file://' + path.resolve(__dirname, 'index.html'));
  await p0.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  const tl = await p0.evaluate(() => window.__timeline());
  fs.writeFileSync(path.join(__dirname, 'timeline.json'), JSON.stringify(tl));
  const NF = Math.round(tl.DUR * tl.FPS);
  await b0.close();
  const s0 = +process.argv[4] || 0, s1 = +process.argv[5] || NF;
  const todo = [];
  for (let i = s0; i < s1; i++) if (!fs.existsSync(path.join(out, `f${String(i).padStart(5, '0')}.jpg`))) todo.push(i);
  console.log('frames to render', todo.length, 'of', NF);
  let next = 0, done = 0; const t0 = Date.now();
  async function worker(w) {
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    const p = await b.newPage({ viewport: { width: 1920, height: 816 } });
    p.on('pageerror', e => console.log('PAGEERR', w, e.message));
    await p.goto('file://' + path.resolve(__dirname, 'index.html'));
    await p.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
    while (next < todo.length) {
      const i = todo[next++];
      const url = await p.evaluate(i => window.__renderFrame(i, 'jpeg'), i);
      fs.writeFileSync(path.join(out, `f${String(i).padStart(5, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
      done++;
      if (done % 50 === 0) { const el = (Date.now() - t0) / 1000; console.log(`done ${done}/${todo.length}  ${el.toFixed(0)}s  eta ${(el / done * (todo.length - done)).toFixed(0)}s`); }
    }
    await b.close();
  }
  await Promise.all(Array.from({ length: NW }, (_, w) => worker(w)));
  console.log('ALL DONE', ((Date.now() - t0) / 1000).toFixed(0), 's');
})();
