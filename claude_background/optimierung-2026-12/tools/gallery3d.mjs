// 3D gallery: is the Cybercoffee egg linked only in the full version, and does a real click open it?
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('./node_modules/playwright-core');
const base = process.argv[2];
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal'] });
for (const all of [false, true]) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(a => { try { sessionStorage.setItem('_enter3d', '1'); sessionStorage.setItem('introSeen', '1'); sessionStorage.setItem('siteLoaderSeen', '1'); if (a) sessionStorage.setItem('portfolioAll', '1'); } catch (e) {} }, all);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 100)));
  await p.goto(base + '/?perf', { waitUntil: 'load' });
  await p.waitForFunction(() => window.__perf && __perf.scene.getObjectByName('BakedProject_Unify'), null, { timeout: 90000 });
  await p.waitForTimeout(1500);
  if (await p.evaluate(() => !!document.querySelector('#intro-controls.is-visible'))) { await p.evaluate(() => document.querySelector('#intro-controls').remove()); await p.waitForTimeout(500); }
  const info = await p.evaluate(() => {
    const names = []; __perf.scene.traverse(o => { if (o.name && o.name.startsWith('BakedProject_')) names.push(o.name); });
    const g = __perf.scene.getObjectByName('BakedProject_Cybercoffee');
    let egg = null; __perf.scene.traverse(o => { if (!egg && o.isMesh && o.userData.galleryProject === 'Cybercoffee') egg = o; });
    const t = (g || egg).getWorldPosition(__perf.camera.position.clone());
    return { all: PORTFOLIO.all, names, eggLinked: !!g, target: [t.x, t.y, t.z] };
  });
  console.log('all=' + all, JSON.stringify(info));
  // walk up to the egg and click it
  const [tx, ty, tz] = info.target;
  await p.evaluate(([tx, ty, tz]) => {
    const c = __perf.camera.position; const dx = tx - c.x, dz = tz - c.z; const d = Math.hypot(dx, dz);
    const x = tx - dx / d * 3.2, z = tz - dz / d * 3.2;
    const yaw = Math.atan2(-(tx - x), -(tz - z));
    const pitch = Math.atan2(ty - c.y, 3.2);
    __perf.setView(x, z, yaw, pitch);
  }, info.target);
  await p.waitForTimeout(1500);
  const pt = await p.evaluate(([tx, ty, tz]) => { const v = __perf.camera.position.clone().set(tx, ty, tz).project(__perf.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, pick: __perf.pick(v.x, v.y) }; }, info.target);
  console.log('  click at', Math.round(pt.x), Math.round(pt.y), 'pick', JSON.stringify(pt.pick));
  console.log('  dbg', JSON.stringify(await p.evaluate(([x,y]) => ({ el: document.elementFromPoint(x,y)?.tagName + '#' + (document.elementFromPoint(x,y)?.id||'') + '.' + (document.elementFromPoint(x,y)?.className||''), ex: __perf.exhibits.map(e => e.group.name.replace('BakedProject_','') + ':' + e.near + ':' + e.show.toFixed(2)) }), [pt.x, pt.y])));
  p.on('console', m => { if (/Geklickt|nav/i.test(m.text())) console.log('  console:', m.text().slice(0,120)); });
  await p.mouse.click(pt.x, pt.y);
  await p.waitForTimeout(2500);
  console.log('  after click:', p.url().replace(base, ''), errs.length ? 'ERR ' + errs.join('|') : '');
  if (all) {
    const fr = p.frames().map(f => f.url().replace(base, '')).filter(u => /html/.test(u));
    console.log('  frames:', fr.join(' , '));
    const vf = p.frames().find(f => f.url().includes('/cybercoffee.html') && f.url().includes('viewer='));
    if (vf) {
      await vf.waitForLoadState('load'); await p.waitForTimeout(800);
      console.log('  viewer doc:', JSON.stringify(await vf.evaluate(() => ({ title: document.title, h1: document.querySelector('h1')?.textContent.trim(), exit: [...document.querySelectorAll('a,button')].filter(a => /exit/i.test(a.textContent)).map(a => a.outerHTML.slice(0, 80)), pnav: [...document.querySelectorAll('.project-nav')].map(n => getComputedStyle(n).display), topbar: getComputedStyle(document.querySelector('#top-bar')).display }))));
    }
    // back to the gallery via the browser back button
    await p.goBack(); await p.waitForTimeout(1500);
    console.log('  after back:', p.url().replace(base, ''), 'viewer frames:', p.frames().filter(f => f.url().includes('cybercoffee')).length);
  }
  await ctx.close();
}
await b.close();
