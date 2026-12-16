import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('./node_modules/playwright-core');
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
for (const all of [false]) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
  const p = await ctx.newPage(); const reqs = [];
  const cdp = await ctx.newCDPSession(p); await cdp.send('Network.enable');
  cdp.on('Network.loadingFinished', e => reqs.push(e));
  const urls = {}; cdp.on('Network.responseReceived', e => { urls[e.requestId] = e.response.url; });
  await p.goto(process.argv[2] + '/2D.html', { waitUntil: 'load' }); await p.waitForTimeout(4000);
  const sizes = reqs.map(r => [Math.round(r.encodedDataLength / 1024), (urls[r.requestId] || '').replace(/^https?:\/\/[^/]+/, '').slice(0, 70)]).sort((a, c) => c[0] - a[0]);
  console.log('total KB', sizes.reduce((a, x) => a + x[0], 0)); for (const s of sizes.slice(0, 12)) console.log(String(s[0]).padStart(6), s[1]);
  console.log('cybercoffee requests:', sizes.filter(s => /cybercoffee|kaffee/i.test(s[1])).map(s => s[1]).join(', ') || 'none');
  await ctx.close();
}
await b.close();
