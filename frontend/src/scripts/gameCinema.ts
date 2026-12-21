import screenings from '../data/games/screenings.json';
import { channels, duration, trailers } from '../data/games/cinema.mjs';
import { captureEvent } from '../lib/analytics';

function setup() {
  const page = document.querySelector<HTMLElement>('.arcade');
  if (!page || page.dataset.ready) return;
  page.dataset.ready = 'true';
  const library = page.querySelector<HTMLElement>('[data-cinema]')!;
  const modal = library.querySelector('dialog')!;
  const screen = modal.querySelector<HTMLElement>('.screen')!;
  const external = modal.querySelector('a')!;
  const heading = modal.querySelector('h3')!;
  const local = Array.from(page.querySelectorAll<HTMLAnchorElement>('#trailers [data-film]'));
  const grid = library.querySelector<HTMLElement>('.catalog')!;
  const template = grid.querySelector('a')!;
  const [category, source] = library.querySelectorAll('select');
  const search = library.querySelector('input')!;
  const paging = library.querySelector<HTMLElement>('.paging')!;
  const [prev, next] = paging.querySelectorAll('button');
  const size = 12;
  let index = 0;
  const films = local.map((link) => ({
    text:
      link.textContent +
      ' ' +
      (link.dataset.film?.startsWith('monstrum') ? 'Monstrum World' : 'Wild Rebellion'),
    channel: '',
    group: 'trailers',
    card: () => link.cloneNode(true),
  }));
  const archive = screenings.map((item) => {
    const short = item.kind.endsWith('Short');
    const iron = item.kind.startsWith('Ironvane');
    const channel = channels[item.channelId as keyof typeof channels];
    const group = short
      ? 'shorts'
      : iron
        ? 'iron'
        : item.kind === 'Gameplay'
          ? 'play'
          : ['Development', 'Livestream'].includes(item.kind)
            ? 'dev'
            : 'stories';
    return {
      text: [item.title, item.kind, channel, iron ? 'Ironvane Crossfire' : 'Wild Rebellion'].join(
        ' '
      ),
      channel: item.channelId,
      group,
      card() {
        const a = template.cloneNode(true) as HTMLAnchorElement;
        a.dataset.analyticsContentSlug = iron ? 'ironvane-chronicle' : 'wild-rebellion';
        a.dataset.analyticsContentTitle = item.title;
        a.dataset.youtube = item.id;
        a.href = 'https://www.youtube.com/watch?v=' + item.id;
        a.querySelector('img')!.src = 'https://i.ytimg.com/vi/' + item.id + '/hqdefault.jpg';
        a.querySelector('strong')!.textContent = item.title;
        a.querySelector('.label')!.textContent = channel + (item.embeddable ? '' : ' · YouTube ↗');
        const time = a.querySelector('time')!;
        time.textContent = duration(item.durationSeconds);
        time.hidden = !item.durationSeconds;
        if (!item.embeddable) {
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
        }
        return a;
      },
    };
  });
  const items = [...archive.slice(0, 12), ...films, ...archive.slice(12)];
  function render(position = 0) {
    index = position;
    const words = search.value.trim().toLowerCase().split(/\s+/);
    const results = items.filter(
      (row) =>
        (!category.value || row.group === category.value) &&
        (!source.value || row.channel === source.value) &&
        words.every((word) => row.text.toLowerCase().includes(word))
    );
    grid.replaceChildren(...results.slice(index, index + size).map((row) => row.card()));
    library.querySelector('output')!.value = String(results.length);
    library.querySelector<HTMLElement>('.empty')!.hidden = !!results.length;
    paging.hidden = results.length <= size;
    prev.disabled = index === 0;
    next.disabled = index + size >= results.length;
    paging.querySelector('span')!.textContent =
      index + 1 + '–' + Math.min(index + size, results.length) + ' / ' + results.length;
  }
  function turnPage(offset: number) {
    render(index + offset);
    grid.querySelector('a')?.focus({ preventScroll: true });
    library.scrollIntoView({ block: 'start' });
  }
  prev.onclick = () => turnPage(-size);
  next.onclick = () => turnPage(size);
  search.oninput = () => render();
  source.onchange = category.onchange = () => render();
  render();

  modal.querySelector('button')!.onclick = () => modal.close();
  modal.addEventListener('click', (event) => {
    if (event.target === modal) modal.close();
  });
  // Removing a video alone lets Chrome continue buffering the closed trailer.
  function releasePlayer() {
    const player = screen.querySelector('video');
    if (player) {
      player.pause();
      player.removeAttribute('src');
      player.load();
    }
    screen.replaceChildren();
  }
  modal.addEventListener('close', () => {
    if (!modal.open) releasePlayer();
  });
  document.addEventListener(
    'astro:before-swap',
    () => {
      modal.close();
      releasePlayer();
    },
    { once: true }
  );
  page.addEventListener('click', (event) => {
    if (
      !(event.target instanceof Element) ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.shiftKey ||
      !modal.showModal
    )
      return;
    const link = event.target.closest<HTMLAnchorElement>('a[data-film],a[data-youtube]');
    if (!link) return;
    const film = trailers.find((f) => f.id === link.dataset.film);
    const yt = screenings.find((v) => v.id === link.dataset.youtube);
    if (!film && !yt?.embeddable) return;
    event.preventDefault();
    external.hidden = !yt;
    screen.classList.toggle('vertical', !!yt?.kind.endsWith('Short'));
    if (film) {
      const poster = local.find((a) => a.dataset.film === film.id)!;
      heading.textContent =
        poster.querySelector('strong')!.textContent +
        ' · ' +
        poster.querySelector('.label')!.textContent;
      const player = document.createElement('video');
      player.controls = true;
      player.playsInline = true;
      player.src = film.src;
      player.poster = film.poster;
      player.setAttribute('aria-labelledby', heading.id);
      if (film.captions) {
        const track = document.createElement('track');
        track.kind = 'captions';
        track.label = 'English';
        track.srclang = 'en';
        track.src = film.src.replace('.mp4', '.vtt');
        player.append(track);
      }
      if (link.dataset.start) player.currentTime = Number(link.dataset.start);
      for (const [name, analytics] of Object.entries({
        play: 'video_play',
        pause: 'video_pause',
        ended: 'video_complete',
      })) {
        player.addEventListener(name, () =>
          captureEvent(analytics, {
            video_id: film.id,
            video_location: 'game_showcase',
            provider: 'local',
            current_time: Math.round(player.currentTime),
          })
        );
      }
      screen.replaceChildren(player);
      modal.showModal();
      player.play().catch(() => player.focus());
    } else if (yt) {
      heading.textContent = yt.title;
      external.href = link.href;
      const frame = document.createElement('iframe');
      frame.src =
        'https://www.youtube.com/embed/' +
        yt.id +
        '?autoplay=1&rel=0&enablejsapi=1&origin=' +
        encodeURIComponent(location.origin);
      frame.title = yt.title;
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; web-share';
      frame.allowFullscreen = true;
      frame.dataset.analyticsVideoId = yt.id;
      frame.dataset.analyticsEmbedMode = 'click_to_play';
      screen.dataset.videoLocation = 'game_showcase';
      screen.replaceChildren(frame);
      modal.showModal();
    }
  });
}
setup();
document.addEventListener('astro:page-load', setup);
