import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium, webkit } = require('./node_modules/playwright-core');
for (const [n, l] of [['chromium', () => chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })], ['webkit', () => webkit.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/webkit-2336/pw_run.sh' })]]) {
  const b = await l();
  for (const lang of ['de', 'en']) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(l => localStorage.setItem('lang', l), lang);
    const p = await ctx.newPage(); await p.goto(process.argv[2] + '/cabin-ready.html', { waitUntil: 'load' }); await p.waitForTimeout(3500);
    console.log(n, lang, JSON.stringify(await p.evaluate(() => { const v = document.querySelector('video.hero-promo'); return { src: v.currentSrc.split('/').pop(), rs: v.readyState, paused: v.paused, t: +v.currentTime.toFixed(1), err: v.error && v.error.code }; })));
    await ctx.close();
  }
  await b.close();
}
