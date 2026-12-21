// Astro frontmatter only. Pass homeTraining to the browser, never the source datasets.
import { getRunningData } from '../data/running.js';
import { getSpeedianceData } from '../data/speediance.js';

// A missing month inside a log means no recorded sessions. Each log ends at
// its own latest observation, even if the other device has synced more recently.
function continuousMonths(rows) {
  const result = [];
  let next;
  for (const { period, value, sessions } of rows) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period) || (next && period < next)) {
      throw new Error(`Invalid or out-of-order training month: ${period}`);
    }
    if (!Number.isFinite(value) || value < 0 || !Number.isInteger(sessions) || sessions < 0) {
      throw new Error(`Invalid monthly training total for ${period}`);
    }
    while (next && next < period) {
      result.push({ period: next, value: 0, sessions: 0 });
      next = followingMonth(next);
    }
    result.push({ period, value, sessions });
    next = followingMonth(period);
  }
  return result;
}

function followingMonth(period) {
  const [year, month] = period.split('-').map(Number);
  return new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 7);
}

// Match the precision used in the public /running/ and /speediance/ charts.
export const homeTraining = {
  running: continuousMonths(
    getRunningData().monthly.map(({ month, distance, runs }) => ({
      period: month,
      value: distance, // miles
      sessions: runs,
    }))
  ),
  lifting: continuousMonths(
    getSpeedianceData().monthly.map(({ key, volume, workouts }) => ({
      period: key,
      value: volume, // pounds
      sessions: workouts,
    }))
  ),
};
