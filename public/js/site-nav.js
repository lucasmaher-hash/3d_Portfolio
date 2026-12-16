/* Site navigation for the 2D pages that carry the nav iframe (#top-bar) and the
   mobile menu (#mobile-menu): the slide-in between pages, the mobile menu with
   its language toggle, and hiding the nav while scrolling down.
   Each page used to carry its own copy of this code (eight identical copies
   until 16.12.2026). Include it as a plain <script src> at the end of <body>,
   where the copies stood: the slide-in wraps the page content parsed so far. */

// ── Page transitions ──────────────────────────────────────────
(function () {
  var KF = '@keyframes _sR{from{transform:translateX(100%)}to{transform:translateX(0)}}@keyframes _sL{from{transform:translateX(-100%)}to{transform:translateX(0)}}';
  var s = document.createElement('style'); s.textContent = KF; document.head.appendChild(s);
  var DUR = 380, EASE = 'cubic-bezier(0.4,0,0.2,1)';

  function _getWrap() {
    var w = document.getElementById('_sw');
    if (!w) {
      w = document.createElement('div'); w.id = '_sw';
      Array.from(document.body.children).forEach(function (c) {
        if (c.id !== 'top-bar' && c.id !== '_sw') w.appendChild(c);
      });
      document.body.appendChild(w);
    }
    return w;
  }

  var _rm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dir = sessionStorage.getItem('_sv');
  if (dir) sessionStorage.removeItem('_sv');
  if (dir && !_rm) {
    var wrap = _getWrap();
    wrap.style.transform = dir === 'right' ? 'translateX(100%)' : 'translateX(-100%)';
    var done = false;
    function reveal() {
      if (done) return; done = true;
      requestAnimationFrame(function () {
        wrap.style.transform = '';
        wrap.style.animation = (dir === 'right' ? '_sR' : '_sL') + ' ' + DUR + 'ms ' + EASE + ' both';
        setTimeout(function () { wrap.style.animation = ''; }, DUR + 60);
      });
    }
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(reveal); } else { requestAnimationFrame(function () { requestAnimationFrame(reveal); }); }
    setTimeout(reveal, 300);
  }

  window._nav = function (url, into) {
    sessionStorage.setItem('_sv', into);
    var dim = document.createElement('div');
    dim.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0);z-index:9999;transition:background 220ms ease;pointer-events:none;';
    document.body.appendChild(dim);
    requestAnimationFrame(function () { dim.style.background = 'rgba(0,0,0,0.28)'; });
    setTimeout(function () { location.href = url; }, 220);
  };

  window.addEventListener('message', function (e) {
    if (e.data && e.data.type === 'page-slide') window._nav(e.data.url, e.data.enterFrom);
  });
})();

// ── Mobile menu ───────────────────────────────────────────────
// Toggled via postMessage from the nav iframe. An opaque neumorphic panel in the
// site's own surface colour and shadow tokens.
(function () {
  const menu = document.getElementById('mobile-menu');
  if (!menu) return;
  function openMenu()  { menu.classList.add('open'); }
  function closeMenu() { menu.classList.remove('open'); }
  window.addEventListener('message', e => {
    if (e.data.type === 'mobile-menu-toggle')
      menu.classList.contains('open') ? closeMenu() : openMenu();
  });
  menu.addEventListener('click', e => { if (e.target === menu) closeMenu(); });
  menu.querySelectorAll('[data-page]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault(); closeMenu();
      if (btn.dataset.page === 'about') window.location.href = '/about2d.html';
    });
  });

  // Language toggle. It does NOT translate this page directly — it writes
  // the preference and hands the change to the nav iframe, which is already
  // the site's single owner of language and broadcasts 'lang-change' back to
  // the page's own handler. One path, so nothing desyncs.
  const langBtns = menu.querySelectorAll('[data-lang]');
  function markLang(l) {
    langBtns.forEach(b => b.classList.toggle('is-active', b.dataset.lang === l));
  }
  // Seed the highlight synchronously; the nav also broadcasts the stored
  // language ~100ms after it loads, which corrects a stale value (e.g. an
  // old 'fr' preference, which the nav rewrites to 'en').
  try { markLang(localStorage.getItem('lang') || 'de'); } catch (e) { markLang('de'); }
  langBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const l = btn.dataset.lang;
      try { localStorage.setItem('lang', l); } catch (e) {}
      markLang(l);
      const bar = document.getElementById('top-bar');
      if (bar && bar.contentWindow) bar.contentWindow.postMessage({ type: 'lang-change', lang: l }, '*');
    });
  });
  window.addEventListener('message', e => {
    if (!e.data || e.data.type !== 'lang-change') return;
    markLang(e.data.lang);
    // <html lang> follows the reader's language (lang-early sets it on load), so
    // hyphenation and screen readers match the text after a manual switch too.
    document.documentElement.lang = e.data.lang === 'de' ? 'de' : 'en';
  });
})();

// ── Nav hides while scrolling down, returns on scroll-up ─────
(function () {
  const topBar = document.getElementById('top-bar');
  if (!topBar) return;
  const hideThreshold = 250;
  const showThreshold = 126;  // was 180: the nav comes back 30% sooner on scroll-up (Lucas, 2026-10-19)
  let lastScrollY = 0;
  let lastToggleY = 0;
  window.addEventListener('scroll', () => {
    const currentScrollY = window.scrollY;
    if (currentScrollY === 0) {
      topBar.classList.remove('hide');
      lastToggleY = 0;
    } else if (currentScrollY > lastScrollY && Math.abs(currentScrollY - lastToggleY) > hideThreshold) {
      topBar.classList.add('hide');
      lastToggleY = currentScrollY;
    } else if (currentScrollY < lastScrollY && Math.abs(currentScrollY - lastToggleY) > showThreshold) {
      topBar.classList.remove('hide');
      lastToggleY = currentScrollY;
    }
    lastScrollY = currentScrollY;
  });
})();
