(() => {
  document.documentElement.classList.add('js');

  const menuButton = document.querySelector('.menu-toggle');
  const mobileMenu = document.querySelector('#mobile-menu');
  const links = [...(mobileMenu?.querySelectorAll('a') || [])];

  function closeMenu(returnFocus = false) {
    if (!menuButton || !mobileMenu) return;
    mobileMenu.hidden = true;
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Menü megnyitása');
    document.body.classList.remove('menu-open');
    if (returnFocus) menuButton.focus();
  }

  if (menuButton && mobileMenu) {
    menuButton.addEventListener('click', () => {
      const open = menuButton.getAttribute('aria-expanded') !== 'true';
      menuButton.setAttribute('aria-expanded', String(open));
      menuButton.setAttribute('aria-label', open ? 'Menü bezárása' : 'Menü megnyitása');
      mobileMenu.hidden = !open;
      document.body.classList.toggle('menu-open', open);
      if (open) links[0]?.focus();
    });
    links.forEach((link) => link.addEventListener('click', () => closeMenu()));
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
        closeMenu(true);
      }
      if (event.key !== 'Tab' || menuButton.getAttribute('aria-expanded') !== 'true' || links.length === 0) return;
      const first = links[0];
      const last = links[links.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  const pipeStory = document.querySelector('[data-pipe-story]');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (pipeStory) {
    const startMotion = () => {
      pipeStory.classList.add('is-visible');
      if (reduceMotion.matches) return;
      pipeStory.querySelector('#pipe-travel')?.beginElement?.();
    };
    if (reduceMotion.matches || !('IntersectionObserver' in window)) startMotion();
    else {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          startMotion();
          observer.unobserve(pipeStory);
        });
      }, { threshold: 0.25 });
      observer.observe(pipeStory);
    }
    reduceMotion.addEventListener?.('change', (event) => {
      if (event.matches) pipeStory.querySelector('#pipe-travel')?.endElement?.();
    });
  }

  const revealItems = document.querySelectorAll('.reveal');
  if (revealItems.length && 'IntersectionObserver' in window && !reduceMotion.matches) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    revealItems.forEach((item) => revealObserver.observe(item));
  } else revealItems.forEach((item) => item.classList.add('is-visible'));

  const year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
})();
