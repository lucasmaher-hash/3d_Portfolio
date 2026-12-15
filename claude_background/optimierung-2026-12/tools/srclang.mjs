import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('./node_modules/playwright-core');
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const p = await b.newPage();
for (const pg of process.argv[3].split(',')) {
  await p.goto(process.argv[2] + '/' + pg, { waitUntil: 'load' });
  const r = await p.evaluate(async () => {
    const raw = await (await fetch(location.pathname)).text();
    const doc = new DOMParser().parseFromString(raw, 'text/html');
    let T; try { T = TRANSLATIONS; } catch { return 'no TRANSLATIONS'; }
    const norm = s => (s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    const c = { en: 0, de: 0, both: 0, neither: 0 }; const nei = [];
    for (const el of doc.querySelectorAll('[data-i18n],[data-i18n-html]')) {
      const k = el.dataset.i18n || el.dataset.i18nHtml; const t = norm(el.textContent);
      const en = T.en && T.en[k] !== undefined && norm(T.en[k]) === t, de = T.de && T.de[k] !== undefined && norm(T.de[k]) === t;
      if (en && de) c.both++; else if (en) c.en++; else if (de) c.de++; else { c.neither++; if (nei.length < 3) nei.push(k); }
    }
    return JSON.stringify(c) + ' neither e.g. ' + nei.join(',');
  });
  console.log(pg.padEnd(22), r);
}
await b.close();
