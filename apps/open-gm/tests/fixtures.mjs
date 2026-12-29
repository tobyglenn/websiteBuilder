// All fixtures are synthetic. Transport never issues a network request.
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { ORIGIN } from '../worker/api.ts';
import { dayKey, shift } from '../src/model.ts';
import { serve } from '../worker/index.ts';

export const today = dayKey();
export const USER = 'alex@example.invalid';
export const SECRET = 'sample-only';
export const loginBody = { email: USER, password: SECRET, region: 'Global', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, offset: -new Date().getTimezoneOffset() };
export function makeEnv() {
  return {
    OPEN_GM_SESSION_KEY: randomBytes(32).toString('base64'),
    LOGIN_LIMIT: { limit: async () => ({ success: true }) },
    READ_LIMIT: { limit: async () => ({ success: true }) },
    STATIC_FILES: { async fetch(req) {
      const path = new URL(req.url).pathname;
      const file = path.endsWith('/') ? path + 'index.html' : path;
      return new Response(await readFile(new URL('../public' + file, import.meta.url)));
    } },
  };
}

export function makeRequest(route, data = {}, token = '', overrides = {}) {
  return new Request(ORIGIN + '/open-gm/api/' + route, {
    method: 'POST', headers: {
      Origin: ORIGIN, 'CF-Connecting-IP': '192.0.2.10', 'Sec-Fetch-Site': 'same-origin', 'X-Open-GM': '1',
      'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...overrides,
    }, body: JSON.stringify(data),
  });
}

export const json = (data, code = 0) => Response.json({ code, message: 'not-for-client', data });
export const sessionRows = [0, 3, 4, 11, 16, 24, 37, 59, 83].map((days, i) => ({
  trainingId: String(900 + i), title: i === 0 ? 'Upper body strength' : i % 2 ? 'Push day' : 'Pull day',
  type: i === 4 ? 1 : i % 2 === 0 ? 5 : 2, startTimestamp: Date.parse(shift(today, -days) + 'T12:00:00Z') / (i % 2 ? 1 : 1000),
  trainingTime: 2460 + i * 10, totalCapacity: 3780 - i * 20, calorie: 340 - i,
  phone: 'unwanted-contact', appUserId: 'private-user',
}));


export const courses = [
  { id: 701, courseTitle: 'Press & pull', durationMinute: 28, difficultyId: 2, categoryList: [{ categoryName: 'Strength' }],
    isMyFavorites: true, courseImg: 'https://media.invalid/private-user', link: 'upstream-only' },
  { id: 702, courseTitle: 'Core reset', durationMinute: 12, difficultyId: 1, categoryName: 'Mobility' },
  { id: 705, courseTitle: 'Coach’s choice', durationMinute: 24, difficultyId: 2, categoryName: 'Strength' },
  { id: 706, courseTitle: 'Retired ride', durationMinute: 20, difficultyId: 2, categoryName: 'Cycling', status: 1 },
];
export const programs = [
  { id: 801, name: 'Start strong', weekCount: 2, weekTrainingFrequency: 2, difficultyId: 1,
    categoryList: [{ name: 'Strength' }], description: 'Alternate core work with upper body strength.', isPermission: false },
];

export function fixture({ atOrigin = false, paginate = false } = {}) {
  let pageFailure = paginate;
  const requests = [];
  const env = makeEnv();
  async function transport(req) {
    const url = new URL(req.url);
    const path = url.pathname;
    requests.push({ path, method: req.method, host: url.hostname, query: url.search, version: req.headers.get('Versioncode') });
    if (!['api2.speediance.com', 'euapi.speediance.com'].includes(url.hostname) || url.protocol !== 'https:')
      throw new Error('Unexpected target');
    if ((!atOrigin && req.redirect !== 'manual') || req.headers.has('Cookie') || req.headers.has('Authorization')) throw new Error('Unsafe forwarding');
    if (path === '/api/app/v2/login/verifyIdentity') return json({ isExist: true, hasPwd: true });
    if (path === '/api/app/v2/login/byPass') {
      const input = await req.json();
      return input.password === SECRET ? json({ token: 'upstream-only', appUserId: 'private-user' })
        : json({ email: USER, password: SECRET }, 1);
    }
    if (req.method !== 'GET') throw new Error('Unexpected write');
    if (req.headers.get('token') !== 'upstream-only' || req.headers.get('App_user_id') !== 'private-user') return json(null, 91);
    if (path === '/api/mobile/v2/report/userTrainingDataRecord') {
      return json(sessionRows.filter(r => {
        const date = new Date(r.startTimestamp > 1e11 ? r.startTimestamp : r.startTimestamp * 1000).toISOString().slice(0, 10);
        return date >= url.searchParams.get('startDate') && date <= url.searchParams.get('endDate');
      }));
    }
    if (/^\/api\/app\/trainingInfo\/(course|ctt)TrainingInfoDetail\/90\d$/.test(path)) return json([
      { actionLibraryGroupId: '3', actionLibraryName: 'Barbell Bench Press', completionMethod: 1, finishedReps: [
        { finishedCount: 8, targetCount: 8, time: 24, capacity: 400,
          trainingInfoDetail: { leftWeights: [49, 50], rightWeights: [49, 50, 50], weights: [600], leftWatts: [70, 81], rightWatts: [90] } },
        { finishedCount: 6, targetCount: 8, time: 20, capacity: 300, trainingInfoDetail: '{}' },
      ] },
      { actionLibraryName: 'Vita Pull', completionMethod: 5, finishedReps: [
        { finishedCount: 16, targetCount: 30, time: 30, trainingInfoDetail: '{"weights":[751],"leftWeights":[12,13],"rightWeights":[11]}' },
        { finishedCount: 0, targetCount: 30, time: 0 },
      ] },
    ]);
    if (path === '/api/app/v5/trainingCalendar/monthNew') {
      return json([{ date: today, trainingPlanList: [
        { title: 'Upper body strength', isFinish: true }, { title: 'Evening mobility', isReservation: true },
      ] }, { date: shift(today, 2), trainingPlanList: [{ title: 'Leg training', isReservation: true }] }]);
    }
    if (path === '/api/app/v4/customTrainingTemplate/appPage') return json([
      { id: '1', name: 'Leg training', code: 'T001', durationMinute: 25, actionNum: 1 },
    ]);
    if (path === '/api/app/v3/customTrainingTemplate/detailByCode') return json({
      name: 'Leg training', code: 'T001', actionLibraryList: [
        { title: 'Goblet squat', setsAndReps: '8,8,6', weights: '18,18,20', breakTime2: '90', completionMethod: 1, templatePresetId: -1 },
      ],
    });
    if (path === '/api/app/v2/course/page') {
      if (!paginate) return json(courses);
      if (url.searchParams.get('pageNo') === '1') return json(Array(50).fill(courses).flat());
      if (pageFailure) { pageFailure = false; return json(null, 500); }
      return json([...courses, { id: 707, courseTitle: 'Ladder intervals', difficultyId: 3, durationMinute: 44, categoryName: 'Strength' }]);
    }
    if (path === '/api/mobile/exclusivePlan/page') return json(programs);
    if (path === '/api/app/exclusivePlan/801') return json({
      ...programs[0], isPermission: true, exclusivePlanWeekList: [1, 2].map(week => ({
        week, exclusivePlanDayList: [1, 2, 3, 4, 5, 6, 7].map(day => ({
          day, ...(day === 1 || day === 4 ? { courseList: [courses[day === 1 ? 1 : 0]] } : {}),
        })),
      })),
    });
    if (path === '/api/app/v2/course/info/701') return json({
      ...courses[0], isPermission: 1, courseContext: 'Alternate presses and rows.',
      actionLibraryList: [
        { title: 'Bench press', completionMethod: 1, setsAndReps: '8,8,6', mainMuscleGroupName: 'Chest', img: 'upstream-only' },
        { title: 'Seated row', completionMethod: 1, setsAndReps: '8,8,8', mainMuscleGroupList: [{ categoryName: 'Back' }] },
        { title: 'private-user', isPermission: false, mainMuscleGroupName: 'unwanted-contact' },
      ],
    });
    if (path === '/api/app/v2/course/info/702') return json({
      ...courses[1], isPermission: 'true', actionLibraryList: [
        { title: 'Plank', setsAndReps: '30,30', completionMethod: 2, mainMuscleGroupName: 'Core' },
      ],
    });
    if (path === '/api/app/v2/course/info/705') return json({ ...courses[2], isPermission: false, courseContext: 'private-user' });
    if (path === '/api/app/v2/course/info/706') return json(null, 100026);
    if (path === '/api/app/actionLibraryTab/list') return json([{ id: 987, name: 'Strength' }]);
    if (path === '/api/app/actionLibraryGroup/trainingPartGroup') return json([{ name: 'Legs', actionLibraryGroupList: [{ id: 3 }] }]);
    if (path === '/api/app/actionLibraryGroup/list') return json([{ id: 3, title: 'Barbell squat', accessories: '1,2', mainMuscleGroupName: 'Quadriceps', completionMethod: 1 }]);
    if (path === '/api/app/accessories/list') return json([{ id: 1, name: 'Barbell' }, { id: 2, name: 'Bench' }]);
    throw new Error('Unrecognized operation');
  }
  return { env, requests, transport, run: (req, upstream = transport) => serve(req, env, upstream) };
}
