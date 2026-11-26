// Parallel frame renderer: N headless Chromium workers → JPEG frames → ffmpeg segments → final MP4 with soundtrack.
// usage: node render.cjs [--fps 60] [--workers 4] [--from 0] [--to 103.2] [--out build/the-moral-loop.mp4]
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const path = require('path'), fs = require('fs');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const FPS = +arg('fps', 60), WORKERS = +arg('workers', 4);
global.window = {}; eval(fs.readFileSync(path.join(__dirname, 'timeline.js'), 'utf8'));
const TL = window.TL;
const T0 = +arg('from', 0), T1 = +arg('to', TL.duration);
const OUT = path.resolve(arg('out', path.join(__dirname, 'build', 'the-moral-loop.mp4')));
const BUILD = path.join(__dirname, 'build'); fs.mkdirSync(BUILD, { recursive: true });
const F0 = Math.round(T0 * FPS), F1 = Math.round(T1 * FPS), total = F1 - F0;
const CRF = arg('crf', '18');

async function worker(w, a, b) {
  const browser = await chromium.launch({ args: ['--disable-gpu-vsync', '--disable-frame-rate-limit'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error(`[w${w}] page error:`, e.message));
  await page.goto('file://' + path.join(__dirname, 'index.html') + '?t=0');
  await page.evaluate(() => window.ready);
  const seg = path.join(BUILD, `seg_${w}.mp4`);
  const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-vf', `noise=c0s=${arg('grain', '3')}:c0f=t+u,format=yuv420p`, '-c:v', 'libx264', '-preset', arg('preset', 'slow'), '-crf', CRF, '-profile:v', 'high',
    '-x264-params', 'keyint=120:min-keyint=120:scenecut=0', '-r', String(FPS), seg], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg ' + c))));
  for (let f = a; f < b; f++) {
    await page.evaluate(t => renderFrame(t), f / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    progress[w] = f - a + 1;
  }
  ff.stdin.end(); await done; await browser.close();
  return seg;
}

const progress = new Array(WORKERS).fill(0);
(async () => {
  const t0 = Date.now();
  // contiguous chunks aligned to the GOP so segments concatenate cleanly
  const per = Math.ceil(total / WORKERS / 120) * 120;
  const jobs = [];
  for (let w = 0; w < WORKERS; w++) { const a = F0 + w * per, b = Math.min(F1, a + per); if (a < b) jobs.push(worker(w, a, b)); }
  const tick = setInterval(() => { const d = progress.reduce((s, x) => s + x, 0); process.stdout.write(`\r${d}/${total} frames  ${((Date.now() - t0) / 1000).toFixed(0)}s   `); }, 2000);
  const segs = await Promise.all(jobs);
  clearInterval(tick);
  const list = path.join(BUILD, 'segments.txt');
  fs.writeFileSync(list, segs.map(s => `file '${s}'`).join('\n'));
  const wav = path.join(BUILD, 'soundtrack.wav');
  const audioArgs = fs.existsSync(wav) ? ['-ss', String(T0), '-t', String(T1 - T0), '-i', wav, '-c:a', 'aac', '-b:a', '256k', '-ar', '48000'] : [];
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, ...audioArgs,
    '-map', '0:v', ...(audioArgs.length ? ['-map', '1:a'] : []), '-c:v', 'copy', '-movflags', '+faststart', '-shortest', OUT], { stdio: 'inherit' });
  segs.forEach(s => fs.unlinkSync(s));
  console.log(`\nwrote ${OUT} in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
})().catch(e => { console.error(e); process.exit(1); });
