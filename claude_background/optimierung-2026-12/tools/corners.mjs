import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('./node_modules/playwright-core');
const base = process.argv[2];
const pages = '2D.html,about2d.html,cabin-ready.html,unify.html,to-morrow.html,virtual-cooking.html,cybercoffee.html,mac-lamp.html,double-packaging.html'.split(',');
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
for (const w of [390, 1440]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 }, hasTouch: w < 641, isMobile: w < 641 });
  await ctx.addInitScript(() => { try { sessionStorage.setItem('siteLoaderSeen', '1'); sessionStorage.setItem('portfolioAll', '1'); } catch (e) {} });
  for (const pg of pages) {
    const p = await ctx.newPage(); await p.goto(base + '/' + pg, { waitUntil: 'load' }); await p.waitForTimeout(500);
    const r = await p.evaluate(() => {
      const res = {};
      for (const m of document.querySelectorAll('img, video, svg[role="img"], canvas, iframe:not(#top-bar)')) {
        const rc = m.getBoundingClientRect(); if (rc.width < 120 || rc.height < 80) continue;
        const cs0 = getComputedStyle(m); if (cs0.display === 'none' || cs0.visibility === 'hidden' || +cs0.opacity === 0) continue;
        if (m.closest('.hero, .unify-film, .morrow-devices, .hero-top, .phone-shot, .project-nav, .mobile-menu, #load-overlay, .footer-section, header')) continue;
        let el = m, radius = null;
        for (let i = 0; i < 6 && el && el !== document.body; i++, el = el.parentElement) {
          const cs = getComputedStyle(el), rr = parseFloat(cs.borderTopLeftRadius);
          const er = el.getBoundingClientRect();
          if (rr > 0 && (el === m || cs.overflow !== 'visible' || cs.clipPath !== 'none') && Math.abs(er.width - rc.width) < 40) { radius = cs.borderTopLeftRadius; break; }
        }
        const k = (radius || 'NONE') + '';
        const id = m.tagName.toLowerCase() + ':' + ((m.getAttribute('src') || m.currentSrc || m.className.baseVal || m.className || '') + '').split('/').pop().slice(0, 28);
        (res[k] = res[k] || []).push(id);
      }
      return res;
    });
    const summ = Object.entries(r).map(([k, v]) => k + '×' + v.length + (k !== '18px' ? ' [' + v.slice(0, 4).join(', ') + ']' : '')).join('  ');
    console.log(w, pg.padEnd(22), summ);
    await p.close();
  }
  await ctx.close();
}
await b.close();
