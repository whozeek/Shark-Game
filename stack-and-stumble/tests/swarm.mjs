// Swarm mode: random play for N seconds; logs climber count, piece fall behaviour, errors; screenshots.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import path from 'path';
const secs = +(process.argv[2] || 60);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 900, height: 780 } });
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('file://' + path.resolve(path.dirname(new URL(import.meta.url).pathname), 'debug.html'));
await p.waitForTimeout(300);
await p.evaluate(() => { const P = __dbg.PREF(); P.mode = 'swarm'; P.world = 'garden'; __startGame(); });
const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp'];
let slowFalls = 0, lastY = null, lastCur = null, shots = 0;
for (let i = 0; i < secs * 5; i++) {
  await p.waitForTimeout(200);
  if (Math.random() < 0.5) await p.keyboard.press(keys[Math.floor(Math.random() * keys.length)]);
  const st = await p.evaluate(() => { const S = __S(); return { mode: S.mode, n: S.climbers.length, y: S.cur && S.cur.y, slam: !!S.slam, aim: S.aimT,
    states: S.climbers.map(K => K.state).join(','), t: Math.round(S.time), res: S.result }; });
  // a piece must never creep down a row at a time: it only moves down while slamming
  if (lastY !== null && st.y !== null && st.y > lastY && !st.slam && st.y - lastY === 1 && lastCur === st.t) slowFalls++;
  lastY = st.y; lastCur = st.t;
  if (i % 25 === 0) console.log(`t=${st.t}s climbers=${st.n} [${st.states}] aim=${(st.aim || 0).toFixed(1)}`);
  if ((st.n >= 3 && shots === 0) || (st.n >= 4 && shots === 1)) await p.screenshot({ path: `tests/shots/swarm${shots++}.png`, clip: { x: 250, y: 50, width: 400, height: 730 } });
  if (st.mode === 'over') { console.log('game over:', st.res, 'after', st.t, 's with', st.n, 'climbers'); break; }
}
console.log(await p.evaluate(() => document.getElementById('ovTitle').textContent + ' | ' + document.getElementById('ovText').textContent));
console.log('slow falls seen:', slowFalls);
console.log(errs.join('\n') || 'no errors');
await b.close();
