import { captureEvent } from '../lib/analytics.js';

const savedFilm = 'toft-home-game-film';

function setupGames() {
  const root = document.querySelector('[data-home-panel="games"]');
  if (!root || root.dataset.gamesReady) return;
  root.dataset.gamesReady = 'true';
  const get = (selector) => root.querySelector(selector);
  const player = get('#film');
  const start = get('#start');
  const queue = [...root.querySelectorAll('#queue button')];
  let selected = 0;
  try {
    const saved = sessionStorage.getItem(savedFilm);
    selected = Math.max(
      0,
      queue.findIndex((button) => button.dataset.film === saved)
    );
  } catch {
    /* Storage may be disabled. */
  }

  function unload() {
    if (!player.hasAttribute('src')) return;
    player.pause();
    player.removeAttribute('src');
    player.removeAttribute('poster');
    player.replaceChildren();
    player.load();
  }

  function select(index) {
    unload();
    selected = (index + queue.length) % queue.length;
    const button = queue[selected];
    const {
      src,
      captions,
      analyticsContentTitle: name,
      analyticsContentSlug: slug,
      synopsis,
      platform,
      time,
      film,
    } = button.dataset;
    try {
      sessionStorage.setItem(savedFilm, film);
    } catch {
      /* Optional persistence. */
    }
    queue.forEach((item, i) => item.setAttribute('aria-pressed', String(i === selected)));
    get('#filmName').textContent = name;
    get('#platform').textContent = platform + ' / ' + time;
    get('#synopsis').textContent = synopsis;
    get('#position').textContent = selected + 1 + ' / ' + queue.length;
    start.hidden = false;
    start.dataset.analyticsContentSlug = slug;
    start.dataset.analyticsContentTitle = name;
    start.setAttribute('aria-label', start.dataset.play + ' · ' + name);
    player.poster = button.querySelector('img').src;
    player.src = src;
    if (captions) {
      const track = document.createElement('track');
      Object.assign(track, { kind: 'captions', label: 'English', srclang: 'en', src: captions });
      player.append(track);
    }
    player.load();
  }

  function activate() {
    if (!player.hasAttribute('src')) select(selected);
  }
  // Keep playing while the trailer is in view, even at a section boundary.
  const visibility = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) activate();
    else if (document.pictureInPictureElement !== player && document.fullscreenElement !== player) player.pause();
  });
  visibility.observe(player);
  document.addEventListener(
    'astro:before-swap',
    () => {
      visibility.disconnect();
      unload();
    },
    { once: true }
  );

  get('#prev').onclick = () => select(selected - 1);
  get('#next').onclick = () => select(selected + 1);
  queue.forEach((item, index) => {
    item.onclick = () => {
      select(index);
      player.scrollIntoView({ block: 'center' });
    };
  });
  start.onclick = () => {
    activate();
    player.play().catch(() => {
      // If playback is blocked, leave the browser's own controls available.
      start.hidden = true;
    });
  };
  player.onplay = () => {
    start.hidden = true;
  };
  player.onended = () => {
    start.hidden = false;
  };
  for (const [event, key] of [
    ['play', 'video_play'],
    ['pause', 'video_pause'],
    ['ended', 'video_complete'],
  ]) {
    player.addEventListener(event, () => {
      const video = queue[selected].dataset;
      if (!player.currentSrc || !player.currentSrc.endsWith(video.src)) return;
      captureEvent(key, {
        video_id: video.film,
        provider: 'local',
        video_location: 'homepage_games',
        current_time: Math.round(player.currentTime),
      });
    });
  }
  if (location.hash === '#games') activate();
}

document.addEventListener('astro:page-load', setupGames);
setupGames();
