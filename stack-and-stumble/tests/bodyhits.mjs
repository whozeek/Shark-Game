// Pushes pieces into him at different heights, from different sides and with different pieces,
// and logs which body part each hit, the line he said, the impact and the aftermath.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import path from 'path';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 900, height: 780 } });
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
await p.goto('file://' + path.resolve(path.dirname(new URL(import.meta.url).pathname), 'debug.html')); await p.waitForTimeout(300);
const cases = [
  // [label, piece, matrix, x, y, key, facing]
  ['feet, I from the left', 'I', [[1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], 0, 19, 'ArrowRight', 1],
  ['legs, L corner from the right', 'L', [[0, 0, 1], [1, 1, 1], [0, 0, 0]], 5, 17, 'ArrowLeft', 1],
  ['back, T from behind', 'T', [[0, 1, 0], [1, 1, 1], [0, 0, 0]], 1, 17, 'ArrowRight', -1],
  ['head, T point from above', 'T', [[1, 1, 1], [0, 1, 0], [0, 0, 0]], 3, 15, 'ArrowDown', 1],
  ['shoulder, Z corner', 'Z', [[1, 1, 0], [0, 1, 1], [0, 0, 0]], 5, 16, 'ArrowLeft', 1],
  ['butt, S from behind', 'S', [[0, 1, 1], [1, 1, 0], [0, 0, 0]], 1, 17, 'ArrowRight', 1],
];
for (const [label, t, m, x, y, key, f] of cases) {
  await p.evaluate(([t, m, x, y, f]) => { const P = __dbg.PREF(); P.mode = 'classic'; P.world = 'garden'; __startGame(); const S = __S();
    const C = S.climber; C.x = 4 * 28 + 14; C.y = 560; C.f = f; C.state = 'ground'; C.think = 99; C.intent = { type: 'idle', x: C.x };
    S.cur = { t, m, x, y, fx: 0 }; S.dropT = -999; }, [t, m, x, y, f]);
  await p.waitForTimeout(250);
  // push it into him one step at a time until it reports a hit
  let res = null;
  for (let i = 0; i < 6 && !res; i++) {
    await p.keyboard.press(key); await p.waitForTimeout(60);
    res = await p.evaluate(() => { const C = __S().climber; return C.partHit ? { part: C.partHit.part, shape: C.partHit.shape, said: C.sayText, impact: C.impact && C.impact.name, after: C.after } : null; });
  }
  await p.waitForTimeout(1300);
  const later = await p.evaluate(() => { const C = __S().climber; return { pp: C.pp && C.pp.name, state: C.state }; });
  console.log(label.padEnd(32), JSON.stringify(res), '→ later', JSON.stringify(later));
}
console.log(errs.join('\n') || 'no errors'); await b.close();
