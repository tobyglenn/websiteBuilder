import { Failure, isRow, requireShape, type Row } from './errors.ts';
import type { Region } from '../src/model.ts';

export interface Account {
  region: Region;
  timezone: string;
  offset: number;
  userId: string;
  token: string;
}

export const HOSTS = {
  Global: 'https://api2.speediance.com',
  EU: 'https://euapi.speediance.com',
} as const;

type Fetcher = (req: Request) => Promise<Response>;

// Bound both advertised and decoded lengths, including chunked responses.
export async function limitedJSON(input: Request | Response, limit: number, fromUser = false) {
  const large = () => new Failure(fromUser ? 'too_large' : 'unexpected_response', fromUser ? 413 : 502);
  const invalid = () => new Failure(fromUser ? 'bad_request' : 'unexpected_response', fromUser ? 400 : 502);
  if (!input.body) throw invalid();
  if (Number(input.headers.get('Content-Length') ?? 0) > limit) throw large();
  const reader = input.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0, text = '';
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.length;
      if (size > limit) {
        void reader.cancel().catch(() => {});
        throw large();
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    // Account identifiers can exceed JS's safe integer precision. Preserve
    // the upstream digits before we build any API headers or resource paths.
    const data: unknown = JSON.parse(text + decoder.decode(), (_key: string, value: unknown, ctx?: { source?: string }) => {
      if (typeof value === 'number' && !Number.isSafeInteger(value) && Number.isInteger(value)) {
        if (!ctx?.source || !/^\d{1,20}$/.test(ctx.source)) throw invalid();
        return ctx.source;
      }
      return value;
    });
    if (!isRow(data)) throw invalid();
    return data;
  } catch (error) {
    if (error instanceof Failure) throw error;
    throw invalid();
  } finally {
    reader.releaseLock();
  }
}

function offsetHeader(minutes: number) {
  const n = Math.abs(minutes);
  return (minutes >= 0 ? '+' : '-') + String(Math.floor(n / 60)).padStart(2, '0') + String(n % 60).padStart(2, '0');
}

// The only write-shaped requests the gateway knows how to issue are the
// two documented authentication steps. The account interface is GET-only.
type SignIn = { path: '/api/app/v2/login/verifyIdentity'; data: { userIdentity: string; type: 2 } }
  | { path: '/api/app/v2/login/byPass'; data: { userIdentity: string; password: string; type: 2 } };
type Read = { path: string; account: Account };

export async function callSpeediance(transport: Fetcher, context: Pick<Account, 'region' | 'timezone' | 'offset'>,
  request: SignIn | Read) {
  const login = 'data' in request;
  const headers = new Headers({
    'Content-Type': 'application/json', 'Accept-Language': 'en', 'Accept': 'application/json',
    Timestamp: String(Date.now()), Versioncode: '40400', App_type: 'SOFTWARE',
    Mobiledevices: '{"brand":"google","device":"emulator64_x86_64_arm64","deviceType":"sdk_gphone64_x86_64","os":"","os_version":"31","manufacturer":"Google"}',
    'User-Agent': 'Dart/3.9 (dart:io)', Timezone: context.timezone, Utc_offset: offsetHeader(context.offset),
    'Cache-Control': 'no-store',
  });
  if (!login) {
    headers.set('App_user_id', request.account.userId);
    headers.set('Token', request.account.token);
  }
  const target = HOSTS[context.region] + request.path;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 14000);
  try {
    const result = await transport(new Request(target, {
      headers, method: login ? 'POST' : 'GET', body: login ? JSON.stringify(request.data) : undefined,
      signal: controller.signal, redirect: 'manual', cache: 'no-store',
    }));
    const failure = (status: number) => {
      if (status === 429) throw new Failure('slow_down', 429);
      if (status === 401 || status === 403) throw new Failure(login ? 'signin' : 'expired', 401);
      throw new Failure('upstream', 502);
    };
    if (!result.ok || result.redirected) {
      void result.body?.cancel().catch(() => {});
      failure(result.status);
    }
    const data: Row = await limitedJSON(result, login ? 128 * 1024 : 6 * 1024 * 1024);
    const code = String(data.code ?? '0');
    if (code === '91' || code === '401') failure(401);
    if (!login && code === '100026') throw new Failure('not_found', 404);
    if (code === '98' || code === '1002') throw new Failure('upgrade', 502);
    if (code !== '0') throw new Failure(login ? 'signin' : 'upstream', login ? 401 : 502);
    requireShape(data.data !== undefined);
    return data.data;
  } catch (error) {
    if (controller.signal.aborted) throw new Failure('timeout', 504);
    if (error instanceof Failure) throw error;
    throw new Failure('upstream', 502);
  } finally {
    clearTimeout(timeout);
  }
}
