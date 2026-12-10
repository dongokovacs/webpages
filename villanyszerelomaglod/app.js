(() => {
  const menuButton = document.querySelector('.menu-toggle');
  const mobileMenu = document.querySelector('#mobile-menu');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (menuButton && mobileMenu) {
    menuButton.addEventListener('click', () => {
      const open = menuButton.getAttribute('aria-expanded') !== 'true';
      menuButton.setAttribute('aria-expanded', String(open));
      menuButton.setAttribute('aria-label', open ? 'Menü bezárása' : 'Menü megnyitása');
      mobileMenu.hidden = !open;
      document.body.classList.toggle('menu-open', open);
    });
    mobileMenu.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
      mobileMenu.hidden = true;
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', 'Menü megnyitása');
      document.body.classList.remove('menu-open');
    }));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
        mobileMenu.hidden = true;
        menuButton.setAttribute('aria-expanded', 'false');
        menuButton.setAttribute('aria-label', 'Menü megnyitása');
        document.body.classList.remove('menu-open');
        menuButton.focus();
      }
    });
  }

  const scene = document.querySelector('[data-circuit-scene]');
  if (scene && 'IntersectionObserver' in window) {
    if (reducedMotion) scene.classList.add('is-visible');
    else {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          scene.classList.add('is-visible');
          observer.unobserve(scene);
        });
      }, { threshold: 0.24 });
      observer.observe(scene);
    }
  } else scene?.classList.add('is-visible');

  const year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
})();
