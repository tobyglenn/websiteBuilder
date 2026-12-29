import { imageVariants } from '../lib/imageVariants.mjs';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';

const copy = {
  en: {title:'Fitness tech. Real experience.', intro:'Independent reviews of smart gyms, wearables and the training behind them.', gyms:'Compare smart gyms', wearables:'Compare wearables', reviews:'Latest reviews', pick:'This week’s pick', read:'Read the review'},
  es: {title:'Tecnología fitness. Experiencia real.', intro:'Análisis independientes de gimnasios inteligentes, wearables y el entrenamiento con ellos.', gyms:'Comparar gimnasios', wearables:'Comparar wearables', reviews:'Últimos análisis', pick:'La selección de esta semana', read:'Leer el análisis'},
  de: {title:'Fitness-Technik. Echte Erfahrung.', intro:'Unabhängige Tests von smarten Heimstudios, Wearables und dem Training damit.', gyms:'Heimstudios vergleichen', wearables:'Wearables vergleichen', reviews:'Aktuelle Tests', pick:'Tipp der Woche', read:'Test lesen'},
  pt: {title:'Tecnologia fitness. Experiência real.', intro:'Análises independentes de academias inteligentes, wearables e do treino com eles.', gyms:'Comparar academias', wearables:'Comparar wearables', reviews:'Análises recentes', pick:'A escolha desta semana', read:'Ler a análise'},
  hi: {title:'फिटनेस तकनीक। असली अनुभव।', intro:'स्मार्ट होम जिम, वियरेबल और उनके साथ प्रशिक्षण की स्वतंत्र समीक्षाएँ।', gyms:'स्मार्ट जिम की तुलना', wearables:'वियरेबल की तुलना', reviews:'नई समीक्षाएँ', pick:'इस हफ़्ते की पसंद', read:'समीक्षा पढ़ें'},
};

const rotation = {
  en: ['Highlights','Previous story','Next story','Pause rotation','Resume rotation','Lilly’s world','From her drawings to Wild Racing','Training tools','Plan a Speediance workout in Open GM','On GitHub','Markdown Shelf for Mac','Open the guide'],
  es: ['Destacados','Historia anterior','Historia siguiente','Pausar rotación','Reanudar rotación','El mundo de Lilly','De sus dibujos a Wild Racing','Entrenamiento','Planifica tu sesión de Speediance en Open GM','En GitHub','Markdown Shelf para Mac','Abrir la guía'],
  de: ['Empfehlungen','Zurück','Weiter','Wechsel pausieren','Wechsel fortsetzen','Lillys Welt','Von ihren Zeichnungen zu Wild Racing','Training','Speediance-Training mit Open GM planen','Auf GitHub','Markdown Shelf für Mac','Anleitung öffnen'],
  pt: ['Destaques','História anterior','Próxima história','Pausar rotação','Retomar rotação','O mundo da Lilly','Dos desenhos a Wild Racing','Treino','Planeje um treino Speediance no Open GM','No GitHub','Markdown Shelf para Mac','Abrir guia'],
  hi: ['खास पेशकश','पिछली कहानी','अगली कहानी','बदलाव रोकें','बदलाव फिर शुरू करें','लिली की दुनिया','उसकी ड्रॉइंग से Wild Racing तक','ट्रेनिंग','Open GM में Speediance वर्कआउट बनाएँ','GitHub पर','Mac के लिए Markdown Shelf','गाइड खोलें'],
};

export default function Hero({lang='en', feature}) {
  const t=copy[lang] || copy.en;
  const apps = feature.slug === 'pogo-fleet-pokemon-go-automation-mac-windows';
  const downloads = { en: 'See apps and downloads', es: 'Ver aplicaciones y descargas', de: 'Apps und Downloads', pt: 'Ver aplicativos e downloads', hi: 'ऐप और डाउनलोड देखें' };
  const prefix=lang==='en'?'':`/${lang}`;
  const [label, prev, next, pause, play, story, drawings, training, plan, github, editor, guide] = rotation[lang] || rotation.en;
  const items = [
    {...feature, label:t.pick, cta:apps ? downloads[lang] || downloads.en : t.read},
    {label:story, title:drawings, cta:guide, slug:'lilly', href:`${prefix}/projects/lilly/`, image:'/images/projects/lilly/UkcXWnEO6jc.jpg'},
    {label:training, title:plan, cta:'Open GM', slug:'open-gm', href:'/open-gm/', image:'/images/projects/open-gm/hero.png'},
    {label:github, title:editor, cta:guide, slug:'markdown-shelf', href:'/markdown-shelf/', image:'/images/projects/markdown-shelf/mac-editor.webp'},
  ];
  return <section className="home-intro" data-page-intro data-homepage-section="weekly-pick" data-homepage-title="Compact introduction and weekly pick" data-homepage-purpose="orientation">
    <div className="home-intro-grid">
      <div className="home-intro-copy">
        <h1 data-page-title className="text-2xl font-bold">{t.title}</h1>
        <p>{t.intro}</p>
        <nav className="home-intro-links" aria-label={t.title}>
          <a className="home-compare-link" href={`${prefix}/compare/`} data-analytics-event="content_card_click" data-analytics-content-type="comparison" data-analytics-content-slug="gym" data-analytics-position="homepage_intro">{t.gyms} <ArrowRight size={16} aria-hidden="true" /></a>
          <a className="home-compare-link" href={`${prefix}/compare/#wearables`} data-analytics-event="content_card_click" data-analytics-content-type="comparison" data-analytics-content-slug="wearables" data-analytics-position="homepage_intro">{t.wearables} <ArrowRight size={16} aria-hidden="true" /></a>
        </nav>
      </div>
      <div className="spotlight" data-spotlight="" role="region" aria-label={label}>
        <div className="spotlight-items">
          {items.map((item,i) => {
            const variant = item.responsiveImage || imageVariants(item.image, '104px');
            return <a key={item.slug} href={item.href} data-astro-reload={item.slug === 'open-gm' ? '' : undefined} className="weekly-pick-card" data-slide="" data-analytics-event="content_card_click" data-analytics-content-type={i ? 'project' : 'blog'} data-analytics-position={i ? 'homepage_spotlight' : 'homepage_weekly_pick'} data-analytics-content-slug={item.slug} data-analytics-content-title={item.title} data-analytics-item-position={i + 1}>
              <img src={item.image} srcSet={variant.srcset} sizes={variant.sizes} alt="" width="104" height="96" loading={i ? 'lazy' : 'eager'} decoding="async" />
              <article data-weekly-pick={item.week}>
                <p className="weekly-pick-label">{item.label}</p>
                <h2>{item.title}</h2>
                <span>{item.cta} <ArrowRight size={14} aria-hidden="true" /></span>
              </article>
            </a>;
          })}
        </div>
        <div data-spotlight-controls="" className="spotlight-controls" hidden>
          <button type="button" aria-label={prev} data-prev=""><ChevronLeft size={17} /></button>
          <button type="button" aria-label={pause} data-pause={pause} data-play={play}><Pause size={14} /><Play size={14} /></button>
          <button type="button" aria-label={next} data-next=""><ChevronRight size={17} /></button>
        </div>
      </div>
    </div>
  </section>;
}
