(() => {
  document.documentElement.classList.add('js');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Before/after slider: drag anywhere on the frame, or use the arrow keys.
  const compare = document.querySelector('.compare');
  const range = compare.querySelector('input');
  const before = compare.querySelector('.before');
  const after = compare.querySelector('.after');
  const tagPhoto = compare.querySelector('.tag-photo');
  const tagArt = compare.querySelector('.tag-art');
  let sweep = 0;

  const set = (p) => {
    p = Math.min(100, Math.max(0, p));
    compare.style.setProperty('--p', p + '%');
    range.value = Math.round(p);
    tagPhoto.style.opacity = p < 20 ? 0 : 1;
    tagArt.style.opacity = p > 80 ? 0 : 1;
  };
  const stop = () => cancelAnimationFrame(sweep);
  const fromPointer = (e) => {
    const r = compare.getBoundingClientRect();
    set((e.clientX - r.left) / r.width * 100);
  };
  // The line crosses the photo and settles in the middle.
  const reveal = () => {
    stop();
    if (reduced) return set(50);
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / 1800);
      set(100 - 50 * (1 - Math.pow(1 - t, 4)));
      if (t < 1) sweep = requestAnimationFrame(tick);
    };
    set(100);
    sweep = requestAnimationFrame(tick);
  };

  compare.addEventListener('pointerdown', (e) => {
    stop();
    compare.setPointerCapture(e.pointerId);
    fromPointer(e);
  });
  compare.addEventListener('pointermove', (e) => {
    if (compare.hasPointerCapture(e.pointerId)) fromPointer(e);
  });
  range.addEventListener('input', () => { stop(); set(+range.value); });

  const ready = (img) => img.decode().catch(() => {});
  Promise.all([ready(before), ready(after)]).then(reveal);

  const pairs = [...document.querySelectorAll('.pairs button')];
  let wanted = 0;
  pairs.forEach((b) => b.addEventListener('click', async () => {
    const id = b.dataset.id;
    const ticket = ++wanted;
    pairs.forEach((x) => x.setAttribute('aria-pressed', x === b));
    const photo = new Image();
    const art = new Image();
    photo.src = `images/photo/${id}.webp`;
    art.src = `images/art/${id}.webp`;
    await Promise.all([ready(photo), ready(art)]);
    if (ticket !== wanted) return; // another pair was picked meanwhile
    before.src = photo.src;
    after.src = art.src;
    after.alt = `The same photo in the ${b.dataset.name} style`;
    reveal();
  }));

  // Style slices open on hover, focus or tap.
  const slices = [...document.querySelectorAll('.slice')];
  const open = (s) => slices.forEach((x) => x.setAttribute('aria-pressed', x === s));
  slices.forEach((s) => {
    s.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') open(s); });
    s.addEventListener('focus', () => open(s));
    s.addEventListener('click', () => open(s));
  });

  // Steps drive the fixed frame.
  const stage = document.querySelector('.stage');
  const steps = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) stage.dataset.step = e.target.dataset.step; });
  }, { rootMargin: '-50% 0px -50% 0px' });
  document.querySelectorAll('.step').forEach((s) => steps.observe(s));

  // Exhibition: vertical scrolling walks along the wall on larger screens.
  const show = document.querySelector('.show');
  const wall = show.querySelector('.wall');
  const works = wall.querySelector('ul');
  const roomy = matchMedia('(min-width: 961px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)');
  let distance = 0;
  let queued = false;
  const walk = () => {
    queued = false;
    if (!distance) return;
    const nav = parseFloat(getComputedStyle(show.firstElementChild).top);
    const at = Math.min(distance, Math.max(0, nav - show.getBoundingClientRect().top));
    works.style.transform = `translateX(${-at}px)`;
  };
  const hang = () => {
    show.classList.toggle('pinned', roomy.matches);
    distance = roomy.matches ? Math.max(0, works.offsetWidth - wall.clientWidth) : 0;
    show.style.height = distance ? `${show.firstElementChild.offsetHeight + distance}px` : '';
    wall.tabIndex = roomy.matches ? -1 : 0;
    works.style.transform = '';
    walk();
  };
  hang();
  addEventListener('resize', hang);
  document.fonts.ready.then(hang);
  addEventListener('scroll', () => {
    if (!queued) { queued = true; requestAnimationFrame(walk); }
  }, { passive: true });

  const weeks = document.querySelector('.weeks');
  new IntersectionObserver((entries, io) => {
    if (entries.some((e) => e.isIntersecting)) { weeks.classList.add('seen'); io.disconnect(); }
  }, { threshold: .6 }).observe(weeks);
})();
