// usage: node still.js out_dir t1 t2 ...
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
  const times = process.argv.slice(3).map(Number);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 816 } });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + path.resolve(__dirname, 'index.html'));
  await p.waitForFunction(() => window.__ready === true || window.__err, null, { timeout: 120000 }).catch(e => errs.push('timeout ready'));
  for (const t of times) {
    const t0 = Date.now();
    try {
      const url = await p.evaluate(t => window.__renderTime(t, 'png'), t);
      fs.writeFileSync(path.join(out, `t${t.toFixed(2)}.png`), Buffer.from(url.split(',')[1], 'base64'));
      console.log('t', t, 'ms', Date.now() - t0);
    } catch (e) { console.log('ERR', t, e.message.slice(0, 500)); }
  }
  if (errs.length) console.log(errs.slice(0, 20).join('\n'));
  await b.close();
})();
