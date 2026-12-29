// Account responses follow tobyglenn/open-gm 37e7141, particularly
// history.read_sets, services.portable and services.month. See OPEN-GM-LICENSE.
import { labelOf, validDay, type Booking, type CompletedSet, type Exercise, type Kind,
  type Movement, type PlanMove, type PlanSet, type SavedWorkout, type Session } from '../src/model.ts';
import { finite, flag, id, isRow, name, requireShape, rows, templateCode, type Row } from './errors.ts';

const dates = (timezone: string) => new Intl.DateTimeFormat('en-CA', {
  year: 'numeric', month: '2-digit', day: '2-digit', timeZone: timezone,
});
export function localDay(ms: number, timezone: string, formatter = dates(timezone)) {
  const parts = formatter.formatToParts(ms);
  const part = (key: string) => parts.find(p => p.type === key)?.value ?? '';
  return [part('year'), part('month'), part('day')].join('-');
}

export function summarize(value: unknown, timezone: string) {
  const sessions = new Map<string, Session>();
  const formatter = dates(timezone);
  let skipped = 0;
  for (const r of rows(value)) {
    const key = id(r.trainingId);
    const stamp = finite(r.startTimestamp);
    const started = !stamp ? 0 : stamp > 100_000_000_000 ? stamp : stamp * 1000;
    const day = started > 0 ? localDay(started, timezone, formatter) : r.date;
    if (!key || !validDay(day)) {
      skipped++;
      continue;
    }
    const kind = finite(r.type) ?? 0;
    sessions.set(key + ':' + kind, {
      id: key, kind, title: name(r.title, labelOf(kind)), day, started,
      seconds: finite(r.trainingTime), calories: finite(r.calorie), volume: finite(r.totalCapacity),
    });
  }
  return { items: Array.from(sessions.values()).sort((a, b) => b.started - a.started), skipped };
}

export function calendar(value: unknown, month: string, today: string): Booking[] {
  const result: Booking[] = [];
  for (const row of rows(value, 62)) {
    const day = String(row.date ?? '').slice(0, 10);
    requireShape(validDay(day));
    if (day.slice(0, 7) !== month) continue;
    for (const plan of rows(row.trainingPlanList ?? [], 100)) {
      const title = name(plan.title, name(plan.exclusivePlanName, 'Workout'));
      const complete = plan.isFinish == null
        ? !!(plan.trainingId || plan.finishTime) || (day < today && !flag(plan.isReservation))
        : flag(plan.isFinish);
      result.push({ title, day, status: complete ? 'complete' : day < today ? 'past' : 'planned' });
    }
  }
  return result.sort((a, b) => a.day.localeCompare(b.day));
}

function kindOf(value: unknown): Kind {
  const method = finite(value);
  return method === 5 ? 'vita' : method === 2 || method === 0 ? 'timer' : 'reps';
}
function sideOf(value: unknown) {
  return finite(value) === 1 ? 'L' as const : finite(value) === 2 ? 'R' as const : '' as const;
}

function values(v: unknown): number[] {
  if (!Array.isArray(v)) return [];
  return v.map(finite).filter((n): n is number => n !== null);
}

function details(v: unknown): Row {
  if (typeof v === 'string') {
    try { v = JSON.parse(v); } catch { return {}; }
  }
  return isRow(v) ? v : {};
}

export function breakdown(value: unknown): Movement[] {
  return rows(value, 200).map(ex => {
    const kind = kindOf(ex.completionMethod);
    const sets: CompletedSet[] = [];
    for (const [i, s] of rows(ex.finishedReps ?? [], 300).entries()) {
      const target = finite(s.targetCount);
      const done = finite(s.finishedCount);
      const time = finite(s.time);
      if (kind === 'reps' ? !done : (time === 0 && !done)) continue;
      const info = details(s.trainingInfoDetail);
      const side = flag(ex.isLeftRight) ? sideOf(s.leftRight) : '';
      const left = values(info.leftWeights), right = values(info.rightWeights);
      const active = (cable: string) => ['Watts', 'Amplitudes', 'RopeSpeeds', 'FinishedTimes']
        .some(field => values(info[cable + field]).length);
      // The combined array may report pulling force instead of resistance.
      // Vita, bilateral telemetry and uneven side arrays must never pair by index.
      const both = !side && active('left') && active('right');
      const cableLoads = side === 'L' ? left : side === 'R' ? right : [...left, ...right];
      const loads = (cableLoads.length || kind === 'vita' || both ? cableLoads : values(info.weights))
        .filter(w => w > 0);
      const watts = [...values(info.leftWatts), ...values(info.rightWatts)];
      const volume = finite(s.capacity);
      const averageLoad = !loads.length && kind === 'reps' && !!(done && volume);
      const peak = loads.reduce((best, n) => Math.max(best, n), 0);
      sets.push({
        index: i + 1, side, target, volume, averageLoad,
        seconds: time, reps: kind === 'timer' ? null : done,
        resistance: peak || (averageLoad ? volume! / done! : null),
        watts: watts.length ? watts.reduce((a, b) => a + b, 0) / watts.length : null,
      });
    }
    return { id: id(ex.actionLibraryGroupId), name: name(ex.actionLibraryName, 'Exercise'), kind, sets };
  });
}

export function workouts(value: unknown): SavedWorkout[] {
  return rows(value, 500).map(item => {
    const code = templateCode(item.code);
    requireShape(code && id(item.id));
    return { code, name: name(item.name, name(item.title, 'Workout')),
      minutes: finite(item.durationMinute), exercises: finite(item.actionNum) };
  });
}

function csv(v: unknown) {
  return v == null || v === '' ? [] : String(v).replace(/,+$/, '').split(',');
}
function field(items: string[], index: number) {
  return finite(items.length === 1 ? items[0] : items[index]);
}

export function workout(item: unknown, code: string) {
  requireShape(isRow(item) && (item.code == null || item.code === code));
  const moves: PlanMove[] = rows(item.actionLibraryList, 100).map(move => {
    const amounts = csv(move.setsAndReps);
    const rests = csv(move.breakTime2 ?? move.breakTime);
    const levels = csv(move.level);
    const usesLevel = levels.some(n => Number(n) > 0);
    const preset = Number(move.templatePresetId ?? -1);
    const loadType = usesLevel ? 'level' : preset !== -1 ? 'rm' : 'weight';
    const loads = usesLevel ? levels : csv(loadType === 'rm' ? move.counterweight2 : move.weights);
    const kinds = csv(move.completionMethod);
    const selected = csv(move.selectCompletionMethod);
    const sides = csv(move.leftRight);
    requireShape(amounts.length > 0 && amounts.length <= 100);
    const sets = amounts.map((v, i): PlanSet => {
      const amount = finite(v), rest = field(rests, i) ?? 60;
      const load = field(loads, i);
      requireShape(amount && Number.isInteger(amount) && amount <= 86400
        && rest <= 86400 && (load === null || load <= 10000));
      const original = field(kinds, i);
      const method = original === 0 && selected.length ? field(selected, i) === 1 ? 2 : 1 : original;
      return { amount, rest, load, loadType, side: sideOf(field(sides, i)), kind: kindOf(method) };
    });
    return { name: name(move.title, name(move.actionLibraryName, 'Exercise')), sets };
  });
  requireShape(moves.length);
  return { name: name(item.name, name(item.title, 'My workout')), moves };
}

export function movementPage(basic: Row[], complete: unknown, accessories: unknown): Exercise[] {
  const lookup = new Map(rows(complete, 100).map(r => [id(r.id), r]));
  const equipment = new Map(rows(accessories, 512).map(r => [id(r.id), name(r.name)]));
  return basic.map(item => {
    const key = id(item.id);
    const info = { ...item, ...(lookup.get(key) ?? {}) };
    const gear = csv(info.accessories).map(n => equipment.get(n.trim())).filter(Boolean).join(', ');
    const title = name(info.title, name(info.name));
    requireShape(title && key);
    return {
      id: key, name: title, gear, kind: kindOf(info.completionMethod),
      muscle: name(info.mainMuscleGroupName, name(item.muscle)), unilateral: flag(info.isLeftRight),
    };
  });
}
