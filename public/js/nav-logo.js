// Nav home button, shared by the 2D and gallery nav frames. The icon is always the
// house (static SVG in each nav file; Lucas, 22.12.2026). Only the action depends
// on the host page: homepage -> scroll to top, other 2D pages -> homepage,
// 3D -> reset view.
(function () {
  const logoBtn = document.getElementById('logo-btn');
  const isLanding = /^\/2D(\.html)?$/.test(PARENT_PATH);

  logoBtn.setAttribute('aria-label', isLanding ? 'Back to top' : IS_2D_VIEW ? 'Home' : 'Reset view');
  logoBtn.addEventListener('click', e => {
    e.preventDefault();
    if (isLanding) {
      window.top.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (IS_2D_VIEW) {
      window.top.location.href = '/2D.html';
    } else if (window.top.resetScene) {
      window.top.resetScene();
    }
  });
})();
