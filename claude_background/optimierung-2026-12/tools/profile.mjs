// CPU profile of a page load (mobile, 4x CPU). Prints top self-time functions per URL.
// usage: node profile.mjs <url> [seconds] [frameFilter]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('./node_modules/playwright-core');
const URL_ = process.argv[2]; const SECS = +(process.argv[3] || 8);
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await cdp.send('Profiler.enable');
await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
await cdp.send('Profiler.start');
// Long tasks with attribution
await ctx.addInitScript(() => { window.__lt = []; new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration), (e.attribution || []).map(a => a.containerSrc || a.containerName || a.name).join('|')]); }).observe({ type: 'longtask', buffered: true }); });
await page.goto(URL_, { waitUntil: 'commit' });
await page.waitForTimeout(SECS * 1000);
const { profile } = await cdp.send('Profiler.stop');
console.log('longtasks', JSON.stringify(await page.evaluate(() => window.__lt)));
// self time per node
const dt = profile.timeDeltas; const self = new Map(); const byId = new Map(profile.nodes.map(n => [n.id, n]));
for (let i = 0; i < profile.samples.length; i++) { const id = profile.samples[i]; self.set(id, (self.get(id) || 0) + (dt[i] || 0)); }
const agg = new Map();
for (const [id, us] of self) { const n = byId.get(id); const cf = n.callFrame; const key = `${cf.functionName || '(anon)'} ${cf.url.split('/').pop()}:${cf.lineNumber + 1}`; agg.set(key, (agg.get(key) || 0) + us); }
const top = [...agg].sort((a, b) => b[1] - a[1]).slice(0, 25);
for (const [k, us] of top) console.log((us / 1000).toFixed(0).padStart(6), 'ms', k);
// per-URL totals
const perUrl = new Map();
for (const [id, us] of self) { const u = byId.get(id).callFrame.url.split('/').pop() || '(native)'; perUrl.set(u, (perUrl.get(u) || 0) + us); }
console.log('per url:', [...perUrl].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([u, us]) => `${u}=${(us / 1000).toFixed(0)}ms`).join('  '));
await browser.close();
