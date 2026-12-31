// Keep a small offline snapshot of public releases. No credentials, prereleases,
// draft announcements or unreviewed Markdown are rendered in the catalog.
import { writeFile } from 'node:fs/promises';
import { publicProjects } from '../src/lib/projectRoutes.mjs';

const releases = {};
for (const slug of ['markdown-shelf', 'pokemon-go-automation', 'open-gm']) {
  const repository = publicProjects[slug];
  const request = (suffix) => fetch(`https://api.github.com/repos/${repository}${suffix}`, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'TOFT-public-project-catalog' },
    signal: AbortSignal.timeout(15000),
  }).then((response) => {
    if (!response.ok) throw new Error(`${slug}: GitHub returned ${response.status}`);
    return response.json();
  });
  const repo = await request('');
  if (repo.private || repo.full_name !== repository || repo.archived) throw new Error('Unexpected project ' + slug);
  const release = await request('/releases/latest');
  const version = release.tag_name.replace(/^(?:fleet-)?v/, '');
  if (release.draft || release.prerelease || !/^\d+\.\d+\.\d+$/.test(version)
      || !release.assets.some((asset) => asset.state === 'uploaded' && /\.(dmg|zip)$/i.test(asset.name))) {
    throw new Error('Check the public release for ' + slug);
  }
  const mac = { 'markdown-shelf': `MarkdownShelf-${version}.dmg`, 'open-gm': `OpenGM-Mac-${version}.zip`,
    'pokemon-go-automation': `PoGO-Fleet-${version}.dmg` }[slug];
  const download = name => {
    const asset = release.assets.find(a => a.name === name && a.state === 'uploaded' && a.size > 0);
    const href = `https://github.com/${repository}/releases/download/${release.tag_name}/${name}`;
    if (asset?.browser_download_url !== href) throw new Error('Verify ' + name + ' before refreshing downloads');
    return href;
  };
  releases[slug] = {
    version, published: new Date(release.published_at).toISOString().slice(0, 10),
    mac: download(mac),
    ...(slug === 'pokemon-go-automation' ? { windows: download('PoGO-Fleet-Windows-x64.zip') } : {}),
    ...(slug === 'open-gm' ? { windows: download(`OpenGM-Windows-x64-${version}.zip`) } : {}),
  };
}
await writeFile(new URL('../src/data/projectReleases.json', import.meta.url), JSON.stringify(releases, null, 2) + '\n');
console.log(releases);
