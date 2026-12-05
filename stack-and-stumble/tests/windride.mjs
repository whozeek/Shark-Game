// Windy Peak: a gust blows him toward the falling piece; he hops on, rides it dizzy, and must not jump
// for the top until it lands, even if he is high enough.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import path from 'path';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 900, height: 780 } });
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
await p.goto('file://' + path.resolve(path.dirname(new URL(import.meta.url).pathname), 'debug.html')); await p.waitForTimeout(300);
await p.evaluate(() => { const P = __dbg.PREF(); P.mode = 'classic'; P.world = 'wind'; __startGame(); const S = __S();
  // a tall platform up to row 7 on the left; he stands on it near its right edge
  for (let r = 7; r < 20; r++) for (const c of [0, 1, 2]) S.board[r][c] = 'J';
  const C = S.climber; C.x = 2 * 28 + 14; C.y = 7 * 28; C.state = 'ground'; C.think = 99;
  // an O piece hovering just to his right, its top level with his feet
  S.cur = { t: 'O', m: [[1, 1], [1, 1]], x: 3, y: 7, fx: 0 }; S.dropT = -999;
  // the wind blows right, toward the piece
  S.wind.on = true; S.wind.t = 3; S.wind.dir = 1; S.wind.nudge = 99; });
const log = []; let last = '';
for (let i = 0; i < 40; i++) {
  await p.waitForTimeout(150);
  if (i === 14) { await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowUp'); }
  if (i === 18) await p.screenshot({ path: 'tests/shots/windride.png', clip: { x: 250, y: 50, width: 400, height: 400 } });
  if (i === 22) await p.evaluate(() => { __S().dropT = 0; });   // let the piece fall now
  const st = await p.evaluate(() => { const S = __S(), C = S.climber; return `${C.state} ride=${C.windRide === S.pieceNo} intent=${C.intent && C.intent.type} y=${Math.round(C.y)} piece=${S.pieceNo} "${C.sayT > 0 ? C.sayText : ''}"`; });
  if (st !== last) { log.push((i * 0.15).toFixed(2) + 's ' + st); last = st; }
}
console.log(log.join('\n')); console.log(errs.join('\n') || 'no errors'); await b.close();
