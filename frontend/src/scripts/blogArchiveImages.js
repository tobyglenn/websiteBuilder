// A failed srcset candidate does not automatically fall back to the original src.
function repairThumbnail(image) {
  if (image.srcset && image.getAttribute('src')) {
    image.removeAttribute('srcset');
    image.removeAttribute('sizes');
    return;
  }

  // Keep the article link usable even when its original artwork is unavailable.
  const title = image.ownerDocument.createElement('span');
  title.textContent = image.alt || image.parentElement?.getAttribute('aria-label');
  title.className = 'relative z-10 flex h-full items-center justify-center overflow-hidden bg-neutral-800 p-2 text-center text-xs font-semibold text-neutral-300';
  image.replaceWith(title);
}

const observed = new WeakSet();

export function watchArchiveImages(root) {
  for (const image of root.querySelectorAll('[data-post-card] img')) {
    if (observed.has(image)) continue;
    observed.add(image);
    image.addEventListener('error', () => repairThumbnail(image));
    // An eager or cached request can fail before the module runs.
    if (image.complete && !image.naturalWidth && image.currentSrc) repairThumbnail(image);
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('astro:page-load', () => watchArchiveImages(document));
  watchArchiveImages(document);
}
