// Measures portfolio pages: LCP, CLS, bytes, requests, errors, 404s.
// usage: node measure.mjs <baseUrl> <outFile> [page,page] [profile]
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('./node_modules/playwright-core');

const BASE = process.argv[2] || 'https://lucasmaher.com';
const OUT = process.argv[3] || 'out.json';
const PAGES = (process.argv[4] || '2D.html,about2d.html,sketches.html,unify2d.html,to.morrow2d.html,virtual_cooking2d.html,mac-lamp2d.html,vaccine2d.html,cabin-ready2d.html').split(',');
const ONLY = process.argv[5];

const PROFILES = {
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    net: { downloadThroughput: 10e6 / 8, uploadThroughput: 3e6 / 8, latency: 40 }, cpu: 4 },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, isMobile: false, hasTouch: false,
    net: { downloadThroughput: 50e6 / 8, uploadThroughput: 10e6 / 8, latency: 20 }, cpu: 1 },
};

const INIT = () => {
  window.__m = { lcp: 0, lcpEl: '', cls: 0, longTasks: 0, longMs: 0 };
  new PerformanceObserver(l => { for (const e of l.getEntries()) { window.__m.lcp = e.startTime; const el = e.element; window.__m.lcpEl = el ? (el.tagName + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : '') + ' ' + (e.url || '').split('/').pop()) : e.url; } }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver(l => { for (const e of l.getEntries()) { window.__m.longTasks++; window.__m.longMs += e.duration; } }).observe({ type: 'longtask', buffered: true });
};

const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const results = [];
for (const [pname, prof] of Object.entries(PROFILES)) {
  if (ONLY && ONLY !== pname) continue;
  for (const pg of PAGES) {
    const ctx = await browser.newContext({ viewport: prof.viewport, deviceScaleFactor: prof.deviceScaleFactor, isMobile: prof.isMobile, hasTouch: prof.hasTouch, userAgent: prof.userAgent });
    await ctx.addInitScript(INIT);
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', { offline: false, ...prof.net });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: prof.cpu });
    const reqs = new Map(); let phase = 'load';
    const bytes = { load: 0, scroll: 0 }; const byType = {}; const bad = []; const errors = [];
    cdp.on('Network.responseReceived', e => { const r = reqs.get(e.requestId) || {}; r.url = e.response.url; r.status = e.response.status; r.type = e.type; reqs.set(e.requestId, r); if (e.response.status >= 400) bad.push(e.response.status + ' ' + e.response.url); });
    cdp.on('Network.loadingFinished', e => { const r = reqs.get(e.requestId) || {}; bytes[phase] += e.encodedDataLength; byType[r.type || '?'] = (byType[r.type || '?'] || 0) + e.encodedDataLength; });
    cdp.on('Network.loadingFailed', e => { if (!e.canceled) bad.push('FAIL ' + e.errorText + ' ' + (reqs.get(e.requestId)?.url || e.requestId)); });
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 200)); });
    const t0 = Date.now(); let loadMs = null;
    try { await page.goto(BASE + '/' + pg, { waitUntil: 'load', timeout: 60000 }); loadMs = Date.now() - t0; } catch (e) { loadMs = 'timeout'; }
    await page.waitForTimeout(2500);
    const m1 = await page.evaluate(() => ({ ...window.__m, fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0, docH: document.documentElement.scrollHeight, overflowX: document.documentElement.scrollWidth - innerWidth }));
    const reqLoad = reqs.size;
    phase = 'scroll';
    // scroll through whole page
    const h = m1.docH; const vh = prof.viewport.height;
    for (let y = 0; y < h; y += Math.round(vh * 0.8)) { await page.evaluate(y => window.scrollTo(0, y), y); await page.waitForTimeout(350); }
    await page.waitForTimeout(1500);
    const m2 = await page.evaluate(() => ({ ...window.__m }));
    results.push({ profile: pname, page: pg, loadMs, fcp: Math.round(m1.fcp), lcp: Math.round(m1.lcp), lcpEl: m1.lcpEl, clsLoad: +m1.cls.toFixed(3), clsAfterScroll: +m2.cls.toFixed(3), longTasks: m2.longTasks, longMs: Math.round(m2.longMs), kbLoad: Math.round(bytes.load / 1024), kbScroll: Math.round(bytes.scroll / 1024), reqLoad, reqTotal: reqs.size, byTypeKB: Object.fromEntries(Object.entries(byType).map(([k, v]) => [k, Math.round(v / 1024)])), docH: h, overflowX: m1.overflowX, bad: [...new Set(bad)], errors: [...new Set(errors)].slice(0, 10) });
    console.log(pname, pg, 'LCP', Math.round(m1.lcp), 'CLS', m2.cls.toFixed(3), 'KB', Math.round(bytes.load / 1024), '+', Math.round(bytes.scroll / 1024), 'bad', bad.length, 'err', errors.length);
    await ctx.close();
  }
}
await browser.close();
fs.writeFileSync(OUT, JSON.stringify(results, null, 1));
