// Photolog page (Lucas, 17.12.2026). Two parts:
//
// 1. Hero collage. Every picture of the log (also those Lucas took off the page) is one 96px
//    square in /images/photolog/collage.webp (8 per row). The hero is filled with small rounded
//    cubes drawn from it, repeated as often as needed, never the same picture next to itself
//    on the left or above. The hero's height snaps to whole rows, so no cube is cut by an edge.
//    Drawn into one canvas in device pixels; redrawn when the width changes.
//    New images: re-run scripts/photolog/export.py, which rebuilds the sprite.
//
// 2. Tiles (.pl-grid). Every picture in balanced columns; a click opens it to three quarters of
//    the screen, a click anywhere closes it again (Lucas, 17.12.2026, after bruce-cao.com).
(function () {
  var SPRITE_COLS = 8, SPRITE_CELL = 96;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── Hero collage ──────────────────────────────────────────────
  var hero = document.querySelector('.pl-hero');
  var canvas = hero && hero.querySelector('.pl-collage');
  // The hero draws from its own sprite: every gallery picture plus the ones taken out of the
  // galleries (Lucas, 17.12.2026). Its cell count is the canvas's data-count.
  var HERO_SPRITE = '/images/photolog/collage.webp';
  var count = (canvas && +canvas.dataset.count) || 1;
  var sprite = new Image();
  var lastW = 0;

  // Stable pseudo-random index per cell, so a redraw at the same width looks the same.
  function pick(r, c, salt) {
    var h = (r * 73856093) ^ (c * 19349663) ^ (salt * 83492791);
    h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
    h ^= h >>> 15;
    return (h >>> 0) % count;
  }

  function layoutHero() {
    if (!hero || !canvas) return;
    var w = hero.clientWidth;
    if (!w) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var vw = window.innerWidth;
    var phone = vw <= 640;
    // Target cube size in CSS px: very small, a little larger on big screens.
    var cell = phone ? 15 : Math.max(18, Math.min(28, vw * 0.019));
    var gap = Math.max(3, Math.round(cell * 0.16));
    var targetH = phone ? w * 5 / 4 : w * 9 / 16;

    var W = Math.round(w * dpr), g = Math.round(gap * dpr);
    var cols = Math.max(1, Math.floor((W - g) / (cell * dpr + g)));
    var c = Math.floor((W - g * (cols + 1)) / cols);
    var offX = Math.floor((W - (c * cols + g * (cols + 1))) / 2);
    var rows = Math.max(1, Math.round((targetH * dpr - g) / (c + g)));
    var H = rows * (c + g) + g;

    hero.style.aspectRatio = 'auto';
    hero.style.height = (H / dpr) + 'px';
    canvas.width = W; canvas.height = H;
    canvas.style.height = (H / dpr) + 'px';
    return { cols: cols, rows: rows, c: c, g: g, offX: offX };
  }

  function drawHero() {
    var L = layoutHero();
    if (!L || !sprite.complete || !sprite.naturalWidth) return;
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = 'high';
    var rad = Math.max(1, Math.round(L.c * 0.12));
    var grid = [];
    for (var r = 0; r < L.rows; r++) {
      var row = [];
      for (var col = 0; col < L.cols; col++) {
        var k = pick(r, col, 0), salt = 1;
        while (count > 2 && ((col && row[col - 1] === k) || (r && grid[r - 1][col] === k))) k = pick(r, col, salt++);
        row.push(k);
        var x = L.offX + L.g + col * (L.c + L.g), y = L.g + r * (L.c + L.g);
        var sx = (k % SPRITE_COLS) * SPRITE_CELL, sy = Math.floor(k / SPRITE_COLS) * SPRITE_CELL;
        ctx.save();
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y, L.c, L.c, rad); else ctx.rect(x, y, L.c, L.c);
        ctx.clip();
        ctx.drawImage(sprite, sx, sy, SPRITE_CELL, SPRITE_CELL, x, y, L.c, L.c);
        ctx.restore();
      }
      grid.push(row);
    }
    canvas.classList.add('is-drawn');
  }

  if (hero && canvas) {
    layoutHero();   // reserve the snapped height before the sprite arrives
    sprite.onload = drawHero;
    sprite.src = HERO_SPRITE;
    if (window.ResizeObserver) {
      new ResizeObserver(function () {
        var w = hero.clientWidth;
        if (w && w !== lastW) { lastW = w; drawHero(); }
      }).observe(hero);
    }
  }

  // ── Tiles ──────────────────────────────────────────────────────
  var grid = document.querySelector('.pl-grid');
  if (!grid) return;
  var items = Array.prototype.slice.call(grid.querySelectorAll('.pl-item'));

  function t(key) { var T = window.PHOTOLOG_T || {}; return T[key] || ''; }

  // Columns: 3 from 861px, 2 below. Each picture goes into the column that is shortest so far
  // (heights from the images' own width/height), so the order still reads left to right.
  var cols = 0;
  function layoutGrid() {
    var n = window.innerWidth > 860 ? 3 : 2;
    if (n === cols) return;
    cols = n;
    var colEls = [], heights = [];
    for (var i = 0; i < n; i++) {
      var c = document.createElement('div');
      c.className = 'pl-col';
      colEls.push(c); heights.push(0);
    }
    items.forEach(function (it) {
      var img = it.querySelector('img');
      var ratio = (+img.getAttribute('height') || 1) / (+img.getAttribute('width') || 1);
      var k = heights.indexOf(Math.min.apply(null, heights));
      colEls[k].appendChild(it);
      heights[k] += ratio + 0.025;   // + the gap, in column widths
    });
    grid.textContent = '';
    colEls.forEach(function (c) { grid.appendChild(c); });
    grid.classList.add('is-laid');
  }
  layoutGrid();
  window.addEventListener('resize', layoutGrid);

  // Open: the picture flies from its tile to the middle of the screen, as large as fits in
  // 75% of the width and 75% of the height. Close: the same way back.
  var zoom = null;
  var OPEN = 'cubic-bezier(.2, .8, .2, 1)';

  function target(img) {
    var r = (+img.getAttribute('height') || 1) / (+img.getAttribute('width') || 1);
    var vw = window.innerWidth, vh = window.innerHeight;
    var w = Math.min(vw * 0.75, vh * 0.75 / r), h = w * r;
    return { left: (vw - w) / 2, top: (vh - h) / 2, width: w, height: h };
  }
  function fromRect(rect, to) {
    var sx = rect.width / to.width, sy = rect.height / to.height;
    return {
      transform: 'translate(' + (rect.left - to.left) + 'px,' + (rect.top - to.top) + 'px) scale(' + sx + ',' + sy + ')',
      borderRadius: (18 / sx) + 'px / ' + (18 / sy) + 'px'
    };
  }
  function caption(it) {
    var e = it.dataset.entry, parts = [t(e + '-title')];
    if (it.dataset.cap !== 'elevator') parts.push(t('cap-' + it.dataset.cap));
    parts.push(t(e + '-date'));
    return parts.filter(Boolean).join(' · ');
  }

  function open(it) {
    if (zoom) return;
    var src = it.querySelector('img');
    var to = target(src);
    var from = it.getBoundingClientRect();
    var layer = document.createElement('div');
    layer.className = 'pl-zoom';
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-label', src.alt);
    var img = new Image();
    img.src = src.currentSrc || src.src;   // already decoded, shows at once
    img.alt = src.alt;
    img.style.cssText = 'left:' + to.left + 'px;top:' + to.top + 'px;width:' + to.width + 'px;height:' + to.height + 'px';
    var cap = document.createElement('p');
    cap.className = 'pl-zoom-cap';
    cap.textContent = caption(it);
    cap.style.top = (to.top + to.height + 14) + 'px';
    layer.appendChild(img); layer.appendChild(cap);
    document.body.appendChild(layer);
    // Then swap in the full-size file without a flash.
    var big = src.getAttribute('src');
    if (big && img.src.indexOf(big) < 0) { var pre = new Image(); pre.onload = function () { img.src = big; }; pre.src = big; }
    it.classList.add('is-open');
    zoom = { it: it, layer: layer, img: img };
    requestAnimationFrame(function () { layer.classList.add('is-in'); });
    if (!reduce) img.animate([fromRect(from, to), { transform: 'none', borderRadius: '18px' }], { duration: 440, easing: OPEN });
    layer.addEventListener('click', close);
    layer.addEventListener('wheel', function (e) { e.preventDefault(); }, { passive: false });
    layer.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });
  }

  function close() {
    if (!zoom || zoom.closing) return;
    var z = zoom; z.closing = true;
    var to = target(z.it.querySelector('img'));
    var back = z.it.getBoundingClientRect();
    z.layer.classList.remove('is-in');
    var done = function () { z.it.classList.remove('is-open'); z.layer.remove(); zoom = null; z.it.focus({ preventScroll: true }); };
    if (reduce) return done();
    var a = z.img.animate([{ transform: 'none', borderRadius: '18px' }, fromRect(back, to)], { duration: 360, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' });
    a.onfinish = done;
  }

  items.forEach(function (it) { it.addEventListener('click', function () { open(it); }); });
  document.addEventListener('keydown', function (e) { if (zoom && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); close(); } });
  window.addEventListener('resize', function () { if (zoom) { zoom.layer.remove(); zoom.it.classList.remove('is-open'); zoom = null; } });
})();
