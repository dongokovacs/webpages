(() => {
  const story = document.querySelector('[data-repair-story]');
  if (!story) return;

  const illustration = story.querySelector('.repair-illustration');
  const beats = [...story.querySelectorAll('[data-beat]')];
  const number = story.querySelector('[data-scene-number]');
  const kicker = story.querySelector('[data-scene-kicker]');
  const title = story.querySelector('[data-scene-title]');
  const copy = story.querySelector('[data-scene-copy]');
  const progressBar = story.querySelector('[data-scene-progress]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scenes = [
    { kicker: '01 · Érkezés', title: 'Megérkezik a bringa', copy: 'Először megnézzük, mire van szüksége.' },
    { kicker: '02 · Állvány', title: 'Stabilan rögzítjük', copy: 'Kényelmesen hozzáférünk minden fontos alkatrészhez.' },
    { kicker: '03 · Szerviz', title: 'Fék és hajtás', copy: 'Beállítás, tisztítás és finomhangolás következik.' },
    { kicker: '04 · Indulás', title: 'Készen áll az útra', copy: 'Az egyeztetett munka után újra gurulhat.' },
  ];
  let frame = 0;
  let lastStep = -1;

  function setStep(step) {
    if (step === lastStep) return;
    lastStep = step;
    illustration.dataset.step = String(step);
    beats.forEach((beat, index) => {
      const active = index === step;
      beat.classList.toggle('is-active', active);
      if (active) beat.setAttribute('aria-current', 'step');
      else beat.removeAttribute('aria-current');
    });
    number.textContent = String(step + 1).padStart(2, '0');
    kicker.textContent = scenes[step].kicker;
    title.textContent = scenes[step].title;
    copy.textContent = scenes[step].copy;
  }

  function update() {
    frame = 0;
    if (reducedMotion.matches) return;
    const bounds = story.getBoundingClientRect();
    const scrollable = Math.max(1, bounds.height - window.innerHeight * 0.78);
    const travelled = Math.min(scrollable, Math.max(0, -bounds.top + window.innerHeight * 0.12));
    const progress = travelled / scrollable;
    const step = Math.min(3, Math.floor(progress * 4));
    const entrance = Math.min(1, Math.max(0, progress * 7));
    const bike = illustration.querySelector('[data-bike]');
    bike.style.transform = `translate3d(${(1 - entrance) * -72}px, 0, 0)`;
    progressBar.style.width = `${Math.max(4, progress * 100)}%`;
    setStep(step);
  }

  function requestUpdate() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  if (reducedMotion.matches) {
    setStep(3);
    progressBar.style.width = '100%';
    illustration.querySelector('[data-bike]').style.transform = 'none';
  } else {
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });
    requestUpdate();
  }

  reducedMotion.addEventListener?.('change', (event) => {
    if (event.matches) {
      window.removeEventListener('scroll', requestUpdate);
      window.removeEventListener('resize', requestUpdate);
      setStep(3);
      progressBar.style.width = '100%';
      illustration.querySelector('[data-bike]').style.transform = 'none';
    } else {
      requestUpdate();
      window.addEventListener('scroll', requestUpdate, { passive: true });
      window.addEventListener('resize', requestUpdate, { passive: true });
    }
  });
})();
