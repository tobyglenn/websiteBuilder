const messages = {
  en: ['Search', 'Close search', 'Clear search', 'Search apps, pages, posts and videos', 'Quick links', 'Searching…', 'No results found for', 'Try different keywords', 'See all results', 'Articles', 'Videos', 'Full search is unavailable right now.', 'Open search page', 'Apps and pages', 'Search unavailable', 'Reload'],
  de: ['Suche', 'Suche schließen', 'Eingabe löschen', 'Apps, Seiten, Beiträge und Videos suchen', 'Direkt zu', 'Suche läuft…', 'Keine Treffer für', 'Versuche andere Suchbegriffe', 'Alle Ergebnisse anzeigen', 'Artikel', 'Videos', 'Die Volltextsuche ist gerade nicht verfügbar.', 'Suchseite öffnen', 'Apps und Seiten', 'Suche nicht verfügbar', 'Neu laden'],
  es: ['Buscar', 'Cerrar búsqueda', 'Borrar búsqueda', 'Buscar apps, páginas, artículos y vídeos', 'Accesos directos', 'Buscando…', 'Sin resultados para', 'Prueba con otras palabras', 'Ver todos los resultados', 'Artículos', 'Vídeos', 'La búsqueda completa no está disponible en este momento.', 'Abrir página de búsqueda', 'Apps y páginas', 'Búsqueda no disponible', 'Volver a cargar'],
  pt: ['Buscar', 'Fechar busca', 'Limpar busca', 'Buscar apps, páginas, artigos e vídeos', 'Acesso rápido', 'Buscando…', 'Nenhum resultado para', 'Tente outras palavras', 'Ver todos os resultados', 'Artigos', 'Vídeos', 'A busca completa está indisponível no momento.', 'Abrir página de busca', 'Apps e páginas', 'Busca indisponível', 'Recarregar'],
  hi: ['खोज', 'खोज बंद करें', 'खोज साफ़ करें', 'ऐप, पेज, लेख और वीडियो खोजें', 'सीधे जाएँ', 'खोज जारी है…', 'कोई परिणाम नहीं मिला', 'दूसरे शब्द आज़माएँ', 'सभी परिणाम देखें', 'लेख', 'वीडियो', 'अभी सभी सामग्री नहीं खोजी जा सकती।', 'खोज पेज खोलें', 'ऐप और पेज', 'खोज उपलब्ध नहीं है', 'फिर से लोड करें'],
};

export function searchCopy(language) {
  const locale = Object.hasOwn(messages, language) ? language : 'en';
  const [title, close, clear, label, quick, loading, empty, retry, all, articles, videos, error, more, destinations, unavailable, reload] = messages[locale];
  const page = locale === 'en' ? '/search/' : '/' + locale + '/search/';
  return { title, close, clear, label, quick, loading, empty, retry, all, articles, videos, error, more, destinations, unavailable, reload, page };
}
