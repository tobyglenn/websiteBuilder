import assert from 'node:assert/strict';
import test from 'node:test';
import { convert, firstOfWeek, monthStart, shift, validDay } from '../src/model.ts';
import { calendarFile, copySession, emptyPlan, historyCSV, moveFor, readPlan, stats, writePlan } from '../src/plans.ts';
import { localExercises, sampleQuery } from '../src/samples.ts';

test('week, leap day, daylight-saving changes and year transitions use calendar days', () => {
  assert.ok(validDay('2028-02-29'));
  assert.equal(validDay('2026-02-29'), false);
  assert.equal(validDay('2025-13-31'), false);
  assert.equal(firstOfWeek('2027-01-03'), '2026-12-28');
  assert.equal(firstOfWeek('2027-01-04'), '2027-01-04');
  assert.equal(monthStart('2026-12', 1), '2027-01-01');
  assert.equal(monthStart('2026-01', -1), '2025-12-01');
  assert.equal(shift('2026-03-08', 1), '2026-03-09');
  assert.equal(shift('2026-11-01', 1), '2026-11-02');
  assert.ok(Math.abs(convert(convert(55.25, 'kg', 'lb'), 'lb', 'kg') - 55.25) < 1e-9);
});

const draft = () => ({
  ...emptyPlan('kg', '2026-12-31'), name: 'Core & pull', notes: 'Pause at the top.',
  moves: [moveFor(localExercises[8]), moveFor(localExercises[23])],
});

test('local plans round-trip with unilateral, timed and level data, tallying only prescribed weights', () => {
  const plan = draft();
  plan.moves[0].sets[0].load = 12.5;
  plan.moves[1].sets[0].load = 3;
  assert.deepEqual(readPlan(writePlan(plan)), plan);
  assert.equal(plan.moves[0].sets.map(s => s.side).join(''), 'LRLRLR');
  assert.deepEqual(stats(plan), { sets: 9, rest: 480, reps: 48, timed: 90, volume: 100 });
});

test('plan imports are bounded, typed and drop unexpected fields', () => {
  const base = JSON.parse(writePlan(draft()));
  for (const edit of [
    x => { x.version = 2; }, x => { x.plan.unit = 'stone'; }, x => { x.plan.day = '2026-02-29'; },
    x => { x.plan.moves = []; }, x => { x.plan.name = ' '; }, x => { x.plan.moves[0].sets[0].amount = -2; },
    x => { x.plan.moves[1].sets[0].load = 11; }, x => { x.plan.moves[0].sets[0].kind = 'command'; },
    x => { x.plan.moves = Array(101).fill(x.plan.moves[0]); },
  ]) {
    const body = structuredClone(base);
    edit(body);
    assert.throws(() => readPlan(JSON.stringify(body)));
  }
  base.plan.unknown = 'discard';
  base.plan.moves[0].sets[0].extra = 'discard';
  assert.deepEqual(readPlan(JSON.stringify(base)), draft());
  assert.throws(() => readPlan('{'));
  assert.throws(() => readPlan(' '.repeat(1_048_577)));
});

test('calendar text cannot inject event directives, and long UTF-8 lines are folded correctly', () => {
  const data = calendarFile([{ day: '2026-12-31', title: '💪'.repeat(45) + ', push; pull', description: 'Workout\r\nATTENDEE:other@example.invalid' }]);
  assert.match(data, /DTEND;VALUE=DATE:20270101/);
  assert.equal(data.split('\r\n').every(line => Buffer.byteLength(line) <= 75), true);
  assert.equal(data.includes('\nATTENDEE:'), false);
  assert.ok(data.replaceAll('\r\n ', '').includes('💪'.repeat(45) + '\\, push\\; pull'));
  assert.match(data, /END:VCALENDAR\r\n$/);
});

test('CSV does not turn workout titles into spreadsheet formulas or leak identifiers', () => {
  const output = historyCSV([{ day: '2026-12-12', title: ' =HYPERLINK("unsafe")', id: 'private-id', seconds: 30, calories: 12, volume: null }], 'kg');
  assert.ok(output.includes('"\' =HYPERLINK(""unsafe"")"'));
  assert.equal(output.includes('private-id'), false);
  assert.equal(output.split('\r\n').length, 3);
});

test('copying a session never infers a Vita setting or an estimated resistance', () => {
  const copy = copySession('Pull', [
    { name: 'Row', kind: 'reps', sets: [{ reps: 8, resistance: 20, averageLoad: true, side: '' }] },
    { name: 'Vita', kind: 'vita', sets: [{ reps: 14, resistance: 29, seconds: 30, side: '' }] },
  ], 'kg');
  assert.equal(copy.moves[0].sets[0].load, null);
  assert.equal(copy.moves[1].sets[0].load, null);
  assert.equal(copy.moves[1].sets[0].amount, 30);
  assert.equal(copy.moves[1].sets[0].loadType, 'level');
});

test('sample records and set details agree without any network', async () => {
  const query = sampleQuery('lb');
  const records = (await query('history', { start: '2000-01-01', end: '2099-12-31' })).items;
  assert.ok(records.length >= 25);
  for (const row of records) {
    const sets = (await query('sets', row)).items.flatMap(m => m.sets);
    assert.equal(sets.reduce((sum, s) => sum + (s.volume ?? 0), 0), row.volume);
  }
});
