import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('./node_modules/playwright-core');
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
for (const pg of ['about.html', 'sketches.html', 'unify.html', '2D.html']) {
  await p.goto(process.argv[2] + '/' + pg, { waitUntil: 'load' }); await p.waitForTimeout(800);
  console.log(pg.padEnd(14), await p.evaluate(() => { const d = document.getElementById('top-bar')?.contentDocument; if (!d) return 'no nav'; const a = d.querySelector('[data-page="about"]'); const m = d.querySelector('.pill__seg[data-mode="2d"]'); return 'about-active=' + a.classList.contains('is-active') + ' 2d-selected=' + m.getAttribute('aria-selected'); }));
}
await b.close();
