// The API shares these deliberately narrow models with the browser.
// No account, device, profile or credential fields belong in a training record.
export type Unit = 'kg' | 'lb';
export type Region = 'Global' | 'EU';
export type Mode = 'account' | 'sample' | 'guest';
export type Kind = 'reps' | 'timer' | 'vita';
export type Side = '' | 'L' | 'R';
export interface Session {
  id: string;
  kind: number;
  title: string;
  started: number;
  day: string;
  seconds: number | null;
  calories: number | null;
  volume: number | null;
}
export interface CompletedSet {
  index: number;
  reps: number | null;
  seconds: number | null;
  target: number | null;
  side: Side;
  resistance: number | null;
  averageLoad: boolean;
  volume: number | null;
  watts: number | null;
}
export interface Movement {
  id: string;
  name: string;
  kind: Kind;
  sets: CompletedSet[];
}
export interface Booking {
  day: string;
  title: string;
  status: 'planned' | 'complete' | 'past';
}
export interface Exercise {
  id: string;
  name: string;
  muscle: string;
  gear: string;
  kind: Kind;
  unilateral: boolean;
}
export interface Group { id: string; name: string }
export interface SavedWorkout { code: string; name: string; minutes: number | null; exercises: number | null }
export interface PlanSet {
  kind: Kind;
  amount: number;
  load: number | null;
  rest: number;
  side: Side;
  loadType: 'weight' | 'level' | 'rm';
}
export interface PlanMove { name: string; sets: PlanSet[] }
export interface Plan { name: string; day: string; unit: Unit; moves: PlanMove[]; notes: string }
export type CatalogType = 'courses' | 'programs';
export interface CatalogCard {
  id: string;
  title: string;
  categories: string[];
  difficulty: string;
  minutes: number | null;
  weeks: number | null;
  frequency: number | null;
  favorite: boolean;
  inactive: boolean;
}
export interface CourseMove { name: string; muscle: string; goal: string }
export interface ProgramDay { number: number; courses: Array<CatalogCard | null> }
export interface ProgramWeek { number: number; days: ProgramDay[] }
export interface CatalogDetail {
  item: CatalogCard;
  summary: string;
  movements: Array<CourseMove | null>;
  schedule: ProgramWeek[];
}
export interface RequestMap {
  catalog: { type: CatalogType; page: number };
  detail: { type: CatalogType; id: string };
  history: { start: string; end: string };
  sets: { day: string; id: string; kind: number };
  calendar: { month: string };
  workouts: Record<string, never>;
  workout: { code: string };
  groups: Record<string, never>;
  exercises: { group: string; page: number };
}
export interface ResultMap {
  catalog: { items: CatalogCard[]; more: boolean };
  detail: CatalogDetail;
  history: { items: Session[]; skipped: number };
  sets: { items: Movement[] };
  calendar: { items: Booking[] };
  workouts: { items: SavedWorkout[] };
  workout: { name: string; moves: PlanMove[] };
  groups: { items: Group[] };
  exercises: { items: Exercise[]; more: boolean; total: number };
}
export type Action = keyof RequestMap;
export type Query = <K extends Action>(action: K, params: RequestMap[K]) => Promise<ResultMap[K]>;

export function dayKey(date = new Date()): string {
  const n = (v: number) => String(v).padStart(2, '0');
  return `${date.getFullYear()}-${n(date.getMonth() + 1)}-${n(date.getDate())}`;
}

export function validDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(value)) return false;
  const time = Date.parse(value + 'T12:00:00Z');
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

export function shift(day: string, by: number) {
  const date = new Date(day + 'T12:00:00Z');
  date.setUTCDate(date.getUTCDate() + by);
  return date.toISOString().slice(0, 10);
}

export function firstOfWeek(day: string) {
  const weekday = new Date(day + 'T12:00:00Z').getUTCDay();
  return shift(day, -(weekday + 6) % 7);
}

export function monthStart(month: string, by = 0) {
  const date = new Date(month + '-01T12:00:00Z');
  date.setUTCMonth(date.getUTCMonth() + by);
  return date.toISOString().slice(0, 10);
}

export function days(start: string, count: number) {
  return Array.from({ length: count }, (_, i) => shift(start, i));
}

export function labelOf(kind: number): string {
  return ({ 1: 'Free lift', 2: 'Program', 5: 'Custom', 7: 'Quick' } as Record<number, string>)[kind] ?? 'Workout';
}

export function convert(amount: number, from: Unit, to: Unit) {
  return from === to ? amount : (to === 'kg' ? amount * 0.45359237 : amount / 0.45359237);
}
