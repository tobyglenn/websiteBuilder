// One place for the personal facts that several pages repeat (belt rank,
// weights, lifetime totals). Pages import these instead of typing their own
// copies, so a change here shows everywhere with the same as-of date.
//
// Numbers come from the generated siteMetrics.json (scripts/build-site-metrics.mjs).
// Belt facts come from the Oct 29, 2026 post "My BJJ black belt and a new
// routine at home" (/blog/bjj-black-belt-training-at-home/): black belt earned
// in summer 2026 after testing in New Jersey; exact promotion date not published.
import siteMetrics from './siteMetrics.json';

const formatNumber = (value, digits = 0) =>
  Number(value).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });

const formatDate = (iso) => {
  if (!iso) return 'date unavailable';
  const [year, month, day] = String(iso).slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  });
};

export const bjjFacts = {
  currentBelt: 'Black Belt',
  currentBeltSince: 'Summer 2026',
  blackBeltPostUrl: '/blog/bjj-black-belt-training-at-home/',
  brownBeltDate: 'Apr 9, 2024',
  purpleBeltDate: 'Dec 7, 2020',
  blueBeltDate: 'Sep 22, 2019',
  startedDate: 'Apr 4, 2017',
  startedYear: 2017,
  trainingNow: 'Training at home with a longtime partner, at least once a week',
  asOf: 'Oct 29, 2026',
};

// Toby's own words (Dec 22, 2026): no training until cleared by doctors.
export const trainingStatus = {
  paused: true,
  note: "Training is on hold: my AFib has returned, and I'm not training until my doctors clear me.",
  asOf: 'Dec 22, 2026',
};

const lifetime = siteMetrics.lifetimeStats;
const strength = siteMetrics.strength;
const weight = siteMetrics.weight;
const running = siteMetrics.running;

export const liftingFacts = {
  // All smart cable machines (Tonal and Speediance), lifetime.
  lifetimeLbs: lifetime.totalLbsLifted,
  lifetimeLbsLabel: formatNumber(lifetime.totalLbsLifted),
  lifetimeSessions: lifetime.sourceBreakdown.strengthSessions,
  // Speediance only, for the window in speediance_dashboard_data.json.
  speedianceLbs: strength.totalVolumeLbs,
  speedianceLbsLabel: formatNumber(Math.round(strength.totalVolumeLbs)),
  speedianceSessions: strength.totalWorkouts,
  speedianceWindow: strength.dateRange
    ? `${formatDate(strength.dateRange.start)} – ${formatDate(strength.dateRange.end)}`
    : 'window unavailable',
  asOf: formatDate(siteMetrics.sourceDates.fitness),
};

export const runningFacts = {
  lifetimeMiles: running.stats.totalDistMi,
  lifetimeMilesLabel: formatNumber(running.stats.totalDistMi),
  lifetimeRuns: running.stats.totalRuns,
  lifetimeRange: running.stats.rangeLabel,
  // Since the transformation (Jan 4, 2024 onward).
  sinceTransformationMilesLabel: formatNumber(running.postStats.totalDistMi),
  sinceTransformationRuns: running.postStats.totalRuns,
  sinceTransformationRange: running.postStats.rangeLabel,
  asOf: formatDate(running.stats.lastDate),
};

export const weightFacts = {
  start: weight.start,
  lowest: weight.lowest,
  current: weight.current,
  currentDate: formatDate(weight.currentDate),
  lostToLowest: weight.start - weight.lowest,
};
