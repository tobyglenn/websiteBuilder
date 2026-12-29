// Read the owner's public games from exact Git revisions. Only the browser
// entry points and the assets they reference belong in the Pages artifact.
// Run: npm run games:package -- /path/to/parent/of/both/checkouts
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { transformSync } from 'esbuild';

const sources = {
  'mma-rpg': '371e009c4b25926e8b27e3379fdb9772c1659270',
  'gridbound-realms': 'dd1a7870182fc5e298a83f948d791bcdfd9b7539',
};
const fingerprint = (value) => createHash('sha256').update(value).digest('hex').slice(0, 12);
if (!process.argv[2]) throw new Error('Provide the parent directory of the two game checkouts');

for (const [name, revision] of Object.entries(sources)) {
  const root = resolve(process.argv[2], name);
  const out = resolve(import.meta.dirname, '../public', name);
  const read = (file) => execFileSync('git', ['show', revision + ':' + file], {
    cwd: root, encoding: 'utf8', maxBuffer: 3_000_000,
  });
  const mma = name === 'mma-rpg';
  const title = mma ? 'MMA RPG' : 'Gridbound Realms';
  const banner = '/*! https://github.com/clawdassistant85-netizen/' + name + '/tree/' + revision + ' */\n';
  let html = read('index.html');
  const js = [];
  html = html.replace(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g, (_, src, inline) => {
    if (mma && src?.startsWith('https://cdn.jsdelivr.net/npm/phaser@')) return '';
    if (src && !/^js\/(?:scenes\/)?[\w-]+\.js(?:\?v=\d+)?$/.test(src)) {
      throw new Error('Unreviewed game script: ' + src);
    }
    const file = src ? src.split('?')[0] : 'inline.js';
    // The old ui.js include survived the move to ui-core, ui-layout, ui-meters and ui-settings.
    if (mma && file === 'js/ui.js') return '';
    let script = src ? read(file) : inline;
    // Wins reset the campaign in SaveSystem. The origin also holds other
    // apps' private diaries, preferences and game saves.
    if (mma && file === 'js/enemies-combat.js') {
      if (script.split('localStorage.clear();').length !== 2) throw new Error('Recheck the MMA victory reset');
      script = script.replace('localStorage.clear();', 'clearSaveGame();');
    }
    if (mma && file === 'js/scenes/HUDScene.js') {
      // Phaser scales the canvas as a unit. Wrap in its logical coordinates
      // so narration has the same gutter on a phone and a desktop.
      const message = "this.msgText = this.add.text(CONFIG.CANVAS_W/2, CONFIG.CANVAS_H/2, '', {";
      if (script.split(message).length !== 2) throw new Error('Recheck the MMA message style');
      script = script.replace(message, message + `
        align: 'center', wordWrap: { width: CONFIG.CANVAS_W - 48, useAdvancedWrap: true },`);
    }
    if (mma && file === 'js/ui-layout.js') {
      // The upstream resize handler forces all eight slots visible, even on
      // the ground. Keep its Phaser refresh and let CSS lay out the moves
      // that ui-core and the pause menu actually enable.
      if (!script.includes('var btnW = Math.floor((clWidth - 7 * btnGap) / 8);') || html.includes('id="dom-start-btn"')) {
        throw new Error('Recheck the MMA control layout');
      }
      script = `window.MMA = window.MMA || {};
        window.MMA.UI = window.MMA.UI || {};
        window.MMA.UI.handleResponsiveLayout = function() { window.phaserGame?.scale?.refresh(); };`;
    }
    if (/(?:session|local)Storage\s*\.\s*clear\s*\(/i.test(script)) {
      throw new Error('Game must reset only its own save: ' + file);
    }
    if (file === 'js/scenes/LobbyScene.js') {
      // The public build is single player. Never try the local development room server.
      script = script.replace('var showCoop = isLAN;', 'var showCoop = false;');
    }
    if (!mma && file === 'js/input.js') {
      script = script.replace('handleKeyDown(event) {', `handleKeyDown(event) {
        if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]')) return;
        if (['Enter', ' '].includes(event.key) && event.target.closest?.('button, a')) return;`);
    }
    // Keep global bindings, order and the boundary between classic scripts.
    js.push(transformSync(script, {
      minifyWhitespace: true, target: 'es2022', sourcefile: file,
    }).code);
    return '';
  });
  if (!js.length || /<script\b/i.test(html)) throw new Error('Game script inventory changed');
  if (mma) {
    // The text label changes as the player unlocks moves or changes position.
    html = html.replace(/ aria-label="Slot [1-8]"/g, '');
  } else {
    // Keep the bottom-right cells visible and tappable at every board size.
    const version = html.match(/<div class="version-badge">[^<]+<\/div>/)?.[0];
    if (!version || !html.includes('<span>Battle Log</span>')) throw new Error('Recheck the Gridbound version badge');
    html = html.replace(version, '').replace('<span>Battle Log</span>', '$&' + version);
    // The original settings icon had no handler. Give players instructions
    // without taking them out of the current turn.
    js.push(`document.querySelector('.top-bar__menu').addEventListener('click', () => {
      document.getElementById('how-to-play').showModal();
    });`);
  }
  const game = banner + js.join('\n;\n');
  const rules = read('css/style.css') + `
    .site-return { font: 600 13px/1.2 system-ui,sans-serif; color: #ecf5ff; text-decoration: none;
      min-height:44px; padding:9px 11px; display:inline-flex; align-items:center; gap:.5rem; }
    .site-return:focus-visible { outline: 2px solid #80dbff; outline-offset: -2px; }
    .site-return:hover { text-decoration: underline; }
    button { cursor:pointer; }
    button:disabled { cursor:default; }
    ${mma ? `.site-return { position:fixed; inset:env(safe-area-inset-top,0) auto auto env(safe-area-inset-left,0);
      z-index:40; border-radius:0 0 12px; background:#0a1224d9; }
    body #game-shell {
      width:min(100%,768px,calc((100dvh - var(--header,0px) - var(--footer,0px)) * 768 / 700));
      aspect-ratio:768/700;
    }
    #game-shell #game-container { width:100%; height:100%; }
    #game-shell #game-container canvas { width:100% !important; height:100% !important; }
    @media (min-width:481px) and (pointer:fine) {
      #game-shell .touch-control, #game-shell #mobile-pause-btn { display:none !important; }
      @media (max-width:1000px) {
        html body { --header:48px; padding-top:var(--header); align-items:center; }
      }
    }
    @media (max-width:480px), (pointer:coarse), (pointer:none) {
      html body {
        --edge:max(8px,env(safe-area-inset-left),env(safe-area-inset-right));
        --top:env(safe-area-inset-top,0px);
        --bottom:max(10px,env(safe-area-inset-bottom));
        --pad:clamp(132px,39vw,180px);
        --key:clamp(44px,8.2dvh,60px);
        --bank:max(var(--pad),calc(4 * var(--key) + 18px));
        --rail:0px;
        --header:calc(var(--top) + 48px);
        --footer:calc(var(--bottom) + var(--bank) + 8px);
        --inset:max(var(--edge),calc(50vw - 320px));
        align-items:center;
        padding:var(--header) var(--rail) var(--footer);
      }
      #game-shell #mobile-pause-btn { inset:var(--top) var(--edge) auto auto; width:44px; height:44px; line-height:44px; }
      #game-shell #dpad, #game-shell #action-cluster {
        bottom:calc(var(--bottom) + var(--bank) / 2); transform:translateY(50%);
      }
      #game-shell #dpad { left:var(--inset); width:var(--pad); height:var(--pad); }
      #game-shell #dpad .dpad-btn {
        width:calc(100% / 3); height:calc(100% / 3); line-height:1; font-size:20px;
      }
      #game-shell #dpad .dpad-up { inset:0 auto auto calc(100% / 3); }
      #game-shell #dpad .dpad-down { inset:auto auto 0 calc(100% / 3); }
      #game-shell #dpad .dpad-left { inset:calc(100% / 3) auto auto 0; }
      #game-shell #dpad .dpad-right { inset:calc(100% / 3) 0 auto auto; }
      #game-shell #action-cluster {
        right:var(--inset); width:min(390px,calc(100vw - 2 * var(--inset) - var(--pad) - 10px)); height:auto;
      }
      #game-shell #action-cluster .action-grid {
        width:100%; grid-template-columns:repeat(auto-fit,minmax(62px,1fr));
        grid-template-rows:none; grid-auto-rows:var(--key);
      }
      #game-shell #action-cluster .action-btn {
        inset:auto; width:100%; height:100%; padding:2px; border:1px solid #ffffff40;
        text-transform:none; letter-spacing:0; font-size:clamp(11px,3.2vw,14px); line-height:1.05; overflow-wrap:anywhere;
      }
      #game-shell #action-cluster .action-btn[data-action=""] { display:none; }
      #game-shell #action-cluster .action-btn[data-action="jab"] { background-color:#195d9b; border-color:#72bbff; }
      #game-shell #action-cluster .action-btn[data-action="takedown"] { background-color:#913a21; border-color:#ff9a6d; }
      #betting-panel {
        min-width:0 !important; width:min(100%,248px); padding:8px 2px !important;
        top:50% !important; transform:translate(-50%,-50%) !important;
      }
      #betting-panel > div:has(button) { gap:clamp(2px,calc((100% - 176px) / 3),8px) !important; }
      #betting-panel button { min-width:44px; min-height:44px; padding:4px !important; }
      @media (min-width:500px) {
        html body { --bank:max(var(--pad),calc(2 * var(--key) + 6px)); }
      }
      @media (min-width:480px) and (min-aspect-ratio:7/5) {
        html body {
          --pad:clamp(132px,18vw,180px);
          --rail:calc(var(--pad) + var(--edge) + 6px);
          --inset:var(--edge);
          --header:var(--top);
          --footer:env(safe-area-inset-bottom,0px);
        }
        #game-shell #dpad, #game-shell #action-cluster {
          width:var(--pad); bottom:var(--bottom); transform:none;
        }
        #game-shell #action-cluster .action-btn { font-size:clamp(11px,1.4vw,14px); }
      }
    }
    @media (max-height:430px) and (orientation:landscape) {
      #creed-selector {
        display:grid !important; grid-template-columns:repeat(2,minmax(0,260px));
        align-content:center; padding:8px; gap:10px;
      }
      #creed-selector > div { grid-column:1/-1; text-align:center; margin:0 !important; }
      #creed-selector button { margin:0 !important; width:100% !important; height:100%; }
    }` : `
    .site-return { align-self:start; justify-self:start; }
    .top-bar__menu { width:44px; height:44px; font-weight:800; font-size:19px; }
    .session-strip__mode, .session-strip__restart, .log-panel__button, #how-to-play button { min-height:44px; }
    #how-to-play { max-width:min(420px,90vw); border:1px solid var(--border); background:var(--surface);
      color:inherit; border-radius:14px; padding:20px; line-height:1.55; }
    #how-to-play h2 { margin:0; }
    #how-to-play::backdrop { background: #000b; }
    #how-to-play button { color:inherit; background:#204881; padding:10px 18px; border:none; border-radius:8px; }
    .app-shell, .session-strip__readout, .unit-panel__row { min-width:0; overflow-wrap:anywhere; }
    .version-badge { position:static; margin-left:auto; }
    .unit__owner { white-space:nowrap; }
    @media (max-height:640px) {
      #how-to-play { max-width:min(620px,95vw); padding:12px; font-size:14px; line-height:1.3; }
      #how-to-play p { margin:8px 0; }
    }
    @media (max-width:799px), (max-height:665px) {
      .app-shell { display:grid; width:min(100%,480px); gap:6px; align-content:start; grid-template-columns:minmax(0,1fr); }
      .site-return { grid-area:1/1; align-self:center; z-index:1; padding:8px; }
      .top-bar { grid-area:1/1; padding:3px 4px 3px 104px; grid-template-columns:auto 1fr auto; gap:4px; }
      .top-bar__zone, .top-bar__turn { font-size:13px; }
      .game-layout { display:contents; }
      .board-panel { grid-row:2; }
      .battlefield__board { width:min(100%,390px,max(192px,calc(80dvh - 142px))); }
      .actions-panel { grid-row:3; min-height:auto; padding:6px; gap:5px; grid-template-columns:repeat(4,minmax(0,1fr)); }
      .unit-panel { grid-row:4; }
      .campaign-strip { grid-row:5; }
      .session-strip { grid-row:6; }
      .log-panel { grid-row:7; }
      .action-button { min-height:48px; font-size:14px; padding:2px; }
      .board-panel, .unit-panel, .campaign-strip, .session-strip { padding:7px; }
      .unit-panel, .campaign-strip, .session-strip { gap:5px; font-size:13px; }
      .session-strip__restart { padding:0 6px; }
      .session-strip__status { gap:5px; grid-template-columns:repeat(2,minmax(0,1fr)) auto; }
      .campaign-strip,.session-strip__modes { grid-template-columns:repeat(3,minmax(0,1fr)); gap:4px; }
      .session-strip__mode { padding:0 3px; }
      .unit-panel__stats { flex-wrap:wrap; }
      @media (min-width:480px) and (orientation:landscape), (min-width:680px) {
        .app-shell {
          width:min(100%,930px); grid-template-columns:minmax(0,min(46%,calc(80dvh - 18px),406px)) minmax(0,1fr);
        }
        .board-panel { grid-area:1/1/8; align-self:start; }
        .battlefield__board { width:100%; }
        .site-return, .top-bar { grid-area:1/2; }
        .actions-panel { grid-area:2/2; }
        .unit-panel { grid-area:3/2; }
        .campaign-strip { grid-area:4/2; }
        .session-strip { grid-area:5/2; }
        .log-panel { grid-area:6/2; }
        .unit__token { font-size:clamp(16px,5dvh,24px); }
        .unit__owner { right:-3px; min-width:18px; padding:1px 3px; font-size:9px; }
        @media (max-width:549px) {
          .site-return { align-self:start; margin-top:4px; }
          .top-bar { padding-left:8px; grid-template-columns:1fr auto; }
          .top-bar__menu { grid-area:1/2; }
          .top-bar__zone, .top-bar__turn { grid-row:2; }
          .action-button { font-size:12px; }
          .session-strip__status { grid-template-columns:repeat(2,minmax(0,1fr)); }
          .session-strip__restart { grid-column:1/-1; }
        }
      }
    }
    @media (min-width:800px) and (min-height:666px) {
      .app-shell { width:min(100%,1020px); min-height:auto; display:grid; align-content:center;
        grid-template-columns:minmax(390px,1.34fr) minmax(360px,1fr); grid-template-rows:auto auto auto auto auto minmax(0,1fr); }
      .site-return { grid-area:1/1; align-self:center; z-index:1; }
      .top-bar { grid-area:1/1/2/3; padding-left:125px; }
      .campaign-strip { grid-area:2/2; }
      .session-strip { grid-area:3/2; }
      .game-layout { display:contents; }
      .board-panel { grid-area:2/1/7; align-self:start; }
      .battlefield__board { width:min(100%,max(355px,calc(80dvh - 150px))); }
      .unit-panel { grid-area:4/2; }
      .actions-panel { grid-area:5/2; min-height:auto; }
      .action-button { min-height:54px; }
      .battle-log { max-height:clamp(84px,calc(100dvh - 640px),180px); }
      .log-panel { grid-area:6/2; }
    }`}
  `;
  const css = banner + transformSync(rules, { loader: 'css', minify: true }).code;
  const back = `<a class="site-return" href="/projects/${name}/"><span aria-hidden="true">‹</span> Game guide</a>`;
  if (!mma) {
    html = html.replace(/aria-label="Open settings">[^<]+<\/button>/, 'aria-label="How to play" aria-haspopup="dialog">?</button>')
      .replace('</body>', `<dialog id="how-to-play" aria-labelledby="how-to-title">
        <h2 id="how-to-title" tabindex="-1" autofocus>How to play</h2>
        <p>Choose a unit with a blue badge. Select Move and tap a highlighted tile. If an enemy is in range, choose Attack and select your target. Wait ends your unit’s turn.</p>
        <p>On a keyboard, use the arrow keys to pick a tile and Enter to select it. Press M to move, A to attack, S for a special action, W to wait or Esc to cancel.</p>
        <p>Solo and Local Co-op share a campaign save in this browser. Play Local Versus on the same screen without changing your campaign.</p>
        <form method="dialog"><button>Back to the board</button></form>
      </dialog></body>`);
  }
  html = html
    .replace('<html>', '<html lang="en">')
    .replace(/, maximum-scale=1\.0, user-scalable=no/g, '')
    .replace(/<title>.*?<\/title>/, `<title>Play ${title} | Toby on Fitness Tech</title>
  <meta name="robots" content="noindex,follow">
  <meta name="referrer" content="no-referrer">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob: data:; font-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'">
  <link rel="canonical" href="https://tobyonfitnesstech.com/${name}/">`)
    .replace(/href="css\/style\.css[^"]*"/, `href="./game.css?v=${fingerprint(css)}"`)
    .replace(mma ? '<body>' : '<div class="app-shell">', (start) => start + '\n' + back)
    .replace('</body>', `<noscript>Turn on JavaScript to play ${title}.</noscript>
  ${mma ? '<script src="./phaser.min.js"></script>' : ''}
  <script src="./game.js?v=${fingerprint(game)}"></script>
</body>`)
    .replace(/\n\s*\n+/g, '\n');
  if (!html.includes(back) || !html.includes('./game.js?v=')) throw new Error('Game template changed');
  mkdirSync(out, { recursive: true });
  for (const [path, text] of Object.entries({ 'index.html': html, 'game.js': game, 'game.css': css })) {
    writeFileSync(join(out, path), text);
  }
  console.log(name, revision, js.length, 'scripts');
}
