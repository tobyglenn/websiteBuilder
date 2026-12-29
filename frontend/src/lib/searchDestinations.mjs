import { isAppPath, projectGuide, projectLaunch } from './projectRoutes.mjs';

// A direct route can be used before the full-text index has loaded. Keep
// static resources at the apex and localize just the pages that exist.
const labels = {
  en: ['Contact', 'About', 'Start Here', 'Projects', 'Games', 'Round timer', 'Training tools', 'Projects on GitHub', 'Move my diary', 'Move my journal'],
  de: ['Kontakt', 'Über mich', 'Hier starten', 'Projekte', 'Spiele', 'Rundentimer', 'Trainingstools', 'Projekte auf GitHub', 'Ernährungstagebuch übertragen', 'Trainingsjournal übertragen'],
  es: ['Contacto', 'Acerca de', 'Empieza aquí', 'Proyectos', 'Juegos', 'Temporizador de asaltos', 'Herramientas de entrenamiento', 'Proyectos en GitHub', 'Trasladar mi diario de comida', 'Trasladar mi registro de entrenamiento'],
  pt: ['Contato', 'Sobre', 'Comece aqui', 'Projetos', 'Jogos', 'Cronômetro de rounds', 'Ferramentas de treino', 'Projetos no GitHub', 'Transferir meu diário alimentar', 'Transferir meu registro de treinos'],
  hi: ['संपर्क', 'परिचय', 'यहाँ से शुरू करें', 'प्रोजेक्ट', 'गेम', 'राउंड टाइमर', 'ट्रेनिंग टूल', 'GitHub पर प्रोजेक्ट', 'अपनी फ़ूड डायरी लाएँ', 'अपना ट्रेनिंग लॉग लाएँ'],
};

const normalize = value => value.toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/gu, '').replace(/[-_\s]+/g, '').trim();

function routes(locale) {
  const t = labels[locale];
  const prefix = locale === 'en' ? '' : '/' + locale;
  const projects = prefix + '/projects/';
  return [
    ...['contact', 'about', 'start-here', 'projects', 'games'].map((slug, i) =>
      [slug, t[i], prefix + '/' + slug + '/', slug, labels.en[i]]),
    ['nutritrack', 'NutriTrack', projectLaunch('nutritrack'), 'nutratrack', 'neutral track', 'nutrition tracker', 'calories', 'calorías', 'Kalorien', 'कैलोरी', 'food diary', 'macros', 'barcode', 'meal log'],
    ['bjj-buddy', 'BJJ Buddy', projectLaunch('bjj-buddy'), 'jiu-jitsu', 'jiujitsu', 'grappling', 'training log', 'bjj journal'],
    ['open-gm', 'Open GM', projectLaunch('open-gm'), 'Speediance login', 'Speediance sign in', 'Gym Monster', 'iniciar sesión en Speediance', 'entrar no Speediance', 'Speediance anmelden', 'Speediance लॉगिन', 'workout calendar'],
    ['round-timer', 'BJJ Buddy · ' + t[5], '/bjj-buddy/#timer', 'bjj timer', 'round timer', 'stopwatch', 'cronómetro', 'timer', 'टाइमर'],
    ['training-tools', t[6], projects + '#apps', 'apps', 'training tools'],
    ['lilly', 'Lilly Plays', projectGuide('lilly', locale), 'Lily', 'Lily plays', 'Lilly Axolotl', 'family videos'],
    ['github', t[7], projects + '?q=github', 'github', 'open source', 'source code', 'repositories'],
    ['wild-rebellion', 'Wild Racing', projectGuide('wild-rebellion', locale), 'wild rebellion', 'roblox'],
    ['monstrum-world', 'Monstrum World', projectGuide('monstrum-world', locale), 'roblox'],
    ['ironvane-chronicle', 'Ironvane Chronicle', projectGuide('ironvane-chronicle', locale), 'roblox'],
    ['pokemon-go-automation', 'PoGO Fleet', projectGuide('pokemon-go-automation'), 'pokemon go', 'pokemon automation'],
    ['markdown-shelf', 'Markdown Shelf', projectGuide('markdown-shelf'), 'markdwn shlf', 'markdown reader'],
    ['mma-rpg', 'MMA RPG', projectLaunch('mma-rpg')],
    ['gridbound-realms', 'Gridbound Realms', projectLaunch('gridbound-realms')],
    ['one-peter-memory', '1 Peter Memory Trainer', projectLaunch('one-peter-memory'), 'scripture', 'one peter'],
    ['diary-transfer', t[8], projectGuide('nutritrack') + '#transfer', 'nutritrack transfer', 'import diary', 'nutritrack backup'],
    ['journal-transfer', t[9], projectGuide('bjj-buddy') + '#transfer', 'bjj transfer', 'import journal', 'bjj backup'],
  ];
}

export function searchDestinations(query, language = 'en') {
  const term = normalize(query);
  if (term.length < 2) return [];
  const locale = Object.hasOwn(labels, language) ? language : 'en';
  return routes(locale).flatMap(([slug, title, url, ...aliases]) => {
    const names = [slug, title, ...aliases].map(normalize);
    const rank = names.includes(term) ? 0 : names.some(name => name.startsWith(term)) ? 1
      : names.some(name => name.includes(term)) ? 2 : 3;
    return rank < 3 ? [{ slug, title, url, rank }] : [];
  }).sort((a, b) => a.rank - b.rank).slice(0, 6)
    .map(({ slug, title, url }) => ({ slug, title, url }));
}

export function suggestedDestinations(language = 'en') {
  return ['Open GM', 'BJJ Buddy', 'NutriTrack', 'Lilly', 'GitHub']
    .map(query => searchDestinations(query, language)[0]);
}

export const appLinkAttribute = url => isAppPath(url) ? ' data-astro-reload' : '';
