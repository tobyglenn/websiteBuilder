import test from 'node:test';
import { EncryptJWT } from 'jose';
import assert from 'node:assert/strict';
import { ORIGIN } from '../worker/api.ts';
import { shift } from '../src/model.ts';
import { breakdown, calendar, summarize, workout } from '../worker/normalize.ts';
import { fixture, makeRequest, SECRET, USER, loginBody, today, json } from './fixtures.mjs';

function privateHeaders(res) {
  assert.match(res.headers.get('Cache-Control'), /no-store/);
  assert.match(res.headers.get('Content-Security-Policy'), /frame-ancestors 'none'/);
  assert.match(res.headers.get('Content-Security-Policy'), /form-action 'none'/);
  assert.equal(res.headers.get('Referrer-Policy'), 'no-referrer');
  assert.equal(res.headers.get('X-Frame-Options'), 'DENY');
  assert.equal(res.headers.get('Cross-Origin-Resource-Policy'), 'same-origin');
  for (const h of ['Access-Control-Allow-Origin', 'Set-Cookie', 'Location', 'Server-Timing'])
    assert.equal(res.headers.get(h), null);
}
async function result(res, status = 200) {
  privateHeaders(res);
  assert.equal(res.status, status);
  const raw = await res.text();
  for (const secret of [SECRET, USER, 'upstream-only', 'private-user', 'not-for-client', 'unwanted-contact']) {
    assert.equal(raw.includes(secret), false, 'Private fields must be stripped');
  }
  return JSON.parse(raw);
}
async function signIn(f, data = loginBody) {
  const { session, expires } = await result(await f.run(makeRequest('login', data)));
  assert.equal(session.split('.').length, 5);
  assert.ok(expires > Date.now() / 1000 + 1750 && expires <= Date.now() / 1000 + 1800);
  return session;
}
const range = { start: shift(today, -89), end: today };

test('static assets use a fixed path allowlist, stripped headers, and document isolation', async () => {
  const f = fixture();
  let seen;
  f.env.STATIC_FILES.fetch = async req => {
    seen = req;
    return new Response('app', { headers: { 'Set-Cookie': 'should-be-stripped' } });
  };
  const res = await f.run(new Request(ORIGIN + '/open-gm/?from=projects', { headers: { Cookie: 'private' } }));
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'app');
  assert.equal(seen.url, ORIGIN + '/open-gm/');
  assert.equal([...seen.headers].length, 0);
  privateHeaders(res);
  for (const path of ['/open-gm/anything', '/open-gm/http://bad.invalid', '/open-gm/api%2Flogin', '/open-gm/api/ready?q=bad', '/elsewhere/'])
    await result(await f.run(new Request(ORIGIN + path)), 404);
  for (const address of ['https://www.tobyonfitnesstech.com/open-gm/', 'http://tobyonfitnesstech.com/open-gm/'])
    await result(await f.run(new Request(address)), 404);
  assert.equal(f.requests.length, 0);
});

test('readiness requires valid bindings, no active upstream probing or client-provided target', async () => {
  const f = fixture();
  assert.deepEqual(await result(await f.run(makeRequest('ready'))), { ready: true, version: 1 });
  for (const headers of [{ Origin: 'https://external.invalid' }, { 'X-Open-GM': '' }, { 'Content-Type': 'text/plain' },
    { 'Sec-Fetch-Site': 'cross-site' }, { 'Content-Encoding': 'gzip' }, { 'Sec-Fetch-Mode': 'navigate' }])
    await result(await f.run(makeRequest('login', loginBody, '', headers)), 403);
  for (const verb of ['GET','PUT','DELETE','OPTIONS'])
    await result(await f.run(new Request(ORIGIN + '/open-gm/api/login', { method: verb })), 405);
  for (const route of ['proxy', 'logout', 'weight', 'device', 'lan', 'control', 'pair', 'schedule', 'workout/save', 'save', 'login/'])
    await result(await f.run(makeRequest(route, loginBody)), 404);
  await result(await f.run(makeRequest('login', { ...loginBody, target: 'https://other.invalid' })), 400);
  await result(await f.run(makeRequest('login', { ...loginBody, password: 'x'.repeat(4200) })), 413);
  await result(await f.run(makeRequest('login', { ...loginBody, region: 'UK' })), 400);
  await result(await f.run(makeRequest('login', { ...loginBody, timezone: 'Missing/Something' })), 400);
  await result(await f.run(makeRequest('ready', {}, '', { 'CF-Connecting-IP': '' })), 503);
  f.env.LOGIN_LIMIT.limit = async () => ({ success: false });
  await result(await f.run(makeRequest('login', loginBody)), 429);
  f.env.OPEN_GM_SESSION_KEY = '';
  await result(await f.run(makeRequest('ready')), 503);
  await result(await f.run(makeRequest('login', loginBody)), 503);
  assert.equal(f.requests.length, 0);
});

test('each account request carries an isolated, time-limited session and safe inputs', async () => {
  const f = fixture();
  const a = await signIn(f);
  const b = await signIn(f, { ...loginBody, region: 'EU' });
  assert.notEqual(a, b);
  await result(await f.run(makeRequest('history', range, b)));
  assert.equal(f.requests.at(-1).host, 'euapi.speediance.com');
  const history = await result(await f.run(makeRequest('history', range, a)));
  assert.equal(f.requests.at(-1).host, 'api2.speediance.com');
  assert.equal(history.items.length, 9);
  assert.equal(history.items[0].day, today);
  assert.equal(history.items[1].day, shift(today, -3));
  assert.equal(f.requests.every(r => r.version === '40400'), true);
  for (const token of ['', a.substring(0, 90), 'bad'])
    await result(await f.run(makeRequest('history', range, token)), 401);
  const other = fixture();
  await result(await other.run(makeRequest('history', range, a)), 401);
  assert.equal(other.requests.length, 0);
  const old = await new EncryptJWT({ userId: 'old', token: 'old', region: 'Global', timezone: 'UTC', offset: 0 })
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM', typ: 'JWT' })
    .setIssuer(ORIGIN + '/open-gm/').setAudience(ORIGIN + '/open-gm/api/').setIssuedAt(1720000000)
    .setExpirationTime(1720001800).encrypt(Buffer.from(f.env.OPEN_GM_SESSION_KEY, 'base64'));
  await result(await f.run(makeRequest('history', range, old)), 401);
  await result(await f.run(makeRequest('history', { ...range, start: shift(today, -90) }, a)), 400);
  await result(await f.run(makeRequest('calendar', { month: '2026-13' }, a)), 400);
  await result(await f.run(makeRequest('history', { start: '2026-02-30', end: '2026-03-03' }, a)), 400);
  await result(await f.run(makeRequest('history', { ...range, path: 'cannot override' }, a)), 400);
  await result(await f.run(makeRequest('workouts', { token: a }, a)), 400);
  await result(await f.run(makeRequest('history', range, a), async () => json(null, 91)), 401);
});

test('login and protocol errors redact upstream content, fail closed on redirects and malformed JSON', async () => {
  const f = fixture();
  await result(await f.run(makeRequest('login', { ...loginBody, password: 'wrong' })), 401);
  for (const identity of [{ isExist: false }, { hasPwd: false }])
    assert.deepEqual(await result(await f.run(makeRequest('login', loginBody), async () => json(identity)), 401), { error: 'signin' });
  const a = await signIn(f);
  for (const bad of [
    () => Response.redirect('https://no.invalid/', 307), () => new Response('bad content'),
    () => new Response(' '.repeat(2024), { headers: { 'Content-Length': String(7 * 1024 * 1024) } }),
    () => json({ message: SECRET }, 98), () => json('malformed'), () => { throw new Error(SECRET); },
  ]) await result(await f.run(makeRequest('history', range, a), bad), 502);
  await result(await f.run(makeRequest('history', range, a), () => new Response('', { status: 429 })), 429);
});

test('64-bit identifiers pass through exactly, never rounded', async () => {
  const f = fixture();
  const login = await result(await f.run(makeRequest('login', loginBody), async req =>
    req.url.endsWith('/verifyIdentity') ? json({ isExist: true }) :
    new Response('{"code":0,"data":{"token":"token","appUserId":9223372036854775721}}')));
  let got;
  const history = await result(await f.run(makeRequest('history', range, login.session), async req => {
    got = req.headers.get('App_user_id');
    return new Response('{"code":0,"data":[{"trainingId":9223372036854775699,"startTimestamp":1780000000}]}');
  }));
  assert.equal(got, '9223372036854775721');
  assert.equal(history.items[0].id, '9223372036854775699');
});

test('set and workout details require current account ownership before any detailed lookup', async () => {
  const f = fixture();
  const token = await signIn(f);
  const call = (route, props, status = 200) => f.run(makeRequest(route, props, token)).then(res => result(res, status));
  await call('sets', { kind: 5, day: today, id: '701' }, 404);
  await call('sets', { kind: 1, day: today, id: '900' }, 400);
  await call('workout', { code: 'OtherUserWorkout' }, 404);
  await call('workout', { code: 'T001?pass=1' }, 400);
  assert.equal(f.requests.some(r => r.path.includes('Detail') || r.path.includes('detailByCode')), false);
  const detail = await call('sets', { day: today, id: '900', kind: 5 });
  assert.equal(detail.items[0].sets[0].resistance, 50);
  assert.equal(detail.items[0].sets[1].averageLoad, true);
  assert.equal(detail.items[1].sets[0].resistance, 13);
  assert.equal(detail.items[1].sets.length, 1);
  assert.equal(detail.items[1].kind, 'vita');
  assert.equal((await call('calendar', { month: today.slice(0, 7) })).items[1].status, 'planned');
  assert.equal((await call('workouts', {})).items[0].name, 'Leg training');
  assert.equal((await call('workout', { code: 'T001' })).moves[0].sets[2].load, 20);
  assert.equal((await call('groups', {})).items[0].id, '987');
  const page = await call('exercises', { group: '987', page: 1 });
  assert.equal(page.items[0].gear, 'Barbell, Bench');
  assert.equal(page.more, false);
  assert.ok(f.requests.every(r => r.method === 'GET' || r.path.startsWith('/api/app/v2/login/')));
});

test('unilateral, timed, Vita, missing and mixed telemetry maintain their correct units', () => {
  const sets = breakdown([
    { completionMethod: 1, isLeftRight: true, finishedReps: [{ leftRight: 2, finishedCount: 10,
      trainingInfoDetail: { leftWeights: [70], rightWeights: [12, 14, 15], weights: [55] } }] },
    { completionMethod: '0', finishedReps: [{ finishedCount: 200, targetCount: 120, time: 88 }] },
    { completionMethod: 2, finishedReps: [{ targetCount: 90, time: 90 }] },
    { completionMethod: '5', finishedReps: [{ finishedCount: 6, time: 30, trainingInfoDetail: '{"weights":[987]}' }] },
  ]);
  assert.equal(sets[0].sets[0].resistance, 15);
  assert.equal(sets[0].sets[0].side, 'R');
  assert.equal(sets[1].sets[0].reps, null);
  assert.equal(sets[1].sets[0].seconds, 88);
  assert.equal(sets[2].kind, 'timer');
  assert.equal(sets[3].sets[0].resistance, null);
  const date = summarize([{ trainingId: '123', startTimestamp: Date.parse('2026-11-01T01:30:00Z') }, { trainingId: '456' }], 'America/New_York');
  assert.equal(date.items[0].day, '2026-10-31');
  assert.equal(date.skipped, 1);
  assert.equal(calendar([{ date: '2026-11-01', trainingPlanList: [{ title: 'Pull', isReservation: true }] }], '2026-11', '2026-11-03')[0].status, 'past');
  const draft = workout({ actionLibraryList: [
    { title: 'Preset zero', setsAndReps: '5,6', counterweight2: '12', templatePresetId: 0, weights: '99', completionMethod: '1' },
    { title: 'Vita', setsAndReps: '30,30', level: '2,3', completionMethod: 5 },
  ] }, 'T001');
  assert.equal(draft.moves[0].sets[1].load, 12);
  assert.equal(draft.moves[0].sets[1].loadType, 'rm');
  assert.equal(draft.moves[1].sets[1].loadType, 'level');
});


test('a per-request HEAD marker never forwards credentials or requests upstream and fails closed', async () => {
  const f = fixture();
  const head = (path = 'ready') => f.run(new Request(ORIGIN + '/open-gm/api/' + path, { method: 'HEAD' }));
  const marker = await head();
  assert.equal(marker.status, 204);
  assert.equal(await marker.text(), '');
  assert.equal(marker.headers.get('X-Open-GM-Web'), '1');
  privateHeaders(marker);
  assert.equal((await head('login')).status, 405);
  assert.equal((await head('ready?version=1')).status, 404);
  f.env.OPEN_GM_SESSION_KEY = '';
  assert.equal((await head()).status, 503);
  assert.equal(f.requests.length, 0);
});

test('catalog routes expose metadata, check permissions on detail, redact hidden exercises and deny removed courses', async () => {
  const f = fixture();
  const token = await signIn(f);
  const call = async (route, data, status = 200, transport) => result(await f.run(makeRequest(route, data, token), transport), status);
  const listing = await call('catalog', { type: 'courses', page: 1 });
  assert.equal(f.requests.at(-1).path, '/api/app/v2/course/page');
  assert.equal(f.requests.at(-1).query, '?pageNo=1&pageSize=200');
  assert.equal(listing.items.length, 4);
  assert.equal(listing.items[3].inactive, true);
  assert.equal(listing.items[1].difficulty, 'Beginner');
  assert.equal(listing.items[0].favorite, true);
  assert.equal(listing.more, false);
  const course = await call('detail', { type: 'courses', id: '701' });
  assert.equal(f.requests.at(-1).path, '/api/app/v2/course/info/701');
  assert.equal(f.requests.at(-1).query, '?weightConfig=1');
  assert.deepEqual(course.movements, [
    { name: 'Bench press', goal: '8, 8, 6 reps', muscle: 'Chest' },
    { name: 'Seated row', goal: '3 × 8 reps', muscle: 'Back' }, null,
  ]);
  assert.equal((await call('detail', { type: 'courses', id: '702' })).movements[0].goal, '2 × 30 sec');
  assert.deepEqual(await call('detail', { type: 'courses', id: '705' }, 403), { error: 'restricted' });
  assert.deepEqual(await call('detail', { type: 'courses', id: '706' }, 404), { error: 'not_found' });
  const programs = await call('catalog', { type: 'programs', page: 1 });
  assert.equal(f.requests.at(-1).path, '/api/mobile/exclusivePlan/page');
  assert.equal(programs.items[0].title, 'Start strong');
  const program = await call('detail', { type: 'programs', id: '801' });
  assert.equal(f.requests.at(-1).path, '/api/app/exclusivePlan/801');
  assert.equal(program.schedule[0].days[0].courses[0].title, 'Core reset');
  assert.deepEqual(program.schedule[0].days[1].courses, []);
  assert.equal(program.schedule[1].days[3].courses[0].id, '701');
  assert.ok(f.requests.every(r => r.method === 'GET' || r.path.startsWith('/api/app/v2/login/')));
});

test('catalog IDs are exact signed 64-bit decimals and a page cannot substitute for authorization', async () => {
  const f = fixture();
  const token = await signIn(f);
  const call = async (route, data, status, transport) => result(await f.run(makeRequest(route, data, token), transport), status);
  for (const id of ['-1', '0', '01', '1?', 'x', '７', '9223372036854775808', '1/2'])
    await call('detail', { type: 'courses', id }, 400);
  for (const page of [0, -1, 1.1, '1', 101]) await call('catalog', { type: 'programs', page }, 400);
  await call('catalog', { type: 'machines', page: 1 }, 400);
  await call('detail', { type: 'programs', id: '801', permission: true }, 400);
  assert.equal(f.requests.length, 2);
  const req = { type: 'courses', id: '9223372036854775807' };
  const row = { id: req.id, courseTitle: 'Test' };
  for (const extra of [{}, { isPermission: null }, { isPermission: 'false' }, { isPermission: 0 }])
    await call('detail', req, 403, () => json({ ...row, ...extra }));
  for (const extra of [{ delFlag: '1' }, { isDeprecated: true }])
    await call('detail', req, 404, () => json({ ...row, ...extra, isPermission: true }));
  await call('detail', req, 502, () => json({ ...row, id: '701', isPermission: true }));
  await call('detail', req, 502, () => json({ ...row, isPermission: true, actionLibraryList: ['bad'] }));
  const detail = await call('detail', req, 200, () => json({ ...row, isPermission: '1', actionLibraryList: [
    { completionMethod: 0, selectCompletionMethod: 1, setsAndReps: '10' },
    { completionMethod: 4, burningTimes: 24 }, { completionMethod: 5, setsAndReps: '80' },
    { completionMethod: 1, setsAndReps: 'upstream-only' },
  ] }));
  assert.equal(detail.item.id, req.id);
  assert.deepEqual(detail.movements.map(move => move.goal), ['10 sec', '24 sec follow-along', '80 kcal', '']);
  const list = await call('catalog', { type: 'courses', page: 2 }, 200, () => json(Array(200).fill(row)));
  assert.equal(list.items.length, 1);
  assert.ok(list.more);
  assert.equal((await call('catalog', { type: 'courses', page: 100 }, 200, () => json(Array(200).fill(row)))).more, false);
  await call('catalog', { type: 'courses', page: 1 }, 502, () => json([{ malformed: true }]));
  await call('catalog', { type: 'courses', page: 1 }, 502, () => json(Array(201).fill(row)));
});
