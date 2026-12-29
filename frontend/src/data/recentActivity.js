import { cleanWorkoutTitle } from '../lib/fitnessMetrics.mjs';
import garminRaw from './garmin_all_activities.json';
import speedianceRaw from './speediance_dashboard_data.json';

function loadJson(data) {
  return data ?? null;
}

function toDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

// Parse a date-only string ("YYYY-MM-DD") as local-noon so formatDate() lands
// on the same calendar day regardless of the viewer's timezone. Without this,
// "2026-09-14" is parsed as UTC midnight, which renders as Sep 13 in EDT.
function toDisplayDate(value) {
  if (!value) return null;
  let date;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    date = new Date(`${value}T12:00:00`);
  } else {
    date = new Date(value);
  }
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(date) {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatPace(durationMinutes, distanceMiles) {
  if (!durationMinutes || !distanceMiles) return 'Pace unavailable';
  const paceMinutes = durationMinutes / distanceMiles;
  const mins = Math.floor(paceMinutes);
  const secs = Math.round((paceMinutes - mins) * 60);
  return `${mins}:${String(secs).padStart(2, '0')}/mi`;
}

function formatDuration(minutes) {
  if (!minutes) return 'Duration unavailable';
  const total = Math.round(minutes);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m} min`;
  return `${h}h ${m}m`;
}

export function getRecentActivity() {
  const items = [];

  const garmin = loadJson(garminRaw);
  (garmin?.activities || [])
    .filter((activity) => String(activity.activityType || activity.activity_type || '').toLowerCase().includes('running'))
    .forEach((activity) => {
      const dateObj = toDate(activity.startTimeLocal || activity.date);
      if (!dateObj) return;
      const distance = Number(activity.distance_miles || 0);
      const duration = Number(activity.duration ?? activity.duration_min ?? 0);
      items.push({
        type: 'run',
        date: formatDate(dateObj),
        dateValue: dateObj,
        title: `${distance.toFixed(2)} mi run`,
        subtitle: `${formatPace(duration, distance)} pace • ${Math.round(duration)} min`,
      });
    });

  const speediance = loadJson(speedianceRaw);
  (speediance?.allSessions || speediance?.workouts || [])
  .forEach((session) => {
    const dateObj = toDisplayDate(session.date);
    if (!dateObj) return;
    const volume = Number(session.totalCapacity || session.volume || 0);
    const duration = Number(session.durationMinute || session.duration || 0);
    items.push({
      type: 'workout',
      date: formatDate(dateObj),
      dateValue: dateObj,
      title: cleanWorkoutTitle(session.title),
      subtitle: `${formatDuration(duration)} • ${new Intl.NumberFormat('en-US').format(Math.round(volume))} lbs`,
    });
  });

  return items
    .sort((a, b) => b.dateValue - a.dateValue)
    .slice(0, 5)
    .map(({ dateValue: _sortKey, ...item }) => item);
}

export const recentActivity = getRecentActivity();
