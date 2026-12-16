// UI audit: horizontal overflow, broken images/videos, JS errors, 4xx, layout shifts while scrolling.
// Chrome + WebKit at 390 / 768 (touch) / 1440. Scrolls each page top to bottom so lazy media loads.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium, webkit } = require('./node_modules/playwright-core');
const base = process.argv[2];
const pages = (process.argv[3] || '2D.html,about2d.html,sketches.html,cabin-ready.html,unify.html,to-morrow.html,virtual-cooking.html,cybercoffee.html,mac-lamp.html,double-packaging.html').split(',');
const only = process.env.ENG;
const engines = [['chromium', () => chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })], ['webkit', () => webkit.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/webkit-2336/pw_run.sh' })]].filter(e => !only || e[0] === only);
const widths = (process.env.W || '390,768,1440').split(',').map(Number);
for (const [name, launch] of engines) {
  const b = await launch();
  for (const w of widths) {
    const touch = w < 861;
    const ctx = await b.newContext({ viewport: { width: w, height: w < 641 ? 844 : 900 }, hasTouch: touch, isMobile: name === 'chromium' && touch, deviceScaleFactor: 2, locale: 'de-DE' });
    await ctx.addInitScript(() => {
      try { sessionStorage.setItem('siteLoaderSeen', '1'); sessionStorage.setItem('portfolioAll', '1'); } catch (e) {}
      window.__shifts = [];
      try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__shifts.push({ v: +e.value.toFixed(4), t: Math.round(e.startTime), y: Math.round(scrollY), src: (e.sources || []).map(s => { const n = s.node; return n ? (n.tagName + (n.id ? '#' + n.id : '') + (n.className && typeof n.className === 'string' ? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.') : '')) : '?'; }).slice(0, 3).join(' ') }); }).observe({ type: 'layout-shift', buffered: true }); } catch (e) {}
    });
    for (const pg of pages) {
      const p = await ctx.newPage(); const errs = [];
      p.on('pageerror', e => errs.push('JS ' + e.message.slice(0, 90)));
      p.on('response', r => { if (r.status() >= 400 && r.url().startsWith(base) && !/favicon/.test(r.url())) errs.push(r.status() + ' ' + r.url().replace(base, '')); });
      await p.goto(base + '/' + pg, { waitUntil: 'load' }); await p.waitForTimeout(600);
      // scroll down in steps so lazy media load and scroll-driven sections run
      const H = await p.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < H; y += Math.round((w < 641 ? 844 : 900) * 0.8)) { await p.evaluate(y => window.scrollTo(0, y), y); await p.waitForTimeout(140); }
      await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(900);
      const r = await p.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const out = { sw: document.documentElement.scrollWidth, vw, wide: [], broken: [], cls: 0, shifts: [] };
        for (const el of document.querySelectorAll('body *')) {
          const cs = getComputedStyle(el); if (cs.position === 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') continue;
          const rc = el.getBoundingClientRect(); if (!rc.width || !rc.height) continue;
          if (rc.right > vw + 1 || rc.left < -1) {
            // ignore when an ancestor clips it
            let a = el.parentElement, clipped = false;
            while (a && a !== document.body) { const s = getComputedStyle(a); if (/(hidden|clip)/.test(s.overflowX) || s.clipPath !== 'none') { const ar = a.getBoundingClientRect(); if (ar.right <= vw + 1 && ar.left >= -1) { clipped = true; break; } } a = a.parentElement; }
            if (!clipped && out.wide.length < 5) out.wide.push(el.tagName + '.' + (typeof el.className === 'string' ? el.className.split(' ')[0] : '') + ' ' + Math.round(rc.left) + '..' + Math.round(rc.right));
          }
        }
        for (const im of document.images) if (im.complete && im.naturalWidth === 0 && im.getAttribute('src') && getComputedStyle(im).display !== 'none') out.broken.push('img ' + im.getAttribute('src').slice(0, 60));
        for (const v of document.querySelectorAll('video')) if (v.error) out.broken.push('video ' + (v.currentSrc || '').slice(-50) + ' err' + v.error.code);
        out.shifts = window.__shifts.filter(s => s.v >= 0.005).slice(0, 4);
        out.cls = +window.__shifts.reduce((a, s) => a + s.v, 0).toFixed(3);
        return out;
      });
      const bad = r.sw > r.vw + 1 || r.wide.length || r.broken.length || errs.length || r.cls >= 0.05;
      console.log(`${bad ? '!!' : 'ok'} ${name} ${w} ${pg.padEnd(22)} sw=${r.sw}/${r.vw} cls=${r.cls}` + (r.wide.length ? ' WIDE ' + r.wide.join(' | ') : '') + (r.broken.length ? ' BROKEN ' + r.broken.join(' | ') : '') + (errs.length ? ' ERR ' + errs.join(' | ') : '') + (r.cls >= 0.02 ? ' SHIFTS ' + JSON.stringify(r.shifts) : ''));
      await p.close();
    }
    await ctx.close();
  }
  await b.close();
}
