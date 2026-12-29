// The npm lockfile supplies the Phaser runtime. No CDN script runs on the site.
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const source = resolve(import.meta.dirname, '../node_modules/phaser');
const dest = resolve(import.meta.dirname, '../public/mma-rpg');
const version = JSON.parse(readFileSync(resolve(source, 'package.json'))).version;
copyFileSync(resolve(source, 'dist/phaser-arcade-physics.min.js'), resolve(dest, 'phaser.min.js'));
copyFileSync(resolve(source, 'LICENSE.md'), resolve(dest, 'phaser-LICENSE.txt'));
const html = resolve(dest, 'index.html');
const before = readFileSync(html, 'utf8');
const after = before.replace(/\.\/phaser\.min\.js(?:\?v=[\d.]+)?"/, `./phaser.min.js?v=${version}"`);
if (before !== after) writeFileSync(html, after);
