// Finished website cuts only. Keep Roblox's archive separate from the Unity build.
import media from './media.json' with { type: 'json' };
const original = media.find((video) => video.id === 'monstrum-official-trailer');
export const art = '/images/projects/game-room/';
export const trailers = [
  {
    id: 'wild-rebellion',
    title: 'Wild Rebellion',
    label: 'Unity gameplay trailer',
    seconds: 94,
    poster: art + 'unity-5.webp',
    captions: true,
    game: 'wild-rebellion',
  },
  {
    id: 'wild-adventure',
    title: 'Wild Adventure',
    label: 'Roblox trailer',
    seconds: 60,
    poster: art + 'activity-1.webp',
    game: 'wild-rebellion',
  },
  {
    id: 'monstrum-highlights',
    title: 'Monstrum World',
    label: 'Battle Academy highlights',
    seconds: 58,
    poster: '/images/projects/monstrum-world/icon.webp',
    game: 'monstrum-world',
  },
  {
    id: 'wild-racing',
    title: 'Wild Racing',
    label: 'Karts and boats',
    seconds: 60,
    poster: art + 'activity-2.webp',
    game: 'wild-rebellion',
  },
  {
    id: 'wild-original',
    title: 'Wild Rebellion',
    label: 'Original Roblox gameplay',
    seconds: 47,
    poster: '/images/projects/wild-rebellion/hero.webp',
    game: 'wild-rebellion',
  },
  {
    id: original.id,
    title: 'Monstrum World',
    label: 'Original trailer',
    seconds: original.durationSeconds,
    poster: original.poster,
    src: original.src,
    game: original.game,
  },
  {
    id: 'pico-space',
    title: 'Wild Rebellion · PICO Space Edition',
    label: 'PICO emulator demo',
    seconds: 150,
    poster: art + 'pico.webp',
    captions: true,
    game: 'wild-rebellion',
    description:
      'Point at an egg to hatch Bluey, cast a line at Sparkle Pond and ride Steel Storm. This demo uses simulated controls in the PICO emulator.',
  },
].map((film) => ({ ...film, src: film.src || '/media/games/' + film.id + '.mp4' }));

export const channels = {
  'UC7ZfdS-b0zU-cE8Ie6NZVlQ': 'Lilly Axolotl',
  'UCmSwMp2gPo5PGl32d4oCu-Q': 'TobyOnFitnessTech',
  'UCMx7-QZTE_RkcDxpBMZplPA': 'IronVane',
};
export const duration = (seconds) =>
  seconds ? Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') : '';
