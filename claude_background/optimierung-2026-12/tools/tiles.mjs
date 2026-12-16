import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium, webkit } = require('./node_modules/playwright-core');
for (const [n, l] of [['chromium', () => chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })], ['webkit', () => webkit.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/webkit-2336/pw_run.sh' })]]) {
  const b = await l();
  for (const w of [390, 1440]) {
    const ctx = await b.newContext({ viewport: { width: w, height: w < 641 ? 844 : 900 }, hasTouch: w < 641 });
    await ctx.addInitScript(() => sessionStorage.setItem('siteLoaderSeen', '1'));
    const p = await ctx.newPage(); await p.goto(process.argv[2] + '/2D.html', { waitUntil: 'load' }); await p.waitForTimeout(500);
    const res = [];
    for (const id of await p.evaluate(() => [...document.querySelectorAll('.project-section[data-project]')].filter(r => getComputedStyle(r).display !== 'none' && r.querySelector('video[data-preview-src]')).map(r => r.dataset.project))) {
      await p.evaluate(id => document.querySelector(`[data-project="${id}"] .project-tile`).scrollIntoView({ block: 'center' }), id);
      await p.waitForTimeout(2500);
      res.push(id + ':' + await p.evaluate(id => { const v = document.querySelector(`[data-project="${id}"] video[data-preview-src]`); return (v.paused ? 'PAUSED' : 'play') + '@' + v.currentTime.toFixed(1); }, id));
    }
    console.log(n, w, res.join(' '));
    await ctx.close();
  }
  await b.close();
}
