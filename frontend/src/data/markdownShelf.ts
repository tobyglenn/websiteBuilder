// Store links for /markdown-shelf/.
//
// When a store approves its app, paste the public store address into `url`.
// The page then swaps "Coming soon" for a link everywhere it appears.
// Leave `url` empty until the listing is really public.
export type StoreListing = {
  id: 'mac-app-store' | 'app-store' | 'google-play';
  store: string;
  app: string;
  devices: string;
  listedAs: string;
  requires: string;
  url: string;
};

export const stores: StoreListing[] = [
  {
    id: 'mac-app-store',
    store: 'Mac App Store',
    app: 'Markdown Shelf',
    devices: 'Mac',
    listedAs: 'Markdwn Shlf',
    requires: 'macOS 12 or later, on Apple silicon or Intel',
    url: '',
  },
  {
    id: 'app-store',
    store: 'App Store',
    app: 'Markdown Shelf Reader',
    devices: 'iPhone, iPad and Apple Vision Pro',
    listedAs: 'Markdwn Shlf Reader',
    requires: 'iOS 17, iPadOS 17 or visionOS 1, or later',
    url: '',
  },
  {
    id: 'google-play',
    store: 'Google Play',
    app: 'Markdown Shelf Reader',
    devices: 'Android',
    listedAs: 'Markdown Shelf',
    requires: 'Android 8 or later',
    url: '',
  },
];

export const repository = 'https://github.com/tobyglenn/markdown-shelf';
export const macDownload = `${repository}/releases/latest`;
export const issues = `${repository}/issues`;
export const privacyPolicy = `${repository}/blob/main/PRIVACY.md`;
