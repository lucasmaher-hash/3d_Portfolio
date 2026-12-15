import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('./node_modules/playwright-core');
const pages = process.argv[3].split(','); const base = process.argv[2];
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
for (const w of [1440, 390]) for (const pg of pages) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 }, hasTouch: w < 800, isMobile: w < 800 });
  const p = await ctx.newPage(); await p.goto(base + '/' + pg, { waitUntil: 'load' }); await p.waitForTimeout(800);
  const res = await p.evaluate(() => {
    const out = {};
    const walk = doc => { for (const el of doc.querySelectorAll('body *')) {
      if (!el.childNodes.length) continue;
      const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); if (!own) continue;
      const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const fam = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
      const k = fam + ' ' + cs.fontWeight + (cs.fontStyle !== 'normal' ? ' ' + cs.fontStyle : '');
      (out[k] = out[k] || []).push(el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : '') + ':' + [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ').slice(0, 24));
    } };
    walk(document);
    return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length + ' e.g. ' + v.slice(0, 3).join(' | ')]));
  });
  const nav = p.frames().find(f => f.url().includes('top_row')); let navRes = {};
  if (nav) navRes = await nav.evaluate(() => { const o = {}; for (const el of document.querySelectorAll('body *')) { const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); if (!own) continue; const cs = getComputedStyle(el); if (cs.display === 'none') continue; const k = cs.fontFamily.split(',')[0].replace(/["']/g, '') + ' ' + cs.fontWeight; o[k] = (o[k] || 0) + 1; } return o; });
  console.log(`\n== ${pg} @${w}`); for (const [k, v] of Object.entries(res)) if (/^(Roboto|Nunito)( |$)/.test(k) || k.startsWith('Roboto Flex ')) console.log('  ', k, '->', v);
  console.log('   nav:', JSON.stringify(navRes));
  await ctx.close();
}
await b.close();
