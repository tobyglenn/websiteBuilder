// Keep the first item useful without script. Only advance content while it
// is in view and the reader has not stopped to interact with it.
export function mountSpotlight(root, signal) {
  if (!root) return;
  const rail = root.querySelector('.spotlight-items');
  const cards = [...rail.querySelectorAll('[data-slide]')];
  if (cards.length < 2) return;
  const controls = root.querySelector('[data-spotlight-controls]');
  const toggle = controls.querySelector('[data-pause]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'toft-highlight';
  let index = 0;
  let paused = reduced.matches;
  let hovering = false;
  let resumed = false;
  let visible = false;
  let timer;
  let idle;
  try {
    const last = localStorage.getItem(key);
    const previous = cards.findIndex(card => card.dataset.analyticsContentSlug === last);
    if (previous >= 0) index = (previous + 1) % cards.length;
    paused ||= localStorage.getItem(key + '-paused') === '1';
  } catch {
    index = Math.floor(Date.now() / 86400000) % cards.length;
  }

  function remember() {
    try { localStorage.setItem(key, cards[index].dataset.analyticsContentSlug); } catch {}
  }
  function schedule() {
    clearTimeout(timer);
    if (paused || !visible || document.hidden) return;
    if (!resumed && (hovering || root.contains(document.activeElement))) return;
    timer = setTimeout(() => move(1), 10500);
  }
  function setPaused(value, persist = false) {
    paused = value;
    toggle.toggleAttribute('data-paused', value);
    toggle.setAttribute('aria-label', value ? toggle.dataset.play : toggle.dataset.pause);
    toggle.title = toggle.getAttribute('aria-label');
    if (persist) {
      try { localStorage.setItem(key + '-paused', value ? '1' : '0'); } catch {}
    }
    schedule();
  }
  function sync() {
    const start = rail.getBoundingClientRect().left;
    index = cards.reduce((closest, card, i) =>
      Math.abs(card.getBoundingClientRect().left - start) < Math.abs(cards[closest].getBoundingClientRect().left - start) ? i : closest, 0);
    cards.forEach((card, i) => {
      card.tabIndex = i === index ? 0 : -1;
      card.setAttribute('aria-current', i === index ? 'true' : 'false');
    });
    remember();
    schedule();
  }
  function move(by, instant = false) {
    index = (index + by + cards.length) % cards.length;
    const jump = instant || reduced.matches || Math.abs(rail.scrollLeft / rail.clientWidth - index) > 1.5;
    rail.scrollTo({ left: index * rail.clientWidth, behavior: jump ? 'instant' : 'smooth' });
    if (jump) sync();
    else schedule();
  }
  controls.hidden = false;
  setPaused(paused);
  move(0, true);
  controls.querySelector('[data-prev]').addEventListener('click', () => move(-1), {signal});
  controls.querySelector('[data-next]').addEventListener('click', () => move(1), {signal});
  toggle.addEventListener('click', () => {
    // Explicitly resuming must work even while the button retains focus.
    resumed = paused;
    setPaused(!paused, true);
  }, {signal});
  rail.addEventListener('scroll', () => {
    clearTimeout(timer);
    clearTimeout(idle);
    idle = setTimeout(sync, 130);
  }, {passive:true,signal});
  rail.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    move(event.key === 'ArrowRight' ? 1 : -1, true);
    cards[index].focus({preventScroll: true});
  }, {signal});
  root.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return;
    hovering = true;
    resumed = false;
    schedule();
  }, {signal});
  root.addEventListener('pointerleave', () => { hovering = false; schedule(); }, {signal});
  root.addEventListener('focusin', () => { resumed = false; schedule(); }, {signal});
  root.addEventListener('pointerdown', () => { resumed = false; schedule(); }, {signal});
  root.addEventListener('focusout', () => queueMicrotask(schedule), {signal});
  document.addEventListener('visibilitychange', schedule, {signal});
  reduced.addEventListener('change', () => { if (reduced.matches) setPaused(true); }, {signal});
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= .65;
    schedule();
  }, {threshold:.65});
  observer.observe(root);
  signal.addEventListener('abort', () => {
    clearTimeout(timer);
    clearTimeout(idle);
    observer.disconnect();
  }, {once:true});
}
