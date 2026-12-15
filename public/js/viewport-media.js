// Plays <video data-viewport-video> only while it is on screen.
//   data-viewport-video=""        plain loop
//   data-viewport-video="motion"  also paused under prefers-reduced-motion
//   data-viewport-video="step"    plays only while its .scrolly-vid/.lamp-scrolly-vid
//                                 step is active (always when stacked, <=860px)
// preload="none" clips start loading one screen before they come into view, and
// play() waits for the first frame: Safari hides the poster on play() and shows
// black until data arrives (same rule as the Cabin Ready recordings, 15.12.2026).
(() => {
  const videos = document.querySelectorAll('video[data-viewport-video]');
  if (!videos.length) return;
  const visible = new Set();
  const stacked = matchMedia('(max-width: 860px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function warm(video) {
    if (video.readyState >= 2 || video.dataset.warm) return;
    video.dataset.warm = '1';
    if (video.preload !== 'none') return; // already loading on its own
    video.preload = 'auto';
    video.load();
  }

  function update(video) {
    const mode = video.dataset.viewportVideo;
    const step = mode === 'step' ? video.closest('.scrolly-vid, .lamp-scrolly-vid') : null;
    const shouldPlay = !document.hidden && visible.has(video)
      && (mode !== 'motion' || !reduced.matches)
      && (!step || stacked.matches || step.classList.contains('is-active'));
    if (shouldPlay && video.paused) {
      if (video.readyState >= 2) { video.play().catch(() => {}); return; }
      warm(video);
      if (!video.dataset.waiting) {
        video.dataset.waiting = '1';
        video.addEventListener('loadeddata', () => { delete video.dataset.waiting; update(video); }, { once: true });
      }
    } else if (!shouldPlay && !video.paused) video.pause();
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (isIntersecting) visible.add(target);
        else visible.delete(target);
        update(target);
      }
    });
    const warmer = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) if (isIntersecting) warm(target);
    }, { rootMargin: '100% 0px' });
    videos.forEach(video => { observer.observe(video); warmer.observe(video); });
  } else {
    videos.forEach(video => visible.add(video));
  }
  videos.forEach(video => {
    if (video.dataset.viewportVideo !== 'step') return;
    const step = video.closest('.scrolly-vid, .lamp-scrolly-vid');
    new MutationObserver(() => update(video)).observe(step, {attributes:true,attributeFilter:['class']});
  });
  const updateAll = () => videos.forEach(update);
  [stacked, reduced].forEach(query => query.addEventListener('change', updateAll));
  document.addEventListener('visibilitychange', updateAll);
})();
