(() => {
  const story = document.querySelector('[data-repair-story]');
  if (!story) return;

  const visual = story.querySelector('.repair-visual-inner');
  const illustration = story.querySelector('.repair-illustration');
  const bike = illustration.querySelector('[data-bike]');
  const beats = [...story.querySelectorAll('[data-beat]')];
  const number = story.querySelector('[data-scene-number]');
  const kicker = story.querySelector('[data-scene-kicker]');
  const title = story.querySelector('[data-scene-title]');
  const copy = story.querySelector('[data-scene-copy]');
  const progressBar = story.querySelector('[data-scene-progress]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scenes = [
    ['01 · Érkezés', 'Megérkezik a bringa', 'Először megnézzük, mire van szüksége.'],
    ['02 · Állvány', 'Stabilan rögzítjük', 'Kényelmesen hozzáférünk minden fontos alkatrészhez.'],
    ['03 · Szerviz', 'Fék és hajtás', 'Beállítás, tisztítás és finomhangolás következik.'],
    ['04 · Indulás', 'Készen áll az útra', 'Az egyeztetett munka után újra gurulhat.'],
  ];
  let frame = 0;
  let lastStep = -1;

  function setStep(step) {
    if (step === lastStep) return;
    lastStep = step;
    illustration.dataset.step = String(step);
    visual.dataset.step = String(step);
    beats.forEach((beat, index) => {
      const active = index === step;
      beat.classList.toggle('is-active', active);
      if (active) beat.setAttribute('aria-current', 'step');
      else beat.removeAttribute('aria-current');
    });
    number.textContent = String(step + 1).padStart(2, '0');
    [kicker.textContent, title.textContent, copy.textContent] = scenes[step];
  }

  function update() {
    frame = 0;
    if (reducedMotion.matches) return;
    const bounds = story.getBoundingClientRect();
    const travel = Math.max(1, bounds.height - window.innerHeight * 0.72);
    const distance = Math.min(travel, Math.max(0, -bounds.top + window.innerHeight * 0.12));
    const progress = distance / travel;
    const scaled = progress * scenes.length;
    const step = Math.min(scenes.length - 1, Math.floor(scaled));
    const localProgress = scaled - step;
    const entrance = Math.min(1, Math.max(0, progress * 5));

    setStep(step);
    illustration.dataset.focus = step === 2 ? (localProgress < 0.48 ? 'brakes' : 'drive') : '';
    bike.style.transform = step === 0
      ? `translate3d(${(1 - entrance) * -74}px,0,0)`
      : 'translate3d(0,0,0)';
    progressBar.style.width = `${Math.max(4, progress * 100)}%`;
  }

  function requestUpdate() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  function applyMotionPreference() {
    if (reducedMotion.matches) {
      window.removeEventListener('scroll', requestUpdate);
      window.removeEventListener('resize', requestUpdate);
      bike.style.transform = 'none';
      illustration.dataset.focus = '';
      progressBar.style.width = '100%';
      setStep(3);
      return;
    }
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });
    requestUpdate();
  }

  reducedMotion.addEventListener?.('change', applyMotionPreference);
  applyMotionPreference();
})();
