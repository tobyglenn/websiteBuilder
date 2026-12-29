// Optional independent contract test. Point OPEN_GM_FIXTURE_DIR at a clean
// tobyglenn/open-gm checkout containing tools/mock_speediance.py.
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { fixture, makeRequest, today, loginBody } from './fixtures.mjs';
import { shift } from '../src/model.ts';

const processHandle = spawn('python3', ['-u', '-c', [
  'import sys', 'from tools.mock_speediance import start',
  'srv, world = start()', 'print(srv.server_port)', 'sys.stdin.readline()', 'srv.shutdown()',
].join(';')], { cwd: process.env.OPEN_GM_FIXTURE_DIR || '.upstream', stdio: ['pipe', 'pipe', 'inherit'] });
const stopped = once(processHandle, 'exit');
try {
  const port = Number((await once(createInterface({ input: processHandle.stdout }), 'line'))[0]);
  assert.ok(port > 0 && port <= 65535);
  const f = fixture();
  const local = async req => {
    const { pathname, search } = new URL(req.url);
    if (req.method !== 'GET') assert.ok(pathname.startsWith('/api/app/v2/login/'));
    return fetch('http://127.0.0.1:' + port + pathname + search, {
      method: req.method, headers: req.headers, body: req.method === 'POST' ? await req.text() : undefined, redirect: 'manual',
    });
  };
  let token = '';
  const query = async (route, body, expected = 200) => {
    const response = await f.run(makeRequest(route, body, token), local);
    const result = await response.json();
    assert.equal(response.status, expected, route + ' ' + (result.error ?? ''));
    return result;
  };
  token = (await query('login', { ...loginBody, password: 'demo', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone })).session;
  const history = await query('history', { start: shift(today, -89), end: today });
  const { id, day, kind } = history.items.find(r => r.title === 'Leg day');
  assert.ok((await query('sets', { id, day, kind })).items.some(r => r.kind === 'vita'));
  assert.ok((await query('calendar', { month: today.slice(0, 7) })).items.length);
  const { code } = (await query('workouts', {})).items[0];
  assert.ok((await query('workout', { code })).moves.length);
  const group = (await query('groups', {})).items[0].id;
  assert.ok((await query('exercises', { group, page: 1 })).items.length);
  const courses = await query('catalog', { type: 'courses', page: 1 });
  assert.equal(courses.items[0].title, 'Press & pull');
  assert.equal(courses.items.at(-1).inactive, true);
  assert.equal((await query('detail', { type: 'courses', id: '701' })).movements[0].goal, '8, 8, 6 reps');
  assert.equal((await query('detail', { type: 'courses', id: '702' })).movements[0].goal, '2 × 30 sec');
  assert.equal((await query('detail', { type: 'courses', id: '705' }, 403)).error, 'restricted');
  assert.equal((await query('detail', { type: 'courses', id: '706' }, 404)).error, 'not_found');
  const programs = await query('catalog', { type: 'programs', page: 1 });
  assert.equal(programs.items[0].title, 'Start strong');
  const detail = await query('detail', { type: 'programs', id: '801' });
  assert.equal(detail.schedule.length, 2);
  assert.equal(detail.schedule[0].days[0].courses[0].title, 'Core reset');
  assert.equal(detail.schedule[1].days[1].courses.length, 0);
  console.log('Verified sign-in, history, Vita sets, calendar, templates, exercises, courses, programs and access restrictions against the upstream mock.');
} finally {
  processHandle.stdin.end();
  await stopped;
}
