import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

// Load through Vite just like Astro, including the dashboards' JSON imports.
async function load(path) {
  const filename = fileURLToPath(new URL('../../src/' + path, import.meta.url));
  const { module } = await runnerImport(filename, { configFile: false, envDir: false });
  return module;
}

const { homeTraining } = await load('lib/homeTraining.mjs');

test('homepage exposes only numeric monthly aggregates, continuous within each log', () => {
  assert.deepEqual(Object.keys(homeTraining).sort(), ['lifting', 'running']);
  for (const rows of Object.values(homeTraining)) {
    assert.ok(rows.length);
    let prior;
    for (const row of rows) {
      assert.deepEqual(Object.keys(row).sort(), ['period', 'sessions', 'value']);
      assert.match(row.period, /^\d{4}-(0[1-9]|1[0-2])$/);
      const [year, month] = row.period.split('-').map(Number);
      const index = year * 12 + month;
      if (prior !== undefined) assert.equal(index, prior + 1);
      prior = index;
      assert.ok(Number.isInteger(row.sessions) && row.sessions >= 0);
      assert.ok(Number.isFinite(row.value) && row.value >= 0);
      if (!row.sessions) assert.equal(row.value, 0);
    }
  }
});

function matchesChart(rows, chart, totalSessions) {
  assert.equal(rows[0].period, chart[0].period);
  assert.equal(rows.at(-1).period, chart.at(-1).period);
  assert.deepEqual(
    rows.filter((row) => row.sessions > 0),
    chart
  );
  assert.equal(
    rows.reduce((sum, row) => sum + row.sessions, 0),
    totalSessions
  );
}

test('running matches every published monthly Garmin bar in miles and run count', async () => {
  const { getRunningData } = await load('data/running.js');
  const { monthly, stats } = getRunningData();
  matchesChart(
    homeTraining.running,
    monthly.map((m) => ({ period: m.month, value: m.distance, sessions: m.runs })),
    stats.totalRuns
  );
});

test('lifting matches the Speediance chart in pounds and excludes other equipment', async () => {
  const { getSpeedianceData } = await load('data/speediance.js');
  const { monthly, stats } = getSpeedianceData();
  matchesChart(
    homeTraining.lifting,
    monthly.map((m) => ({ period: m.key, value: m.volume, sessions: m.workouts })),
    stats.totalWorkouts
  );
});
