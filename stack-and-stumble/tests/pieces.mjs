// Locks each piece type a couple of cells beside him (and one under him), for every outfit,
// and logs the reaction move and line. Also samples motion names over a short free run to
// check the new movement moves (turn, hop, step-off, hard landing, climb rest, block idles) show up.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import path from 'path';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 900, height: 780 } });
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
await p.goto('file://' + path.resolve(path.dirname(new URL(import.meta.url).pathname), 'debug.html')); await p.waitForTimeout(300);
const SH = { I: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], O: [[1,1],[1,1]], T: [[0,1,0],[1,1,1],[0,0,0]], S: [[0,1,1],[1,1,0],[0,0,0]],
             Z: [[1,1,0],[0,1,1],[0,0,0]], J: [[1,0,0],[1,1,1],[0,0,0]], L: [[0,0,1],[1,1,1],[0,0,0]] };
const seen = {};
for (const outfit of ['stick', 'party', 'hardhat', 'ninja', 'diver', 'fire', 'crown', 'astro']) {
  const row = [];
  for (const t of Object.keys(SH)) {
    let got = null;
    for (let tries = 0; tries < 8 && !got; tries++) {
      await p.evaluate(([t, m, outfit]) => { const P = __dbg.PREF(); P.mode = 'classic'; P.world = 'garden'; P.climber = outfit; __startGame(); const S = __S();
        const C = S.climber; C.outfit = outfit; C.x = 1 * 28 + 14; C.y = 560; C.f = 1; C.state = 'ground'; C.think = 99; C.intent = { type: 'idle', x: C.x }; C.sayT = 0;
        let low = 0; m.forEach((row, r) => { if (row.some(v => v)) low = r; }); S.cur = { t, m, x: 4, y: 19 - low, fx: 0 };
        S.dropT = -999; S.lockT = 0.49; }, [t, SH[t], outfit]);
      await p.waitForTimeout(150);
      got = await p.evaluate(() => { const C = __S().climber; return C.pp ? { pp: C.pp.name, said: C.sayText } : null; });
      if (!got && tries === 7) console.log('  miss', t, await p.evaluate(() => { const C = __S().climber; return JSON.stringify({ st: C.state, react: C.react && C.react.kind, stumble: C.stumbleT, alert: !!C.alert, cur: __S().cur && __S().cur.t }); }));
    }
    row.push(t + ':' + (got ? got.pp.replace(/^(pp3_|o_)/, '') + ' "' + got.said + '"' : '-'));
    if (got) seen[got.pp] = 1;
  }
  console.log(outfit.padEnd(8), row.join(' | '));
}
// standing on the piece as it locks
let stomp = 0;
for (let i = 0; i < 8; i++) {
  await p.evaluate(() => { const P = __dbg.PREF(); P.climber = 'crown'; __startGame(); const S = __S(); const C = S.climber; C.outfit = 'crown';
    S.cur = { t: 'O', m: [[1,1],[1,1]], x: 4, y: 18, fx: 0 }; C.x = 5 * 28; C.y = 18 * 28; C.state = 'ground'; C.think = 99; C.intent = { type: 'idle', x: C.x }; S.dropT = -999; S.lockT = 0.49; });
  await p.waitForTimeout(150);
  const r = await p.evaluate(() => { const C = __S().climber; return C.pp && C.pp.name + ' "' + C.sayText + '"'; });
  if (r && r.startsWith('pp3_stompTest')) { stomp++; if (stomp === 1) console.log('stand on lock:', r); }
}
console.log('stompTest hits', stomp, '/ 8');
// free play: what motions does he show?
const names = {};
await p.evaluate(() => { const P = __dbg.PREF(); P.mode = 'classic'; P.world = 'garden'; P.climber = 'stick'; __startGame(); });
for (let i = 0; i < 300; i++) {
  await p.waitForTimeout(100);
  if (i % 4 === 0) await p.keyboard.press(['ArrowLeft', 'ArrowRight', 'Space', 'ArrowUp'][i % 16 / 4 | 0]);
  const n = await p.evaluate(() => window.__lastMotion || null);
  if (n) names[n] = (names[n] || 0) + 1;
}
console.log('free-run pp3:', JSON.stringify(Object.fromEntries(Object.entries(names).filter(([k]) => /pp3|^o_/.test(k)))));
console.log(errs.join('\n') || 'no errors'); await b.close();
