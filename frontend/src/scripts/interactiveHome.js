import { mountTraining } from './homeTraining.js';
import { mountSpotlight } from './homeSpotlight.js';
import { captureEvent } from '../lib/analytics.js';

function mountHome() {
  const root = document.querySelector('.home-lab');
  if (!root || root.dataset.ready) return;
  root.dataset.ready = 'true';
  const controller = new AbortController();
  const { signal } = controller;
  mountSpotlight(document.querySelector('[data-spotlight]'), signal);
  const tabs = root.querySelector('[data-home-tabs]');
  const links = [...tabs.querySelectorAll('[data-home-link]')];
  const panel = root.querySelector('#training');
  const modes = [...root.querySelectorAll('[data-training-mode]')];
  const render = mountTraining(panel, document.documentElement.lang, signal);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sections = [...root.querySelectorAll('[data-home-panel]')];
  const header = document.querySelector('[data-site-header]');
  const sticky = matchMedia('(min-height: 600px)');
  let discipline;
  let current;

  // Only direct reading gestures can tuck the masthead away. Anchor jumps,
  // keyboard navigation and browser history keep both rows in their usual place.
  let readingFrom = null;
  let lastPosition = window.scrollY;
  function showHeader() {
    readingFrom = null;
    document.body.removeAttribute('data-reading-home');
  }
  function beginReading(event) {
    // Passive wheel events can arrive after the compositor has already
    // moved the page. Use the preceding frame as the start of the gesture.
    if (!event.ctrlKey && sticky.matches && !reduced.matches) readingFrom ??= lastPosition;
  }
  function followReader() {
    if (readingFrom === null) return;
    const bounds = root.getBoundingClientRect();
    if (bounds.top >= 0 || bounds.bottom < 150 || header?.matches(':focus-within') ||
        document.querySelector('dialog[open]')) {
      showHeader();
      return;
    }
    const y = window.scrollY;
    // Small reversals in touch and trackpad momentum should not flash the bars.
    if (document.body.hasAttribute('data-reading-home')) {
      readingFrom = Math.max(readingFrom, y);
      if (readingFrom - y > 12) showHeader();
    } else {
      readingFrom = Math.min(readingFrom, y);
      if (y - readingFrom > 42) {
        document.body.setAttribute('data-reading-home', '');
        readingFrom = y;
      }
    }
  }
  window.addEventListener('wheel', beginReading, { passive: true, signal });
  window.addEventListener('touchmove', beginReading, { passive: true, signal });
  window.addEventListener('keydown', showHeader, { signal });
  header?.addEventListener('focusin', showHeader, { signal });
  sticky.addEventListener('change', showHeader, { signal });
  reduced.addEventListener('change', showHeader, { signal });

  function selectTraining(mode) {
    if (mode === discipline) return;
    discipline = mode;
    panel.hidden = false;
    panel.dataset.mode = mode;
    for (const button of modes) {
      button.setAttribute('aria-pressed', String(button.dataset.trainingMode === mode));
    }
    render(mode);
  }
  function mark(mode) {
    if (mode === current) return;
    current = mode;
    for (const link of links) {
      const active = link.dataset.homeLink === mode;
      link.dataset.navigationCurrent = String(active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    // Only move the narrow link strip. The page stays under the reader’s control.
    const activeLink = links.find(link => link.dataset.homeLink === mode);
    const strip = activeLink?.parentElement;
    if (strip && strip.scrollWidth > strip.clientWidth) {
      const box = activeLink.getBoundingClientRect();
      const viewport = strip.getBoundingClientRect();
      if (box.left < viewport.left || box.right > viewport.right) {
        strip.scrollBy({
          left: box.left + box.width / 2 - viewport.left - viewport.width / 2,
          behavior: reduced.matches ? 'instant' : 'smooth',
        });
      }
    }
    document.dispatchEvent(new CustomEvent('home:section', { detail: { mode } }));
  }
  function go(mode, direct = false) {
    const isTraining = mode === 'running' || mode === 'lifting';
    const target = isTraining ? panel : sections.find(p => p.dataset.homePanel === mode);
    if (!target) return;
    showHeader();
    if (isTraining) selectTraining(mode);
    mark(mode);
    target.scrollIntoView({behavior: direct || reduced.matches ? 'instant' : 'smooth', block:'start'});
    if (!direct) target.focus({preventScroll:true});
  }
  function choose(mode) {
    const hash = '#' + mode;
    if (location.hash !== hash) history.pushState(history.state, '', hash);
    go(mode);
    captureEvent('filter_changed', {filter_type:'homepage_section', filter_value:mode});
  }
  for (const link of links) {
    const mode = link.dataset.homeLink;
    // The original destination remains usable before JavaScript loads.
    link.href = '#' + mode;
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
          event.shiftKey || event.altKey) return;
      event.preventDefault();
      choose(mode);
    }, {signal});
  }
  for (const button of modes) button.addEventListener('click', () => {
    const mode = button.dataset.trainingMode;
    selectTraining(mode);
    mark(mode);
    history.replaceState(history.state, '', '#' + mode);
    captureEvent('filter_changed', {filter_type:'homepage_section', filter_value:mode});
  }, {signal});
  selectTraining(location.hash === '#lifting' ? 'lifting' : 'running');
  mark('youtube');
  function restore() { if (location.hash) go(location.hash.slice(1), true); }
  window.addEventListener('hashchange', restore, {signal});
  if (location.hash) requestAnimationFrame(restore);

  // A single reading line, measured from the viewport height, works in
  // landscape and portrait. Scrolling and focus stay user-controlled.
  let frame = 0;
  function syncPosition() {
    frame = 0;
    followReader();
    lastPosition = window.scrollY;
    const line = Math.max(145, window.innerHeight * .32);
    const active = sections.findLast(section => section.getBoundingClientRect().top <= line);
    if (!active) mark('youtube');
    else mark(active === panel ? discipline : active.dataset.homePanel);
  }
  const update = () => { if (!frame) frame = requestAnimationFrame(syncPosition); };
  const size = new ResizeObserver(update);
  size.observe(root);
  window.addEventListener('scroll', update, {passive:true,signal});
  window.addEventListener('resize', update, {passive:true,signal});
  document.addEventListener('astro:before-swap', () => {
    showHeader();
    if (frame) cancelAnimationFrame(frame);
    size.disconnect();
    controller.abort();
    delete root.dataset.ready;
  }, {once:true});
}
mountHome();
document.addEventListener('astro:page-load', mountHome);
