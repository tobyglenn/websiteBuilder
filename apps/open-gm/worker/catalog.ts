import type { CatalogCard, CatalogDetail, CatalogType, ResultMap } from '../src/model.ts';
import { Failure, finite, flag, id, isRow, name, requireShape, rows, type Row } from './errors.ts';

const levels = ['', 'Beginner', 'Intermediate', 'Advanced'];
export function catalogId(value: unknown) {
  const digits = id(value);
  return digits && digits.length <= 19 && BigInt(digits) < 2n ** 63n ? digits : '';
}
const names = (value: unknown) => rows(value ?? [], 100).map(r => name(r.categoryName) || name(r.name)).filter(Boolean);
function positive(value: unknown, max: number) {
  const n = finite(value);
  return n && Number.isInteger(n) && n <= max ? n : null;
}
const retired = (row: Row) => flag(row.isDeprecated) || flag(row.delFlag);
function card(row: Row, type: CatalogType): CatalogCard | null {
  const key = catalogId(row.id);
  const title = name(type === 'courses' ? row.courseTitle : row.name);
  if (!key || !title) return null;
  return {
    id: key, title, categories: [...new Set([...names(row.categoryList), name(row.categoryName)].filter(Boolean))].slice(0, 12),
    difficulty: levels[positive(row.difficultyId, 3) ?? 0],
    minutes: positive(row.durationMinute, 1440),
    weeks: positive(row.weekCount, 104),
    frequency: positive(row.weekTrainingFrequency, 7),
    favorite: flag(row.isMyFavorites),
    inactive: retired(row) || flag(row.status),
  };
}

export function catalog(value: unknown, type: CatalogType, page: number): ResultMap['catalog'] {
  const data = rows(value, 200);
  const unique = new Map<string, CatalogCard>();
  // Some program listings report isPermission=false for accessible programs.
  // This list is metadata only. The detail endpoint enforces account access.
  for (const row of data) {
    const item = card(row, type);
    if (item && !unique.has(item.id)) unique.set(item.id, item);
  }
  requireShape(!data.length || unique.size > 0);
  return { items: [...unique.values()], more: data.length === 200 && page < 100 };
}

function goal(row: Row) {
  const method = finite(row.completionMethod);
  if (method === 4) {
    const seconds = positive(row.burningTimes, 86400);
    return seconds ? seconds + ' sec follow-along' : 'Follow-along';
  }
  const raw = row.setsAndReps;
  if (typeof raw !== 'string' && typeof raw !== 'number') return '';
  const sets = String(raw).slice(0, 1024).split(',').map(s => s.trim()).filter(Boolean);
  if (!sets.length || sets.length > 100 || !sets.every(s => /^\d{1,5}(\.\d{1,2})?$/.test(s))) return '';
  const unit = method === 5 ? ' kcal' : method === 2 || (method === 0 && String(row.selectCompletionMethod) === '1')
    ? ' sec' : method === 1 ? ' reps' : '';
  return (sets.length > 1 && new Set(sets).size === 1 ? sets.length + ' × ' + sets[0] : sets.join(', ')) + unit;
}

export function catalogDetail(value: unknown, type: CatalogType, number: string): CatalogDetail {
  requireShape(isRow(value) && catalogId(value.id) === number);
  if (retired(value)) throw new Failure('not_found', 404);
  // Require explicit permission on every request. Missing, expired or
  // otherwise restricted permissions can never be inferred from a list.
  if (!flag(value.isPermission)) throw new Failure('restricted', 403);
  const item = card(value, type);
  requireShape(item);
  const detail: CatalogDetail = {
    item, summary: name(type === 'programs' ? value.description : value.courseContext),
    movements: [], schedule: [],
  };
  if (type === 'courses') {
    detail.movements = rows(value.actionLibraryList ?? [], 500).map(row => {
      if (retired(row) || (Object.hasOwn(row, 'isPermission') && !flag(row.isPermission))) return null;
      return { name: name(row.title, 'Exercise'), goal: goal(row),
        muscle: name(row.mainMuscleGroupName) || names(row.mainMuscleGroupList).join(', ').slice(0, 160) };
    });
  } else {
    detail.schedule = rows(value.exclusivePlanWeekList ?? [], 104).map((week, i) => ({
      number: positive(week.week, 104) ?? i + 1,
      days: rows(week.exclusivePlanDayList ?? [], 7).map((day, j) => ({
        number: positive(day.day, 7) ?? j + 1,
        courses: rows(day.courseList ?? [], 20).map(row => card(row, 'courses')),
      })),
    }));
  }
  return detail;
}
