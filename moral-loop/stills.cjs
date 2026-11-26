// node stills.cjs out_dir t1 t2 ... → renders individual frames as PNG for review
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const [out, ...ts] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto('file://' + path.resolve(__dirname, 'index.html') + '?t=0');
  await page.evaluate(() => window.ready);
  for (const t of ts) {
    const t0 = Date.now();
    await page.evaluate(t => renderFrame(t), parseFloat(t));
    const t1 = Date.now();
    await page.screenshot({ path: `${out}/f_${String(t).padStart(6, '0')}.jpg`, type: 'jpeg', quality: 88 });
    console.log(t, 'render', t1 - t0, 'ms', 'shot', Date.now() - t1, 'ms');
  }
  if (errs.length) console.log('ERRORS:\n' + errs.join('\n'));
  await browser.close();
})();
