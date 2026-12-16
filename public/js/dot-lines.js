/* Dotted lines: whole dots or none (Lucas, 16.12.2026).
 *
 * Every dotted line on the site (.dot-divider on the 2D pages, .header-divider
 * in the 3D overlays) is a radial-gradient dot in a 10px tile. A dot must be
 * drawn completely or not at all, never cut at the end of a line or by a frame.
 *
 * Why the earlier fixes failed: they stretched the tile to width / count
 * (e.g. 9.87px). Safari snaps background tile sizes to device pixels, so over
 * ~100 tiles the pattern drifts several px and the last dot lands half outside
 * the line. background-repeat: space has the same problem on gradients.
 *
 * What this does instead:
 *  - the tile stays exactly 10px (an integer, nothing to snap, no drift);
 *  - the painted area (content box) is an exact multiple of 10px, the spare
 *    < 10px goes into equal left/right padding, and background-origin/-clip are
 *    content-box, so no partial tile exists to be cut;
 *  - any part of the line hidden by an ancestor that clips (overflow other than
 *    visible, e.g. a frame) is moved into the padding too, so a dot that would
 *    be cut by the frame is not drawn at all;
 *  - a line too short for one dot draws nothing.
 * It re-runs whenever a line changes size (ResizeObserver) and on resize/load.
 * Result per line in data-dots / data-dot-pad-l / data-dot-pad-r (used by the
 * 3D welcome intro to type the line in one whole dot per step).
 */
(function () {
  var SEL = '.dot-divider, .header-divider';
  var TILE = 10;

  function clippedInsets(el) {
    var r = el.getBoundingClientRect();
    var l = r.left, rt = r.right;
    for (var a = el.parentElement; a; a = a.parentElement) {
      var s = getComputedStyle(a);
      if (s.overflowX === 'visible') continue;
      var ar = a.getBoundingClientRect();
      l = Math.max(l, ar.left + (parseFloat(s.borderLeftWidth) || 0));
      rt = Math.min(rt, ar.right - (parseFloat(s.borderRightWidth) || 0));
    }
    return [Math.max(0, l - r.left), Math.max(0, r.right - rt)];
  }

  function fix(el) {
    var cs = getComputedStyle(el);
    if (cs.display === 'none') return;
    var st = el.style;
    st.boxSizing = 'border-box';
    var w = el.getBoundingClientRect().width;
    // transforms (the 3D intro scales/moves the header) must not change the
    // maths: work in layout px
    var layoutW = parseFloat(cs.width) || 0;
    var scale = layoutW && w ? w / layoutW : 1;
    var cut = clippedInsets(el).map(function (v) { return v / scale; });
    var avail = layoutW - cut[0] - cut[1];
    var n = Math.floor(avail / TILE + 0.001);
    if (n < 1) {
      st.backgroundImage = 'none';
      el.dataset.dots = 0;
      return;
    }
    var spare = (avail - n * TILE) / 2;
    var padL = cut[0] + spare, padR = cut[1] + spare;
    st.backgroundImage = '';
    st.paddingTop = st.paddingBottom = '0';
    st.paddingLeft = padL.toFixed(3) + 'px';
    st.paddingRight = padR.toFixed(3) + 'px';
    st.backgroundOrigin = 'content-box';
    st.backgroundClip = 'content-box';
    st.backgroundSize = TILE + 'px 4px';
    st.backgroundRepeat = 'repeat-x';
    st.backgroundPosition = '0 0';
    el.dataset.dots = n;
    el.dataset.dotPadL = padL.toFixed(3);
    el.dataset.dotPadR = padR.toFixed(3);
  }

  var ro = 'ResizeObserver' in window ? new ResizeObserver(function (entries) {
    entries.forEach(function (e) { fix(e.target); });
  }) : null;
  var seen = typeof WeakSet === 'function' ? new WeakSet() : null;

  function refresh() {
    document.querySelectorAll(SEL).forEach(function (el) {
      fix(el);
      if (ro && seen && !seen.has(el)) { seen.add(el); ro.observe(el, { box: 'border-box' }); }
    });
  }

  window.dotLines = { refresh: refresh };
  refresh();
  document.addEventListener('DOMContentLoaded', refresh);
  window.addEventListener('load', refresh);
  window.addEventListener('resize', refresh);
  window.addEventListener('pageshow', refresh);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
})();
