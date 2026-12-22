#!/usr/bin/env node
// Links YouTube Shorts to the long-form video they were cut from.
//
// Writes frontend/src/data/videoShortParents.json, which
// scripts/generate_videos_data.mjs reads to set `parent_id` on each mapped
// Short. Run it locally after new videos or transcripts arrive, review the
// diff, and commit it. CI never runs it.
//
// Evidence, strongest first. A Short is mapped only when one rule is confident:
// 1. description-link: the Short's own description links to a long-form video
//    (YouTube watch/youtu.be/live URL or a tobyonfitnesstech.com/video/ page).
// 2. transcript-overlap: at least 40% of the Short's six-word phrases appear in
//    one long-form transcript. When several long-form videos contain the clip
//    (an edited cut and the livestream it came from), the shortest recording
//    is used, because it is the focused edit the clip belongs to.
// 3. description-keywords: for Shorts without a transcript, distinctive words
//    in the Short's title and description match one long-form recording
//    (published 3 days after to 60 days before the Short) at least twice as
//    strongly as any other unrelated recording. On Shorts whose parent is
//    already known from rules 1 and 2, this threshold picked the right parent
//    every time.
// 4. description-keywords+sibling: the same keyword match at 1.5x or more, when
//    another Short published within 3 days was already mapped to that parent by
//    rule 1 or 2 (clips from one video are usually released together). On the
//    Shorts with known parents this also picked the right parent every time.
// Entries with "method": "manual" are kept as written.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = process.env.VIDEO_CATALOG_ROOT || path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, 'frontend', 'src', 'data');
const videosPath = path.join(dataDir, 'videos.json');
const transcriptsDir = path.join(dataDir, 'transcripts');
const outputPath = path.join(dataDir, 'videoShortParents.json');

export const SHORT_MAX_SECONDS = 180;
const SHINGLE = 6;
const MIN_TRANSCRIPT_WORDS = 15;
const MIN_OVERLAP = 0.4;
const TIE_WINDOW = 0.1;
const FAMILY_CONTAINMENT = 0.8;
const KEYWORD_RATIO = 2;
const SIBLING_KEYWORD_RATIO = 1.5;
const SIBLING_DAYS = 3;
const KEYWORD_MIN_SCORE = 8;

const STOP = new Set(`the a an and or but if of to in on at for with from by as is are was were be been being this that these those
it its it's i me my we our you your he she they them their his her one just not no yes so do does did doing have has had what why how
when who which can could would should will about into out up down over more most very really actually than then there here some any all
also even only own same such too s t don't isn't can't didn't won't i'm you're that's there's let's here's creator creators breakdown clip
story reveals truth watch think wait finally new best ultimate secret surprising shocking honest real major simple key may might seems
often while many every each because after before during without through where whether rather instead another other others something
someone anyone people person one's way ways things thing much like get gets got make makes made take takes look looks see sees find
found finds reality explores highlights discover discovers individual athlete practitioner grappler enthusiast user users experience
experiences tech hype worth`.split(/\s+/));

export function durationSeconds(video) {
  const text = String(video.duration_iso || video.duration_formatted || '').trim();
  const iso = text.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (iso) return Number(iso[1] || 0) * 3600 + Number(iso[2] || 0) * 60 + Number(iso[3] || 0);
  const parts = text.split(':').map(Number);
  if (!text || parts.some(Number.isNaN)) return 0;
  return parts.reduce((total, part) => total * 60 + part, 0);
}

const words = (text = '') => text.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean);
const shingles = (list) => {
  const set = new Set();
  for (let i = 0; i + SHINGLE <= list.length; i += 1) set.add(list.slice(i, i + SHINGLE).join(' '));
  return set;
};
const days = (a, b) => (Date.parse(a) - Date.parse(b)) / 864e5;
const containment = (small, large) => {
  if (!small.size) return 0;
  let hits = 0;
  for (const gram of small) if (large.has(gram)) hits += 1;
  return hits / small.size;
};

export function linkedVideoIds(description = '') {
  const pattern = /(?:youtu\.be\/|[?&]v=|youtube\.com\/(?:shorts|live|embed)\/|tobyonfitnesstech\.com\/video\/)([A-Za-z0-9_-]{11})/g;
  return [...description.matchAll(pattern)].map((match) => match[1]);
}

// Pure matcher so tests can run it on fixtures.
// videos: catalog rows; transcriptOf(video) returns its transcript text or ''.
export function matchShortsToParents(videos, transcriptOf, manual = {}) {
  const published = (video) => video.publishedAt || video.published_at || '';
  const longs = videos.filter((video) => !video.is_live && durationSeconds(video) > SHORT_MAX_SECONDS);
  const longById = new Map(longs.map((video) => [video.id, video]));
  const longDocs = longs.map((video) => {
    const transcriptWords = words(transcriptOf(video));
    const all = [...transcriptWords, ...words(video.title), ...words(video.full_description || video.description)];
    return {
      video,
      seconds: durationSeconds(video),
      grams: shingles(transcriptWords),
      vocab: new Set(all),
      pairs: new Set(all.slice(1).map((word, i) => `${all[i]} ${word}`)),
    };
  });
  // Long-form recordings that are edits of the same session form one family.
  const family = new Map(longDocs.map((doc) => [doc.video.id, doc.video.id]));
  const root = (id) => (family.get(id) === id ? id : root(family.get(id)));
  for (const a of longDocs) for (const b of longDocs) {
    if (a !== b && a.grams.size && b.grams.size && containment(a.grams, b.grams) >= FAMILY_CONTAINMENT) {
      family.set(root(a.video.id), root(b.video.id));
    }
  }
  const documentFrequency = new Map();
  for (const doc of longDocs) for (const word of doc.vocab) documentFrequency.set(word, (documentFrequency.get(word) || 0) + 1);
  const idf = (word) => Math.log(longDocs.length / (documentFrequency.get(word) || 1));
  const shortest = (candidates) => [...candidates].sort((a, b) => a.seconds - b.seconds || a.video.id.localeCompare(b.video.id))[0];

  const matches = {};
  const pending = [];
  for (const short of videos) {
    if (short.is_live || durationSeconds(short) > SHORT_MAX_SECONDS || durationSeconds(short) === 0) continue;
    if (manual[short.id]) {
      if (longById.has(manual[short.id].parent)) matches[short.id] = manual[short.id];
      continue;
    }
    const description = short.full_description || short.description || '';
    const linked = linkedVideoIds(description).filter((id) => id !== short.id && longById.has(id));
    if (linked.length) {
      matches[short.id] = {
        parent: linked[0],
        method: 'description-link',
        reason: `The Short's description links to the full video ${linked[0]}.`,
      };
      continue;
    }

    const shortWords = words(transcriptOf(short));
    if (shortWords.length >= MIN_TRANSCRIPT_WORDS) {
      const grams = shingles(shortWords);
      const scored = longDocs.filter((doc) => doc.grams.size)
        .map((doc) => ({ doc, score: containment(grams, doc.grams) }))
        .sort((a, b) => b.score - a.score);
      if (scored[0]?.score >= MIN_OVERLAP) {
        const tied = scored.filter(({ score }) => score >= scored[0].score - TIE_WINDOW);
        const chosen = shortest(tied.map(({ doc }) => doc));
        const score = scored.find(({ doc }) => doc === chosen).score;
        const others = tied.filter(({ doc }) => doc !== chosen).map(({ doc }) => doc.video.id);
        matches[short.id] = {
          parent: chosen.video.id,
          method: 'transcript-overlap',
          reason: `${Math.round(score * 100)}% of the Short's transcript phrases appear in ${chosen.video.id}'s transcript`
            + (others.length ? `; also in ${others.join(', ')} (same recording session), shortest edit chosen.` : '.'),
        };
        continue;
      }
    }

    const text = words(`${short.title} ${description.replace(/#\w+/g, ' ').replace(/https?:\S+/g, ' ')}`);
    const terms = [...new Set(text.filter((word) => !STOP.has(word) && word.length > 2))];
    const pairs = [...new Set(text.slice(1).map((word, i) => [text[i], word])
      .filter(([a, b]) => !STOP.has(a) && !STOP.has(b)).map((pair) => pair.join(' ')))];
    const candidates = longDocs.filter((doc) => {
      const gap = days(published(short), published(doc.video));
      return gap >= -3 && gap <= 60;
    }).map((doc) => {
      let score = 0;
      for (const term of terms) if (doc.vocab.has(term)) score += idf(term);
      for (const pair of pairs) if (doc.pairs.has(pair)) score += 2;
      return { doc, score };
    }).sort((a, b) => b.score - a.score);
    if (!candidates.length) continue;
    const top = candidates[0];
    const topFamily = root(top.doc.video.id);
    const rival = candidates.find(({ doc }) => root(doc.video.id) !== topFamily);
    const ratio = rival?.score ? top.score / rival.score : Infinity;
    if (top.score < KEYWORD_MIN_SCORE || ratio < SIBLING_KEYWORD_RATIO) continue;
    const close = candidates.filter(({ doc, score }) => root(doc.video.id) === topFamily && score >= top.score * 0.9);
    const chosen = shortest(close.map(({ doc }) => doc));
    const strength = Number.isFinite(ratio) ? `${ratio.toFixed(1)}x` : 'far';
    if (ratio >= KEYWORD_RATIO) {
      matches[short.id] = {
        parent: chosen.video.id,
        method: 'description-keywords',
        reason: `The Short's title and description match ${chosen.video.id} ${strength} more strongly than any other recording from that period.`,
      };
    } else {
      pending.push({ short, parent: chosen.video.id, strength });
    }
  }
  const evidence = Object.entries(matches).filter(([, entry]) => entry.method === 'description-link' || entry.method === 'transcript-overlap');
  const publishedById = new Map(videos.map((video) => [video.id, published(video)]));
  for (const { short, parent, strength } of pending) {
    const sibling = evidence.find(([id, entry]) => entry.parent === parent
      && Math.abs(days(publishedById.get(id), published(short))) <= SIBLING_DAYS);
    if (!sibling) continue;
    matches[short.id] = {
      parent,
      method: 'description-keywords+sibling',
      reason: `The Short's title and description match ${parent} ${strength} more strongly than any other recording from that period, and Short ${sibling[0]}, released within ${SIBLING_DAYS} days, is a confirmed clip of it.`,
    };
  }
  return matches;
}

function main() {
  const catalog = JSON.parse(fs.readFileSync(videosPath, 'utf8'));
  const videos = catalog.videos || [];
  const transcriptOf = (video) => {
    if (!video.transcript_file) return '';
    const file = path.join(transcriptsDir, video.transcript_file);
    return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  };
  const previous = fs.existsSync(outputPath) ? JSON.parse(fs.readFileSync(outputPath, 'utf8')).shorts || {} : {};
  const manual = Object.fromEntries(Object.entries(previous).filter(([, entry]) => entry.method === 'manual'));
  const matches = matchShortsToParents(videos, transcriptOf, manual);
  const sorted = Object.fromEntries(Object.entries(matches).sort(([a], [b]) => a.localeCompare(b)));
  const output = {
    about: 'Short -> long-form parent video. Built by scripts/build_video_short_parents.mjs; add {"parent","method":"manual","reason"} entries by hand to override.',
    shorts: sorted,
  };
  fs.writeFileSync(outputPath, `${JSON.stringify(output, null, 2)}\n`);
  const shorts = videos.filter((video) => !video.is_live && durationSeconds(video) > 0 && durationSeconds(video) <= SHORT_MAX_SECONDS);
  const byMethod = {};
  for (const entry of Object.values(sorted)) byMethod[entry.method] = (byMethod[entry.method] || 0) + 1;
  console.log(`Catalog ${videos.length}; long-form ${videos.length - shorts.length}; Shorts ${shorts.length}; mapped ${Object.keys(sorted).length}; unmapped ${shorts.length - Object.keys(sorted).length}`);
  console.log(byMethod);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
