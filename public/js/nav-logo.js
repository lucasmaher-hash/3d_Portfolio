// Shared by the 2D and gallery nav frames. The host page determines the action.
(function () {
  const logoBtn = document.getElementById('logo-btn');
  const pathEl = document.getElementById('logo-morph-path');
  const IS_LANDING = /^\/2D(\.html)?$/.test(PARENT_PATH) || IS_COLOR_PREVIEW;
  const IS_SKETCHES = /^\/sketches(\.html)?$/.test(PARENT_PATH);

  // Every outline has 12 clockwise cubic segments starting near 12 o'clock.
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerpPt = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  const segLine = (a, b) => {
    const c1 = lerpPt(a, b, 1 / 3), c2 = lerpPt(a, b, 2 / 3);
    return [a[0], a[1], c1[0], c1[1], c2[0], c2[1], b[0], b[1]];
  };
  const segArc = (cx, cy, r, a0, a1) => {
    const k = (4 / 3) * Math.tan((a1 - a0) / 4);
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const x0 = cx + r * c0, y0 = cy + r * s0;
    const x1 = cx + r * c1, y1 = cy + r * s1;
    return [x0, y0, x0 - k * r * s0, y0 + k * r * c0, x1 + k * r * s1, y1 - k * r * c1, x1, y1];
  };
  const segCorner = (pIn, corner, pOut, pull) => {
    const c1 = lerpPt(pIn, corner, pull), c2 = lerpPt(pOut, corner, pull);
    return [pIn[0], pIn[1], c1[0], c1[1], c2[0], c2[1], pOut[0], pOut[1]];
  };

  function buildCircle() {
    const cx = 16, cy = 16, r = 10.8, segs = [];
    for (let i = 0; i < 12; i++) {
      const a0 = -Math.PI / 2 + (i * Math.PI) / 6;
      segs.push(segArc(cx, cy, r, a0, a0 + Math.PI / 6));
    }
    return segs;
  }

  const baseRadius = 1.9; // shared with the bottom corners of the house

  function buildTriangle(left) {
    // Preserve the apex. Fit a tangent arc between each slope and the base.
    const tip = [16, 5], bottom = 22.5;
    const angle = Math.atan2(bottom - tip[1], 10);
    const inset = baseRadius / Math.tan(angle / 2);
    const right = segArc(26 - inset, bottom - baseRadius, baseRadius, angle - Math.PI / 2, Math.PI / 2);
    const leftArc = segArc(6 + inset, bottom - baseRadius, baseRadius, Math.PI / 2, 1.5 * Math.PI - angle);
    const side = (a, b, count) => Array.from({ length: count }, (_, i) =>
      segLine(lerpPt(a, b, i / count), lerpPt(a, b, (i + 1) / count)));
    const up = [
      ...side(tip, right.slice(0, 2), 3), right,
      ...side(right.slice(-2), leftArc.slice(0, 2), 4), leftArc,
      ...side(leftArc.slice(-2), tip, 3)
    ];
    // Rotate around the centre and realign the start so the morph doesn't twist.
    if (!left) return up;
    return up.map((_, i) => {
      const segment = up[(i + 3) % up.length];
      return segment.map((v, j) => j % 2 ? 32 - segment[j - 1] : segment[j + 1]);
    });
  }

  function buildHouse() {
    const peak = [16, 5.4], xL = 6.6, xR = 25.4, yEave = 12.3, yBot = 26.0;
    const rLen = Math.hypot(xR - peak[0], yEave - peak[1]);
    const ux = (xR - peak[0]) / rLen, uy = (yEave - peak[1]) / rLen;
    const dS = 1.9, rB = baseRadius, yMid = 19.3;
    const eR = [xR, yEave], eL = [xL, yEave];
    const shRIn = [xR - dS * ux, yEave - dS * uy], shROut = [xR, yEave + dS];
    const shLOut = [xL, yEave + dS], shLIn = [xL + dS * ux, yEave - dS * uy];
    return [
      segLine(peak, shRIn),
      segCorner(shRIn, eR, shROut, 0.58),
      segLine(shROut, [xR, yMid]),
      segLine([xR, yMid], [xR, yBot - rB]),
      segCorner([xR, yBot - rB], [xR, yBot], [xR - rB, yBot], 0.5523),
      segLine([xR - rB, yBot], [16, yBot]),
      segLine([16, yBot], [xL + rB, yBot]),
      segCorner([xL + rB, yBot], [xL, yBot], [xL, yBot - rB], 0.5523),
      segLine([xL, yBot - rB], [xL, yMid]),
      segLine([xL, yMid], shLOut),
      segCorner(shLOut, eL, shLIn, 0.58),
      segLine(shLIn, peak)
    ];
  }

  const shapes = {
    circle: buildCircle(),
    up: buildTriangle(false),
    left: buildTriangle(true),
    house: buildHouse()
  };
  const labels = {
    circle: 'Lucas Maher home',
    up: 'Back to top',
    left: 'Back',
    house: IS_2D_VIEW ? 'Home' : 'Reset view'
  };
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let current, name, frame;

  function draw(segments) {
    current = segments;
    const start = segments[0].slice(0, 2);
    const curves = segments.flatMap(segment => segment.slice(2));
    pathEl.setAttribute('d', 'M' + start.join(' ') + 'C' + curves.map(n => n.toFixed(3)).join(' ') + 'Z');
  }

  function update() {
    const next = IS_SKETCHES ? 'left' : IS_LANDING ? (window.top.scrollY > 120 ? 'up' : 'circle') : 'house';
    if (name === next) return;
    name = next;
    logoBtn.setAttribute('aria-label', labels[name]);
    try { sessionStorage.setItem('_navLogoShape', name); } catch {}
    cancelAnimationFrame(frame);
    const from = current;
    const to = shapes[name];
    if (!from || from === to || reduceMotion.matches) {
      draw(to);
      return;
    }

    // Reverse from the visible outline if the scroll direction changes mid-morph.
    const start = performance.now();
    function step(now) {
      const t = Math.max(0, (now - start) / 840);
      if (t >= 1) return draw(to);
      const ease = 1 - Math.pow(1 - t, 3.6);
      draw(from.map((segment, i) => segment.map((n, j) => lerp(n, to[i][j], ease))));
      frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
  }

  function enter() {
    let previous;
    try { previous = sessionStorage.getItem('_navLogoShape'); } catch {}
    if (Object.hasOwn(shapes, previous)) draw(shapes[previous]);
    name = null;
    update();
  }

  enter();
  window.top.addEventListener('pageshow', event => {
    if (event.persisted) enter();
    else update();
  });
  if (IS_LANDING) window.top.addEventListener('scroll', update, { passive: true });

  logoBtn.addEventListener('click', e => {
    e.preventDefault();
    if (IS_2D_VIEW) {
      if (IS_LANDING) {
        window.top.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (IS_SKETCHES) {
        let back = null;
        try { back = window.top.document.querySelector('.back'); } catch (err) {}
        const href = (back && back.getAttribute('href')) || '/about2d.html';
        let fromHome = false;
        try {
          const ref = new URL(window.top.document.referrer);
          fromHome = ref.origin === window.top.location.origin && /^\/2D(\.html)?$/.test(ref.pathname);
        } catch (err) {}
        if (fromHome && window.top.history.length > 1) {
          window.top.history.back();
        } else {
          window.top.location.href = href;
        }
      } else {
        window.top.location.href = '/2D.html';
      }
    } else if (window.top.resetScene) {
      window.top.resetScene();
    }
  });
})();
