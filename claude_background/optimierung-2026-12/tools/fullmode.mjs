// Full-version navigation audit: every route a visitor can take, public vs full, Chrome + WebKit.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium, webkit } = require('./node_modules/playwright-core');
const base = process.argv[2];
const only = process.env.ENG;
const engines = [['chromium', () => chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })], ['webkit', () => webkit.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/webkit-2336/pw_run.sh' })]].filter(e => !only || e[0] === only);
const PAGES = ['cabin-ready', 'unify', 'to-morrow', 'virtual-cooking', 'cybercoffee', 'mac-lamp', 'double-packaging'];
const TITLES = { 'cabin-ready': 'Cabin Ready', unify: 'Unify', 'to-morrow': 'to.morrow', 'virtual-cooking': 'Virtual Cooking', cybercoffee: 'Cybercoffee', 'mac-lamp': 'Mac-Lamp', 'double-packaging': 'Double Packaging' };
const PUBLIC = PAGES.filter(p => p !== 'cybercoffee');
let fails = 0; const fail = (...a) => { fails++; console.log('  FAIL', ...a); };
const path = p => new URL(p.url()).pathname;

const rows = p => p.evaluate(() => [...document.querySelectorAll('.project-section[data-project]')].filter(r => getComputedStyle(r).display !== 'none').map(r => ({
  id: r.dataset.project, label: r.querySelector('.project-label').textContent.trim(),
  hrefs: [...new Set([...r.querySelectorAll('a[href]')].map(a => new URL(a.href).pathname))],
})));
const pnav = p => p.evaluate(() => [...document.querySelectorAll('.project-nav > .project-nav-item')].map(a => a.tagName === 'A' ? { href: new URL(a.href).pathname, num: a.querySelector('.project-nav-number')?.textContent.trim(), title: a.querySelector('.project-nav-title')?.textContent.trim() } : null));

async function checkHome(p, list, lang, tag) {
  const r = await rows(p);
  const pageOf = id => id === 'tomorrow' ? 'to-morrow' : id;
  const ids = r.map(x => pageOf(x.id)).join(',');
  if (ids !== list.join(',')) fail(tag, 'rows', ids);
  r.forEach((x, i) => {
    const want = (lang === 'de' ? 'Projekt ' : 'Project ') + String(i + 1).padStart(2, '0');
    if (x.label !== want) fail(tag, x.id, 'label', x.label, '!=', want);
    const bad = x.hrefs.filter(h => h !== '/' + pageOf(x.id) + '.html');
    if (!x.hrefs.length || bad.length) fail(tag, x.id, 'links', x.hrefs.join(' '));
  });
}
async function checkChain(p, list, tag) {
  for (const [i, pg] of list.entries()) {
    await p.goto(base + '/' + pg + '.html', { waitUntil: 'domcontentloaded' });
    const n = await pnav(p);
    const want = [list[i - 1], list[i + 1]].map(x => x ? { href: '/' + x + '.html', num: String(list.indexOf(x) + 1).padStart(2, '0'), title: TITLES[x] } : null);
    for (const s of [0, 1]) {
      const a = n[s], w = want[s];
      if (!w && a) fail(tag, pg, s ? 'next' : 'prev', 'should be empty, is', JSON.stringify(a));
      if (w && (!a || a.href !== w.href || a.num !== w.num || a.title.toLowerCase() !== w.title.toLowerCase())) fail(tag, pg, s ? 'next' : 'prev', JSON.stringify(a), 'want', JSON.stringify(w));
    }
  }
}
// The nav iframe's logo / About pill, clicked for real.
async function navClick(p, sel) {
  const f = p.frameLocator('#top-bar');
  const nav = p.waitForNavigation({ waitUntil: 'domcontentloaded' });
  await f.locator(sel).first().click({ force: true });
  await nav; await p.waitForTimeout(300);
}

for (const [name, launch] of engines) {
  const b = await launch();
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    for (const lang of ['de', 'en']) {
      const tag = `${name} ${w} ${lang}`;
      const mk = async () => {
        const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 641, isMobile: false });
        await ctx.addInitScript(l => { try { sessionStorage.setItem('siteLoaderSeen', '1'); localStorage.setItem('lang', l); } catch (e) {} }, lang);
        const p = await ctx.newPage(); const errs = [];
        p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
        p.on('response', r => { if (r.status() >= 400 && r.url().startsWith(base)) errs.push(r.status() + ' ' + r.url().replace(base, '')); });
        return { ctx, p, errs };
      };
      // ---- public
      let { ctx, p, errs } = await mk();
      await p.goto(base + '/2D.html', { waitUntil: 'load' });
      await checkHome(p, PUBLIC, lang, tag + ' public home');
      await checkChain(p, PUBLIC, tag + ' public chain');
      // direct link to the hidden project in public mode: its page works, prev/next as authored
      await p.goto(base + '/cybercoffee.html', { waitUntil: 'domcontentloaded' });
      const ccPub = await pnav(p);
      if (JSON.stringify(ccPub.map(x => x && x.href + ' ' + x.num)) !== JSON.stringify(['/virtual-cooking.html 04', '/mac-lamp.html 05'])) fail(tag, 'public cybercoffee prev/next', JSON.stringify(ccPub));
      if (await p.evaluate(() => document.documentElement.classList.contains('all-projects'))) fail(tag, 'public mode turned full');
      await ctx.close();

      // ---- full via ?alle
      ({ ctx, p, errs } = await mk());
      await p.goto(base + '/2D.html?alle', { waitUntil: 'load' });
      await checkHome(p, PAGES, lang, tag + ' full home');
      await checkChain(p, PAGES, tag + ' full chain');
      // follow prev/next by real clicks across the whole chain
      await p.goto(base + '/cabin-ready.html', { waitUntil: 'domcontentloaded' });
      for (let i = 1; i < PAGES.length; i++) {
        const nav = p.waitForNavigation({ waitUntil: 'domcontentloaded' });
        await p.locator('.project-nav > a.project-nav-item').last().click({ force: true });
        await nav;
        if (path(p) !== '/' + PAGES[i] + '.html') { fail(tag, 'next click', i, path(p)); break; }
      }
      for (let i = PAGES.length - 2; i >= 0; i--) {
        const nav = p.waitForNavigation({ waitUntil: 'domcontentloaded' });
        await p.locator('.project-nav > a.project-nav-item').first().click({ force: true });
        await nav;
        if (path(p) !== '/' + PAGES[i] + '.html') { fail(tag, 'prev click', i, path(p)); break; }
      }
      // nav logo from a project page -> homepage, still full
      await p.goto(base + '/mac-lamp.html', { waitUntil: 'load' });
      await navClick(p, '#logo-btn');
      if (path(p) !== '/2D.html') fail(tag, 'logo ->', path(p));
      else await checkHome(p, PAGES, lang, tag + ' after logo');
      // About (desktop pill or mobile menu link) -> about2d, then logo back home, still full
      if (w > 640) await navClick(p, '[data-page="about"]');
      else { await p.goto(base + '/2D.html', { waitUntil: 'load' }); await p.evaluate(() => document.querySelector('.mobile-menu a[data-page="about"]').click()); await p.waitForURL('**/about2d.html'); }
      if (path(p) !== '/about2d.html') fail(tag, 'about ->', path(p));
      await navClick(p, '#logo-btn');
      if (path(p) !== '/2D.html') fail(tag, 'about logo ->', path(p)); else await checkHome(p, PAGES, lang, tag + ' after about');
      // homepage row click -> project -> back: same scroll spot, still full
      await p.waitForTimeout(400);
      const y0 = await p.evaluate(() => { const r = document.querySelector('[data-project="cybercoffee"]'); r.scrollIntoView({ block: 'center' }); return Math.round(scrollY); });
      await p.waitForTimeout(300);
      const nav1 = p.waitForNavigation({ waitUntil: 'load' });
      await p.evaluate(() => document.querySelector('[data-project="cybercoffee"] a[href]').click());
      await nav1;
      if (path(p) !== '/cybercoffee.html') fail(tag, 'row click ->', path(p));
      await p.goBack({ waitUntil: 'load' }); await p.waitForTimeout(700);
      const back = await p.evaluate(() => { const r = document.querySelector('[data-project="cybercoffee"]').getBoundingClientRect(); return { y: Math.round(scrollY), inView: r.top < innerHeight && r.bottom > 0, full: document.documentElement.classList.contains('all-projects') }; });
      if (!back.full || !back.inView) fail(tag, 'back after row click', JSON.stringify(back), 'y0', y0);
      // old URL keeps ?alle in a fresh tab
      await ctx.close();
      ({ ctx, p, errs } = await mk());
      await p.goto(base + '/kaffeemaschine2d.html?alle#top', { waitUntil: 'load' }); await p.waitForTimeout(300);
      if (path(p) !== '/cybercoffee.html' || !(await p.evaluate(() => PORTFOLIO.all))) fail(tag, 'old url ?alle ->', p.url());
      await ctx.close();

      // ---- triple click toggles in place, footer stays put, both directions
      ({ ctx, p, errs } = await mk());
      for (const start of ['/2D.html', '/2D.html?alle']) {
        await p.goto(base + start, { waitUntil: 'load' }); await p.waitForTimeout(500);
        await p.evaluate(() => { window.__noReload = 1; window.scrollTo(0, document.documentElement.scrollHeight); });
        await p.waitForTimeout(500);
        const startFull = await p.evaluate(() => PORTFOLIO.all);
        for (let round = 0; round < 2; round++) {
          const before = await p.evaluate(() => { const f = document.querySelector('.footer-section'); const r = f.getBoundingClientRect(); return { top: r.top, x: r.left + 8, y: r.top + r.height / 2 }; });
          if (w < 641) { for (let i = 0; i < 3; i++) { await p.touchscreen.tap(before.x, before.y); await p.waitForTimeout(120); } }
          else await p.mouse.click(before.x, before.y, { clickCount: 3, delay: 80 });
          await p.waitForTimeout(700);
          const after = await p.evaluate(() => ({ top: document.querySelector('.footer-section').getBoundingClientRect().top, same: window.__noReload === 1, all: PORTFOLIO.all, url: location.pathname + location.search }));
          const expectFull = round === 0 ? !startFull : startFull;
          if (!after.same) fail(tag, start, 'round', round, 'page reloaded');
          if (after.all !== expectFull) fail(tag, start, 'round', round, 'mode', after.all);
          if (Math.abs(after.top - before.top) > 2) fail(tag, start, 'round', round, 'footer moved', Math.round(before.top), '->', Math.round(after.top));
          await checkHome(p, expectFull ? PAGES : PUBLIC, lang, tag + ' toggle ' + start + ' r' + round);
          if (!expectFull && /alle/.test(after.url)) fail(tag, 'url still has alle', after.url);
        }
        // reload keeps the current mode
        const m = await p.evaluate(() => PORTFOLIO.all);
        await p.reload({ waitUntil: 'load' });
        if ((await p.evaluate(() => PORTFOLIO.all)) !== m) fail(tag, start, 'reload changed mode');
      }
      // after switching on: open a project, Back returns to the footer
      await p.goto(base + '/2D.html', { waitUntil: 'load' }); await p.waitForTimeout(400);
      if (!(await p.evaluate(() => PORTFOLIO.all))) {
        const fp = await p.evaluate(() => { window.scrollTo(0, document.documentElement.scrollHeight); const r = document.querySelector('.footer-section').getBoundingClientRect(); return { x: r.left + 8, y: r.top + r.height / 2 }; });
        await p.waitForTimeout(300); await p.mouse.click(fp.x, fp.y, { clickCount: 3, delay: 80 }); await p.waitForTimeout(500);
      }
      await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(400);
      const navR = p.waitForNavigation({ waitUntil: 'load' });
      await p.evaluate(() => document.querySelector('[data-project="double-packaging"] a[href]').click());
      await navR; await p.goBack({ waitUntil: 'load' }); await p.waitForTimeout(800);
      const rb = await p.evaluate(() => { const r = document.querySelector('.footer-section').getBoundingClientRect(); return { y: Math.round(scrollY), inView: r.top < innerHeight && r.bottom > 0, all: PORTFOLIO.all }; });
      if (!rb.inView || !rb.all) fail(tag, 'back after toggle: footer not in view / not full', JSON.stringify(rb));
      const e2 = errs.filter(e => !/favicon/.test(e)); if (e2.length) fail(tag, 'errors', e2.join(' | '));
      await ctx.close();
      console.log(tag, 'done');
    }
  }
  await b.close();
}
console.log(fails ? fails + ' FAILURES' : 'ALL PASS');
