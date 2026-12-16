(() => {
  const narrow = matchMedia('(max-width: 640px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let active = null;
  let frame = 0;
  let lang = 'de';
  try { lang = localStorage.getItem('lang') === 'en' ? 'en' : 'de'; } catch {}
  const previews = [...document.querySelectorAll('video[data-preview-src]')].map(video => {
    const host = video.closest('.project-tile');
    const preview = {video, host, blocked: false, attempted: null, position: 0, fallback: false};
    function restorePosition() {
      if (!preview.resumePending || active !== preview) return;
      preview.resumePending = false;
      if (preview.position > video.currentTime + 0.1 && preview.position < video.duration) {
        video.currentTime = preview.position;
      }
    }
    video.addEventListener('loadedmetadata', restorePosition);
    video.addEventListener('playing', restorePosition);
    video.addEventListener('error', () => {
      if (preview.video.dataset.previewEn && lang === 'en' && !preview.fallback) {
        preview.fallback = true;
        preview.attempted = null;
        if (active === preview) play(preview);
      }
    });
    return preview;
  });

  function poster({video}) {
    const image = (narrow.matches && video.dataset.posterMobile) || video.dataset.previewPoster;
    if (image && video.getAttribute('poster') !== image) video.poster = image;
  }

  function play(preview) {
    const {video} = preview;
    const source = (lang === 'en' && !preview.fallback && video.dataset.previewEn)
      || (narrow.matches && video.dataset.previewMobile)
      || video.dataset.previewSrc;
    if (video.getAttribute('src') !== source) {
      if (video.currentTime > 0) preview.position = video.currentTime;
      video.src = source;
      preview.resumePending = true;
      preview.attempted = null;
    }
    if (!video.paused || preview.attempted) return;
    video.muted = true;
    const attempt = video.play();
    preview.attempted = attempt;
    attempt.catch(error => {
      if (preview.attempted === attempt && error.name === 'NotAllowedError') preview.blocked = true;
    }).finally(() => {
      if (preview.attempted === attempt) preview.attempted = null;
    });
  }

  function rememberAndPause(preview) {
    if (preview.video.currentTime > 0) preview.position = preview.video.currentTime;
    preview.video.pause();
    preview.resumePending = true;
    preview.attempted = null;
  }

  function select(next) {
    if (active && active !== next) rememberAndPause(active);
    active = next;
    if (!active || active.blocked) return;
    if (reducedMotion.matches) {
      if (!active.video.paused) rememberAndPause(active);
      return;
    }
    play(active);
  }

  function update() {
    frame = 0;
    if (document.hidden) return select(null);
    const center = innerHeight / 2;
    let nearest = null;
    let distance = Infinity;
    for (const preview of previews) {
      const rect = preview.host.getBoundingClientRect();
      const visible = Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0);
      // visible <= 0 also skips a hidden row (display: none, a zero box): without it
      // that row counted as "on screen" and loaded its video on the homepage.
      if (visible <= 0 || visible < Math.min(rect.height * 0.12, 45)) continue;
      const delta = Math.abs(rect.top + rect.height / 2 - center);
      if (delta < distance) {
        nearest = preview;
        distance = delta;
      }
    }
    select(nearest);
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  if ('IntersectionObserver' in window) {
    const hosts = new Map(previews.map(preview => [preview.host, preview]));
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) poster(hosts.get(entry.target));
      schedule();
    }, {rootMargin:'500px 0px'});
    previews.forEach(({host}) => observer.observe(host));
  } else {
    previews.forEach(poster);
  }

  narrow.addEventListener('change', () => {
    previews.filter(({video}) => video.poster).forEach(poster);
    schedule();
  });
  reducedMotion.addEventListener('change', schedule);
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.data?.type !== 'lang-change') return;
    lang = event.data.lang === 'en' ? 'en' : 'de';
    previews.forEach(preview => {
      preview.fallback = false;
    });
    schedule();
  });
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
  // Retry inside a browser activation if muted autoplay was blocked.
  function retryBlockedPreview() {
    if (!active?.blocked) return;
    active.blocked = false;
    select(active);
  }
  window.addEventListener('click', retryBlockedPreview);
  window.addEventListener('touchend', retryBlockedPreview, {passive:true});
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  window.addEventListener('pagehide', () => select(null));
  document.addEventListener('visibilitychange', () => document.hidden ? select(null) : schedule());
  schedule();
})();
