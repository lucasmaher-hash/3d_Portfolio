// Two versions of the portfolio on one site (Lucas, 16.12.2026).
// Public: the projects marked public below, the version for applications.
// Full: every project. Opened by a triple click on empty space in the homepage
// footer, or by the link /2D.html?alle. It lasts for this tab (sessionStorage), so
// Home and prev/next stay in it; a new tab starts public. There is no visible switch.
// A second triple click goes back to public. The switch happens in place, without a
// reload, and the footer stays where it is on screen (Lucas: no jump either way).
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
    { id: 'mac-lamp', title: 'Mac-Lamp', url: '/mac-lamp.html', public: true },
    { id: 'double-packaging', title: 'Double Packaging', url: '/double-packaging.html', public: true },
    { id: 'cybercoffee', title: 'Cybercoffee', url: '/cybercoffee.html', public: false },
    { id: 'tausend-taschen', title: 'Tausend Taschen', url: '/tausend-taschen.html', public: false },
    { id: 'newton-dynamics', title: 'Newton Dynamics', url: '/newton-dynamics.html', public: false },
    // off: in neither version (Lucas, 20.12.2026). Page, row and code stay; delete the flag to bring it back.
    { id: 'photolog', title: 'Photolog', url: '/photolog.html', public: false, off: true },
  ];
  var KEY = 'portfolioAll';
  var ALLE = /[?&]alle(=|&|$)/;

  var all = false;
  try {
    if (ALLE.test(location.search)) sessionStorage.setItem(KEY, '1');
    all = sessionStorage.getItem(KEY) === '1';
  } catch (e) {}

  var shown = [];
  var hideStyle = document.createElement('style');
  document.head.appendChild(hideStyle);
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };

  var api = window.PORTFOLIO = {
    // Every project page, hidden ones too: the nav iframe reads it to know it sits on a 2D page.
    pages: PROJECTS.map(function (p) { return p.url; }),
    layoutHomepage: layoutHomepage,
  };

  function applyMode() {
    shown = PROJECTS.filter(function (p) { return !p.off && (all || p.public); });
    api.all = all;
    api.projects = shown;
    document.documentElement.classList.toggle('all-projects', all);
    hideStyle.textContent = PROJECTS.filter(function (p) { return shown.indexOf(p) < 0; })
      .map(function (p) { return '[data-project="' + p.id + '"]{display:none!important}'; }).join('');
  }
  applyMode();

  // Homepage: number the rows in the current version and keep the sides
  // alternating. Rows are authored for the public order, so the public version
  // changes nothing. Call it right after the last row, before the page's applyLang().
  function layoutHomepage() {
    var lang = 'en';
    try { lang = localStorage.getItem('lang') || 'de'; } catch (e) {}
    var word = lang === 'de' ? 'Projekt ' : 'Project ';
    var rows = document.querySelectorAll('.project-section[data-project]');
    var publicPos = 0;
    shown.forEach(function (p, i) {
      var row = null;
      for (var r = 0; r < rows.length; r++) if (rows[r].dataset.project === p.id) row = rows[r];
      if (!row) return;
      var label = row.querySelector('.project-label');
      if (label && label.getAttribute('data-i18n') !== 'label-project-' + pad(i + 1)) {
        label.setAttribute('data-i18n', 'label-project-' + pad(i + 1));
        label.textContent = word + pad(i + 1);
      }
      // Flip the rows whose position changed parity because a hidden project now sits above them.
      if (p.public) { row.toggleAttribute('data-flip', publicPos % 2 !== i % 2); publicPos++; }
    });
  }

  // Homepage footer: switch in place and keep the footer still on screen.
  function setMode(on, footer) {
    try { if (on) sessionStorage.setItem(KEY, '1'); else sessionStorage.removeItem(KEY); } catch (e) { return; }
    // ?alle in the address would switch it straight back on after a reload.
    if (!on && ALLE.test(location.search)) {
      var q = location.search.slice(1).split('&').filter(function (s) { return !/^alle(=|$)/.test(s); }).join('&');
      history.replaceState(history.state, '', location.pathname + (q ? '?' + q : '') + location.hash);
    }
    var root = document.documentElement;
    var before = footer.getBoundingClientRect().top;
    root.style.overflowAnchor = 'none';   // the browser's own anchoring would move it a second time
    all = on;
    applyMode();
    layoutHomepage();
    window.scrollTo(0, window.scrollY + footer.getBoundingClientRect().top - before);
    requestAnimationFrame(function () { root.style.overflowAnchor = ''; });
    // The nav icon (/js/full-mode-icon.js, inside the nav frame) listens for this.
    window.dispatchEvent(new Event('portfolio-mode'));
    // The page got taller or shorter: scroll dots and the nav light re-measure on resize.
    window.dispatchEvent(new Event('resize'));
  }

  // Project pages: point prev/next at the neighbours in the full order. Public pages
  // are authored for the public order and need nothing in the public version.
  function layoutProjectNav() {
    // GitHub Pages also serves /unify for /unify.html.
    var path = location.pathname.replace(/\.html$/, '') + '.html';
    var at = -1;
    PROJECTS.forEach(function (p, i) { if (p.url === path) at = i; });
    if (at < 0) return;
    var isShown = function (p) { return shown.indexOf(p) >= 0; };
    if (isShown(PROJECTS[at]) && !all) return;
    // A page outside this version (Cybercoffee opened by its own link in the public
    // version) links the nearest shown projects, numbered as on the homepage.
    var neighbours = [PROJECTS.slice(0, at).filter(isShown).pop(), PROJECTS.slice(at + 1).filter(isShown)[0]];
    var items = document.querySelectorAll('.project-nav > .project-nav-item');
    neighbours.forEach(function (p, side) {
      var item = items[side];
      if (!p || !item) return;
      // An empty slot (the last public project has no 'next') becomes a link to the
      // hidden neighbour, e.g. Double Packaging -> Cybercoffee in the full version.
      if (item.tagName !== 'A') {
        if (item.children.length) return;
        var de = (function () { try { return localStorage.getItem('lang') !== 'en'; } catch (e) { return true; } })();
        var label = '<span class="project-nav-label" data-i18n="' + (side ? 'nav-next">' + (de ? 'WEITER &gt;&gt;' : 'NEXT &gt;&gt;') : 'nav-prev">' + (de ? '&lt;&lt; ZURÜCK' : '&lt;&lt; PREVIOUS')) + '</span>';
        var num = '<span class="project-nav-number"></span>';
        var link = document.createElement('a');
        link.className = 'project-nav-item';
        if (side) link.style.textAlign = 'right';
        link.innerHTML = '<div class="project-nav-item-inner"><div class="project-nav-top">' + (side ? label + num : num + label) +
          '</div><span class="project-nav-title"></span></div>';
        item.replaceWith(link);
        item = link;
      }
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
      if (count === 3) { count = 0; setMode(!all, footer); }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    layoutProjectNav();
    bindFooter();
  });
})();
