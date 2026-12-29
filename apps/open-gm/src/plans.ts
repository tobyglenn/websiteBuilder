import { dayKey, shift, validDay, type Exercise, type Movement, type Plan, type PlanMove, type PlanSet, type Session, type Unit } from './model.ts';

export function emptyPlan(unit: Unit, day = dayKey()): Plan {
  return { name: '', day, moves: [], notes: '', unit };
}
export function moveFor(exercise: Pick<Exercise, 'name' | 'kind' | 'unilateral'>): PlanMove {
  const { name, kind, unilateral } = exercise;
  return { name, sets: Array.from({ length: unilateral ? 6 : 3 }, (_, i) => ({
    kind, amount: kind === 'reps' ? 8 : 30, rest: 60, load: null,
    loadType: kind === 'vita' ? 'level' : 'weight',
    side: !unilateral ? '' : i % 2 ? 'R' : 'L',
  })) };
}

export function copySession(name: string, items: Movement[], unit: Unit): Plan {
  const moves = items.map(item => {
    const sets: PlanSet[] = [];
    for (const set of item.sets) {
      const amount = item.kind === 'reps' ? set.reps : set.seconds ?? set.target;
      if (amount == null || amount <= 0) continue;
      sets.push({
        kind: item.kind, side: set.side, amount: Math.max(1, Math.round(amount)), rest: 60,
        // Never infer a machine setting from average volume, bilateral force or a Vita pull.
        load: item.kind === 'vita' || set.averageLoad || set.resistance == null ? null : Number(set.resistance.toFixed(2)),
        loadType: item.kind === 'vita' ? 'level' : 'weight',
      });
    }
    return { name: item.name, sets };
  }).filter(move => move.sets.length);
  return { ...emptyPlan(unit), name, moves };
}

export function stats(plan: Plan) {
  const sets = plan.moves.flatMap(move => move.sets);
  const reps = sets.reduce((total, s) => total + (s.kind === 'reps' ? s.amount : 0), 0);
  const timed = sets.reduce((total, s) => total + (s.kind !== 'reps' ? s.amount : 0), 0);
  const rest = sets.slice(0, -1).reduce((total, s) => total + s.rest, 0);
  const volume = sets.reduce((total, s) => total +
    (s.kind === 'reps' && s.loadType === 'weight' && s.load != null ? s.amount * s.load : 0), 0);
  return { sets: sets.length, reps, timed, rest, volume };
}

export const fileLimit = 1_048_576;
const textField = (v: unknown, max: number): v is string =>
  typeof v === 'string' && v.length <= max && !/[\x00-\x08\x0b\x0c\x0e-\x1f\u007f\u202a-\u202e\u2066-\u2069]/.test(v);
const bounded = (value: unknown, floor: number, max: number) =>
  typeof value === 'number' && value >= floor && value <= max;
const object = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && !!v && !Array.isArray(v);
function invalid(): never { throw new Error('Choose an Open GM web plan with valid dates, exercises and sets.'); }
export function checkedPlan(value: unknown): Plan {
  if (!object(value) || !validDay(value.day) || !textField(value.name, 160) || !value.name.trim()
      || !textField(value.notes, 2000) || !['kg', 'lb'].includes(String(value.unit)) || typeof value.unit !== 'string'
      || !Array.isArray(value.moves) || value.moves.length < 1 || value.moves.length > 100) return invalid();
  const moves: PlanMove[] = value.moves.map((move: unknown) => {
    if (!object(move) || !textField(move.name, 160) || !move.name.trim() || !Array.isArray(move.sets)
      || move.sets.length < 1 || move.sets.length > 100) return invalid();
    const sets = move.sets.map((s: unknown): PlanSet => {
      if (!object(s) || (s.kind !== 'reps' && s.kind !== 'timer' && s.kind !== 'vita')
          || (s.loadType !== 'level' && s.loadType !== 'rm' && s.loadType !== 'weight')
          || (s.side !== 'L' && s.side !== 'R' && s.side !== '')
          || typeof s.amount !== 'number' || typeof s.rest !== 'number'
          || !Number.isInteger(s.amount) || !bounded(s.amount, 1, 86400)
          || !Number.isInteger(s.rest) || !bounded(s.rest, 0, 86400)
          || (s.load !== null && (typeof s.load !== 'number' || !bounded(s.load, 0, 10000)))
          || (s.loadType === 'level' && s.load !== null && (!Number.isInteger(s.load) || s.load < 1 || s.load > 10)))
        return invalid();
      return { amount: s.amount, load: s.load, rest: s.rest, kind: s.kind, side: s.side, loadType: s.loadType };
    });
    return { name: move.name.trim(), sets };
  });
  const plan = { name: value.name.trim(), day: value.day, moves, unit: value.unit as Unit, notes: value.notes.trim() };
  if (new TextEncoder().encode(JSON.stringify(plan)).length > fileLimit - 100) return invalid();
  return plan;
}

export function readPlan(text: string): Plan {
  if (new TextEncoder().encode(text).length > fileLimit) return invalid();
  let root: unknown;
  try { root = JSON.parse(text); } catch { return invalid(); }
  if (!object(root) || root.format !== 'open-gm-web' || root.version !== 1) return invalid();
  return checkedPlan(root.plan);
}

export function writePlan(plan: Plan) {
  return JSON.stringify({ format: 'open-gm-web', version: 1, plan: checkedPlan(plan) });
}

export function setLine(set: PlanSet, unit: Unit) {
  const side = set.side ? set.side + ' ' : '';
  const amount = set.amount + (set.kind === 'reps' ? set.amount === 1 ? ' rep' : ' reps' : ' sec');
  const label = set.loadType === 'weight' ? unit : set.loadType === 'level' ? 'level' : 'RM';
  const weight = set.load == null ? '' : set.loadType === 'level' ? ` at level ${set.load}` : ` at ${set.load} ${label}`;
  return side + amount + weight;
}

export function planText(plan: Plan) {
  return [plan.name, plan.day, '', ...plan.moves.map((move, i) =>
    [`${i + 1}. ${move.name}`, ...move.sets.map((s, j) => {
      const final = i === plan.moves.length - 1 && j === move.sets.length - 1;
      return `   ${j + 1}. ${setLine(s, plan.unit)}` + (!final && s.rest ? `, rest ${s.rest} sec` : '');
    })].join('\n')), '', plan.notes].join('\n').trim();
}

// RFC 5545 TEXT, including UTF-8 line folding. Never let a user-provided
// newline introduce calendar directives, attendees, links or alarms.
function icsText(s: string) {
  return s.replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n').replace(/[,;]/g, '\\$&');
}
function folded(text: string) {
  const encoder = new TextEncoder();
  let column = 0;
  let result = '';
  for (const c of text) {
    const bytes = encoder.encode(c).length;
    if (column + bytes > 75) { result += '\r\n '; column = 1; }
    result += c;
    column += bytes;
  }
  return result;
}
export function calendarFile(events: { title: string; day: string; description: string }[]) {
  const dt = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const values = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Toby On Fitness Tech//Open GM Web//EN', 'CALSCALE:GREGORIAN'];
  for (const event of events) {
    if (!validDay(event.day)) return invalid();
    values.push('BEGIN:VEVENT', 'UID:' + crypto.randomUUID() + '@tobyonfitnesstech.com', 'DTSTAMP:' + dt,
      'DTSTART;VALUE=DATE:' + event.day.replaceAll('-', ''),
      'DTEND;VALUE=DATE:' + shift(event.day, 1).replaceAll('-', ''),
      'SUMMARY:' + icsText(event.title), 'DESCRIPTION:' + icsText(event.description), 'TRANSP:TRANSPARENT', 'END:VEVENT');
  }
  return [...values, 'END:VCALENDAR', ''].map(folded).join('\r\n');
}

function cell(value: string | number | null) {
  const text = String(value ?? '').replace(/[\r\n\t]/g, ' ');
  const escaped = /^[\s\uFEFF]*[=+@-]/.test(text) ? "'" + text : text;
  return '"' + escaped.replaceAll('"', '""') + '"';
}
export function historyCSV(records: Session[], unit: Unit) {
  const lines = [['Date', 'Workout', 'Duration (s)', 'Calories (kcal)', 'Volume (' + unit + ')'].map(cell).join(',')];
  for (const r of records) {
    lines.push([r.day, r.title, r.seconds, r.calories, r.volume].map(cell).join(','));
  }
  return lines.join('\r\n') + '\r\n';
}
