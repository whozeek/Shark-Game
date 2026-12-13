// Box him in under a ceiling thick enough that two drilled blocks don't free him: after the
// second block breaks he should get the idea, pull the button out of his pocket and teleport up.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import path from 'path';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 900, height: 780 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('file://' + path.resolve(path.dirname(new URL(import.meta.url).pathname), 'debug.html')); await p.waitForTimeout(300);
await p.evaluate(() => { const P = __dbg.PREF(); P.mode = 'classic'; P.world = 'garden'; P.climber = 'stick'; __startGame();
  const S = __S(); for (let r = 13; r < 20; r++) for (let c = 0; c < 10; c++) if (!(r >= 18 && c >= 3 && c <= 5)) S.board[r][c] = 'J';
  for (let r = 13; r < 18; r++) S.board[r][9] = 0;   // a gap at the side that is too high to reach without drilling
  S.climber.x = 4 * 28 + 14; S.climber.y = 560; S.cur.y = -2; S.dropT = -999; });
let last = '', shots = 0;
for (let i = 0; i < 240; i++) {
  await p.waitForTimeout(250);
  const st = await p.evaluate(() => { const C = __S().climber; return `${C.state}${C.state === 'button' ? (C.btnT < 0 ? '(idea)' : '(press)') : ''} ${C.intent ? C.intent.type : ''} drills=${C.drillUses || 0} y=${Math.round(C.y)} "${C.sayT > 0 ? C.sayText : ''}"`; });
  if (st !== last) { console.log((i / 4).toFixed(1) + 's', st); last = st; }
  if (/\(idea\)|\(press\)/.test(st) && shots < 3) { const el = await p.$('canvas#game'); await el.screenshot({ path: `tests/shots/idea${shots++}.png` }); }
  if (/arrive|Teleported|Ta-da|Miss me/.test(st) && i > 8) { console.log('teleported'); break; }
}
console.log(errs.join('\n') || 'no errors'); await b.close();
