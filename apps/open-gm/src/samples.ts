import { convert, dayKey, days, monthStart, shift,
  type CatalogCard, type CatalogDetail, type Exercise, type Movement, type PlanMove, type Query, type Session, type Unit } from './model.ts';
import { moveFor } from './plans.ts';

// These are local examples, never mixed into a connected account.
const options = [
  ['Barbell bench press', 'Chest', 'Barbell, bench'],
  ['Incline chest press', 'Chest', 'Handles, bench'],
  ['Cable fly', 'Chest', 'Handles'],
  ['Standing overhead press', 'Shoulders', 'Barbell'],
  ['Lateral raise', 'Shoulders', 'Handles'],
  ['Triceps pushdown', 'Arms', 'Rope'],
  ['Seated row', 'Back', 'Handles, bench'],
  ['Lat pulldown', 'Back', 'Barbell, bench'],
  ['Single-arm row', 'Back', 'Handle, bench', 'left-right'],
  ['Face pull', 'Shoulders', 'Rope'],
  ['Hammer curl', 'Arms', 'Handles'],
  ['Biceps curl', 'Arms', 'Barbell'],
  ['Goblet squat', 'Quadriceps', 'Handles'],
  ['Reverse lunge', 'Quadriceps', 'Handles', 'left-right'],
  ['Romanian deadlift', 'Hamstrings', 'Barbell'],
  ['Barbell hip thrust', 'Glutes', 'Barbell, bench'],
  ['Leg curl', 'Hamstrings', 'Ankle straps, bench'],
  ['Standing calf raise', 'Calves', 'Barbell'],
  ['Pallof press', 'Core', 'Handle', 'left-right'],
  ['Cable crunch', 'Core', 'Rope'],
  ['Plank', 'Core', 'Bodyweight', 'timer'],
  ['Side plank', 'Core', 'Bodyweight', 'timer'],
  ['Rowing interval', 'Full body', 'Rowing bench', 'timer'],
  ['Vita pull', 'Back', 'Handles', 'vita'],
] as const;

export const localExercises: Exercise[] = options.map(([name, muscle, gear, style], i) => ({
  name, muscle, gear, id: String(i + 1),
  kind: style === 'timer' ? 'timer' : style === 'vita' ? 'vita' : 'reps',
  unilateral: style === 'left-right',
}));
const examples = [
  { name: 'Press & shoulders', ids: [0, 3, 4, 5], loads: [35, 24, 5, 15] },
  { name: 'Back & biceps', ids: [6, 7, 8, 10], loads: [28, 30, 13, 8] },
  { name: 'Lower body', ids: [12, 14, 15, 17], loads: [20, 45, 52, 48] },
  { name: 'Core & conditioning', ids: [18, 20, 22, 23], loads: [8, 0, 0, 0] },
];
function exampleMoves(i: number, unit: Unit, gain = 1): PlanMove[] {
  const row = examples[i];
  return row.ids.map((id, j) => {
    const item = moveFor(localExercises[id]);
    return { ...item, sets: item.sets.map((s, k) => ({
      ...s, amount: s.kind === 'reps' ? 10 - (k % 3) : 30,
      load: row.loads[j] ? Math.round(convert(row.loads[j] * gain, 'kg', unit) * 2) / 2 : s.kind === 'vita' ? 3 : null,
    })) };
  });
}

function sessionDetail(i: number, unit: Unit, gain: number): Movement[] {
  return exampleMoves(i, unit, gain).map((move, j) => ({
    id: String(examples[i].ids[j] + 1), name: move.name, kind: move.sets[0].kind,
    sets: move.sets.map((set, k) => ({
      index: k + 1, side: set.side, target: set.amount, averageLoad: false,
      seconds: set.kind === 'reps' ? set.amount * 3 : set.amount,
      reps: set.kind === 'reps' ? set.amount : set.kind === 'vita' ? 16 + k : null,
      resistance: set.loadType === 'level' ? null : set.load,
      volume: set.loadType === 'weight' && set.load ? set.load * set.amount : null,
      watts: set.load || set.kind === 'vita' ? 76 + i * 3 + k * 5 : null,
    })),
  }));
}

const courses: CatalogCard[] = examples.map(({ name }, i) => ({
  id: String(700 + i), title: name, categories: [i === 3 ? 'Conditioning' : 'Strength'],
  difficulty: i % 2 === 0 ? 'Intermediate' : 'Beginner', minutes: 32 + i * 2,
  favorite: i === 0, weeks: null, frequency: null, inactive: false,
}));
const program: CatalogCard = {
  id: '800', title: 'Two weeks of strength', categories: ['Full body'], difficulty: 'Intermediate',
  minutes: null, weeks: 2, frequency: 3, favorite: false, inactive: false,
};
function sampleDetail(id: string): CatalogDetail {
  if (id === program.id) return {
    item: program, summary: 'Alternate upper and lower body workouts with rest days between sessions.', movements: [],
    schedule: [1, 2].map(number => ({ number, days: [1, 2, 3, 4, 5, 6, 7].map(day => ({
      number: day, courses: day === 1 ? [courses[number - 1]] : day === 3 ? [courses[2]] : day === 5 ? [courses[2 - number]] : [],
    })) })),
  };
  const i = courses.findIndex(c => c.id === id);
  if (i < 0) throw new Error('This example is unavailable.');
  return {
    item: courses[i], summary: '', schedule: [],
    movements: examples[i].ids.map(index => {
      const { name, muscle, kind, unilateral } = localExercises[index];
      const goal = kind === 'reps' ? '10, 9, 8 reps' + (unilateral ? ' each side' : '') : '3 × 30 sec';
      return { name, muscle, goal };
    }),
  };
}

export function sampleQuery(unit: Unit): Query {
  const today = dayKey();
  const records: Session[] = [];
  const sets = new Map<string, Movement[]>();
  for (let back = 0; back < 128; back++) {
    const offset = back % 7;
    if (![0, 2, 4, 5].includes(offset) || [12, 25, 33, 44, 60, 86].includes(back)) continue;
    const i = [2, 1, 0, 3][[0, 2, 4, 5].indexOf(offset)];
    const day = shift(today, -back);
    const rows = sessionDetail(i, unit, 1 - Math.floor(back / 7) * 0.018);
    const volume = rows.flatMap(r => r.sets).reduce((v, s) => v + (s.volume ?? 0), 0);
    const id = String(500 + back);
    sets.set(id, rows);
    records.push({
      id, day, title: examples[i].name, kind: back % 3 ? 2 : 5,
      started: new Date(day + 'T07:15:00').getTime(),
      seconds: 1800 + i * 180 + offset * 42, calories: 208 + i * 41 + offset * 2, volume,
    });
  }
  const query = async (action: string, params: Record<string, string | number>) => {
    switch (action) {
      case 'catalog': return { items: params.type === 'programs' ? [program] : courses, more: false };
      case 'detail': return sampleDetail(String(params.id));
      case 'history': return { items: records.filter(s => s.day >= String(params.start) && s.day <= String(params.end)), skipped: 0 };
      case 'sets': return { items: sets.get(String(params.id)) ?? [] };
      case 'calendar': {
        const upcoming = days(monthStart(String(params.month)), 31)
          .filter(day => day.startsWith(String(params.month)) && day > today && day < shift(today, 27))
          .map(day => ({ day, distance: Math.round((Date.parse(day) - Date.parse(today)) / 86400000) }))
          .filter(({ distance }) => [2, 4, 6].includes(distance % 7))
          .map(({ day, distance }) => ({ day, title: examples[Math.floor(distance / 2) % 4].name, status: 'planned' }));
        return { items: upcoming };
      }
      case 'workouts': return { items: examples.map((e, i) => ({ code: String(i), name: e.name, minutes: 32 + 2*i, exercises: 4 })) };
      case 'workout': return { name: examples[Number(params.code)].name, moves: exampleMoves(Number(params.code), unit) };
      case 'groups': return { items: [{ id: 'local', name: 'Starting exercises' }] };
      case 'exercises': return { items: localExercises, more: false, total: localExercises.length };
      default: throw new Error('This example is unavailable.');
    }
  };
  return query as Query;
}
