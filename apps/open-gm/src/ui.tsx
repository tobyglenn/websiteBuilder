import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { problemText } from './client.ts';
import type { Query, RequestMap, ResultMap, Action, Unit, Session } from './model.ts';

const paths = {
  week: 'M3 4h7v7H3z M14 4h7v4h-7z M3 15h7v5H3z M14 12h7v8h-7z',
  history: 'M3 5v5h5 M3 10a9 9 0 1 1 2 8 M12 7v6l3 2',
  progress: 'M3 20h18 M5 16v-5 M12 16V4 M19 16V8',
  calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2z M3 10h18 M8 3v4 M16 3v4 M8 14h.1 M12 14h.1 M16 14h.1 M8 17h.1 M12 17h.1',
  library: 'M4 4v16 M8 4v16 M12 6v14 M16 4l5 15',
  plan: 'M14 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8 M10 11l8-8 3 3-8 8-4 1z',
  plus: 'M12 5v14 M5 12h14',
  check: 'M4 12l5 5 11-11',
  right: 'M9 5l7 7-7 7',
  left: 'M15 5l-7 7 7 7',
  up: 'M5 15l7-7 7 7',
  down: 'M5 9l7 7 7-7',
  close: 'M5 5l14 14 M19 5L5 19',
  download: 'M12 3v12 M7 10l5 5 5-5 M4 15v5h16v-5',
  refresh: 'M20 5v6h-6 M20 11a8 8 0 1 0-2 7',
  trash: 'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7',
  copy: 'M9 9h11v12H9z M15 6V3H4v12h2',
  lock: 'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
  energy: 'M14 2L4 14h7l-1 8 10-12h-7z',
  training: 'M4 7v10 M7 4v16 M17 4v16 M20 7v10 M2 12h2 M7 12h10 M20 12h2',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 6v6l4 2',
  print: 'M7 8V3h10v5 M7 17H3V8h18v9h-4 M7 14h10v7H7z M17 11h1',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 11v5 M12 8h.1',
  search: 'M18 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0 M16 16l5 5',
};
export type SymbolName = keyof typeof paths;
export function Icon({ icon, size = 20 }: { icon: SymbolName; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
    stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d={paths[icon]}/></svg>;
}

export const nice = (value: number | null, precision = 0) => value == null ? '—' :
  value.toLocaleString('en-US', { maximumFractionDigits: precision });
export function duration(seconds: number | null) {
  if (seconds == null) return '—';
  if (seconds < 60) return Math.round(seconds) + ' sec';
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? minutes + ' min' : `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
}
export function dateText(day: string, opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }) {
  return new Date(day + 'T12:00:00Z').toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' });
}
export function download(filename: string, type: string, content: string) {
  const link = document.createElement('a');
  const url = URL.createObjectURL(new Blob([content], { type }));
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 12000);
}
export function totals(rows: Session[]) {
  const sum = (field: 'seconds' | 'volume' | 'calories') => {
    if (rows.length && !rows.some(s => s[field] != null)) return null;
    return rows.reduce((total, r) => total + (r[field] ?? 0), 0);
  };
  return { sessions: rows.length, time: sum('seconds'), volume: sum('volume'), calories: sum('calories') };
}
export function Summary({ rows, unit }: { rows: Session[]; unit: Unit }) {
  const stats = totals(rows);
  return <dl class="summary">
    <div><dt>Sessions</dt><dd>{stats.sessions}</dd></div>
    <div><dt>Training time</dt><dd>{duration(stats.time)}</dd></div>
    <div><dt>Volume ({unit})</dt><dd>{nice(stats.volume)}</dd></div>
    <div><dt>Energy (kcal)</dt><dd>{nice(stats.calories)}</dd></div>
  </dl>;
}

export function Toggle<T extends string>({ value, choices, onChange, label }: {
  value: T; choices: readonly (readonly [T, string])[]; onChange: (v: T) => void; label: string;
}) {
  return <div class="toggle" role="group" aria-label={label}>
    {choices.map(([key, name]) => <button type="button" key={key} aria-pressed={value === key}
      onClick={() => onChange(key)}>{name}</button>)}
  </div>;
}

export function Search({ label, value, set }: { label: string; value: string; set: (v: string) => void }) {
  return <label class="search"><Icon icon="search" size={19}/>
    <input type="search" maxLength={100} aria-label={label} placeholder={label} value={value}
      onInput={e => set(e.currentTarget.value)} />
  </label>;
}

export function Dialog({ title, close, children }: { title: string; close: () => void; children: ComponentChildren }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    return () => modal.close();
  }, []);
  return <dialog ref={dialog} aria-labelledby={heading} onCancel={e => { e.preventDefault(); close(); }}>
    <div class="modal-head"><h2 id={heading}>{title}</h2>
      <button type="button" class="icon x" aria-label="Close details" onClick={close}><Icon icon="close"/></button></div>
    <div class="modal-content">{children}</div>
  </dialog>;
}

export interface Resource<T> { data?: T; error?: string; retry: () => void }
export function useData<K extends Action>(query: Query, action: K, params: RequestMap[K]): Resource<ResultMap[K]> {
  type Value = ResultMap[K];
  const [version, set] = useState(0);
  const key = action + ':' + JSON.stringify(params) + ':' + version;
  const [state, update] = useState<{ key: string; data?: Value; error?: string }>({ key: '' });
  useEffect(() => {
    let valid = true;
    query(action, params).then(data => { if (valid) update({ key, data }); },
      error => { if (valid) update({ key, error: problemText(error) }); });
    return () => { valid = false; };
  }, [query, key]);
  return { ...(key === state.key ? state : {}), retry: () => set(v => v + 1) };
}
export function Wait({ state, label = 'workouts' }: { state: Resource<unknown>; label?: string }) {
  if (state.data) return null;
  return state.error ? <div class="error" role="alert"><p>{state.error}</p>
    <button class="secondary" onClick={state.retry}>Retry</button></div> :
    <p class="empty" role="status">Loading {label}…</p>;
}
export function Empty({ children }: { children: ComponentChildren }) {
  return <p class="empty">{children}</p>;
}
export function SectionTitle({ title, description, children }: {
  title: string; description?: string; children?: ComponentChildren;
}) {
  return <div class="heading"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>
    {children && <div class="actions">{children}</div>}</div>;
}
export function Pager({ previous, next, reset, label, disableNext }: {
  previous: () => void; next: () => void; reset: () => void; label: string; disableNext?: boolean;
}) {
  return <div class="pager">
    <button class="icon" aria-label={'Previous ' + label} onClick={previous}><Icon icon="left"/></button>
    <button class="quiet" onClick={reset}>Today</button>
    <button class="icon" aria-label={'Next ' + label} disabled={disableNext} onClick={next}><Icon icon="right"/></button>
  </div>;
}
