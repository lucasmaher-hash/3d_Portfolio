/* Layout arranger (Lucas 21.12.2026). Inert unless the URL carries ?arrange.
   Works on any [data-arrange="<name>"] container whose children are absolutely
   placed by CSS vars: desktop --l --t --r --w, phone (<=640px) --ml --mt --mr --mw,
   container height via --ar / --mar (aspect-ratio).
   Drag = move · wheel = rotate · shift+wheel = size · click = to front.
   "Save" POSTs to dev-tuner/save-server.mjs (:5175) → dev-tuner/<name>.json,
   "Copy" puts the same JSON on the clipboard (works on the live site too). */
(function () {
  if (!/[?&]arrange\b/.test(location.search)) return;
  const phoneMQ = matchMedia('(max-width: 640px)');
  const css = document.createElement('style');
  css.textContent = `
    [data-arrange] { outline: 1px dashed rgba(0,0,0,.35); outline-offset: 4px; }
    [data-arrange] > * { cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; }
    [data-arrange] > *.arr-sel { outline: 2px solid #809BBC; outline-offset: 2px; }
    [data-arrange] img { pointer-events: none; }
    .arr-panel { position: fixed; right: 12px; bottom: 12px; z-index: 20000; background: #1a1a1a; color: #fff;
      font: 12px/1.4 -apple-system, system-ui, sans-serif; padding: 10px 12px; border-radius: 10px; display: grid; gap: 6px; max-width: 260px; }
    .arr-panel button { font: inherit; padding: 5px 9px; border-radius: 6px; border: 0; cursor: pointer; }
    .arr-panel .row { display: flex; gap: 6px; flex-wrap: wrap; }
    .arr-panel .msg { opacity: .75; }`;
  document.head.appendChild(css);

  const boxes = [...document.querySelectorAll('[data-arrange]')];
  if (!boxes.length) return;
  const key = (k) => (phoneMQ.matches ? 'm' + k : k);
  const num = (el, k, d) => { const v = parseFloat(el.style.getPropertyValue('--' + key(k))); return isNaN(v) ? d : v; };
  const set = (el, k, v, unit) => el.style.setProperty('--' + key(k), (Math.round(v * 10) / 10) + unit);
  let sel = null;

  const panel = document.createElement('div');
  panel.className = 'arr-panel';
  panel.innerHTML = `<b>Arrange · <span class="mode"></span></b>
    <div class="msg">Drag = move · Scroll = rotate · Shift+Scroll = size · Click = to front</div>
    <div class="row"><button data-a="save">Save</button><button data-a="copy">Copy</button></div>
    <div class="msg out"></div>`;
  document.body.appendChild(panel);
  const out = panel.querySelector('.out');
  const showMode = () => (panel.querySelector('.mode').textContent = phoneMQ.matches ? 'phone layout' : 'desktop layout');
  showMode(); phoneMQ.addEventListener('change', showMode);

  function fitHeight(box) {
    const r = box.getBoundingClientRect();
    let bottom = 0;
    for (const el of box.children) bottom = Math.max(bottom, el.getBoundingClientRect().bottom - r.top);
    const h = Math.max(bottom + 8, 40);
    box.style.setProperty('--' + key('ar'), `${Math.round(r.width)} / ${Math.round(h)}`);
  }

  for (const box of boxes) {
    [...box.children].forEach((el) => {
      el.querySelectorAll('img').forEach((i) => (i.draggable = false));
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        sel?.classList.remove('arr-sel'); sel = el; el.classList.add('arr-sel');
        const maxZ = Math.max(...[...box.children].map((c) => +c.style.zIndex || 0));
        el.style.zIndex = maxZ + 1;
        const br = box.getBoundingClientRect();
        const sx = e.clientX, sy = e.clientY, l0 = num(el, 'l', 0), t0 = num(el, 't', 0);
        el.setPointerCapture(e.pointerId);
        const move = (ev) => {
          set(el, 'l', l0 + ((ev.clientX - sx) / br.width) * 100, '%');
          set(el, 't', t0 + ((ev.clientY - sy) / br.height) * 100, '%');
        };
        const up = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); };
        el.addEventListener('pointermove', move); el.addEventListener('pointerup', up);
      });
      el.addEventListener('wheel', (e) => {
        e.preventDefault();
        const d = Math.sign(e.deltaY || e.deltaX);
        if (e.shiftKey) {
          const base = parseFloat(getComputedStyle(el).width) / box.getBoundingClientRect().width * 100;
          set(el, 'w', num(el, 'w', base) - d, '%');
        } else set(el, 'r', num(el, 'r', 0) + d * 0.5, 'deg');
      }, { passive: false });
    });
  }

  function dump() {
    return boxes.map((box) => {
      fitHeight(box);
      const p = phoneMQ.matches ? 'm' : '';
      return {
        name: box.dataset.arrange, page: location.pathname, layout: phoneMQ.matches ? 'phone' : 'desktop',
        width: Math.round(box.getBoundingClientRect().width),
        aspect: box.style.getPropertyValue('--' + p + 'ar'),
        items: [...box.children].map((el, i) => ({
          i: i + 1,
          left: el.style.getPropertyValue('--' + p + 'l'), top: el.style.getPropertyValue('--' + p + 't'),
          rotate: el.style.getPropertyValue('--' + p + 'r'), width: el.style.getPropertyValue('--' + p + 'w') || null,
          z: +el.style.zIndex || 0,
        })),
      };
    });
  }

  panel.addEventListener('click', async (e) => {
    const a = e.target.dataset.a; if (!a) return;
    const data = dump();
    const json = JSON.stringify(data.length === 1 ? data[0] : data, null, 2);
    if (a === 'copy') {
      try { await navigator.clipboard.writeText(json); out.textContent = 'Copied. Paste it to Claude.'; }
      catch { out.textContent = 'Copy blocked. ' + json; }
      return;
    }
    const name = (data[0].name + '-' + data[0].layout).replace(/[^a-z0-9-]/gi, '-').toLowerCase();
    try {
      const host = location.hostname.match(/^(localhost|127\.|192\.168\.|10\.)/) ? location.hostname : 'localhost';
      const r = await fetch(`http://${host}:5175/save/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: json });
      out.textContent = r.ok ? `Saved (${data[0].layout}). Tell Claude "fertig".` : 'Save failed, use Copy.';
    } catch { out.textContent = 'Save server not running, use Copy.'; }
  });
})();
