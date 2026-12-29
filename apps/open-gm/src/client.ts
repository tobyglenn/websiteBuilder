import { type Action, type Mode, type Query, type Region, type RequestMap, type ResultMap, type Unit } from './model.ts';
import { sampleQuery } from './samples.ts';

export interface Access {
  mode: Mode;
  unit: Unit;
  query: Query;
  expires: number;
  close(): void;
  refresh(): void;
}
const messages: Record<string, string> = {
  restricted: 'Open the Speediance app to check access to this item.',
  signin: 'Check your email, password and region. If you normally use a social login, set a password in the Speediance app first.',
  expired: 'Your session has ended. Sign in again to see your workouts.',
  slow_down: 'Too many requests. Wait a minute, then try again.',
  unavailable: 'The account connection is offline. You can still build a workout below.',
  timeout: 'Speediance took too long to respond. Try again in a moment.',
  upstream: 'Speediance could not complete this request. Try again later.',
  upgrade: 'Speediance has changed its app requirements. Use the official app for now.',
  unexpected_response: 'Speediance sent an incomplete response. Try again or use its official app.',
  not_found: 'This item is no longer available. Refresh your workouts to check for changes.',
  bad_request: 'Check your entries and try again.',
};
export const problemText = (error: unknown) => error instanceof Error ? error.message : messages.upstream;

function hosted() {
  return location.origin === 'https://tobyonfitnesstech.com' && location.pathname === '/open-gm/'
    && window.isSecureContext && window.top === window.self;
}

// A GitHub Pages copy can run the local planner but cannot accept credentials.
// Check the edge readiness marker again immediately before forwarding a sign-in or session.
async function edgeAvailable(signal: AbortSignal) {
  if (!hosted()) return false;
  const response = await fetch('/open-gm/api/ready', {
    method: 'HEAD', mode: 'same-origin', cache: 'no-store', redirect: 'error', credentials: 'omit',
    referrerPolicy: 'no-referrer', signal,
  });
  return response.status === 204 && response.headers.get('X-Open-GM-Web') === '1'
    && response.headers.get('X-Frame-Options') === 'DENY' && !!response.headers.get('Content-Security-Policy');
}

async function send(action: string, values: unknown, signal: AbortSignal, session = '') {
  if (!hosted()) throw new Error(messages.unavailable);
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal.aborted) throw new Error(messages.expired);
  signal.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(cancel, action === 'ready' ? 7000 : 45000);
  try {
    if (!(await edgeAvailable(controller.signal))) throw new Error(messages.unavailable);
    const response = await fetch('/open-gm/api/' + action, {
      method: 'POST', mode: 'same-origin', cache: 'no-store', redirect: 'error',
      // WebKit serializes Origin as "null" on a same-origin POST with no-referrer.
      // Send only the fixed origin on API calls, never the page path or query.
      credentials: 'omit', referrerPolicy: 'origin', signal: controller.signal,
      headers: { 'X-Open-GM': '1', 'Content-Type': 'application/json',
        ...(session ? { Authorization: 'Bearer ' + session } : {}) },
      body: JSON.stringify(values),
    });
    if (response.headers.get('X-Open-GM-Web') !== '1' || !response.headers.get('Content-Type')?.startsWith('application/json')) throw new Error(messages.unavailable);
    const result = await response.json();
    if (!response.ok || !result || typeof result !== 'object') {
      const reason = result?.error;
      throw new Error(typeof reason === 'string' && Object.hasOwn(messages, reason) ? messages[reason] : messages.upstream);
    }
    return result;
  } catch (error) {
    if (signal.aborted) throw new Error(messages.expired);
    if (controller.signal.aborted) throw new Error(messages.timeout);
    if (error instanceof Error && Object.values(messages).includes(error.message)) throw error;
    throw new Error('Check your internet connection and try again.');
  } finally {
    signal.removeEventListener('abort', cancel);
    clearTimeout(timer);
  }
}

export async function ready(signal: AbortSignal) {
  const result = await send('ready', {}, signal);
  return result.ready === true && result.version === 1;
}

function workspace(mode: Mode, unit: Unit, run: Query, close: () => void, expires = 0): Access {
  // Share in-flight reads within this tab only. Completed responses are
  // held exclusively by the active view, never by a persistent data cache.
  const cache = new Map<string, Promise<unknown>>();
  function query<K extends Action>(action: K, params: RequestMap[K]): Promise<ResultMap[K]> {
    const key = action + JSON.stringify(params);
    if (!cache.has(key)) {
      const task = run(action, params);
      cache.set(key, task);
      const release = () => { if (cache.get(key) === task) cache.delete(key); };
      task.then(release, release);
    }
    return cache.get(key) as Promise<ResultMap[K]>;
  }
  return { mode, unit, query, expires, close() { close(); cache.clear(); }, refresh() { cache.clear(); } };
}
export function local(mode: 'sample' | 'guest', unit: Unit) {
  const query: Query = mode === 'sample' ? sampleQuery(unit) : async () => { throw new Error('No account attached.'); };
  return workspace(mode, unit, query, () => {});
}

export async function connect(email: string, password: string, region: Region, unit: Unit,
  signal: AbortSignal, ended: () => void) {
  const response = await send('login', { email: email.trim(), password, region,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, offset: -new Date().getTimezoneOffset() }, signal);
  if (signal.aborted || typeof response.session !== 'string' || !Number.isInteger(response.expires)) throw new Error(messages.unavailable);
  const controller = new AbortController();
  let token = response.session;
  response.session = '';
  const query: Query = async (action, params) => {
    try { return await send(action, params, controller.signal, token); }
    catch (err) {
      if (!controller.signal.aborted && problemText(err) === messages.expired) ended();
      throw err;
    }
  };
  return workspace('account', unit, query, () => { controller.abort(); token = ''; }, response.expires);
}
