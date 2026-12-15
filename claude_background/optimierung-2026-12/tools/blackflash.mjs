import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { webkit } = require('./node_modules/playwright-core');
const sharp = require('/Users/lucasmaher/TEMP/3D_Portfolio/node_modules/sharp');
const [base, pg, sel] = process.argv.slice(2);
const b = await webkit.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/webkit-2336/pw_run.sh' });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route(/\.mp4/, async r => { await new Promise(res => setTimeout(res, 1500)); await r.continue(); });
const p = await ctx.newPage(); await p.goto(base + '/' + pg, { waitUntil: 'load' }); await p.waitForTimeout(400);
await p.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center' }), sel);
const lum = [];
for (const t of [150, 400, 900, 1400, 2200, 3200]) {
  await p.waitForTimeout(t - (lum.length ? [150, 400, 900, 1400, 2200, 3200][lum.length - 1] : 0));
  const box = await p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x + r.width * .3, y: r.y + r.height * .3, width: r.width * .4, height: r.height * .4 }; }, sel);
  const buf = await p.screenshot({ clip: box });
  const { channels } = await sharp(buf).stats(); lum.push(t + 'ms:' + Math.round((channels[0].mean + channels[1].mean + channels[2].mean) / 3));
}
console.log(base.includes('localhost') ? 'NEW' : 'OLD', pg, lum.join('  '));
await b.close();
