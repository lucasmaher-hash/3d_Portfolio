// Records the text of [data-i18n] elements at every animation frame during load (DE visitor, throttled phone).
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('./node_modules/playwright-core');
const base = process.argv[2]; const pages = process.argv[3].split(',');
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
for (const pg of pages) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: process.env.LOC || 'de-DE' });
  await ctx.addInitScript(() => {
    window.__frames = [];
    const snap = () => { const els = [...document.querySelectorAll('[data-i18n],[data-i18n-html],[data-i18n-wait]')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.top < innerHeight && getComputedStyle(e).visibility === 'visible'; }); window.__frames.push([Math.round(performance.now()), els.length, els.slice(0, 4).map(e => e.textContent.trim().slice(0, 16)).join('|')]); if (performance.now() < 6000) requestAnimationFrame(snap); };
    requestAnimationFrame(snap);
  });
  const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, downloadThroughput: 10e6 / 8, uploadThroughput: 3e6 / 8, latency: 40 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.goto(base + '/' + pg, { waitUntil: 'load' }); await p.waitForTimeout(1500);
  const f = await p.evaluate(() => window.__frames);
  const distinct = []; for (const x of f) if (!distinct.length || distinct[distinct.length - 1][2] !== x[2]) distinct.push(x);
  console.log(pg, 'lang=', await p.evaluate(() => localStorage.getItem('lang')), JSON.stringify(distinct.slice(0, 5)));
  await ctx.close();
}
await b.close();
