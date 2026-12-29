/**
 * speediance.js — server-side data processing for Speediance workout data.
 * Imported at build time by speediance.astro (Node.js context only).
 */
import fs from 'node:fs';
import rawData from './speediance_dashboard_data.json';
import { cleanWorkoutTitle } from '../lib/fitnessMetrics.mjs';

// Sessions under this volume are failed or aborted recordings (for example
// 0 lbs and 17 kcal). They still count in totals but are not listed.
const MIN_LISTED_SESSION_LBS = 100;

const MONTH_NAMES = {
  '01': 'Jan', '02': 'Feb', '03': 'Mar', '04': 'Apr',
  '05': 'May', '06': 'Jun', '07': 'Jul', '08': 'Aug',
  '09': 'Sep', '10': 'Oct', '11': 'Nov', '12': 'Dec',
};

export function getSpeedianceData() {
  const raw = rawData;

  const sessions = (raw.allSessions || []).map(s => ({ ...s, title: cleanWorkoutTitle(s.title) }));
  const prs = raw.exercisePRs || {};
  const dateRange = raw.dateRange || {};

  const totalVolumeLbs = raw.totalVolumeLbs || 0;
  const totalWorkouts = raw.totalWorkouts || 0;

  const totalCalories = sessions.reduce((sum, s) => sum + (s.calorie || 0), 0);
  const totalMinutes = sessions.reduce((sum, s) => sum + (s.durationMinute || 0), 0);
  const totalHours = Math.round(totalMinutes / 60);
  const avgVolume = Math.round(totalVolumeLbs / totalWorkouts);

  const bestSession = sessions.reduce((best, s) =>
    s.totalCapacity > (best?.totalCapacity || 0) ? s : best, null
  );

  // ── Monthly breakdown ──────────────────────────────────────────────────
  const monthlyMap = {};
  for (const s of sessions) {
    const month = s.date.slice(0, 7);
    if (!monthlyMap[month]) monthlyMap[month] = { volume: 0, workouts: 0, calories: 0 };
    monthlyMap[month].volume += s.totalCapacity;
    monthlyMap[month].workouts += 1;
    monthlyMap[month].calories += s.calorie || 0;
  }

  const monthly = Object.keys(monthlyMap).sort().map(key => {
    const [year, mo] = key.split('-');
    return {
      key,
      label: `${MONTH_NAMES[mo]} '${year.slice(2)}`,
      volume: Math.round(monthlyMap[key].volume),
      workouts: monthlyMap[key].workouts,
      calories: monthlyMap[key].calories,
    };
  });

  // ── Workout type volume breakdown ──────────────────────────────────────
  const typeVolMap = {};
  for (const s of sessions) {
    if (!typeVolMap[s.title]) typeVolMap[s.title] = { volume: 0, count: 0 };
    typeVolMap[s.title].volume += s.totalCapacity;
    typeVolMap[s.title].count += 1;
  }

  const sortedTypes = Object.entries(typeVolMap).sort(([, a], [, b]) => b.volume - a.volume);
  const topTypes = sortedTypes.slice(0, 7);
  const otherTypes = sortedTypes.slice(7);
  if (otherTypes.length) {
    topTypes.push(['Other', otherTypes.reduce((acc, [, data]) => ({
      volume: acc.volume + data.volume, count: acc.count + data.count,
    }), { volume: 0, count: 0 })]);
  }
  // Shares are of the listed sessions' volume, so the slices add up to 100%.
  const listedVolume = sortedTypes.reduce((sum, [, data]) => sum + data.volume, 0) || 1;
  const workoutTypeBreakdown = topTypes.map(([name, data]) => ({
      name,
      volume: Math.round(data.volume),
      count: data.count,
      pct: Math.round((data.volume / listedVolume) * 100),
    }));

  // ── Exercise PRs ───────────────────────────────────────────────────────
  const exercisePRs = Object.entries(prs)
    .filter(([name]) => !name.startsWith('\u200b'))
    .sort(([, a], [, b]) => b.best1RM - a.best1RM)
    .slice(0, 12)
    .map(([name, data]) => ({
      name: name.trim(),
      weight: data.best1RM,
      workout: data.workout,
    }));

  // ── Recent sessions (most recent 20) ──────────────────────────────────
  const recentSessions = [...sessions]
    .filter(s => (s.totalCapacity || 0) >= MIN_LISTED_SESSION_LBS)
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 20)
    .map(s => ({
      date: s.date,
      title: s.title,
      volume: Math.round(s.totalCapacity),
      duration: s.durationMinute,
      calories: s.calorie || 0,
    }));

  // ── Chart data (for client-side chart.js) ──────────────────────────────
  const chartData = monthly.map(m => ({
    label: m.label,
    volume: m.volume,
    workouts: m.workouts,
  }));

  // Donut chart data for workout type breakdown
  const donutData = workoutTypeBreakdown.map(t => ({
    name: t.name,
    volume: t.volume,
    pct: t.pct,
  }));

  // Format GM volume: < 1.5M => whole number with commas (780,000), >= 1.5M => millions (X.XXM)
  const totalVolumeFmt = totalVolumeLbs >= 1_500_000
    ? (totalVolumeLbs / 1_000_000).toFixed(2) + 'M'
    : (Math.round(totalVolumeLbs / 10000) * 10000).toLocaleString('en-US');

  // Fallback when the local Tonal export is not on this machine (for example in
  // CI): the Tonal dashboard's lifetime totals, Oct 2, 2021 to Apr 1, 2025.
  let tonalWorkouts = 1002;
  let tonalVolumeLbs = 8844120;
  let tonalDateStart = '2021-10-02';
  try {
    const tonalPath = '/home/toby/clawd/data/tonal/tonal_full_history.json';
    if (fs.existsSync(tonalPath)) {
      const tonalData = JSON.parse(fs.readFileSync(tonalPath, 'utf8'));
      tonalWorkouts = tonalData.length;
      tonalVolumeLbs = tonalData.reduce((sum, w) => sum + (w.totalVolume || 0), 0);
      const dates = tonalData.map(w => w.beginTime ? w.beginTime.slice(0, 10) : '').filter(d => d > '2010').sort();
      if (dates.length > 0) tonalDateStart = dates[0];
    }
  } catch { /* Older exports may have no Tonal history. */ }

  const tonalVolumeFmt = (tonalVolumeLbs / 1_000_000).toFixed(2) + 'M';

  return {
    stats: {
      totalVolumeLbs: Math.round(totalVolumeLbs),
      totalVolumeFmt,
      tonalWorkouts,
      tonalVolumeLbs: Math.round(tonalVolumeLbs),
      tonalVolumeFmt,
      tonalDateStart,
      totalWorkouts,
      totalCalories,
      totalHours,
      avgVolume,
      bestSessionVolume: Math.round(bestSession?.totalCapacity || 0),
      bestSessionDate: bestSession?.date || '',
      bestSessionTitle: bestSession?.title || '',
      dateStart: dateRange.start || '',
      dateEnd: dateRange.end || '',
    },
    monthly,
    chartData,
    donutData,
    workoutTypeBreakdown,
    exercisePRs,
    recentSessions,
  };
}
