import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium, webkit } = require('./node_modules/playwright-core');
for (const [n, l] of [['chromium', () => chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })], ['webkit', () => webkit.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/webkit-2336/pw_run.sh' })]]) {
  const b = await l(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => sessionStorage.setItem('siteLoaderSeen', '1'));
  const p = await ctx.newPage(); const out = [];
  const pill = async () => { const c = await p.evaluate(() => { const f = document.getElementById('top-bar'); const a = f.contentDocument.querySelector('[data-page="about"]'); const r = a.getBoundingClientRect(), fr = f.getBoundingClientRect(); return [fr.left + r.left + r.width / 2, fr.top + r.top + r.height / 2]; }); await p.mouse.click(c[0], c[1]); };
  const st = async () => p.evaluate(() => { const d = document.getElementById('top-bar').contentDocument; const a = d.querySelector('[data-page="about"]'); return a.getAttribute('aria-selected') + '/' + a.classList.contains('is-active'); });
  await p.goto(process.argv[2] + '/about.html', { waitUntil: 'load' }); await p.waitForTimeout(800); out.push('about.html pill ' + await st());
  await p.goto(process.argv[2] + '/sketches.html', { waitUntil: 'load' }); await p.waitForTimeout(1500); out.push('sketches pill ' + await st());
  const nav = p.waitForNavigation(); await pill(); await nav; out.push('sketches About click -> ' + new URL(p.url()).pathname);
  await p.goto(process.argv[2] + '/sketches.html', { waitUntil: 'load' }); await p.waitForTimeout(500);
  const nav2 = p.waitForNavigation(); const bc = await p.evaluate(() => { const r = document.querySelector('a.back').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await p.mouse.click(bc[0], bc[1]); await nav2; out.push('sketches back -> ' + new URL(p.url()).pathname);
  await p.goto(process.argv[2] + '/2D.html', { waitUntil: 'load' }); await p.waitForTimeout(500);
  const nav3 = p.waitForNavigation(); const tc = await p.evaluate(() => { const e = document.querySelector('.tagline-block p:last-child'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await p.mouse.click(tc[0], tc[1]); await nav3; await p.waitForTimeout(1200); out.push('More about me -> ' + new URL(p.url()).pathname);
  const nav4 = p.waitForNavigation(); await pill(); await nav4; out.push('About pill on about -> ' + new URL(p.url()).pathname);
  console.log(n, out.join(' | ')); await b.close();
}
