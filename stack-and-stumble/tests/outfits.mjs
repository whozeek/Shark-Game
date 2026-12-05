// Each outfit: its own idle and its own celebration, rendered in-game.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import path from 'path';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 900, height: 780 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('file://' + path.resolve(path.dirname(new URL(import.meta.url).pathname), 'debug.html')); await p.waitForTimeout(300);
const idle = { party: 'o_party_shimmy', hardhat: 'o_hardhat_survey', ninja: 'o_ninja_stance', diver: 'o_diver_stroke', fire: 'o_fire_hose', crown: 'o_crown_wave', astro: 'o_astro_float' };
let i = 0;
for (const o in idle) {
  for (const which of ['idle', 'win']) {
    await p.evaluate(([o, name, which]) => { const P = __dbg.PREF(); P.mode = 'classic'; P.world = 'garden'; P.climber = o; __startGame();
      const S = __S(), C = S.climber; S.cur.y = -3; S.dropT = -999; C.x = 140; C.y = 560; C.think = 999; C.intent = { type: 'idle', x: 140 };
      if (which === 'idle') { C.mood = name; C.moodT = 999; } else { C.state = 'win'; C.winT = 0.3; C.y = 0; } }, [o, idle[o], which]);
    await p.waitForTimeout(700);
    const y = which === 'idle' ? 640 : 40;
    await p.screenshot({ path: `tests/shots/o_${i++}.png`, clip: { x: 360, y, width: 120, height: 110 } });
  }
}
console.log(errs.join('\n') || 'no errors'); await b.close();
