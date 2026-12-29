// Behaviour for Header.astro: menus, theme, language, scroll state and search.
// Runs once per full page load; per-page wiring re-runs on astro:page-load
// because the ClientRouter swaps in a fresh header on every navigation.
import { captureEvent } from '../lib/analytics.js';
import { searchCopy } from '../lib/searchCopy.mjs';

const LOCALE_STORAGE_KEY = 'site-lang';
const SUPPORTED_LOCALES = ['en', 'de', 'es', 'pt', 'hi'];

const header = () => document.querySelector('[data-site-header]');
const mobileMenu = () => document.querySelector('[data-mobile-menu]');
const versionOf = (el) => el?.dataset.navigationVersion || '';

function menuOpened(menuName, surface, trigger, itemCount) {
  captureEvent('navigation_menu_opened', {
    menu_name: menuName,
    navigation_surface: surface,
    navigation_trigger: trigger,
    navigation_item_count: itemCount,
    navigation_schema_version: versionOf(header()),
  });
}

// ---- Theme -------------------------------------------------------------------
function currentTheme() {
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}

function syncThemeButtons() {
  const translations = {
    en: ['Switch to light mode', 'Switch to dark mode'],
    de: ['Hellen Modus wählen', 'Dunklen Modus wählen'],
    es: ['Cambiar al modo claro', 'Cambiar al modo oscuro'],
    pt: ['Ativar modo claro', 'Ativar modo escuro'],
    hi: ['लाइट मोड चालू करें', 'डार्क मोड चालू करें'],
  };
  const light = currentTheme() === 'light';
  const label = (translations[document.documentElement.lang] || translations.en)[Number(light)];
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#f8fafc' : '#0a0a0a');
  document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
  });
}

function toggleTheme() {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  const root = document.documentElement;
  root.setAttribute('data-theme', next);
  root.classList.toggle('dark', next === 'dark');
  root.classList.toggle('light', next === 'light');
  try {
    localStorage.setItem('toft-theme', next);
  } catch {}
  syncThemeButtons();
  captureEvent('theme_toggled', { theme: next });
}

// ---- Language ----------------------------------------------------------------
function chooseLanguage(code) {
  const locale = header()?.dataset.locale || 'en';
  captureEvent('language_switch', { previous_language: locale, next_language: code });
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, code);
    localStorage.removeItem('preferredLang');
  } catch {}
  const basePath = window.location.pathname.replace(/^\/(en|de|es|pt|hi)(\/|$)/, '/');
  if (/^\/video\/[^/]+\/?$/.test(basePath)) {
    const alternate = document.querySelector(`link[rel="alternate"][hreflang="${code}"]`);
    window.location.href = alternate ? new URL(alternate.href).pathname : code === 'en' ? basePath : `/${code}/videos/`;
    return;
  }
  if (code !== 'en' && basePath === '/markdown-shelf/') {
    window.location.href = '/' + code + '/projects/#markdown-shelf';
    return;
  }
  // Keep translated showcase routes; other guides return to the translated index.
  const translatedProject = /^\/projects\/(?:wild-rebellion|monstrum-world|ironvane-chronicle|lilly)\/?$/.test(basePath);
  const localePath = /^\/projects\/[^/]+\/?$/.test(basePath) && !translatedProject ? '/projects/' : basePath || '/';
  const destination = code === 'en' ? basePath || '/' : `/${code}${localePath}`;
  if (basePath === '/') {
    document.dispatchEvent(new CustomEvent('home:language', { detail: { code } }));
    window.location.href = destination + location.search + location.hash;
    return;
  }
  window.location.href = destination + (localePath === basePath ? location.search + location.hash : '');
}

// ---- Disclosure helpers ------------------------------------------------------
function setOpen(button, panel, open) {
  button.setAttribute('aria-expanded', String(open));
  panel.hidden = !open;
}

function closeLanguage() {
  const panel = document.querySelector('[data-language-panel]');
  const button = document.querySelector('[data-language-button]');
  if (button && panel && !panel.hidden) setOpen(button, panel, false);
}

// A single, flat site directory on both desktop and mobile. The native
// dialog keeps the rest of the page inert and handles keyboard focus.
function setMobileMenu(open, { track = true } = {}) {
  const drawer = mobileMenu();
  const toggle = document.querySelector('[data-mobile-menu-open]');
  if (!drawer || !toggle || open === drawer.open) return;
  if (open) {
    closeLanguage();
    const surface = matchMedia('(min-width: 1280px)').matches ? 'desktop' : 'mobile';
    const links = drawer.querySelectorAll('[data-navigation-item]');
    for (const link of links) link.dataset.navigationSurface = surface;
    drawer.showModal();
    if (track) menuOpened('primary', surface, 'click', links.length);
  } else {
    drawer.close();
  }
  toggle.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
}

// ---- Search ------------------------------------------------------------------
let searchModalPromise;
let searchOpen = false;

async function openSearch(trigger) {
  if (searchOpen) return;
  searchOpen = true;
  closeLanguage();
  setMobileMenu(false, { track: false });
  captureEvent('search_opened', { search_surface: 'site_modal', trigger });
  const returnFocus = document.activeElement;
  try {
    searchModalPromise ||= import('./SearchModal.js');
    const { openSearchModal } = await searchModalPromise;
    openSearchModal({
      onClose: () => {
        searchOpen = false;
        if (returnFocus instanceof HTMLElement && returnFocus.isConnected) returnFocus.focus();
      },
    });
  } catch (error) {
    searchModalPromise = undefined;
    window.posthog?.captureException?.(error, { search_surface: 'site_modal' });
    captureEvent('search_load_failed', { search_surface: 'site_modal' });
    showSearchUnavailable(() => {
      searchOpen = false;
    });
  }
}

function showSearchUnavailable(onClose) {
  const t = searchCopy(header()?.dataset.locale);
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', t.unavailable);
  dialog.className = 'm-auto w-[min(90%,42rem)] rounded-lg border border-neutral-700 bg-neutral-900 p-6 text-white backdrop:bg-black/70';
  dialog.innerHTML = `
    <p role="alert">${t.error}</p>
    <div class="mt-4 flex flex-wrap gap-4">
      <a href="${t.page}" class="underline">${t.more}</a>
      <button type="button" data-reload class="underline">${t.reload}</button>
      <button type="button" data-close autofocus class="underline">${t.close}</button>
    </div>`;
  const close = () => {
    dialog.close();
    dialog.remove();
    document.removeEventListener('astro:before-swap', close);
    onClose();
  };
  dialog.querySelector('[data-reload]').addEventListener('click', () => window.location.reload());
  dialog.querySelector('[data-close]').addEventListener('click', close);
  dialog.addEventListener('cancel', close);
  document.addEventListener('astro:before-swap', close, { once: true });
  document.body.append(dialog);
  dialog.showModal();
}

// ---- Global listeners (attached once) ----------------------------------------
document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;

  if (target.closest('[data-theme-toggle]')) return toggleTheme();
  if (target.closest('[data-search-open]')) return void openSearch('button');
  if (target.closest('[data-mobile-menu-open]')) return setMobileMenu(!mobileMenu()?.open);
  if (target.closest('[data-mobile-menu-close]')) return setMobileMenu(false);

  const choice = target.closest('[data-language-choice]');
  if (choice) return chooseLanguage(choice.dataset.languageChoice);

  const languageButton = target.closest('[data-language-button]');
  if (languageButton) {
    const panel = document.querySelector('[data-language-panel]');
    return setOpen(languageButton, panel, panel.hidden);
  }

  if (target.closest('[data-nav-close]')) {
    closeLanguage();
    setMobileMenu(false, { track: false });
  }
  if (target === mobileMenu()) {
    const rect = target.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) setMobileMenu(false);
  }
});

document.addEventListener('pointerdown', (event) => {
  if (!event.target.closest?.('[data-language-button],[data-language-panel]')) closeLanguage();
});
document.addEventListener('focusin', (event) => {
  if (!event.target.closest?.('[data-language-button],[data-language-panel]')) closeLanguage();
});
document.addEventListener('keydown', (event) => {
  const target = event.target instanceof HTMLElement ? event.target : null;
  const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (!searchOpen) openSearch('keyboard');
    return;
  }
  if (event.key === '/' && !typing && !searchOpen) {
    event.preventDefault();
    openSearch('keyboard');
    return;
  }
  if (event.key === 'Escape') {
    if (mobileMenu()?.open) {
      event.preventDefault();
      setMobileMenu(false);
    } else if (document.querySelector('[data-language-button][aria-expanded="true"]')) {
      closeLanguage();
      document.querySelector('[data-language-button]')?.focus();
    }
  }
});

let scrolled = null;
function syncScrolled() {
  const el = header();
  if (!el) return;
  const next = window.scrollY > 20;
  if (next === scrolled && el.dataset.scrollState) return;
  scrolled = next;
  el.dataset.scrollState = next ? 'scrolled' : 'top';
  el.classList.toggle('border-neutral-800', next);
  el.classList.toggle('bg-neutral-950/95', next);
  el.classList.toggle('backdrop-blur-md', next);
  el.classList.toggle('border-transparent', !next);
  el.classList.toggle('bg-neutral-950/75', !next);
  el.classList.toggle('backdrop-blur-sm', !next);
}
window.addEventListener('scroll', syncScrolled, { passive: true });

// ---- Per-page wiring -----------------------------------------------------------
function setupHeader() {
  const el = header();
  if (!el || el.dataset.headerReady) return;
  scrolled = null;
  syncScrolled();
  syncThemeButtons();
  document.body.style.overflow = '';

  mobileMenu()?.addEventListener('close', (event) => {
    // Native close events are queued. A quick reopen must keep the page locked.
    if (event.currentTarget.open || !el.isConnected) return;
    el.querySelector('[data-mobile-menu-open]')?.setAttribute('aria-expanded', 'false');
    if (!searchOpen) document.body.style.overflow = '';
  });

  const locale = el.dataset.locale || 'en';
  let storedLocale = null;
  try {
    storedLocale = localStorage.getItem(LOCALE_STORAGE_KEY);
  } catch {}
  if (window.location.pathname === '/' && storedLocale && storedLocale !== 'en' && SUPPORTED_LOCALES.includes(storedLocale)) {
    window.location.replace(`/${storedLocale}/${location.search}${location.hash}`);
    return;
  }

  captureEvent('navigation_header_viewed', {
    navigation_surface: window.matchMedia('(min-width: 1280px)').matches ? 'desktop' : 'mobile',
    navigation_schema_version: versionOf(el),
    navigation_top_level_items: 7,
    navigation_menu_groups: 3,
    navigation_language: locale,
    navigation_test_id: el.dataset.navigationTestId || '',
    navigation_test_variant: el.dataset.navigationTestVariant || '',
  });
  el.dataset.headerReady = 'true';
}

setupHeader();
document.addEventListener('astro:page-load', setupHeader);

// Keep the active palette through ClientRouter swaps, before the incoming page paints.
document.addEventListener('astro:before-swap', (event) => {
  const root = event.newDocument.documentElement;
  const theme = currentTheme();
  root.dataset.theme = theme;
  root.classList.toggle('dark', theme === 'dark');
  root.classList.toggle('light', theme === 'light');
});
