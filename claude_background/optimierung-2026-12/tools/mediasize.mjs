// Rendered size vs intrinsic size for every <video>/<img> on pages (mobile @3x, desktop @2x).
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('./node_modules/playwright-core');
const base = process.argv[2]; const pages = process.argv[3].split(',');
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
for (const [w, h, dpr] of [[390, 844, 3], [1440, 900, 2]]) for (const pg of pages) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: w < 800, hasTouch: w < 800 });
  const p = await ctx.newPage(); await p.goto(base + '/' + pg, { waitUntil: 'load' }); await p.waitForTimeout(600);
  const rows = await p.evaluate((dpr) => [...document.querySelectorAll('video')].map(v => {
    const r = v.getBoundingClientRect(); const src = (v.currentSrc || v.src || v.querySelector('source')?.src || v.dataset.previewSrc || '').split('/').pop();
    const iw = +v.getAttribute('width') || v.videoWidth; return { src, css: Math.round(r.width) + 'x' + Math.round(r.height), needW: Math.round(r.width * dpr), iw, vis: getComputedStyle(v).display !== 'none' && r.width > 0 };
  }).filter(x => x.vis), dpr);
  for (const r of rows) console.log(`${w} ${pg.padEnd(22)} ${r.src.padEnd(40)} css ${r.css.padEnd(10)} need ${String(r.needW).padStart(5)} src ${r.iw} ${r.iw > r.needW * 1.25 ? 'OVERSIZED x' + (r.iw / r.needW).toFixed(2) : ''}`);
  await ctx.close();
}
await b.close();
