// Photolog page (Lucas, 17.12.2026). Two parts:
//
// 1. Hero collage. Every image on the page is one 96px square in /images/photolog/sprite.webp
//    (8 per row, same order as the slides' data-sprite). The hero is filled with small rounded
//    cubes drawn from it, repeated as often as needed, never the same picture next to itself
//    on the left or above. The hero's height snaps to whole rows, so no cube is cut by an edge.
//    Drawn into one canvas in device pixels; redrawn when the width changes.
//    New images: re-run scripts/photolog/export.py, which rebuilds the sprite.
//
// 2. Galleries (.pl-gallery). A scroll-snap track, so trackpads and fingers move the pictures
//    natively; chevrons, thumbnails and the counter only steer and follow that scroll.
(function () {
  var SPRITE = '/images/photolog/sprite.webp';
  var SPRITE_COLS = 8, SPRITE_CELL = 96;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── Hero collage ──────────────────────────────────────────────
  var hero = document.querySelector('.pl-hero');
  var canvas = hero && hero.querySelector('.pl-collage');
  // The hero draws from its own sprite: every gallery picture plus the ones taken out of the
  // galleries (Lucas, 17.12.2026). Its cell count is the canvas's data-count.
  var HERO_SPRITE = '/images/photolog/collage.webp';
  var count = (canvas && +canvas.dataset.count) || document.querySelectorAll('.pl-slide[data-sprite]').length || 1;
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

  // ── Galleries ─────────────────────────────────────────────────
  function t(key, fallback) {
    var T = window.PHOTOLOG_T;
    return (T && T[key]) || fallback;
  }

  document.querySelectorAll('.pl-gallery').forEach(function (gal) {
    var track = gal.querySelector('.pl-track');
    var slides = Array.prototype.slice.call(gal.querySelectorAll('.pl-slide'));
    var prev = gal.querySelector('.gallery-nav-btn.prev');
    var next = gal.querySelector('.gallery-nav-btn.next');
    var cap = gal.querySelector('.pl-cap');
    var num = gal.querySelector('.pl-count');
    var strip = gal.querySelector('.pl-thumbs');
    var n = slides.length, at = -1;
    if (n < 2) { gal.classList.add('is-single'); return; }

    var thumbs = slides.map(function (s, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pl-thumb';
      b.tabIndex = -1;
      var k = +s.dataset.sprite || 0;
      b.style.backgroundImage = 'url(' + SPRITE + ')';
      b.dataset.k = k;
      b.addEventListener('click', function () { go(i); });
      strip.appendChild(b);
      return b;
    });

    function sizeThumbs() {
      thumbs.forEach(function (b) {
        var size = b.clientWidth || 52, k = +b.dataset.k;
        b.style.backgroundSize = (SPRITE_COLS * size) + 'px auto';
        b.style.backgroundPosition = (-(k % SPRITE_COLS) * size) + 'px ' + (-Math.floor(k / SPRITE_COLS) * size) + 'px';
      });
    }

    function go(i) {
      // Past either end it wraps round, and jumps there instead of gliding back through the whole series.
      var wrap = i < 0 || i >= n;
      i = (i + n) % n;
      track.scrollTo({ left: i * track.clientWidth, behavior: reduce || wrap ? 'auto' : 'smooth' });
    }

    function label() {
      if (at < 0) return;
      cap.textContent = t('cap-' + slides[at].dataset.cap, '');
      num.textContent = (at + 1) + ' / ' + n;
      if (prev) prev.setAttribute('aria-label', t('img-prev', 'Previous image'));
      if (next) next.setAttribute('aria-label', t('img-next', 'Next image'));
    }

    function update() {
      var w = track.clientWidth;
      if (!w) return;
      var i = Math.max(0, Math.min(n - 1, Math.round(track.scrollLeft / w)));
      if (i === at) return;
      at = i;
      thumbs.forEach(function (b, j) { b.classList.toggle('active', j === i); });
      // Keep the active thumbnail in view without moving the page.
      var b = thumbs[i];
      if (strip.scrollWidth > strip.clientWidth) {
        var left = b.offsetLeft - strip.offsetLeft, right = left + b.offsetWidth;
        if (left < strip.scrollLeft + 8) strip.scrollTo({ left: left - 8, behavior: reduce ? 'auto' : 'smooth' });
        else if (right > strip.scrollLeft + strip.clientWidth - 8) strip.scrollTo({ left: right - strip.clientWidth + 8, behavior: reduce ? 'auto' : 'smooth' });
      }
      // Load the neighbours before they are swiped in.
      [i - 1, i + 1, i + 2].forEach(function (j) {
        var img = slides[(j + n) % n].querySelector('img');
        if (img && img.loading === 'lazy') img.loading = 'eager';
      });
      label();
    }

    var raf = 0;
    track.addEventListener('scroll', function () {
      if (raf) return;
      raf = requestAnimationFrame(function () { raf = 0; update(); });
    }, { passive: true });
    prev.addEventListener('click', function () { go(at - 1); });
    next.addEventListener('click', function () { go(at + 1); });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); }
    });
    document.addEventListener('photolog-lang', label);

    // A resize keeps the current picture in place (the snap position scales with the width).
    var lastTrackW = 0;
    if (window.ResizeObserver) {
      new ResizeObserver(function () {
        sizeThumbs();
        var w = track.clientWidth;
        if (w && lastTrackW && w !== lastTrackW && at >= 0) track.scrollLeft = at * w;
        lastTrackW = w;
      }).observe(track);
    } else sizeThumbs();

    update();
  });
})();
