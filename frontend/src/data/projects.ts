import { gameBySlug, releasesFor } from '../lib/gameJournal.mjs';
import { macDownload, repository as shelfRepository, stores } from './markdownShelf';
import { projectGuide } from '../lib/projectRoutes.mjs';
import releases from './projectReleases.json';
export type ProjectLink = { label: string; href: string };
export type ProjectFeature = { title: string; description: string };
export type ProjectImage = {
  src: string;
  alt: string;
  caption?: string;
  aspect?: 'video' | 'square' | 'portrait' | 'wide';
};

export type ProjectEpisode = {
  number?: string | number;
  title: string;
  subtitle?: string;
  description: string;
  youtubeId?: string;
  youtubeUrl?: string;
  isShort?: boolean;
  thumbnail?: string;
  highlights?: string[];
};

export type ProjectCharacter = {
  name: string;
  role: string;
  description: string;
  image?: string;
  voiceActor?: string;
};

export type ProjectGalleryItem = {
  src: string;
  alt: string;
  title: string;
  description: string;
};

export type ProjectUpdate = {
  date: string;
  title: string;
  description: string;
};

export type Project = {
  slug: string;
  title: string;
  status: string;
  description: string;
  tags: string[];
  overview: string[];
  features: ProjectFeature[];
  steps: ProjectFeature[];
  notes: string;
  links: ProjectLink[];
  heroImage?: ProjectImage;
  featuredYoutubeId?: string;
  episodes?: ProjectEpisode[];
  characters?: ProjectCharacter[];
  gallery?: ProjectGalleryItem[];
  productionNotes?: { title: string; content: string }[];
  updates?: ProjectUpdate[];
};

// Public source only. Device inventories, machine addresses and account data
// belong in the automation project's external private configuration directory.
export const pokemonRepository = 'https://github.com/tobyglenn/pokemon-go-automation';
// Projects with a page of their own. Their cards link there, and no
// /projects/<slug>/ guide is generated for them.
export const standalonePages: Record<string, string> = { 'markdown-shelf': '/markdown-shelf/' };
export const projectHref = projectGuide;

// All catalog surfaces consume the same editorial records as the game pages.
function gameProject(slug: string): Project {
  const game = gameBySlug(slug);
  if (!game) throw new Error(`Unknown game showcase: ${slug}`);
  return {
    slug, title: game.title, status: 'Live', description: game.summary,
    tags: ['Roblox', slug === 'wild-rebellion' ? 'Family adventure' : 'Monster raising', 'Development journal'],
    overview: game.intro, heroImage: game.hero,
    features: game.features.map(feature => ({title:feature.title,description:feature.text})),
    steps: game.steps.map(([title,description]) => ({title,description})),
    notes: 'Explore the game guide for gameplay, development stories, and dated release updates.',
    links: [{label:'Play on Roblox',href:`https://www.roblox.com/games/${game.placeId}/`}],
    updates: releasesFor(slug).map(entry => ({date:entry.date,title:entry.title,description:entry.summary})),
  };
}

export const projectGroups: { id: string; eyebrow: string; title: string; description: string; projects: Project[] }[] = [
  {
    id: 'apps', eyebrow: 'Apps', title: 'Training and nutrition tools',
    description: 'Fitness utilities for remembering what happened in training and keeping everyday habits visible.',
    projects: [
      {
        slug: 'open-gm', title: 'Open GM', status: 'Beta',
        description: 'Control a Speediance Gym Monster by voice, plan and review your workouts, and skip the rests. Free and open source, for Mac, Windows, iPhone, Android and the web.',
        tags: ['Speediance', 'Gym Monster', 'Voice control', 'Mac', 'Windows', 'iPhone', 'Android'],
        heroImage: {
          src: '/images/projects/open-gm/hero.png',
          alt: 'Open GM workout history and progress dashboard',
          caption: 'The web app with sample workouts. The Mac, Windows and phone apps have the same training pages.',
        },
        overview: [
          'Open GM is an independent companion for Speediance Gym Monster owners. The apps talk to the machine over your own Wi-Fi, so you can change the weight without walking to the screen.',
          'The web app is for your training records. It cannot reach the machine or change your Speediance account.',
        ],
        features: [
          { title: 'Change the weight by voice', description: 'Say “add five”, “set the weight to 40” or “switch to chains”. Speech is understood on your own Mac or phone.' },
          { title: 'Auto Skip Rest', description: 'When the rest screen appears, Open GM presses End rest and your workout moves on.' },
          { title: 'Your training in one place', description: 'Plan workouts, review sets, check progress and log meals from the Hub on your phone. Speediance syncs supported workouts and history. Local entries stay on the selected Hub.' },
          { title: 'On the machine’s own screen', description: 'Show a stats bar, your notes and your last weights over the Speediance app while you lift.' },
          { title: 'A microphone that stays on the machine', description: 'Set up the optional M5Stack StickS3 with a USB host capable Android device or the direct Mac download. The mobile remote can use your phone’s microphone without a Stick.' },
        ],
        steps: [
          { title: 'Get the app', description: 'Choose a desktop download or the mobile beta. Open your Hub to plan a workout or try the demo with sample data.' },
          { title: 'Connect your Gym Monster', description: 'Only machine control needs the Helper. Follow the setup guide on your device and check the machine address before pairing.' },
          { title: 'Try it with a light weight', description: 'Commands change real resistance. Keep the machine’s own off control within reach.' },
        ],
        updates: [
          { date: releases['open-gm'].published, title: `Open GM ${releases['open-gm'].version} for Mac and Windows`, description: 'See the public release notes for installation instructions, system requirements and the latest changes.' },
        ],
        notes: 'Open GM is a community project, not a Speediance product. The installed apps keep your data on your own devices and sign in to Speediance directly. The website uses a separate account service that can only read your data and cannot reach the machine.',
        links: [
          { label: 'Open the web app', href: '/open-gm/' },
          { label: 'Release notes and all downloads', href: 'https://github.com/tobyglenn/open-gm/releases/latest' },
          { label: 'Source code on GitHub', href: 'https://github.com/tobyglenn/open-gm' },
          { label: 'Everything you can say', href: 'https://github.com/tobyglenn/open-gm/blob/main/docs/VOICE_COMMANDS.md' },
          { label: 'What works and what is unproven', href: 'https://github.com/tobyglenn/open-gm/blob/main/docs/PARITY_MATRIX.md' },
          { label: 'Report a problem', href: 'https://github.com/tobyglenn/open-gm/issues' },
          { label: 'App privacy policy', href: '/projects/open-gm/privacy/' },
        ],
      },
      {
        slug: 'nutritrack', title: 'NutriTrack', status: 'Web app',
        description: 'Log a meal by portion, save recipes and compare your calories, protein and hydration across the week.',
        tags: ['Food diary', 'Recipes', 'Nutrition'],
        heroImage: {
          src: '/images/projects/nutritrack/hero.png',
          alt: 'NutriTrack food diary with daily energy and nutrient totals',
          caption: 'The food diary shows how each serving changes the day’s totals.',
        },
        overview: [
          'Start with what you actually ate. Look up a food, choose a portion or enter grams, and see the calories and nutrients change before you save it.',
          'For a batch of soup or a regular breakfast, save the ingredients as a recipe. Divide the batch into servings once, then log your portion next time.',
        ],
        features: [
          { title: 'Search without a connection', description: 'Search 5,795 USDA foods offline. When online, search Open Food Facts for packaged products and compare the result with the label.' },
          { title: 'Keep your usual meals close', description: 'Create recipes for the dishes you cook regularly and adjust the number of servings for each meal.' },
          { title: 'Review a week', description: 'Check daily totals against the goals you set. A day you did not log is a gap in your records.' },
        ],
        steps: [
          { title: 'Set your targets', description: 'Choose your daily goals. The targets are yours to change as your needs change.' },
          { title: 'Add the first meal', description: 'Select the day and meal, find a food and check its portion size. Add the amount you ate.' },
          { title: 'Keep a copy', description: 'Export a private backup before clearing storage or moving to another browser or phone. Import it on the new device.' },
        ],
        notes: 'NutriTrack stores your diary on this device. Online food searches contact the product database. Food composition values are estimates and may differ from the label on your package.',
        links: [
          { label: 'Open NutriTrack', href: '/nutritrack/' },
          { label: 'USDA food database', href: 'https://fdc.nal.usda.gov/' },
          { label: 'Open Food Facts', href: 'https://world.openfoodfacts.org/' },
        ],
      },
      {
        slug: 'bjj-buddy', title: 'BJJ Buddy', status: 'Web app',
        description: 'Log rounds while the details are fresh. Pick a technique to drill, set the timer and review your time on the mat.',
        tags: ['Jiu-jitsu', 'Training log', 'Drills'],
        heroImage: {
          src: '/images/projects/bjj-buddy/hero.png',
          alt: 'BJJ Buddy training journal with mat time and recent sessions',
          caption: 'A private training journal for classes, drills and sparring.',
        },
        overview: [
          'Which sweep worked today? What kept going wrong in half guard? Write the answer before you leave the academy and turn it into a specific goal for the next round.',
        ],
        features: [
          { title: 'A useful session log', description: 'Record time, partners, techniques and notes. Go back to a session to correct a detail or review what worked.' },
          { title: 'A library for drilling', description: 'Browse 150 techniques by name or position. Revisit an instructional video, plan a drill and use the round timer on the mat.' },
          { title: 'Optional session sync', description: 'Use a local guest journal or verify your email and switch on sync on each device. Only training sessions sync, including partner names and notes.' },
        ],
        steps: [
          { title: 'Start as a guest', description: 'Log a class without creating an account. Keep a note of one position that gave you trouble.' },
          { title: 'Choose your next drill', description: 'Search for that position in the library. Bring one technique into your next practice.' },
          { title: 'Move an existing journal', description: 'Export your data from the old journal and import the file here. For cloud sessions, sign in to the same verified account and enable sync.' },
        ],
        notes: 'Guest journals stay in the browser. Keep a private export before clearing site data. Deleting a synced session affects the other devices using that account.',
        links: [
          { label: 'Open BJJ Buddy', href: '/bjj-buddy/' },
          { label: 'Watch the build', href: '/video/MsdQU6uuHaE/' },
        ],
      },
    ],
  },
  {
    id: 'writing', eyebrow: 'Writing', title: 'Writing and reading tools',
    description: 'Apps for writing documents on a Mac and reading them on other devices.',
    projects: [
      {
        // The full guide is src/pages/markdown-shelf.astro.
        slug: 'markdown-shelf', title: 'Markdown Shelf', status: stores.find((s) => s.id === 'mac-app-store')?.url ? 'On the Mac App Store' : 'Mac App Store coming soon',
        description: 'Download the free Mac editor from GitHub and see the finished page as you type. The iOS and Android readers will follow.',
        tags: ['Markdown', 'macOS', 'MIT license'],
        heroImage: {
          src: '/images/projects/markdown-shelf/mac-editor.webp',
          alt: 'Markdown Shelf on a Mac, with Markdown on the left and the finished page on the right',
        },
        overview: [], features: [], steps: [], notes: '',
        links: [{ label: 'Download for Mac from GitHub', href: macDownload }, { label: 'GitHub', href: shelfRepository }],
      },
    ],
  },
  {
    id: 'automation', eyebrow: 'Automation', title: 'Connected devices',
    description: 'Desktop apps and Python workflows for connected phones.',
    projects: [{
      slug: 'pokemon-go-automation', title: 'PoGO Fleet', status: 'Open source',
      description: 'Run Pokémon GO routines on connected phones from a Mac or Windows PC. Preview a daily routine, choose devices and follow each run from one screen.',
      tags: ['PoGO Fleet', 'Python', 'Mac', 'Windows', 'Android', 'iOS'],
      heroImage: {
        src: '/images/projects/pokemon-go-automation/hero.png',
        alt: 'Physical device running automated Pokémon GO Battle League combat sequence',
        caption: 'Live physical device running automated GO Battle League matches, move timing, and charged attacks via ADB.',
        aspect: 'portrait',
      },
      gallery: [
        {
          src: '/images/projects/pokemon-go-automation/battle_shield.png',
          alt: 'Automated protect shield activation during GO Battle League combat',
          title: 'Shield Timing & Defense',
          description: 'Sub-pixel template matching and frame timing to trigger defensive protect shields against incoming opponent charged moves.',
        },
        {
          src: '/images/projects/pokemon-go-automation/battle_charge.png',
          alt: 'Charged move execution with combat feedback and stat debuff detection',
          title: 'Charged Attack Execution',
          description: 'Real-time optical frame evaluation detecting super-effective multipliers, charged move mini-game swiping, and stat changes.',
        },
        {
          src: '/images/projects/pokemon-go-automation/battle_party.png',
          alt: 'Automated battle party selection for Competitors Cup',
          title: 'Party Selection & Matchmaking',
          description: 'Automated league navigation, party composition verification, and match queuing without manual inputs.',
        },
      ],
      overview: [
        'This project brings the repetitive parts of my daily Pokémon GO routine into a unified Python automation toolkit. A concise set of named commands coordinates gift sending, friend code queuing, GO Battle League matches, peer-to-peer trading, bulk transfers, and berry feeding across tethered devices.',
        'The public architecture separates reusable device-interaction logic from private credentials. You supply your own device identifiers, screen resolutions, and friend lists. The codebase provides the complete execution pipeline so another developer or AI coding agent can reproduce the setup on independent hardware.',
      ],
      features: [
        { title: 'One entry point per job', description: 'Descriptive Python entry points route directly into platform-specific Android (ADB) and iOS workers rather than burying execution in an unmaintainable monolith.' },
        { title: 'A shared fleet layer', description: 'Device discovery, battery thresholds, readiness checks, and optional remote-machine dispatch operate independently from game-specific loops.' },
        { title: 'Private configuration by design', description: 'Device serials, machine IPs, account tokens, friend lists, and execution logs stay strictly within private configuration directories, using generic templates in version control.' },
        { title: 'Inspectable execution plans', description: 'Running any command with --plan previews device routing, screen coordinates, and target counts without touching physical game state.' },
      ],
      steps: [
        { title: 'Install the package and device tools', description: 'Set up Python dependencies and verify ADB connectivity for Android devices or the documented WebDriverAgent connection for iOS hardware.' },
        { title: 'Create your private inventory', description: 'Copy pokemon-fleet.example.yaml into ~/.config/pokemon-go-automation/ and map your connected device serials and screen calibrations.' },
        { title: 'Check readiness and review a plan', description: 'Run python fleet.py status to verify battery and connection health, then execute your target command with --plan.' },
        { title: 'Run and inspect physical results', description: 'Execute live workflows with small batches while monitoring the physical screen to verify gesture alignment and network latency tolerances.' },
      ],
      productionNotes: [
        { title: 'Sub-Pixel Optical Verification', content: 'Rather than blindly sending tap events on fixed timers, the pipeline samples screen frames using fast ADB framebuffer grabs, applying OpenCV template matching to confirm animations completed.' },
        { title: 'Fleet Health & Thermal Throttling', content: 'Devices run prolonged background batches. The fleet monitor polls battery levels and CPU temperatures, inserting cool-down intervals when thermal throttling threatens frame rates.' },
      ],
      notes: 'These workflows interact directly with the Pokémon GO interface on physical hardware. Screen layouts, game updates, and network lag can alter timing. Always review proposed trades and transfers with --plan prior to live runs.',
      links: [{ label: 'Browse the source on GitHub', href: pokemonRepository }],
    }],
  },
  {
    // The header menu's Roblox Games item links to /projects/#games.
    id: 'games', eyebrow: 'Roblox', title: 'Roblox games & worlds',
    description: 'Multiplayer 3D games engineered in native Luau with Rojo and Open Cloud—spanning open-world family adventures, dark fantasy action-RPGs, and creature raising.',
    projects: [
      gameProject('wild-rebellion'),
      {
        slug: 'ironvane-chronicle',
        title: 'Ironvane: The Iron Chronicle',
        status: 'Live',
        description: 'An immersive dark fantasy action-RPG on Roblox featuring a 15-chapter campaign, 15-wave survival arena, fortress conquest, and timed parry combat.',
        tags: ['Roblox', 'Luau', 'Dark Fantasy', 'Action RPG', 'Combat', 'Campaign'],
        heroImage: {
          src: '/images/projects/ironvane-chronicle/hero.webp',
          alt: 'Lord Aldric defending the sea-cliff fortress of Aldenmoor in Ironvane',
          caption: 'Third-person dark fantasy combat inside the sea-cliff stronghold of Aldenmoor.',
          aspect: 'wide',
        },
        overview: [
          'Ironvane: The Iron Chronicle brings the dark fantasy universe of the Crossfire / IronVane series into a high-stakes, visceral 3D action-RPG on Roblox. Built natively in Luau with Rojo, the game adapts the cinematic lore into responsive third-person combat with timed parries, multi-hit combos, and epic siege warfare.',
          'Players take up arms as Lord Aldric Vane or Lady Seraphine Vane across three distinct game modes: a 15-chapter canonical story campaign, the 15-wave gladiatorial Iron Gauntlet, and full-scale Castle Siege fortress conquest with real-time squad deployment and gate destruction.',
        ],
        features: [
          { title: '15-Chapter Canonical Campaign', description: 'Fight through Aldenmoor fortress, snowy mountain passes, subterranean vaults, and the First Table beneath the Imperial Throne across 15 scripted episodes.' },
          { title: 'Precision Combat & Timed Parries', description: 'Fluid 3-hit combo chains with guaranteed critical finishers, evasive directional dashes, and a 0.28-second parry window that staggers enemies and deflects 100% of damage.' },
          { title: 'Two Distinct Hero Playstyles', description: 'Wield Lord Aldric’s heavy broadsword and 85% damage mitigation tower shield, or Lady Seraphine’s agile dual-dagger flurry with accelerated health regeneration.' },
          { title: 'The Iron Gauntlet (Survival Arena)', description: 'Survive 15 escalating waves of hostile factions, including Usurper Malachar, the Ancient Vault Golem, and the Imperial Champion, supported by tactical arena elixir runes.' },
          { title: 'Castle Siege & Fortress Warfare', description: 'Command Allied Citadel forces against Dread Bastion in two-sided war, spending battlefield gold to deploy infantry squads, archer batteries, royal knights, and battering rams.' },
          { title: '20-Level Armory & Cloud Progression', description: 'Level up from recruit to champion with persistent DataStore saves, unlocking 6 weapon classes, 5 armor sets, and 4 shield tiers.' },
        ],
        steps: [
          { title: 'Select your hero archetype', description: 'Choose Lord Aldric for balanced heavy defense and high mitigation, or Lady Seraphine for fast-paced dual-blade mobility.' },
          { title: 'Master the parry and combo timing', description: 'Time your right-click / LT block within 0.28s of an attack to stagger bosses, then follow up with a 3-hit combo cleave.' },
          { title: 'Battle through the 15-episode campaign', description: 'Follow chapter markers, escort AI allies (Seraphine, Cael, Wren), and liberate key strongholds from traitor forces.' },
          { title: 'Lead your siege battalions', description: 'In Fortress Conquest, earn battlefield gold ticks, deploy battering rams to breach Dread Bastion, and slay the Bastion Warlord.' },
        ],
        characters: [
          { name: 'Lord Aldric Vane', role: 'The Iron Vanguard', description: 'Castellan of Aldenmoor, wielding a heavy iron broadsword and tower shield with impenetrable defensive parries.' },
          { name: 'Lady Seraphine Vane', role: 'The Unbroken Blade', description: 'High-mobility skirmisher equipped with rapid dual daggers, evasive dashes, and rapid health recovery.' },
          { name: 'Cael', role: 'Courtyard Defender', description: 'Veteran arms master who fights shoulder-to-shoulder with Aldric in the armory courtyard during Episode 6.' },
          { name: 'Wren', role: 'Vanguard Infiltrator', description: 'Agile scout who joins the vanguard during the sea-swept chapel assault in Episode 13.' },
        ],
        gallery: [
          {
            src: '/images/projects/ironvane-chronicle/icon.webp',
            alt: 'House Vane heraldic crest and official game emblem',
            title: 'House Vane Crest & Armory Insignia',
            description: 'The canonical sigil of House Vane, representing the defensive bulwark against imperial betrayal.',
          },
        ],
        productionNotes: [
          { title: 'Native Luau & Rojo Workflow', content: 'Compiled from modular Luau source trees with automated test suites verifying persistence, state machines, and dungeon boundary physics.' },
          { title: '15-Track Preloaded Audio Suite', content: 'Features 15 preloaded orchestral score cues from ACE-Step alongside custom combat SFX including metallic parry clangs, shield impacts, and evasive swooshes.' },
          { title: 'Rigorous 148-Check QA Verification', content: 'Thoroughly validated across 148 automated and playability checks, ensuring clean character collision, camera framing, and responsive mobile and gamepad controls.' },
        ],
        updates: [
          { date: 'Oct 2026', title: 'New key art live on the Roblox game page', description: 'Fresh thumbnails cleared moderation and are now showing publicly, led by the knight-before-the-burning-fortress key art.' },
          { date: 'Oct 2026', title: 'Ratings and store pages refreshed', description: 'The maturity questionnaire was retaken — now rated Minimal with no age restriction — and the store pages were rewritten with new descriptions and badges.' },
        ],
        notes: 'Ironvane: The Iron Chronicle is published on Roblox (Universe 10768035372, Place 127416728674621). Supports up to 4 players per server.',
        links: [
          { label: 'Play Ironvane on Roblox', href: 'https://www.roblox.com/games/127416728674621/Ironvane-The-Iron-Chronicle' },
          { label: 'Watch IronVane Story on YouTube', href: 'https://www.youtube.com/@IronVaneStory/videos' },
        ],
      },
      gameProject('monstrum-world'),
    ],
  },
  {
    id: 'opus-games', eyebrow: 'Opus 4.x', title: 'Opus 4.x games',
    description: 'Browser games built around fighting, tactics, and the choices that make a round interesting.',
    projects: [
      {
        slug: 'mma-rpg', title: 'MMA RPG', status: 'Live',
        description: 'Fight through a back alley in real time. Use a jab to make space, time a takedown and look for a submission.',
        tags: ['Fighting', 'RPG', 'Solo', 'Phaser', 'Browser game'],
        heroImage: {
          src: '/images/projects/mma-rpg/hero.png',
          alt: 'A blue fighter in the middle of the arena faces three opponents.',
          caption: 'You control the fighter in blue. Circle toward one opponent so the other two have farther to travel.',
          aspect: 'wide',
        },
        overview: [
          'The first fight starts in Alley Entrance. Everyone moves at once, so the space behind you matters as much as the opponent in front. Leave yourself a way out before you throw the first punch.',
          'A jab is a quick way to test your reach. For a longer exchange, close the gap and try a takedown. If it lands, the controls change to ground strikes, position changes and submissions.',
        ],
        features: [
          { title: 'Choose a fighting style', description: 'The Aggressor trades defense for power. The Guardian favors counters, the Technician rewards combinations and the Hybrid gives a small bonus across the board.' },
          { title: 'Watch the stamina bar', description: 'The STA bar shows how much effort you have left. Back out of range between attacks so you have enough stamina for the next exchange.' },
          { title: 'Read the ground position', description: 'Check the position and timer after a takedown. A better position can open up a new submission before time runs out.' },
          { title: 'Explore the exits', description: 'Clear the room to open the doors. From Alley Entrance, head right to the Side Alley or up toward the Storage Area.' },
        ],
        steps: [
          { title: 'Start a solo run', description: 'Tap Play or press Enter. When Choose Your Creed appears, pick The Hybrid for a balanced first attempt.' },
          { title: 'Land one jab', description: 'Move with WASD or the on-screen D-pad. Approach one opponent, press J or tap Jab, then step back.' },
          { title: 'Try a takedown', description: 'Get close again and press L or tap Takedown. On the ground, follow the new action labels. If the opponent stops your shot, make space and try again.' },
        ],
        productionNotes: [
          { title: 'Phaser and touch controls', content: 'Phaser runs the fight and draws the arena. The mobile D-pad and action buttons sit over the game and change with your position.' },
        ],
        notes: 'This browser edition is single-player. Your choices and saved progress stay in this browser on this device. Clearing site data removes them.',
        links: [
          { label: 'Play MMA RPG', href: '/mma-rpg/' },
          { label: 'Source on GitHub', href: 'https://github.com/clawdassistant85-netizen/mma-rpg/tree/371e009c4b25926e8b27e3379fdb9772c1659270' },
        ],
      },
      {
        slug: 'gridbound-realms', title: 'Gridbound Realms', status: 'Live',
        description: 'Lead a small squad across an 8-by-10 board. Play the campaign alone, share it with a friend or face off on one screen.',
        tags: ['Strategy', 'Tactics', 'Turn-based', 'Local multiplayer', 'Browser game'],
        heroImage: {
          src: '/images/projects/gridbound-realms/hero.png',
          alt: 'Blue outlines show where Shadow can move in the first battle, with the action buttons to the right.',
          caption: 'Shadow can reach any tile outlined in blue this turn. The solid blue squares are water, so plan a route around them.',
          aspect: 'wide',
        },
        overview: [
          'First Steps gives you one swordsman, Shadow, and one enemy, the Grunt. Shadow can move five squares but can only attack from a neighboring tile. Your first decision is where to end the move.',
          'The Grunt stays put. Use that to line up an approach through the trees, then move next to the Grunt and attack on the same turn. A win unlocks the Ranger for the next battle.',
        ],
        features: [
          { title: 'Plan a turn', description: 'Move highlights reachable tiles. Attack lights up when a target is in range. Wait takes a defensive stance and ends the turn.' },
          { title: 'Follow the campaign', description: 'First Steps teaches movement. Ambush asks you to defeat every enemy. In the third battle, the Brute is your target.' },
          { title: 'Share a squad', description: 'Local Co-op uses the campaign on one device. The first map has one player unit. As the squad grows, pass control according to the P1 and P2 badges.' },
          { title: 'Play head-to-head', description: 'Local Versus opens Mirror Clash with three units per side. Both players use the same screen and the match leaves your campaign save alone.' },
        ],
        steps: [
          { title: 'Find Shadow', description: 'Start in Solo. Look for the blue P1 badge near the top left. On a phone, scroll below the board to find Move, Attack, Wait and Special.' },
          { title: 'Line up with the Grunt', description: 'Choose Move, then select the sixth tile from the left in the third row from the top. Choose Wait to finish the turn.' },
          { title: 'Attack from the forest', description: 'On your next turn, move to the dark green tile directly above the Grunt. Choose Attack and select the Grunt. The Battle Log shows each hit and counterattack.' },
        ],
        productionNotes: [
          { title: 'A board built for touch and keyboard', content: 'Each tile is a button. Tap a tile or use the arrow keys and Enter. Keyboard shortcuts are M for Move, A for Attack, W for Wait and S for Special. Esc cancels a selection.' },
        ],
        notes: 'Solo and Local Co-op share one campaign save in this browser. Save keeps your squad and campaign progress. Reopening the game starts the current battle from its starting positions.',
        links: [
          { label: 'Play Gridbound Realms', href: '/gridbound-realms/' },
          { label: 'Source on GitHub', href: 'https://github.com/clawdassistant85-netizen/gridbound-realms/tree/dd1a7870182fc5e298a83f948d791bcdfd9b7539' },
        ],
      },
    ],
  },
  {
    id: 'video', eyebrow: 'Video', title: 'Video channels and creative work',
    description: 'Family videos and story series, each with its own format, editing choices, and publishing rhythm.',
    projects: [
      {
        slug: 'lilly', title: 'Lilly Plays', status: 'Active',
        description: 'Lilly drew Axi, an axolotl with a whole world of friends. Watch her explain the characters, see them in Wild Rebellion and race them in Wild Racing.',
        tags: ['YouTube', 'Gaming', 'Family Adventures', 'Minecraft', 'Roblox', 'Shorts'],
        heroImage: {
          src: '/images/projects/lilly/hyCx56KkakE.jpg',
          alt: 'Axi and friends face a cobra in the glowing caves of the Snake Den',
          caption: 'Shadows in the Snake Den, the fifth episode of Wild Rebellion.',
          aspect: 'wide',
        },
        featuredYoutubeId: 'hyCx56KkakE',
        episodes: [
          {
            number: 'Full Episode',
            title: 'Minecraft Building Chaos with My Little Sister!',
            subtitle: 'Sister Gaming in Creative Mode',
            youtubeId: 'E3wFSxmlb4I',
            youtubeUrl: 'https://youtu.be/E3wFSxmlb4I',
            description: 'Lilly and her little sister Maggie explore village shops, hunt for furniture, get hilariously "broke" in Minecraft, and build a colorful new house with a vibrant purple roof.',
            highlights: [
              '12 Chapter markers including "Village House Hunt", "Maggie Broke the House", and "Doors, Windows and a Purple Roof"',
              'Lilly’s camera in the corner so you can see her reactions',
            ],
          },
          {
            number: 'Full Episode',
            title: '99 Nights in Roblox with Lilly',
            subtitle: 'Survival Challenge',
            youtubeId: '23YyhwIoWbE',
            youtubeUrl: 'https://www.youtube.com/watch?v=23YyhwIoWbE',
            description: 'Lilly tackles the intense 99 Nights survival challenge in Roblox, managing resources, barricading against night monsters, and delivering live tactical commentary.',
            highlights: [
              'Live gameplay commentary with genuine, unscripted reactions',
              'Shelter fortification and resource strategy',
              'Parent-friendly editing preserving Lilly’s authentic personality',
            ],
          },
          {
            number: 'Family Special',
            title: 'Meeting Pet Axolotls: Dot and Strawberry',
            subtitle: 'Real-Life Pet Care Showcase',
            description: 'A family documentary episode introducing Lilly’s real pet axolotls Dot (who glows under blacklight!) and Strawberry, detailing their chilled tank setup, gravel vacuuming, and feeding habits.',
            highlights: [
              'Live blacklight fluorescence demonstration of Dot',
              'Tank chiller setup and gravel vacuum routine',
              'Pet personality breakdown and care guide',
            ],
          },
          {
            number: 'Short #1',
            title: 'One Minecraft Shopping Trip Left Me Broke',
            subtitle: 'Shorts Release',
            isShort: true,
            youtubeId: 'Vd9IPl49Oho',
            youtubeUrl: 'https://www.youtube.com/shorts/Vd9IPl49Oho',
            description: 'Maggie and Lilly go on an emergency furniture run in the village and realize emeralds disappear much faster than expected.',
          },
          {
            number: 'Short #2',
            title: 'My Sister Told Me Not to Look Inside Her Minecraft House',
            subtitle: 'Shorts Release',
            isShort: true,
            youtubeId: 'IgUvDyW_IAg',
            youtubeUrl: 'https://www.youtube.com/shorts/IgUvDyW_IAg',
            description: 'The hilarious reveal of Maggie’s secret interior architectural choices that left Lilly completely speechless.',
          },
          {
            number: 'Short #3',
            title: 'This Delivery Blocked My Minecraft Front Door',
            subtitle: 'Shorts Release',
            isShort: true,
            youtubeId: 'JLQd7OuqnHM',
            youtubeUrl: 'https://www.youtube.com/shorts/JLQd7OuqnHM',
            description: 'A delivery drop right in the entrance doorway turns a routine supply check into total doorway gridlock.',
          },
          {
            number: 'Short #4',
            title: 'She Broke the Front Door and Wants a New House',
            subtitle: 'Shorts Release',
            isShort: true,
            youtubeId: 'EQNxSwLybH0',
            youtubeUrl: 'https://www.youtube.com/shorts/EQNxSwLybH0',
            description: 'When accidental demolition strikes the main entrance, Maggie proposes moving into a brand-new house.',
          },
          {
            number: 'Short #5',
            title: 'I Told My Sister to Stay Away From the Candy Shop',
            subtitle: 'Shorts Release',
            isShort: true,
            youtubeId: 'Ya3Hr9tPk9w',
            youtubeUrl: 'https://www.youtube.com/shorts/Ya3Hr9tPk9w',
            description: 'Explicit warnings about the village candy store go unheeded with predictable, comedic consequences.',
          },
        ],
        overview: [
          'Lilly’s drawings became the characters in Wild Rebellion. Follow her ideas from a sketch to an episode, then take the wheel in Wild Racing.',
        ],
        features: [], steps: [],
        notes: 'Lilly Plays also follows Lilly and Maggie through Minecraft builds, Roblox adventures and life with their axolotls.',
        links: [
          { label: "Watch Lilly's Channel on YouTube", href: 'https://www.youtube.com/channel/UC7ZfdS-b0zU-cE8Ie6NZVlQ' },
          { label: 'Explore Wild Racing', href: '/projects/wild-rebellion/' },
          { label: 'Follow on TikTok', href: 'https://www.tiktok.com/@lillyaxolotl' },
        ],
      },
      {
        slug: 'ironvane', title: 'IronVane', status: 'Active',
        description: 'The Crossfire / IronVane story channel, with an ongoing episode run centered on Ceryn and Talya.',
        tags: ['YouTube', 'Story', 'AI Video', 'FLUX.1', 'Dark Fantasy', 'Ken Burns'],
        heroImage: {
          src: '/images/projects/ironvane/hero.jpg',
          alt: 'Commander Aldric in formal armor from Crossfire Episode 13',
          caption: 'Commander Aldric inside the Aldenmoor council chambers, rendered via FLUX.1 with cinematic lighting.',
          aspect: 'wide',
        },
        featuredYoutubeId: 'Unlyz4mYDVA',
        characters: [
          { name: 'Ceryn', role: 'Protagonist / Wandering Blade', image: '/images/projects/ironvane/ceryn.png', description: 'A solitary swordswoman bound by an ancient oath, navigating the collapsing borders between provincial warlords.' },
          { name: 'Aldric', role: 'Castellan of Aldenmoor', image: '/images/projects/ironvane/aldric.png', voiceActor: 'en-US-BrianNeural', description: 'A battle-hardened commander who must make the bitter tactical decisions that preserve what remains of the realm.' },
          { name: 'Seraphine', role: 'Scholar & Mystic', image: '/images/projects/ironvane/seraphine.png', description: 'Keeper of suppressed archival ledgers, uncovering systemic treason within the inner court.' },
          { name: 'Lyra', role: 'Scout & Vanguard Archer', image: '/images/projects/ironvane/lyra.png', description: 'Sharp-eyed border scout who tracks troop movements through treacherous mountain passes.' },
          { name: 'Galven', role: 'Veteran Shield-Captain', image: '/images/projects/ironvane/galven.png', description: 'The steady frontline anchor whose loyalty to his soldiers often conflicts with high command.' },
          { name: 'Wren', role: 'Infiltrator', image: '/images/projects/ironvane/wren.png', description: 'A ghost in the shadows who specializes in silent reconnaissance and covert extractions.' },
        ],
        episodes: [
          {
            number: 'Episode 13',
            title: "CROSSFIRE — Episode 13: Ceryn's Road",
            subtitle: 'The Chapel That Remembered',
            youtubeId: 'Unlyz4mYDVA',
            youtubeUrl: 'https://www.youtube.com/watch?v=Unlyz4mYDVA',
            description: 'Ceryn reaches the forgotten chapel ruins where ancient vows and scarred memories collide. Old loyalties fracture under the revelation of what truly happened during the siege.',
            highlights: [
              'Climactic emotional confrontation in the ruined chapel',
              'Multi-voice ensemble dialogue between Aldric and Ceryn',
              'High-density visual storytelling with 100+ unique FLUX scenes',
            ],
          },
          {
            number: 'Episode 10b',
            title: 'Episode 10: The Choice That Costs Least',
            subtitle: 'The Bleeding Ledger',
            youtubeId: 'dBeK6U-YAfE',
            youtubeUrl: 'https://www.youtube.com/watch?v=dBeK6U-YAfE',
            description: 'Surrounded by superior hostile forces, Aldric is forced to weigh the tactical survival of his vanguard against civilian lives in a chilling moral dilemma.',
            highlights: [
              'Tactical war council sequence',
              'Deep character development for the Aldenmoor officer corps',
              'Narrated in the canonical British baritone',
            ],
          },
          {
            number: 'Episode 11',
            title: 'Episode 11: The Second Hand',
            subtitle: 'Court Politics & Shadow Treason',
            youtubeId: 's1Ij6ICq1lQ',
            youtubeUrl: 'https://www.youtube.com/watch?v=s1Ij6ICq1lQ',
            description: 'Behind the battle lines, Seraphine uncovers ledger tampering that proves the siege was engineered from within the imperial capital.',
            highlights: [
              'Espionage and investigative pacing',
              'Archival lore expansion of the IronVane universe',
            ],
          },
          {
            number: 'Episode 12',
            title: 'Episode 12: The Room With No Door',
            subtitle: 'The Sealed Vault',
            youtubeId: 'jTe2d1NU6FE',
            youtubeUrl: 'https://www.youtube.com/watch?v=jTe2d1NU6FE',
            description: 'Trapped inside a subterranean stone sanctum, the squad must decipher ancient pre-Aldenmoor inscriptions before the air runs out.',
            highlights: [
              'Claustrophobic tension and ancient mystery',
              'Dynamic Ken Burns focal pulls across detailed stone carvings',
            ],
          },
          {
            number: 'Episode 15',
            title: 'Episode 15: The Table Beneath the Throne',
            subtitle: 'The Shadow Council',
            youtubeId: 'kzDlgCfPnOk',
            youtubeUrl: 'https://www.youtube.com/watch?v=kzDlgCfPnOk',
            description: 'Confronting the conspirators in the subterranean crypt beneath the capital, where lineage and illegitimacy are laid bare before drawn blades.',
            highlights: [
              'High political drama and impending civil war',
              'Orchestral musical score integration',
            ],
          },
          {
            number: 'Episode 2',
            title: 'Episode 2: The Siege of Aldenmoor',
            subtitle: 'The Fall of the Wall',
            youtubeId: 'DT-co7MkzaY',
            youtubeUrl: 'https://www.youtube.com/watch?v=DT-co7MkzaY',
            description: 'The opening assault that shattered a decade of uneasy peace, thrusting Ceryn into the heart of the Crossfire conflict.',
            highlights: [
              'Epic siege imagery and smoke-filled ramparts',
              'The catalyst that sets the entire 16-episode saga in motion',
            ],
          },
        ],
        overview: [
          'IronVane is a serialized dark-fantasy story-video project published on the Crossfire / IronVane channel. Spanning an ongoing 16-episode run, the narrative follows Ceryn, Commander Aldric, and Seraphine through political betrayal, military sieges, and ancient mystical legacies.',
          'The project represents an advanced blend of long-form literary screenwriting and AI video generation. Its core engineering challenge is visual and auditory continuity: maintaining consistent character faces, costumes, lighting palettes, and vocal identities across hundreds of generated scenes per episode.',
        ],
        features: [
          { title: 'Continuing Episodic Narrative', description: 'Episodes are not standalone clips; they form a tightly plotted serialized saga with consequence, character death, and shifting alliances.' },
          { title: 'Strict Character Continuity', description: 'Curated character reference portraits and tuned FLUX prompts ensure that characters remain instantly recognizable across varied lighting and angles.' },
          { title: 'Cinematic Ken Burns Assembly', description: 'Rather than erratic AI video morphing, production pairs high-resolution still scenes with precise, cinematic pans, zooms, and focal shifts.' },
          { title: 'Multi-Voice Ensemble Cast', description: 'Narrated by the canonical en-GB-RyanNeural voice with distinct neural voice actors assigned to key roles like Commander Aldric.' },
        ],
        steps: [
          { title: 'Scriptwriting & Narration Synthesis', description: 'Draft multi-voice character scripts with speaker tags, synthesized via Edge-TTS with customized rate and pitch calibrations.' },
          { title: 'Distributed FLUX Image Generation', description: 'Generate high-resolution scenes across our M3 Ultra, M4 Max, and DGX Spark CUDA cluster (at 3 seconds per step).' },
          { title: 'Automated 1.2x Preflight Validation', description: 'Run automated checks confirming scene count exceeds narration segments by at least 1.2x to eliminate visual repetition.' },
          { title: 'Assembly & Master Render', description: 'Assemble scenes into Final 1080p25 Ken Burns sequences with synchronized subtitle burns, sound design, and YouTube metadata.' },
        ],
        productionNotes: [
          { title: 'Dual-Mac & DGX Spark Render Fleet', content: 'Image generation is distributed across an M3 Ultra (96GB), an M4 Max (64GB), and a DGX Spark CUDA cluster (running at ~3s per step), generating thousands of candidate frames for every script.' },
          { title: 'Ken Burns Motion & Temporal Matching', content: 'Stills are brought to life using custom-tuned Ken Burns camera pans, zooms, and rack-focus simulations matched to speech cadences.' },
          { title: 'The Canonical Narrator & Ensemble Voice Cast', content: 'Narrated by the iconic en-GB-RyanNeural (-12% rate, -8Hz pitch) alongside dedicated character voices like en-US-BrianNeural for Commander Aldric.' },
          { title: 'The 1.2× Scene Buffer Preflight Gate', content: 'Our automated preflight check verifies that scene count exceeds narration segments by at least 1.2× to ensure no visual repetition during multi-minute monologues.' },
        ],
        notes: 'The IronVane story is actively released on YouTube at @IronVaneStory. The channel video archive is the canonical source for all 16 episodes.',
        links: [
          { label: 'Watch IronVane on YouTube', href: 'https://www.youtube.com/@IronVaneStory/videos' },
          { label: 'Channel Home', href: 'https://www.youtube.com/@IronVaneStory' },
        ],
      },
      {
        slug: 'liminal', title: 'Liminal', status: 'Archived',
        description: 'A supernatural comedy set at a seaside inn. Production is paused, with released episodes available to watch.',
        tags: ['YouTube', 'Comedy', 'Archived', 'Supernatural', 'Anime', 'FLUX LoRA'],
        heroImage: {
          src: '/images/projects/liminal/hero.jpg',
          alt: 'The Wayward Inn seaside exterior in morning light',
          caption: 'The Wayward Inn perched along the misty coast, setting the stage for supernatural seaside comedy.',
          aspect: 'wide',
        },
        featuredYoutubeId: 'Vo_LQS1ubWc',
        gallery: [
          {
            src: '/images/projects/liminal/inn_night.jpg',
            alt: 'The Wayward Inn illuminated at night under supernatural lantern glow',
            title: 'The Wayward Inn (Night)',
            description: 'The seaside inn illuminated under mystical lanterns, where spectral guests begin their evening festivities.',
          },
        ],
        characters: [
          { name: 'Yuki', role: 'Kitsune Spirit & Self-Appointed Landlord', image: '/images/projects/liminal/yuki.png', description: 'A mischievous nine-tailed fox spirit with an insatiable appetite for sweet red bean buns and creating supernatural misunderstandings.' },
          { name: 'Kai', role: 'Mortal Innkeeper', image: '/images/projects/liminal/kai.png', description: 'The deadpan human manager trying to balance lodging ledgers while spectral apparitions take over the bathhouses.' },
          { name: 'Tanaka', role: 'Exasperated Regular Guest', image: '/images/projects/liminal/tanaka.png', description: 'A stressed corporate salaryman who booked a quiet coastal holiday and keeps waking up to find yokai floating over his futon.' },
        ],
        episodes: [
          {
            number: 'Episode 5',
            title: 'Episode 5: The Beach Inspection',
            subtitle: 'Maritime Health & Safety vs. Eldritch Spirits',
            youtubeId: 'Vo_LQS1ubWc',
            youtubeUrl: 'https://www.youtube.com/watch?v=Vo_LQS1ubWc',
            description: 'A municipal health inspector threatens to revoke the inn’s operating permit unless Kai can explain why the hot springs are glowing purple and speaking in riddles, while Yuki attempts to disguise demonic entities as pool floats.',
            highlights: [
              'High-stakes comedic dialogue and deadpan delivery',
              'Anime-inspired visual gags and expressive character LoRA shots',
              'Full Ken Burns pan sequences across the sunny coastal beachfront',
            ],
          },
          {
            number: 'Episode 1',
            title: 'Episode 1: The Fox Who Fell From the Sky',
            subtitle: 'The Inheritance',
            youtubeId: '597CdkCMXFo',
            youtubeUrl: 'https://www.youtube.com/watch?v=597CdkCMXFo',
            description: 'Kai arrives at his newly inherited seaside inn expecting a quiet retirement, only for a kitsune spirit to crash through the cedar roof and demand back rent.',
            highlights: [
              'Series premiere establishing the supernatural seaside premise',
              'First appearance of Yuki and Kai’s dry comedic banter',
            ],
          },
          {
            number: 'Episode 2',
            title: 'Episode 2: The Umbrella That Rose Through The Plumbing',
            subtitle: 'Tsukumogami Trouble',
            youtubeId: 'iUtARa3mxKI',
            youtubeUrl: 'https://www.youtube.com/watch?v=iUtARa3mxKI',
            description: 'A century-old sentient umbrella clogs the main pipes, forcing Kai into delicate diplomatic negotiations in the wet crawlspace.',
            highlights: [
              'Crawlspace ghost diplomacy',
              'Classic Japanese folklore reimagined with dry workplace humor',
            ],
          },
          {
            number: 'Episode 3',
            title: 'Episode 3: The Cat Who Hated Being A Cat',
            subtitle: 'Bakeneko Demands',
            youtubeId: 'QAWF4u5MkhI',
            youtubeUrl: 'https://www.youtube.com/watch?v=QAWF4u5MkhI',
            description: 'A shapeshifting cat spirit occupies the best parlor sofa and refuses to leave until served heated cushions and artisanal sashimi.',
            highlights: [
              'Parlor room standoff',
              'Tanaka’s first nervous breakdown',
            ],
          },
          {
            number: 'Episode 4',
            title: 'Episode 4: The Axolotl Who Came Up Through The Koi Pond',
            subtitle: 'Pond Intruder',
            youtubeId: 'Ib2ZjOwVecY',
            youtubeUrl: 'https://www.youtube.com/watch?v=Ib2ZjOwVecY',
            description: 'A giant mystical axolotl moves into the tranquil garden koi pond, baffling the local tourism board and captivating the staff.',
            highlights: [
              'Garden pond transformation',
              'Whimsical aquatic creature design',
            ],
          },
        ],
        overview: [
          'Liminal is a supernatural anime-inspired comedy series set at The Wayward Inn, a creaky coastal ryokan situated right on the threshold between the human world and the spirit realm.',
          'The series explores workplace comedy under absurd supernatural circumstances. Mortal manager Kai tries to keep the lights on and the guests alive, while nine-tailed kitsune Yuki treats the historic inn as her personal amusement park. While production is currently paused, the released 8-episode run remains an engaging showcase of AI character consistency and comedic timing.',
        ],
        features: [
          { title: 'A Distinctive Contained Setting', description: 'The coastal ryokan provides a cozy recurring backdrop for folklore chaos, bathhouse disasters, and beachfront comedy.' },
          { title: 'Custom Trained LoRA Character Models', description: 'Character designs for Yuki, Kai, and Tanaka were trained into dedicated FLUX LoRAs to ensure facial and silhouette consistency across all 8 episodes.' },
          { title: 'Warm Storybook British Narration', description: 'Voiced by en-GB-SoniaNeural (+2% rate, -2Hz pitch), creating a delightful stylistic contrast between proper British storytelling and anime slapstick.' },
          { title: 'Preserved Creative Archive', description: 'All released episodes remain preserved and viewable on YouTube as part of our creative video portfolio.' },
        ],
        steps: [
          { title: 'Start with Episode 5: The Beach Inspection', description: 'Watch the flagship episode to experience the series’ full visual and comedic stride.' },
          { title: 'Follow the earlier episodes', description: 'Revisit Episode 1 to see how Kai first inherited the inn and discovered Yuki crashing through the roof.' },
          { title: 'Explore the companion drama IronVane', description: 'Compare Liminal’s comedy tone with the epic dark-fantasy drama of IronVane.' },
        ],
        productionNotes: [
          { title: 'Custom Character LoRA Models', content: 'Trained dedicated FLUX LoRAs on Yuki, Kai, and Tanaka to preserve facial expressions, hair silhouettes, and costume details across hundreds of comedy scenes.' },
          { title: 'Distinct British Female Narrator', content: 'Narrated by en-GB-SoniaNeural (+2% rate, -2Hz pitch), giving the series a warm, witty storybook tone that heightens the comedic contrast.' },
          { title: 'Archived Creative Legacy', content: 'While active production is paused, the 8-episode collection remains an integral part of our creative AI storytelling exploration.' },
        ],
        notes: 'Production on Liminal is currently archived. All released episodes remain available to watch on YouTube.',
        links: [{ label: 'Watch Liminal Episode 5 on YouTube', href: 'https://www.youtube.com/watch?v=Vo_LQS1ubWc' }],
      },
    ],
  },
  {
    id: 'church', eyebrow: 'Church', title: 'Scripture and memory work',
    description: 'Tools for practicing a passage, checking recall, and returning to it over time.',
    projects: [{
      slug: 'one-peter-memory', title: '1 Peter Memory Trainer', status: 'Live',
      description: 'A KJV scripture memorization trainer with audio, disappearing text, recitation checks, and scheduled review.',
      tags: ['Scripture', 'Memorization', 'KJV', 'Web App', 'Edge-TTS'],
      heroImage: {
        src: '/images/projects/one-peter-memory/hero.png',
        alt: '1 Peter Memory Trainer interface with chapter navigation and neural audio narrators',
        caption: 'Interactive scripture memorization tool featuring 24 memory units, echo audio, and blind recitation checks.',
        aspect: 'wide',
      },
      overview: [
        'The 1 Peter Memory Trainer was created for systematic scripture memorization of the complete King James text of 1 Peter, originally developed to prepare for Alert Academy. It splits the epistle’s five chapters into twenty-four bite-sized memory units.',
        'The application employs a proven four-stage cognitive progression: Listen and Read, Vanishing Words, First-Letter Prompts, and Blind Recitation with automated diff checking. Two distinct AI neural voice models provide pitch-perfect auditory repetition.',
      ],
      features: [
        { title: '24 Manageable Memory Units', description: 'Carefully segmented passage units across all 5 chapters, allowing steady daily mastery.' },
        { title: 'Dual Neural Voice Narrators', description: 'Switch between "Aldric Command" (en-US-BrianNeural) and "IronVane Narrator" (en-GB-RyanNeural) for focused auditory repetition.' },
        { title: 'Progressive Vanishing Text', description: 'Gradually hide 25%, 50%, 75%, or 100% of the words to force active recall before attempting recitation.' },
        { title: 'Automated Recitation Diffing', description: 'Type or speak your recitation and instantly see color-coded diffs highlighting missed or transposed words.' },
        { title: 'Local Browser Persistence', description: 'All progress, review queues, and mastery scores are stored securely in local browser storage with zero external tracking.' },
      ],
      steps: [
        { title: 'Select a memory unit', description: 'Choose your chapter and passage, starting with unit 1:1-2 "Scattered and Kept".' },
        { title: 'Listen and echo practice', description: 'Play the neural narration while reading along, then engage the echo loop.' },
        { title: 'Hide words and recite', description: 'Switch on disappearing words to test recall, then submit a typed recitation for instant scoring.' },
        { title: 'Maintain your review queue', description: 'Revisit completed chapters through the scheduled review system to ensure long-term retention.' },
      ],
      productionNotes: [
        { title: 'Pre-Rendered Audio Pipeline', content: 'Every verse unit is pre-rendered into high-fidelity MP3 audio using Edge-TTS models, served directly from static storage without cloud API delays.' },
      ],
      notes: 'The trainer runs entirely in client-side JavaScript. All 24 units across 1 Peter are fully playable right now.',
      links: [{ label: 'Open the 1 Peter Trainer Live', href: '/one-peter-memory/' }],
    }],
  },
];

export const projects = projectGroups.flatMap((group) => group.projects.map((project) => ({ ...project, group: group.eyebrow })));
