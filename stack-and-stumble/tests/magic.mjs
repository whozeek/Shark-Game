// Wizard's Tower: he should conjure a helpful piece every 10 s.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import path from 'path';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 900, height: 780 } });
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
await p.goto('file://' + path.resolve(path.dirname(new URL(import.meta.url).pathname), 'debug.html')); await p.waitForTimeout(300);
await p.evaluate(() => { const P = __dbg.PREF(); P.mode = 'classic'; P.world = 'magic'; __startGame(); const S = __S(); S.cur.y = -2; S.dropT = -999; });
let shot = 0;
for (let i = 0; i < 64; i++) {
  await p.waitForTimeout(1000);
  const st = await p.evaluate(() => { const S = __S(), C = S.climber; return { t: Math.round(S.time), magic: S.fx.flat().filter(v => v === 'magic').length, best: __dbg.planStack().bestY, y: Math.round(C.y), pp: C.pp && C.pp.name, say: C.sayT > 0 ? C.sayText : '' }; });
  if (st.pp === 'pp2_conjure' || i % 5 === 0) console.log(JSON.stringify(st));
  if (st.pp === 'pp2_conjure' && shot < 1) { await p.waitForTimeout(700); await p.screenshot({ path: 'tests/shots/magic' + (shot++) + '.png', clip: { x: 250, y: 50, width: 400, height: 730 } }); }
}
await p.screenshot({ path: 'tests/shots/magic_end.png', clip: { x: 250, y: 50, width: 400, height: 730 } });
console.log(errs.join('\n') || 'no errors'); await b.close();
