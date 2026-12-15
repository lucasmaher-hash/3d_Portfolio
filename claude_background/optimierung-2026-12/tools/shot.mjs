// usage: node shot.mjs <url> <out.png> [w] [h] [waitMs] [engine] [fullPage] [dpr]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium, webkit } = require('./node_modules/playwright-core');
const [url, out, w = 1440, h = 900, wait = 1500, engine = 'chromium', full = '0', dpr = '1'] = process.argv.slice(2);
const mobile = +w < 800;
const b = engine === 'webkit'
  ? await webkit.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/webkit-2336/pw_run.sh' })
  : await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr, isMobile: mobile && engine !== 'webkit' ? true : undefined, hasTouch: mobile });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto(url, { waitUntil: 'load' }); await p.waitForTimeout(+wait);
await p.screenshot({ path: out, fullPage: full === '1' });
if (errs.length) console.log('ERRORS', errs.join(' | '));
await b.close();
