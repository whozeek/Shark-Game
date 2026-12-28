// Pictures from along the guided routes. usage: route-shots.mjs outDir city route:metres[,route:metres...] [settingsJSON]
import { writeFileSync } from 'fs';
import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require(process.env.PW || 'playwright');
const [out, city, list, set] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
if (set) await p.addInitScript((s) => localStorage.setItem('rainfall-avenue:settings:v1', s), set);
await p.goto(`http://127.0.0.1:5173/?quality=${process.env.Q || 'balanced'}&frames=2&autostart=quiet&city=${city}`);
await p.waitForFunction(() => window.__done, null, { timeout: 100000 });
await p.addStyleTag({ content: '#ui{display:none!important}' });
for (const item of list.split(',')) {
  const [route, s, look = 0] = item.split(':');
  const url = await p.evaluate(([route, s, look, settle]) => {
    const a = window.__rainfall; if (a.stroll.current?.id !== route) a.placeOnRoute(route, true);
    a.stroll.paused = false; a.stroll.s = +s;
    const q = a.stroll.at(+s), n = a.stroll.at(+s + 2); a.stroll.heading = a.player.yaw = Math.atan2(-(n.x - q.x), -(n.z - q.z)); a.player.x = q.x; a.player.z = q.z;
    a.stroll.paused = true;
    for (let i = 0; i < +settle; i++) a.update(1 / 30);
    a.player.yaw += +look; a.engine.camera.rotation.y += +look;
    a.engine.camera.updateMatrixWorld(); a.renderFrame(3); a.renderFrame(1 / 30);
    return a.engine.renderer.domElement.toDataURL('image/png'); // read straight after drawing
  }, [route, s, look, process.env.SETTLE || 40]);
  writeFileSync(`${out}/${city}-${route}-${s}.png`, Buffer.from(url.split(',')[1], 'base64'));
}
if (errs.length) console.log(errs);
await b.close(); console.log(city, 'done');
