import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium, webkit } = require('./node_modules/playwright-core');
const pages = '2D.html,about2d.html,cabin-ready.html,unify.html,to-morrow.html,virtual-cooking.html,cybercoffee.html,mac-lamp.html,double-packaging.html'.split(',');
let fails = 0;
for (const [n, l] of [['chromium', () => chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })], ['webkit', () => webkit.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/webkit-2336/pw_run.sh' })]]) {
  const b = await l(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => { try { sessionStorage.setItem('siteLoaderSeen', '1'); if (!sessionStorage.getItem('seeded')) { localStorage.setItem('lang', 'de'); sessionStorage.setItem('seeded', '1'); } } catch (e) {} });
  for (const pg of pages) {
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.evaluate(() => 0).catch(() => {});
    await p.goto(process.argv[2] + '/' + pg, { waitUntil: 'load' });
    await p.evaluate(() => localStorage.setItem('lang', 'de')); await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(500);
    const r = [await p.evaluate(() => document.documentElement.lang)];
    const f = p.frameLocator('#top-bar');
    await f.locator('.lang-btn[data-lang="en"]').click({ force: true }); await p.waitForTimeout(500);
    r.push(await p.evaluate(() => document.documentElement.lang + ':' + (document.querySelector('[data-i18n]')?.textContent.trim().slice(0, 12))));
    await f.locator('.lang-btn[data-lang="de"]').click({ force: true }); await p.waitForTimeout(500);
    r.push(await p.evaluate(() => document.documentElement.lang + ':' + (document.querySelector('[data-i18n]')?.textContent.trim().slice(0, 12))));
    const ok = r[0] === 'de' && r[1].startsWith('en:') && r[2].startsWith('de:') && !errs.length;
    if (!ok) fails++;
    console.log(ok ? 'ok' : '!!', n, pg.padEnd(22), r.join(' → '), errs.join('|'));
    await p.close();
  }
  await b.close();
}
console.log(fails ? fails + ' FAILURES' : 'ALL PASS');
