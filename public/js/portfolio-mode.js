// Two versions of the portfolio on one site (Lucas, 16.12.2026).
// Public: the projects marked public below, the version for applications.
// Full: every project. Opened by a triple click on empty space in the homepage
// footer, or by the link /2D.html?alle. It lasts for this tab (sessionStorage), so
// Home and prev/next stay in it; a new tab starts public. There is no visible switch.
// A second triple click goes back to public.
//
// This list is the one place that decides which projects are public. The homepage
// marks each row with data-project="<id>"; project pages renumber their prev/next
// from this order. Load it synchronously in <head>, so hidden rows never paint.
(function () {
  var PROJECTS = [
    { id: 'cabin-ready', title: 'Cabin Ready', url: '/cabin-ready.html', public: true },
    { id: 'unify', title: 'Unify', url: '/unify.html', public: true },
    { id: 'tomorrow', title: 'to.morrow', url: '/to-morrow.html', public: true },
    { id: 'virtual-cooking', title: 'Virtual Cooking', url: '/virtual-cooking.html', public: true },
    { id: 'cybercoffee', title: 'Cybercoffee', url: '/cybercoffee.html', public: false },
    { id: 'mac-lamp', title: 'Mac-Lamp', url: '/mac-lamp.html', public: true },
    { id: 'double-packaging', title: 'Double Packaging', url: '/double-packaging.html', public: true },
  ];
  var KEY = 'portfolioAll';
  var REVEAL_KEY = 'portfolioAllReveal';

  var all = false;
  try {
    if (/[?&]alle(=|&|$)/.test(location.search)) sessionStorage.setItem(KEY, '1');
    all = sessionStorage.getItem(KEY) === '1';
  } catch (e) {}

  var shown = PROJECTS.filter(function (p) { return all || p.public; });
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };

  if (all) document.documentElement.classList.add('all-projects');
  var hiddenSelector = PROJECTS.filter(function (p) { return !all && !p.public; })
    .map(function (p) { return '[data-project="' + p.id + '"]'; }).join(',');
  if (hiddenSelector) {
    var style = document.createElement('style');
    style.textContent = hiddenSelector + '{display:none!important}';
    document.head.appendChild(style);
  }

  function setMode(on) {
    try {
      if (on) { sessionStorage.setItem(KEY, '1'); sessionStorage.setItem(REVEAL_KEY, '1'); }
      else sessionStorage.removeItem(KEY);
    } catch (e) { return; }
    // ?alle in the address would switch it straight back on after the reload.
    if (!on && /[?&]alle(=|&|$)/.test(location.search)) location.replace(location.pathname);
    else location.reload();
  }

  // Homepage: number the rows in the current version and keep the sides
  // alternating. Call it right after the last row, before the page's applyLang().
  function layoutHomepage() {
    if (!all) return;
    var rows = document.querySelectorAll('.project-section[data-project]');
    var publicPos = 0;
    shown.forEach(function (p, i) {
      var row = null;
      for (var r = 0; r < rows.length; r++) if (rows[r].dataset.project === p.id) row = rows[r];
      if (!row) return;
      var label = row.querySelector('.project-label');
      if (label) {
        label.setAttribute('data-i18n', 'label-project-' + pad(i + 1));
        label.textContent = 'Project ' + pad(i + 1);
      }
      // Each row's side is authored for the public order; flip the rows whose
      // position changed parity because a hidden project now sits above them.
      if (p.public) { if (publicPos % 2 !== i % 2) row.setAttribute('data-flip', ''); publicPos++; }
    });
  }

  // Project pages: point prev/next at the neighbours in the full order.
  function layoutProjectNav() {
    if (!all) return;
    var here = -1;
    // GitHub Pages also serves /unify for /unify.html.
    var path = location.pathname.replace(/\.html$/, '') + '.html';
    shown.forEach(function (p, i) { if (p.url === path) here = i; });
    if (here < 0) return;
    var items = document.querySelectorAll('.project-nav > .project-nav-item');
    [shown[here - 1], shown[here + 1]].forEach(function (p, side) {
      var item = items[side];
      if (!p || !item || item.tagName !== 'A') return;
      item.setAttribute('href', p.url);
      var number = item.querySelector('.project-nav-number');
      if (number) number.textContent = pad(shown.indexOf(p) + 1);
      var title = item.querySelector('.project-nav-title');
      if (title && title.textContent.trim() !== p.title) {
        title.removeAttribute('data-i18n');
        title.textContent = p.title;
      }
    });
  }

  function bindFooter() {
    var footer = document.querySelector('.footer-section');
    if (!footer) return;
    var count = 0, last = 0;
    footer.addEventListener('click', function (e) {
      if (e.target.closest('a, button')) return;
      var now = Date.now();
      count = now - last < 500 ? count + 1 : 1;
      last = now;
      if (count === 3) { count = 0; setMode(!all); }
    });
    // After switching on, show where the change is: the first project only the
    // full version has.
    var reveal = false;
    try { reveal = sessionStorage.getItem(REVEAL_KEY) === '1'; sessionStorage.removeItem(REVEAL_KEY); } catch (e) {}
    if (!reveal || !all) return;
    var first = PROJECTS.filter(function (p) { return !p.public; })[0];
    var row = first && document.querySelector('.project-section[data-project="' + first.id + '"]');
    if (!row) return;
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    requestAnimationFrame(function () { row.scrollIntoView({ block: 'center' }); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    layoutProjectNav();
    bindFooter();
  });

  window.PORTFOLIO = {
    all: all,
    projects: shown,
    // Every project page, hidden ones too: the nav iframe reads it to know it sits on a 2D page.
    pages: PROJECTS.map(function (p) { return p.url; }),
    layoutHomepage: layoutHomepage,
  };
})();
