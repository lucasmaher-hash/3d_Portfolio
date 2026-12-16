// Full portfolio version -> chip icon in the nav (Lucas, 16.12.2026).
// While the full version is on (sessionStorage.portfolioAll, see /js/portfolio-mode.js)
// the nav's logo icon shows a chip instead of its usual mark (circle, arrow, house or
// the old LM logo, whatever the page shows). Only the picture changes: the button keeps
// its action and its aria-label. The chip is layered over the existing mark and the two
// crossfade, so the morphing outline in /js/nav-logo.js keeps running underneath.
// Loaded by every nav frame (top_row_permanent_V3, gallery-*-nav) and by the 3D
// controls overlays, whose RESET card shows the nav's icon (.lm-button).
// The homepage switches modes in place; portfolio-mode.js then fires 'portfolio-mode'
// on the top window, which is what moves the icon without a reload.
(function () {
  var KEY = 'portfolioAll';
  var CHIP = '<svg class="full-chip" viewBox="0 0 32 32" aria-hidden="true" focusable="false">' +
    '<rect x="9.5" y="9.5" width="13" height="13" rx="2.6" fill="none" stroke="currentColor" stroke-width="2.35"/>' +
    '<rect x="13.4" y="13.4" width="5.2" height="5.2" rx=".9" fill="currentColor"/>' +
    '<path d="M13.8 5.8v3.7M18.2 5.8v3.7M13.8 22.5v3.7M18.2 22.5v3.7M5.8 13.8h3.7M5.8 18.2h3.7M22.5 13.8h3.7M22.5 18.2h3.7" fill="none" stroke="currentColor" stroke-width="2.35" stroke-linecap="round"/>' +
    '</svg>';
  var css =
    '#logo-btn,.lm-button{position:relative}' +
    '.full-chip{position:absolute;left:50%;top:50%;display:block;pointer-events:none;overflow:visible;opacity:0;' +
      'transform:translate(-50%,-50%) scale(.6);transition:opacity 260ms ease,transform 420ms cubic-bezier(.2,.7,.2,1),color 260ms ease}' +
    '#logo-btn>.full-chip{width:28px;height:28px;color:var(--logo-color,#809BBC)}' +
    '#logo-btn:hover>.full-chip{color:var(--logo-hover,#475F7E);transition-duration:260ms,420ms,150ms}' +
    '#logo-btn:hover>.logo-mark{transition-duration:260ms,420ms,150ms,150ms}' +
    '.lm-button>.full-chip{width:63.6%;height:auto;aspect-ratio:1;color:var(--accent-orange,#809BBC)}' +
    '#logo-btn>.logo-mark,.lm-button>.lm-mark{transition:opacity 260ms ease,transform 420ms cubic-bezier(.2,.7,.2,1),color 260ms ease,background-color 260ms ease}' +
    '.full-icon-on>.logo-mark,.full-icon-on>.lm-mark{opacity:0;transform:scale(.6)}' +
    '.full-icon-on>.full-chip{opacity:1;transform:translate(-50%,-50%) scale(1)}' +
    '.full-icon-instant>*{transition:none!important}' +
    '@media (prefers-reduced-motion:reduce){.full-chip,#logo-btn>.logo-mark,.lm-button>.lm-mark{transition:opacity 150ms linear!important;transform:translate(-50%,-50%)}' +
      '#logo-btn>.logo-mark,.lm-button>.lm-mark,.full-icon-on>.logo-mark,.full-icon-on>.lm-mark{transform:none}}';

  function isAll() {
    try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }

  var hosts = [];
  function sync(instant) {
    var on = isAll();
    hosts.forEach(function (el) {
      if (instant) el.classList.add('full-icon-instant');
      el.classList.toggle('full-icon-on', on);
      if (instant) { void el.offsetWidth; el.classList.remove('full-icon-instant'); }
    });
  }

  function init() {
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    var found = document.querySelectorAll('#logo-btn, .lm-button');
    for (var i = 0; i < found.length; i++) {
      var el = found[i];
      if (!el.querySelector(':scope > .logo-mark, :scope > .lm-mark') || el.querySelector(':scope > .full-chip')) continue;
      el.insertAdjacentHTML('beforeend', CHIP);
      hosts.push(el);
    }
    sync(true);   // no fade on page load: the page simply opens with the right icon
    var top = window;
    try { if (window.top.document) top = window.top; } catch (e) {}
    top.addEventListener('portfolio-mode', function () { sync(false); });
    top.addEventListener('pageshow', function () { sync(true); });
    window.addEventListener('storage', function (e) { if (!e.key || e.key === KEY) sync(false); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
