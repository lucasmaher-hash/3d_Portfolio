import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('./node_modules/playwright-core');
const base = process.argv[2];
const MAP = { 'cabin-ready2d': 'cabin-ready', 'unify2d': 'unify', 'to.morrow2d': 'to-morrow', 'virtual_cooking2d': 'virtual-cooking', 'kaffeemaschine2d': 'cybercoffee', 'mac-lamp2d': 'mac-lamp', 'vaccine2d': 'double-packaging', 'about2d': 'about' };
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(() => { try { sessionStorage.setItem('siteLoaderSeen', '1'); } catch (e) {} });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(p.url() + ' ' + e.message.slice(0, 80)));
const bad = []; p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
for (const [o, n] of Object.entries(MAP)) {
  await p.goto(`${base}/${o}.html?from=3d#x`, { waitUntil: 'load' }); await p.waitForTimeout(300);
  const red = p.url().replace(base, '');
  await p.goto(`${base}/${n}.html`, { waitUntil: 'load' }); await p.waitForTimeout(900);
  const nav = await p.evaluate(() => { const d = document.getElementById('top-bar')?.contentDocument; if (!d) return 'no-nav'; const s = d.querySelector('.pill__seg[data-mode="2d"]'); return 'nav2D=' + (s && s.getAttribute('aria-selected')) + ' island2d=' + !!d.querySelector('.nav-island.is-2d-mode'); });
  console.log(o.padEnd(18), '->', red.padEnd(34), n.padEnd(17), nav, 'title:', (await p.title()).slice(0, 40));
}
await p.goto(base + '/2D.html', { waitUntil: 'load' });
const links = await p.evaluate(() => [...new Set([...document.querySelectorAll('a[href$=".html"]')].map(a => a.getAttribute('href')))]);
console.log('homepage links:', links.join(' '));
console.log('errors:', errs.length ? errs : 'none', '\n4xx:', bad.length ? bad : 'none');
await b.close();
