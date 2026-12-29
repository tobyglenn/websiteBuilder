import { EncryptJWT, jwtDecrypt } from 'jose';
import { shift, validDay, type ResultMap } from '../src/model.ts';
import { Failure, id, isRow, name, requireInput, requireShape, rows, templateCode, type Row } from './errors.ts';
import { breakdown, calendar, localDay, movementPage, summarize, workout, workouts } from './normalize.ts';
import { callSpeediance, limitedJSON, type Account } from './transport.ts';
import { catalog, catalogDetail, catalogId } from './catalog.ts';

type Limiter = { limit(options: { key: string }): Promise<{ success: boolean }> };
export interface Env {
  OPEN_GM_SESSION_KEY?: string;
  LOGIN_LIMIT: Limiter;
  READ_LIMIT: Limiter;
}
export type Transport = (req: Request) => Promise<Response>;
export const ORIGIN = 'https://tobyonfitnesstech.com';
const issuer = ORIGIN + '/open-gm/';
const audience = issuer + 'api/';
const lifetime = 30 * 60;
const routes = new Set(['ready', 'login', 'history', 'sets', 'calendar', 'workouts', 'workout', 'groups', 'exercises', 'catalog', 'detail']);

function exact(input: Row, ...keys: string[]) {
  requireInput(Object.keys(input).length === keys.length && keys.every(k => Object.hasOwn(input, k)));
}

function sessionKey(env: Env) {
  const value = env.OPEN_GM_SESSION_KEY;
  if (!value || !/^[A-Za-z0-9+/]{43}=$/.test(value) || !env.LOGIN_LIMIT?.limit || !env.READ_LIMIT?.limit) {
    throw new Failure('unavailable', 503);
  }
  return Uint8Array.from(atob(value), c => c.charCodeAt(0));
}

async function login(input: Row, key: Uint8Array, transport: Transport) {
  exact(input, 'email', 'password', 'region', 'timezone', 'offset');
  const { email, password, region, timezone, offset } = input;
  requireInput(typeof email === 'string' && email.length <= 254 && /^[^\s@\x00-\x1f]+@[^\s@\x00-\x1f]+$/.test(email));
  requireInput(typeof password === 'string' && password.length > 0 && password.length <= 512);
  requireInput(region === 'Global' || region === 'EU');
  requireInput(typeof timezone === 'string' && /^[a-zA-Z0-9_+/-]{1,64}$/.test(timezone));
  requireInput(typeof offset === 'number' && Number.isInteger(offset) && Math.abs(offset) <= 840);
  try { new Intl.DateTimeFormat('en-CA', { timeZone: timezone }); } catch { throw new Failure('bad_request', 400); }
  const context = { region, timezone, offset } as const;
  const identity = await callSpeediance(transport, context, {
    path: '/api/app/v2/login/verifyIdentity', data: { userIdentity: email, type: 2 },
  });
  requireShape(isRow(identity));
  if (identity.isExist === false || identity.hasPwd === false) throw new Failure('signin', 401);
  const auth = await callSpeediance(transport, context, {
    path: '/api/app/v2/login/byPass', data: { userIdentity: email, password, type: 2 },
  });
  requireShape(isRow(auth));
  const userId = String(auth.appUserId ?? '');
  const token = auth.token;
  requireShape(/^[\x21-\x7e]{1,254}$/.test(userId) && typeof token === 'string' && /^[\x21-\x7e]{1,3072}$/.test(token));
  // The browser receives only a short-lived encrypted capability. No cookie,
  // server database, persistent cache, credential replay or refresh token.
  const expires = Math.floor(Date.now() / 1000) + lifetime;
  const session = await new EncryptJWT({ ...context, userId, token })
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM', typ: 'JWT' })
    .setIssuedAt().setIssuer(issuer).setAudience(audience).setExpirationTime(expires)
    .encrypt(key);
  return { session, expires };
}

async function account(header: string | null, key: Uint8Array): Promise<Account> {
  try {
    if (!header?.startsWith('Bearer ') || header.length > 6144) throw new Error();
    const { payload } = await jwtDecrypt(header.slice(7), key, {
      issuer, audience, typ: 'JWT', requiredClaims: ['iat', 'exp'], maxTokenAge: lifetime,
      keyManagementAlgorithms: ['dir'], contentEncryptionAlgorithms: ['A256GCM'],
    });
    const { token, userId, region, timezone, offset } = payload;
    if (typeof userId !== 'string' || typeof token !== 'string' || typeof timezone !== 'string'
      || typeof offset !== 'number' || (region !== 'Global' && region !== 'EU')) throw new Error();
    return { token, userId, region, timezone, offset };
  } catch {
    throw new Failure('expired', 401);
  }
}

async function query(action: string, input: Row, acct: Account, transport: Transport): Promise<ResultMap[keyof ResultMap]> {
  const get = (path: string) => callSpeediance(transport, acct, { path, account: acct });
  const history = async (start: string, end: string) => summarize(await get(
    `/api/mobile/v2/report/userTrainingDataRecord?startDate=${start}&endDate=${end}`), acct.timezone);
  const saved = async () => workouts(await get('/api/app/v4/customTrainingTemplate/appPage?pageNo=1&pageSize=-1&deviceTypes=1'));
  const groups = async () => rows(await get('/api/app/actionLibraryTab/list?deviceType=1'), 80)
    .map(g => ({ id: id(g.id), name: name(g.name) })).filter(g => g.id && g.name);
  switch (action) {
    case 'catalog': {
      exact(input, 'type', 'page');
      const { type, page } = input;
      requireInput(type === 'courses' || type === 'programs');
      requireInput(typeof page === 'number' && Number.isInteger(page) && page >= 1 && page <= 100);
      const path = type === 'courses' ? '/api/app/v2/course/page' : '/api/mobile/exclusivePlan/page';
      return catalog(await get(`${path}?pageNo=${page}&pageSize=200`), type, page);
    }
    case 'detail': {
      exact(input, 'type', 'id');
      const number = catalogId(input.id);
      const { type } = input;
      requireInput(number && (type === 'courses' || type === 'programs'));
      const path = type === 'courses' ? `/api/app/v2/course/info/${number}?weightConfig=1` : `/api/app/exclusivePlan/${number}`;
      return catalogDetail(await get(path), type, number);
    }
    case 'history': {
      exact(input, 'start', 'end');
      const { start, end } = input;
      requireInput(validDay(start) && validDay(end) && end >= start && end <= shift(start, 89));
      return history(start, end);
    }
    case 'sets': {
      exact(input, 'id', 'day', 'kind');
      const { day, kind } = input;
      const key = id(input.id);
      requireInput(key && validDay(day) && (kind === 2 || kind === 5));
      // A browser-provided record ID is insufficient. Bind it to the signed-in
      // account's current history before fetching private set breakdowns.
      const match = (await history(shift(day, -1), shift(day, 1))).items
        .some(s => s.id === key && s.kind === kind && s.day === day);
      if (!match) throw new Failure('not_found', 404);
      const endpoint = kind === 2 ? 'courseTrainingInfoDetail' : 'cttTrainingInfoDetail';
      return { items: breakdown(await get(`/api/app/trainingInfo/${endpoint}/${key}`)) };
    }
    case 'calendar': {
      exact(input, 'month');
      const { month } = input;
      requireInput(typeof month === 'string' && validDay(month + '-01'));
      const records = await get(`/api/app/v5/trainingCalendar/monthNew?date=${month}&selectedDeviceType=1`);
      return { items: calendar(records, month, localDay(Date.now(), acct.timezone)) };
    }
    case 'workouts': {
      exact(input);
      return { items: await saved() };
    }
    case 'workout': {
      exact(input, 'code');
      const code = templateCode(input.code);
      requireInput(code);
      if (!(await saved()).some(w => w.code === code)) throw new Failure('not_found', 404);
      return workout(await get(`/api/app/v3/customTrainingTemplate/detailByCode?code=${code}`), code);
    }
    case 'groups': {
      exact(input);
      return { items: await groups() };
    }
    case 'exercises': {
      exact(input, 'group', 'page');
      const { page } = input;
      const key = id(input.group);
      requireInput(key && Number.isInteger(page) && typeof page === 'number' && page >= 1 && page <= 60);
      if (!(await groups()).some(g => g.id === key)) throw new Failure('not_found', 404);
      const data = await get(`/api/app/actionLibraryGroup/trainingPartGroup?tabId=${key}&deviceTypeList=1`);
      const unique = new Map<string, Row>();
      for (const group of rows(data, 300)) {
        for (const record of rows(group.actionLibraryGroupList ?? [])) {
          const entry = id(record.id);
          if (entry && !unique.has(entry)) unique.set(entry, { ...record, muscle: group.name });
        }
      }
      requireShape(unique.size <= 3000);
      const basic = [...unique.values()].slice((page - 1) * 50, page * 50);
      if (!basic.length) return { items: [], more: false, total: unique.size };
      const ids = basic.map(r => 'ids=' + id(r.id)).join('&');
      const [records, gear] = await Promise.all([
        get('/api/app/actionLibraryGroup/list?' + ids),
        get('/api/app/accessories/list').catch(error => {
          if (error instanceof Failure && error.status === 502) return [];
          throw error;
        }),
      ]);
      return { items: movementPage(basic, records, gear), more: unique.size > page * 50, total: unique.size };
    }
    default: throw new Failure('not_found', 404);
  }
}

export async function api(req: Request, env: Env, action: string, transport: Transport) {
  if (!routes.has(action) || new URL(req.url).search) throw new Failure('not_found', 404);
  if (action === 'ready' && req.method === 'HEAD') {
    sessionKey(env);
    return;
  }
  if (req.method !== 'POST') throw new Failure('method', 405);
  if (req.headers.get('Origin') !== ORIGIN || req.headers.get('X-Open-GM') !== '1'
    || !/^application\/json(?:;\s*charset=utf-8)?$/i.test(req.headers.get('Content-Type') ?? '')
    || (req.headers.has('Sec-Fetch-Site') && req.headers.get('Sec-Fetch-Site') !== 'same-origin')
    || req.headers.get('Sec-Fetch-Mode') === 'navigate' || req.headers.has('Content-Encoding')) {
    throw new Failure('forbidden', 403);
  }
  const ip = req.headers.get('CF-Connecting-IP');
  if (!ip) throw new Failure('unavailable', 503);
  const key = sessionKey(env);
  const limiter = action === 'login' ? env.LOGIN_LIMIT : env.READ_LIMIT;
  if (!(await limiter.limit({ key: ip })).success) throw new Failure('slow_down', 429);
  const input = await limitedJSON(req, 4096, true);
  if (action === 'ready') {
    exact(input);
    return { ready: true, version: 1 };
  }
  if (action === 'login') return login(input, key, transport);
  return query(action, input, await account(req.headers.get('Authorization'), key), transport);
}
