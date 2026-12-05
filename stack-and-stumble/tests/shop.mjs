// Coins: earned at game over; the shop sells outfits for coins.
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';
import path from 'path';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 900, height: 780 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('file://' + path.resolve(path.dirname(new URL(import.meta.url).pathname), 'debug.html')); await p.waitForTimeout(300);
// one game with a forced score, ended by a topout
await p.evaluate(() => { const P = __dbg.PREF(); P.mode = 'classic'; __startGame(); const S = __S(); S.score = 18000;
  for (let r = 0; r < 20; r++) for (let c = 0; c < 10; c++) S.board[r][c] = c === 9 ? 0 : 'J'; S.cur = { t: 'O', m: [[1, 1], [1, 1]], x: 4, y: 0, fx: 0 }; });
await p.keyboard.press('Space'); await p.waitForTimeout(600);
console.log('result:', await p.evaluate(() => document.getElementById('ovText').textContent));
await p.click('#menuBtn'); await p.waitForTimeout(200);
console.log('menu coins:', await p.evaluate(() => document.getElementById('menuCoins').textContent));
await p.click('#shopBtn'); await p.waitForTimeout(200);
await p.screenshot({ path: 'tests/shots/shop.png', clip: { x: 250, y: 50, width: 400, height: 730 } });
// buy the first affordable outfit
const bought = await p.evaluate(() => { const b = [...document.querySelectorAll('#shopList button')].find(x => !x.disabled); if (!b) return null; const name = b.parentElement.firstChild.textContent; b.click(); return name; });
await p.waitForTimeout(200);
console.log('bought:', bought, '|', await p.evaluate(() => document.getElementById('shopNote').textContent + ' | balance ' + document.getElementById('coinBal').textContent + ' | unlocked ' + localStorage.getItem('stack-stumble-unlocked')));
console.log(errs.join('\n') || 'no errors'); await b.close();
