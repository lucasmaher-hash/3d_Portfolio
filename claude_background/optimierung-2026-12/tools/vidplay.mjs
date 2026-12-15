import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium, webkit } = require('./node_modules/playwright-core');
const base = process.argv[2]; const pages = process.argv[3].split(',');
for (const engine of ['chromium', 'webkit']) {
  const b = engine === 'webkit' ? await webkit.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/webkit-2336/pw_run.sh' }) : await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  for (const [w, h] of [[390, 844], [1440, 900]]) for (const pg of pages) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800 });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 80)));
    await p.goto(base + '/' + pg, { waitUntil: 'load' }); await p.waitForTimeout(500);
    const n = await p.evaluate(() => document.querySelectorAll('video[data-viewport-video]').length);
    const out = [];
    for (let i = 0; i < n; i++) {
      await p.evaluate(i => document.querySelectorAll('video[data-viewport-video]')[i].scrollIntoView({ block: 'center' }), i);
      await p.waitForTimeout(2200);
      out.push(await p.evaluate(i => { const v = document.querySelectorAll('video[data-viewport-video]')[i]; const r = v.getBoundingClientRect(); return (v.currentSrc.split('/').pop() || '-') + (r.width ? '' : '(hidden)') + ':' + (v.paused ? 'PAUSED' : 'play') + '@' + v.currentTime.toFixed(1) + ' rs' + v.readyState; }, i));
    }
    console.log(engine, w, pg.padEnd(22), out.join('  '), errs.length ? 'ERR ' + errs.join('|') : '');
    await ctx.close();
  }
  await b.close();
}
