import { captureEvent } from '../lib/analytics.js';

function mountDirectory() {
  const root = document.querySelector('[data-directory]');
  if (!root || root.dataset.ready) return;
  root.dataset.ready = 'true';
  const input = root.querySelector('[data-project-search]');
  const clear = root.querySelector('[data-project-clear]');
  const count = root.querySelector('[data-project-count]');
  const source = root.querySelector('[data-source-filter]');
  const rail = source.parentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const normalize = value => value.toLowerCase().normalize('NFKD').replace(/\p{Diacritic}/gu, '').replace(/[-_]/g, ' ');
  const groups = [...root.querySelectorAll('[data-project-group]')].map(section => ({
    section,
    link: root.querySelector('a[href="#' + section.id + '"]'),
    cards: [...section.querySelectorAll('[data-project-card]')].map(card => ({
      card, text:normalize([section.querySelector('h2').textContent, card.dataset.keywords, card.textContent].join(' ')),
    })),
  }));
  const controller = new AbortController();
  const {signal} = controller;
  function filter(commit = true) {
    const query = input.value.trim();
    const terms = normalize(query).split(/\s+/);
    const repositoryOnly = normalize(query) === 'github';
    let total = 0;
    for (const {section, cards, link} of groups) {
      let found = 0;
      for (const {card, text} of cards) {
        card.hidden = repositoryOnly ? !card.hasAttribute('data-repository') : !terms.every(word => text.includes(word));
        if (!card.hidden) found++;
      }
      total += found;
      section.hidden = !found;
      link.hidden = !found;
      link.querySelector('small').textContent = String(found);
    }
    count.querySelector('b').textContent = total.toLocaleString(document.documentElement.lang);
    count.querySelector('[data-project-single]').hidden = total !== 1;
    count.querySelector('[data-project-plural]').hidden = total === 1;
    count.hidden = !query || !total;
    clear.hidden = !query;
    root.querySelector('.pd-empty').hidden = total > 0;
    source.toggleAttribute('data-selected', repositoryOnly);
    if (repositoryOnly) source.setAttribute('aria-current', 'true');
    else source.removeAttribute('aria-current');
    if (!query || repositoryOnly) rail.scrollLeft = 0;
    if (commit) {
      const url = new URL(location.href);
      url.hash = '';
      if (query) url.searchParams.set('q',query);
      else url.searchParams.delete('q');
      history.replaceState(history.state, '', url);
    }
  }
  function reset() {
    input.value = '';
    filter();
    input.focus({preventScroll:true});
  }
  function restore() {
    input.value = (new URLSearchParams(location.search).get('q') || '').slice(0,100);
    filter(false);
  }
  root.querySelector('.pd-search').hidden = false;
  source.hidden = false;
  restore();
  input.addEventListener('input',() => filter(),{signal});
  input.addEventListener('keydown',e => { if (e.key === 'Escape') reset(); },{signal});
  clear.addEventListener('click',reset,{signal});
  root.querySelector('[data-project-reset]').addEventListener('click',reset,{signal});
  source.addEventListener('click',event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    input.value = source.hasAttribute('data-selected') ? '' : 'github';
    filter();
    root.scrollIntoView({block:'start'});
    captureEvent('filter_changed',{filter_type:'project_source',filter_value:input.value?'github':'all'});
  },{signal});
  window.addEventListener('popstate',restore,{signal});
  let frame = 0;
  let tracked;
  function trackCategory() {
    frame = 0;
    const line = Math.max(145, innerHeight * .3);
    const visible = groups.filter(group => !group.section.hidden);
    const current = visible.findLast(group => group.section.getBoundingClientRect().top <= line) || visible[0];
    if (tracked === current) return;
    tracked = current;
    for (const {section,link} of groups) {
      if (section === current?.section) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
    // Keep the active category in view without scrolling the page or moving focus.
    if (!current || rail.scrollWidth <= rail.clientWidth || rail.contains(document.activeElement)) return;
    const box = current.link.getBoundingClientRect();
    const edge = rail.getBoundingClientRect();
    if (box.left < edge.left || box.right > edge.right) {
      rail.scrollBy({
        left: box.left + box.width / 2 - edge.left - edge.width / 2,
        behavior: reduced.matches ? 'instant' : 'smooth',
      });
    }
  }
  const update = () => { if (!frame) frame = requestAnimationFrame(trackCategory); };
  window.addEventListener('scroll', update, {passive:true,signal});
  window.addEventListener('resize', update, {passive:true,signal});
  const observer = new ResizeObserver(update);
  observer.observe(root);
  trackCategory();
  document.addEventListener('astro:before-swap',() => {
    if (frame) cancelAnimationFrame(frame);
    observer.disconnect();
    controller.abort();
    delete root.dataset.ready;
  },{once:true});
}
mountDirectory();
document.addEventListener('astro:page-load',mountDirectory);
