(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const animations = new WeakMap();

  function respond(target, peak = 1.03) {
    if (reducedMotion.matches || typeof target.animate !== 'function') return;
    // A rapid second click starts at the displayed scale, even mid-animation.
    const current = Number.parseFloat(getComputedStyle(target).scale) || 1;
    animations.get(target)?.cancel();
    const ease = 'cubic-bezier(.36, 0, .24, 1)';
    animations.set(target, target.animate([
      { scale: String(current), easing: ease },
      { scale: String(peak), offset: 0.36, easing: ease },
      { scale: '0.998', offset: 0.82, easing: ease },
      { scale: '1' },
    ], { duration: 360 }));
  }

  document.querySelectorAll('video:not([data-seq], [data-rot], [data-nopress])').forEach(video => {
    if (video.closest('a, .hero, .unify-film, .morrow-devices, .home-previews')) return;
    video.style.cursor = 'pointer';
    video.addEventListener('click', () => {
      // Scale the bezel and its recording together. The screen hole clips the video.
      const target = video.closest('.phone-shot, .phone-device, .cr-paired-device, .ip-shot') || video.parentElement;
      respond(target);
      if (video.hasAttribute('data-clip-managed')) return;
      video.currentTime = 0;
      video.play().catch(() => {});
    });
  });

  // Synchronized sequences restart through their own controller.
  document.querySelectorAll('[data-video-replay-feedback]').forEach(target => {
    target.addEventListener('click', () => respond(target, 1.012));
  });
})();
