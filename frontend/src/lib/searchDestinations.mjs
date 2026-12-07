// All three destinations have static pages in every supported locale.
const labels = {
  en: ['Contact', 'About', 'Start Here'],
  de: ['Kontakt', 'Über mich', 'Hier starten'],
  es: ['Contacto', 'Acerca de', 'Empieza aquí'],
  pt: ['Contato', 'Sobre', 'Comece aqui'],
  hi: ['संपर्क', 'परिचय', 'यहाँ से शुरू करें'],
};
const slugs = ['contact', 'about', 'start-here'];

export function searchDestinations(query, language = 'en') {
  const locale = Object.hasOwn(labels, language) ? language : 'en';
  const normalize = value => value.toLocaleLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[-\s]+/g, ' ').trim();
  const term = normalize(query);
  if (term.length < 2) return [];
  return slugs.flatMap((slug, index) => {
    const names = [slug, labels.en[index], labels[locale][index]];
    if (!names.some(name => normalize(name).includes(term))) return [];
    return [{ title: labels[locale][index], slug, url: `${locale === 'en' ? '' : `/${locale}`}/${slug}/` }];
  });
}
