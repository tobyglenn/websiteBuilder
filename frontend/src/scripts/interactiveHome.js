import { mountTraining } from './homeTraining.js';
import { captureEvent } from '../lib/analytics.js';

function mountHome() {
  const root = document.querySelector('.home-lab');
  const header = document.querySelector('[data-home-header]');
  if (!root || !header || root.dataset.ready) return;
  root.dataset.ready = 'true';
  const controller = new AbortController();
  const { signal } = controller;
  const links = Array.from(header.querySelectorAll('[data-home-link]'));
  const panels = root.querySelectorAll('[data-home-panel]');
  const training = mountTraining(
    root.querySelector('#training'),
    document.documentElement.lang,
    signal
  );
  function activate() {
    const requested = location.hash.slice(1);
    const mode =
      links.find((link) => link.dataset.homeLink === requested)?.dataset.homeLink || 'youtube';
    header.dataset.mode = root.dataset.mode = mode;
    for (const link of links) {
      link.dataset.navigationCurrent = String(link.dataset.homeLink === mode);
      if (link.dataset.homeLink === mode) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    for (const panel of panels) {
      panel.hidden =
        panel.dataset.homePanel === 'training'
          ? !['running', 'lifting'].includes(mode)
          : panel.dataset.homePanel !== mode;
    }
    training(mode);
    document.dispatchEvent(new CustomEvent('home:section', { detail: { mode } }));
  }
  for (const link of links) {
    // Retain a normal link to the standalone page for visitors without JS.
    link.href = '#' + link.dataset.homeLink;
    link.addEventListener(
      'click',
      (event) => {
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        event.preventDefault();
        const mode = link.dataset.homeLink;
        if (location.hash !== link.hash) {
          history.pushState(history.state, '', link.hash);
          activate();
        }
        window.scrollTo({ top: 0, behavior: 'instant' });
        captureEvent('filter_changed', { filter_type: 'homepage_section', filter_value: mode });
      },
      { signal }
    );
  }
  window.addEventListener('hashchange', activate, { signal });
  document.addEventListener(
    'astro:before-swap',
    () => {
      controller.abort();
      delete root.dataset.ready;
    },
    { once: true }
  );
  activate();
}
mountHome();
document.addEventListener('astro:page-load', mountHome);
