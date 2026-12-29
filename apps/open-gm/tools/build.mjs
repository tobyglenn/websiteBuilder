import { build } from 'esbuild';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';

const target = 'public/open-gm';
await mkdir(target, { recursive: true });
const entryPoints = { app: 'src/main.tsx', styles: 'src/styles.css' };
await build({
  entryPoints, bundle: true, minify: true, legalComments: 'none', format: 'esm',
  target: ['es2022', 'safari16.4'], outdir: target, platform: 'browser',
  jsx: 'automatic', jsxImportSource: 'preact', external: ['/open-gm/*'],
});
async function integrity(file) {
  const source = await readFile(target + '/' + file);
  const gzip = gzipSync(source).length;
  if (gzip > 100_000) throw new Error('Asset over 100 KB gzipped: ' + file);
  console.log(file, source.length, 'bytes,', gzip, 'gzip');
  return 'sha384-' + createHash('sha384').update(source).digest('base64');
}
const html = (await readFile('src/index.html', 'utf8'))
  .replace('CSS_INTEGRITY', await integrity('styles.css'))
  .replace('SCRIPT_INTEGRITY', await integrity('app.js'));
await writeFile(target + '/index.html', html);
await copyFile('src/mark.png', target + '/mark.png');
await copyFile('node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2', target + '/jakarta.woff2');
const credits = [
  'Open GM Web\n\nBuilt on the public Open GM account interface and open-source work by hbui3, ANPC86, OpenClaw / Aria and the Open GM project. Thanks to labatt for the Vita and per-rep research.\nhttps://github.com/tobyglenn/open-gm/blob/main/docs/CREDITS.md',
  await readFile('src/OPEN-GM-LICENSE.txt', 'utf8'),
  'Preact', await readFile('node_modules/preact/LICENSE', 'utf8'),
  'Plus Jakarta Sans', await readFile('node_modules/@fontsource-variable/plus-jakarta-sans/LICENSE', 'utf8'),
];
await writeFile(target + '/licenses.txt', credits.join('\n\n') + '\n');
