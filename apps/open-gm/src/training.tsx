import { useEffect, useRef, useState } from 'preact/hooks';
import {
  days, firstOfWeek, labelOf, monthStart, shift, validDay, type Booking,
  type Movement, type Plan, type Query, type Session, type Unit,
} from './model.ts';
import { calendarFile, copySession, historyCSV } from './plans.ts';
import { problemText, type Access } from './client.ts';
import { dateText, Dialog, download, duration, Empty, Icon, nice, Pager, Search, SectionTitle, Summary,
  Toggle, totals, useData, Wait } from './ui.tsx';

type Props = {
  access: Access;
  today: string;
  open: (s: Session) => void;
  startPlan: (day: string) => void;
  showHistory: () => void;
};
const detailsAvailable = (s: Session) => s.kind === 2 || s.kind === 5;
const sessionKey = (s: Session) => s.id + '-' + s.kind;
const historySpan = (end: string) => ({ start: shift(end, -89), end });
const weekday = (day: string) => dateText(day, { weekday: 'short' });
const dateFull = (day: string) => dateText(day, { weekday: 'long', month: 'long', day: 'numeric' });
const dateRange = (start: string, end: string) => dateText(start, {
  month: 'short', day: 'numeric', ...(start.slice(0, 4) === end.slice(0, 4) ? {} : { year: 'numeric' }),
}) + ' – ' + dateText(end, { year: 'numeric', day: 'numeric', month: 'short' });
const selected = (rows: Session[], start: string, end: string) => rows.filter(s => s.day >= start && s.day <= end);
const timeOf = (s: Session) => s.started ? new Date(s.started).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '';

export interface DayData { date: string; done: Session[]; bookings: Booking[] }
export function joinEvents(date: string, records: Session[], calendar: Booking[]): DayData {
  const done = records.filter(s => s.day === date);
  const used = done.map(s => s.title.toLowerCase().trim());
  const bookings = calendar.filter(b => {
    if (b.day !== date) return false;
    const index = used.indexOf(b.title.toLowerCase().trim());
    if (b.status === 'complete' && index !== -1) { used.splice(index, 1); return false; }
    return true;
  });
  return { date, done, bookings };
}

function SessionRow({ s, unit, open, showDate = false }: { s: Session; unit: Unit; open: (s: Session) => void; showDate?: boolean }) {
  return <button type="button" class="session" onClick={() => open(s)}>
    {showDate ? <span class="stamp">{dateText(s.day, { month: 'short' })}<b>{Number(s.day.slice(-2))}</b></span>
      : <span class="done-mark"><Icon icon="check"/></span>}
    <span class="session-copy"><strong>{s.title}</strong>
      <small>{labelOf(s.kind)}{s.started ? ', ' + timeOf(s) : ''}</small>
    </span>
    <span class="session-values">{duration(s.seconds)}<small>{s.volume == null ? 'No load data' : nice(s.volume) + ' ' + unit}</small></span>
    <Icon icon="right" size={17}/>
  </button>;
}

function Day({ data, open, unit, startPlan, today }: {
  data: DayData; open: (s: Session) => void; unit: Unit; startPlan: (day: string) => void; today: string;
}) {
  return <section class="day-panel">
    <div class="subheading"><h2>{dateFull(data.date)}</h2>
      {data.date >= today && <button class="quiet" onClick={() => startPlan(data.date)}><Icon icon="plus" size={17}/>Plan a workout</button>}
    </div>
    {data.done.map(s => <SessionRow key={sessionKey(s)} s={s} unit={unit} open={open}/>)}
    {data.bookings.map((b, i) => <div key={i} class="booked">
      <span class={'booking-icon ' + b.status}><Icon icon={b.status === 'complete' ? 'check' : 'calendar'}/></span>
      <span>{b.title}<small>{b.status === 'complete' ? 'Completed on calendar' : b.status === 'past' ? 'Past booking' : 'Scheduled'}</small></span>
    </div>)}
    {!data.done.length && !data.bookings.length && <Empty>No sessions or bookings on this day.</Empty>}
  </section>;
}

function Incomplete({ count }: { count: number }) {
  return count ? <p class="note" role="status">{count} {count === 1 ? 'record was' : 'records were'} missing a date or identifier. Totals exclude those sessions.</p> : null;
}

function Markers({ item }: { item: DayData }) {
  const done = item.done.length + item.bookings.filter(b => b.status === 'complete').length;
  const planned = item.bookings.filter(b => b.status !== 'complete').length;
  return <span class="markers" aria-hidden="true">
    {!!done && <span class="dot completed"/>}{!!planned && <span class="dot planned"/>}
  </span>;
}
const accessibleDay = (item: DayData) => {
  const done = item.done.length + item.bookings.filter(b => b.status === 'complete').length;
  const planned = item.bookings.filter(b => b.status !== 'complete').length;
  return `${dateFull(item.date)}, ${done} completed, ${planned} booked`;
};
function Legend() {
  return <div class="legend"><span><span class="dot completed"/>Completed</span><span><span class="dot planned"/>Booked</span></div>;
}

export function Week({ access, today, open, startPlan, showHistory }: Props) {
  const [selectedDate, set] = useState(today);
  const start = firstOfWeek(selectedDate), end = shift(start, 6);
  const history = useData(access.query, 'history', historySpan(selectedDate < shift(today, -82) ? end : today));
  const month = useData(access.query, 'calendar', { month: start.slice(0, 7) });
  const next = useData(access.query, 'calendar', { month: end.slice(0, 7) });
  const bookings = month.data?.items ?? [];
  const calendar = start.slice(0, 7) === end.slice(0, 7) ? bookings : bookings.concat(next.data?.items ?? []);
  const all = history.data?.items ?? [];
  const completed = selected(all, start, end);
  const ready = history.data && month.data && next.data;
  const week = days(start, 7).map(day => joinEvents(day, completed, calendar));
  const selectedDay = week.find(d => d.date === selectedDate)!;
  return <>
    <SectionTitle title={today >= start && today <= end ? 'This week' : 'Training week'} description={dateRange(start, end)}>
      <Pager label="week" previous={() => set(shift(selectedDate, -7))} next={() => set(shift(selectedDate, 7))} reset={() => set(today)}/>
    </SectionTitle>
    <Wait state={history} label="training history"/>
    <Wait state={month} label="calendar"/>
    {start.slice(0, 7) !== end.slice(0, 7) && <Wait state={next} label="next month"/>}
    {history.data && <><Summary rows={completed} unit={access.unit}/><Incomplete count={history.data.skipped}/></>}
    {ready && <>
      <div role="group" aria-label="Select a training day" class="week-strip">
        {week.map(d => {
          const title = d.done[0]?.title ?? d.bookings[0]?.title;
          const more = d.done.length + d.bookings.length - 1;
          return <button key={d.date} aria-pressed={d.date === selectedDate}
            class={d.date === today ? 'today' : ''} aria-label={accessibleDay(d)} onClick={() => set(d.date)}>
            <span>{weekday(d.date)}</span><b>{Number(d.date.slice(-2))}</b>
            <Markers item={d}/>
            <span class="day-title">{title || (d.date < today ? 'No sessions' : 'Open day')}{more > 0 && ` +${more}`}</span>
          </button>;
        })}
      </div>
      <Legend/>
    </>}
    <div class="double">
      {ready ? <Day data={selectedDay} unit={access.unit} open={open} today={today} startPlan={startPlan}/> :
        <section><h2>{dateFull(selectedDate)}</h2><p class="note">Both your calendar and history need to load to show this day.</p></section>}
      <section>
        <div class="subheading"><h2>Recent sessions</h2>
          <button class="quiet" onClick={showHistory}>History<Icon icon="right" size={16}/></button></div>
        {history.data && (all.length ? all.slice(0, 3).map(s => <SessionRow key={sessionKey(s)} s={s} unit={access.unit} open={open} showDate/>) :
          <Empty>There’s no recorded training in this 90-day window.</Empty>)}
      </section>
    </div>
  </>;
}

export function History({ access, today, open }: Props) {
  const [end, setEnd] = useState(today);
  const [window, setWindow] = useState<'7'|'28'|'90'>('28');
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState('all');
  const [count, setCount] = useState(15);
  const last = validDay(end) && end <= today ? end : today;
  const state = useData(access.query, 'history', historySpan(last));
  const start = shift(last, 1 - Number(window));
  const inView = selected(state.data?.items ?? [], start, last);
  const records = inView.filter(s => (kind === 'all' || kind === labelOf(s.kind))
    && s.title.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  const kinds = [...new Set(inView.map(s => labelOf(s.kind)))];
  if (kind !== 'all' && !kinds.includes(kind)) kinds.push(kind);
  return <>
    <SectionTitle title="Training history" description={dateRange(start, last)}>
      <button class="secondary" disabled={!records.length}
        onClick={() => download(`open-gm-${start}-${last}.csv`, 'text/csv;charset=utf-8', historyCSV(records, access.unit))}>
        <Icon icon="download" size={17}/>Export CSV</button>
    </SectionTitle>
    <div class="toolbar">
      <Toggle label="Time range" value={window} choices={[['7', '7 days'], ['28', '28 days'], ['90', '90 days']]} onChange={v => { setWindow(v); setCount(15); }}/>
      <label class="inline-field">Ending<input type="date" min="2001-01-01" max={today} value={end} onChange={e => { setEnd(e.currentTarget.value); setCount(15); }}/></label>
      <button class="quiet" onClick={() => setEnd(today)}>Today</button>
    </div>
    {last !== end && <p class="note">Choose a valid date up to today. Showing recent history.</p>}
    <Wait state={state} label="history"/>
    {state.data && <>
      <div class="toolbar filters">
        <Search label="Find a workout" value={search} set={v => { setSearch(v); setCount(15); }}/>
        <select aria-label="Session type" value={kind} onChange={e => { setKind(e.currentTarget.value); setCount(15); }}>
          <option value="all">All session types</option>{kinds.map(k => <option key={k}>{k}</option>)}
        </select>
      </div>
      <Summary rows={records} unit={access.unit}/>
      <Incomplete count={state.data.skipped}/>
      {!records.length && <Empty>{inView.length ? 'No matches. Try a different title or session type.' : 'No training sessions in these dates. Try a longer range or an earlier end date.'}</Empty>}
      <div class="history-list">{records.slice(0, count).map(s => <SessionRow key={sessionKey(s)} s={s} open={open} unit={access.unit} showDate/>)}</div>
      {records.length > count && <button class="secondary" onClick={() => setCount(count + 15)}>Show more sessions</button>}
      {!!records.length && <p class="note">The CSV contains these filtered sessions. Keep the file private.</p>}
    </>}
  </>;
}

export function Month({ access, today, open, startPlan }: Props) {
  const [date, set] = useState(today);
  const month = date.slice(0, 7);
  const begin = monthStart(month);
  const end = shift(monthStart(month, 1), -1);
  const history = useData(access.query, 'history', historySpan(begin >= shift(today, -89) ? today : end));
  const calendar = useData(access.query, 'calendar', { month });
  const weekStart = firstOfWeek(begin);
  const length = Math.round((Date.parse(end) - Date.parse(weekStart)) / 86400000) + 1;
  const grid = days(weekStart, Math.ceil(length / 7) * 7);
  const entries = grid.map(day => joinEvents(day, history.data?.items ?? [], calendar.data?.items ?? []));
  const exportable = entries.filter(d => d.date.startsWith(month)).flatMap(d => [
    ...d.done.map(s => ({ title: s.title, day: s.day, description: 'Completed in Speediance. ' + duration(s.seconds) })),
    ...d.bookings.map(b => ({ title: b.title, day: b.day, description: b.status === 'complete' ? 'Completed in Speediance.' : 'Booked in Speediance.' })),
  ]);
  return <>
    <SectionTitle title={dateText(begin, { month: 'long', year: 'numeric' })} description="Select a day to see bookings and completed workouts.">
      <Pager label="month" previous={() => set(monthStart(month, -1))} next={() => set(monthStart(month, 1))} reset={() => set(today)}/>
    </SectionTitle>
    <Wait state={history} label="records"/><Wait state={calendar} label="bookings"/>
    {history.data && calendar.data && <div class="double calendar-layout">
      <section>
        <div class="month" role="group" aria-label="Training calendar">
          {grid.slice(0, 7).map(day => <b key={day}>{weekday(day)}</b>)}
          {entries.map(item => item.date.startsWith(month) ?
            <button key={item.date} aria-pressed={date === item.date} aria-label={accessibleDay(item)}
              class={item.date === today ? 'today' : ''} onClick={() => set(item.date)}>
              {Number(item.date.slice(-2))}<Markers item={item}/>
            </button> : <span key={item.date}/>)}
        </div>
        <Legend/>
        <button class="secondary" disabled={!exportable.length} onClick={() => download(
          `open-gm-${month}.ics`, 'text/calendar;charset=utf-8', calendarFile(exportable))}>
          <Icon icon="download" size={18}/>Export month</button>
        <p class="note">This private .ics file adds all-day events to your calendar. It won’t sync or change bookings.</p>
        <Incomplete count={history.data.skipped}/>
      </section>
      <Day data={entries.find(item => item.date === date)!} open={open} unit={access.unit} today={today} startPlan={startPlan}/>
    </div>}
  </>;
}


type Measure = 'sessions' | 'time' | 'volume';
function metric(n: number | null, measure: Measure, unit: Unit) {
  if (n == null) return 'No data';
  return measure === 'time' ? duration(n) : measure === 'volume' ? nice(n) + ' ' + unit : (n === 1 ? '1 session' : n + ' sessions');
}

function BestSets({ rows, query, unit, open }: { rows: Session[]; query: Query; unit: Unit; open: (s: Session) => void }) {
  const [items, setItems] = useState<{ source: Session; name: string; value: number; reps: number }[]>([]);
  const [checked, setChecked] = useState(0);
  const [failed, setFailed] = useState('');
  const [busy, setBusy] = useState(false);
  const stop = useRef(false);
  useEffect(() => () => { stop.current = true; }, []);
  const eligible = rows.filter(detailsAvailable).slice(0, 12);
  async function load() {
    stop.current = false;
    setBusy(true);
    setFailed('');
    try {
      for (let i = checked; i < eligible.length && !stop.current; i++) {
        const s = eligible[i];
        const result = await query('sets', { id: s.id, day: s.day, kind: s.kind });
        if (stop.current) break;
        setItems(previous => {
          const bests = new Map(previous.map(b => [b.name, b]));
          for (const row of result.items) {
            if (row.kind !== 'reps') continue;
            for (const set of row.sets) {
              if (!set.reps || !set.resistance || set.averageLoad) continue;
              const old = bests.get(row.name);
              if (!old || set.resistance > old.value || (old.value === set.resistance && set.reps > old.reps))
                bests.set(row.name, { source: s, value: set.resistance, reps: set.reps, name: row.name });
            }
          }
          return [...bests.values()].sort((a, b) => b.value - a.value);
        });
        setChecked(i + 1);
      }
    } catch (err) { if (!stop.current) setFailed(problemText(err)); }
    finally { if (!stop.current) setBusy(false); }
  }
  return <section class="best-table">
    <h2>Heaviest recorded reps</h2>
    {eligible.length ? <>
      <p class="note">Compare the peak resistance in your last {eligible.length} eligible {eligible.length === 1 ? 'session' : 'sessions'} within 90 days. Timed exercises, Vita and estimated loads are excluded. Rep counts refer to the full set.</p>
      {busy ? <button class="secondary" onClick={() => { stop.current = true; setBusy(false); }}>Stop comparison</button> :
        checked < eligible.length && <button class="secondary" onClick={load}>{checked ? 'Continue' : 'Compare recent sets'}</button>}
      {(busy || checked > 0) && <p class="note" role="status">{checked} of {eligible.length} sessions checked</p>}
      {failed && <p class="error" role="alert">{failed}</p>}
      {!items.length && checked === eligible.length && <Empty>These sessions didn’t report resistance for individual reps.</Empty>}
      {items.map(row => <button class="session" key={row.name} onClick={() => open(row.source)}>
        <span class="session-copy"><strong>{row.name}</strong><small>{dateText(row.source.day)}, {row.source.title}</small></span>
        <span class="session-values">{nice(row.value, 2)} {unit}<small>{row.reps} reps in set</small></span>
        <Icon icon="right" size={16}/>
      </button>)}
    </> : <Empty>Program and custom sessions with rep data will appear here.</Empty>}
  </section>;
}

export function Progress({ access, today, open }: Props) {
  const state = useData(access.query, 'history', historySpan(today));
  const [measure, setMeasure] = useState<Measure>('volume');
  const [focus, setFocus] = useState(7);
  const rows = state.data?.items ?? [];
  const recent = selected(rows, shift(today, -27), today);
  const prior = selected(rows, shift(today, -55), shift(today, -28));
  const current = totals(recent)[measure], old = totals(prior)[measure];
  const change = old && current !== null ? Math.round((current / old - 1) * 100) : null;
  const groups = Array.from({ length: 8 }, (_, i) => {
    const end = shift(today, (i - 7) * 7), start = shift(end, -6);
    const group = selected(rows, start, end);
    const value = totals(group)[measure];
    return { start, end, group, value };
  });
  const max = Math.max(1, ...groups.map(g => g.value ?? 0));
  const active = groups[focus];
  return <>
    <SectionTitle title="Training progress" description="Last 28 days, compared with the previous 28."/>
    <Wait state={state} label="training history"/>
    {state.data && <>
      <Summary rows={recent} unit={access.unit}/><Incomplete count={state.data.skipped}/>
      <div class="double progress-layout">
        <section>
          <div class="subheading"><h2>Eight weeks</h2><Toggle label="Chart measure" value={measure}
            choices={[['volume', 'Volume'], ['time', 'Time'], ['sessions', 'Sessions']]} onChange={setMeasure}/></div>
          <p class="comparison"><strong>{metric(current, measure, access.unit)}</strong>
            <span>{change == null ? 'No earlier baseline' : change === 0 ? 'Unchanged' : (change > 0 ? '+' : '') + change + '%'} · Previous {metric(old, measure, access.unit)}</span></p>
          <div class="bars" role="group" aria-label="Select a seven-day period">
            {groups.map((g, i) => {
              const height = (g.value ?? 0) / max * 106;
              return <button key={g.start} onClick={() => setFocus(i)} aria-pressed={focus === i}
                aria-label={dateRange(g.start, g.end) + ', ' + metric(g.value, measure, access.unit)}>
                <svg viewBox="0 0 30 110" preserveAspectRatio="none" aria-hidden="true">
                  <rect x="0" y={108 - Math.max(2, height)} width="30" height={Math.max(2, height)} rx="3"/>
                </svg>
                <span>{dateText(g.start, { month: 'numeric', day: 'numeric' })}</span>
              </button>;
            })}
          </div>
          <div class="week-detail" aria-live="polite"><span>{dateRange(active.start, active.end)}</span>
            <strong>{metric(active.value, measure, access.unit)}</strong></div>
          {active.group.length ? active.group.map(s => <SessionRow key={sessionKey(s)} s={s} unit={access.unit} open={open} showDate/>) :
            <Empty>No sessions in this week.</Empty>}
          <p class="note">Each bar covers seven days starting on the date shown. Totals use reported values only.</p>
        </section>
        <BestSets rows={rows} query={access.query} unit={access.unit} open={open}/>
      </div>
    </>}
  </>;
}

function setsSubtitle(item: Movement) {
  if (item.kind === 'timer') return 'Timed sets';
  if (item.kind === 'vita') return 'Vita · timed sets with reps';
  return 'Rep sets';
}

function SetRows({ query, s, unit, draft }: { query: Query; s: Session; unit: Unit; draft: (plan: Plan) => void }) {
  const state = useData(query, 'sets', { day: s.day, id: s.id, kind: s.kind });
  if (!state.data) return <Wait state={state} label="set details"/>;
  if (!state.data.items.length) return <Empty>Speediance hasn’t returned the sets for this session. Recent sessions can take time to appear.</Empty>;
  const plan = copySession(s.title, state.data.items, unit);
  return <>
    {state.data.items.map((item, i) => <section key={i} class="set-block">
      <h3>{item.name}</h3><p class="note">{setsSubtitle(item)}</p>
      {item.sets.length ? <table class="set-table">
        <caption class="sr-only">{item.name} completed sets</caption>
        <thead><tr><th scope="col">Set</th><th scope="col">Done</th><th scope="col">Goal</th>
          <th scope="col">Load ({unit})</th><th scope="col">Avg W</th></tr></thead>
        <tbody>{item.sets.map(set => <tr key={set.index}><th scope="row">{set.index}{set.side ? ' ' + set.side : ''}</th>
          <td>{set.reps !== null && <span>{nice(set.reps)} reps</span>}
            {item.kind !== 'reps' && set.seconds !== null && <span>{nice(set.seconds, 1)} s</span>}
            {set.reps === null && (item.kind === 'reps' || set.seconds === null) && '—'}</td>
          <td>{set.target == null ? '—' : nice(set.target) + (item.kind === 'reps' ? ' reps' : ' s')}</td>
          <td>{set.averageLoad && '≈'}{nice(set.resistance, 2)}</td><td>{nice(set.watts)}</td></tr>)}</tbody>
      </table> : <Empty>No completed sets reported.</Empty>}
    </section>)}
    <p class="note">Load is the highest recorded resistance for each set. ≈ indicates an average from reported volume. Blank measurements aren’t estimated.</p>
    {plan.moves.length > 0 && <button class="primary" onClick={() => draft(plan)}>
      <Icon icon="copy" size={18}/>Use as a new plan</button>}
  </>;
}

export function SessionDialog({ access, s, close, draft }: {
  access: Access; s: Session; close: () => void; draft: (plan: Plan) => void;
}) {
  return <Dialog title={s.title} close={close}>
    <p class="note">{dateFull(s.day)} {timeOf(s)} · {labelOf(s.kind)}</p>
    <Summary rows={[s]} unit={access.unit}/>
    {detailsAvailable(s) ? <SetRows query={access.query} s={s} unit={access.unit} draft={draft}/> :
      <Empty>Speediance shares set details for custom and program workouts. This session has a summary only.</Empty>}
  </Dialog>;
}
