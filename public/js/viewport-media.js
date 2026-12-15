(() => {
  const videos = document.querySelectorAll('video[data-viewport-video]');
  if (!videos.length) return;
  const visible = new Set();
  const stacked = matchMedia('(max-width: 860px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function update(video) {
    const mode = video.dataset.viewportVideo;
    const step = mode === 'step' ? video.closest('.scrolly-vid, .lamp-scrolly-vid') : null;
    const shouldPlay = !document.hidden && visible.has(video)
      && (mode !== 'motion' || !reduced.matches)
      && (!step || stacked.matches || step.classList.contains('is-active'));
    if (shouldPlay && video.paused) video.play().catch(() => {});
    else if (!shouldPlay && !video.paused) video.pause();
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (isIntersecting) visible.add(target);
        else visible.delete(target);
        update(target);
      }
    });
    videos.forEach(video => observer.observe(video));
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
