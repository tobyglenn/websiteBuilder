// All user-facing errors are stable local codes. Never relay upstream strings,
// stack traces, credentials, account IDs, access tokens or arbitrary headers.
export class Failure extends Error {
  status: number;
  constructor(code: string, status: number) {
    super(code);
    this.status = status;
  }
}
export function requireInput(ok: unknown): asserts ok {
  if (!ok) throw new Failure('bad_request', 400);
}
export function requireShape(ok: unknown): asserts ok {
  if (!ok) throw new Failure('unexpected_response', 502);
}
export type Row = Record<string, unknown>;
export const isRow = (v: unknown): v is Row => typeof v === 'object' && v !== null && !Array.isArray(v);
export function rows(v: unknown, max = 2048): Row[] {
  requireShape(Array.isArray(v) && v.length <= max && v.every(isRow));
  return v;
}
export const flag = (v: unknown) => v === true || v === 1 || v === '1' || v === 'true';
export const name = (v: unknown, fallback = '') =>
  typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, 160) || fallback : fallback;
export function finite(v: unknown): number | null {
  if (!(typeof v === 'number' || (typeof v === 'string' && v.trim()))) return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n < 1e15 ? n : null;
}
export const id = (v: unknown) =>
  (typeof v === 'number' || typeof v === 'string') && /^[1-9]\d{0,19}$/.test(String(v)) ? String(v) : '';
export const templateCode = (v: unknown) =>
  typeof v === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(v) ? v : '';
