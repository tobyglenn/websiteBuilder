import { Catalog } from './catalog.tsx';
import { useEffect, useState } from 'preact/hooks';
import { type Access, problemText } from './client.ts';
import { dayKey, type CatalogType, type Exercise, type Plan, type Query, type SavedWorkout, type Unit } from './model.ts';
import { setLine } from './plans.ts';
import { localExercises } from './samples.ts';
import { Dialog, Empty, Icon, Search, SectionTitle, Toggle, useData, Wait } from './ui.tsx';

interface LibraryProps {
  access: Access;
  add: (item: Exercise) => boolean;
  draft: (value: Plan) => void;
  edit: () => void;
  count: number;
  exercisesFirst: boolean;
}

function Saved({ workout, access, close, draft }: {
  workout: SavedWorkout; access: Access; close: () => void; draft: (value: Plan) => void;
}) {
  const state = useData(access.query, 'workout', { code: workout.code });
  return <Dialog title={workout.name} close={close}>
    <Wait state={state} label="exercises"/>
    {state.data && <>
      <p class="note">Make an editable copy for this tab. The original stays unchanged.</p>
      <div class="template-moves">
        {state.data.moves.map((move, i) => <section key={i}>
          <h3>{move.name}</h3>
          <ol>{move.sets.map((set, j) => <li key={j}>
            <span>{setLine(set, access.unit)}</span>{set.rest > 0 && <small>{set.rest} sec rest</small>}
          </li>)}</ol>
        </section>)}
      </div>
      <button type="button" class="primary" onClick={() => draft({ ...state.data!, day: dayKey(), notes: '', unit: access.unit })}>
        <Icon icon="copy" size={17}/>Copy to plan
      </button>
    </>}
  </Dialog>;
}

function Templates({ access, draft }: Pick<LibraryProps, 'access' | 'draft'>) {
  const state = useData(access.query, 'workouts', {});
  const [current, select] = useState<SavedWorkout | null>(null);
  const [search, setSearch] = useState('');
  const entries = state.data?.items.filter(w => w.name.toLowerCase().includes(search.trim().toLowerCase()));
  return <section class="templates">
    <Wait state={state} label="saved workouts"/>
    {entries && <>
      <Search label="Find a saved workout" value={search} set={setSearch}/>
      {entries.length ? entries.map(w => <button type="button" class="session" key={w.code} onClick={() => select(w)}>
        <span class="copy-mark"><Icon icon="training"/></span>
        <span class="session-copy"><strong>{w.name}</strong>
          <small>{w.exercises != null ? w.exercises + (w.exercises === 1 ? ' exercise' : ' exercises') : 'Workout'}
            {w.minutes ? ' · ' + w.minutes + ' min' : ''}</small></span>
        <Icon icon="right" size={17}/>
      </button>) : <Empty>{search ? 'No saved workouts match that name.' : 'No Gym Monster workouts saved. Pick exercises to build a plan.'}</Empty>}
    </>}
    {current && <Saved workout={current} access={access} close={() => select(null)} draft={draft}/>}
  </section>;
}

function Exercises({ items, add, unit, more, loadMore, status }: {
  items: Exercise[]; add: (e: Exercise) => boolean; unit: Unit;
  more?: boolean; loadMore?: () => void; status?: string;
}) {
  const [search, setSearch] = useState('');
  const [muscle, setMuscle] = useState('');
  const [notice, report] = useState('');
  const muscles = [...new Set(items.map(e => e.muscle).filter(Boolean))].sort();
  const q = search.toLocaleLowerCase().trim();
  const matches = items.filter(e => (!muscle || muscle === e.muscle)
    && (e.name + ' ' + e.gear + ' ' + e.muscle).toLocaleLowerCase().includes(q));
  return <>
    <div class="toolbar filters">
      <Search label="Exercise, muscle or equipment" value={search} set={setSearch}/>
      {!!muscles.length && <select value={muscle} aria-label="Filter by muscle" onChange={e => setMuscle(e.currentTarget.value)}>
        <option value="">All muscles</option>{muscles.map(m => <option key={m}>{m}</option>)}
      </select>}
    </div>
    <div class="subheading result-status">
      <p class="note">{matches.length} of {items.length} loaded exercises{more ? ' · More available' : ''}</p>
      <p class="flash-text" role="status">{notice}</p>
    </div>
    <div class="exercise-grid">
      {matches.map(e => <div class="exercise" key={e.id}>
        <div><strong>{e.name}</strong>
          <small>{[e.muscle, e.gear, e.unilateral ? 'One side at a time' : '', e.kind === 'timer' ? 'Timed' : e.kind === 'vita' ? 'Vita' : ''].filter(Boolean).join(' · ')}</small>
        </div>
        <button type="button" class="icon" aria-label={'Add ' + e.name + ' to plan'} onClick={() => { report(add(e) ? e.name + ' added' : 'A plan holds up to 100 exercises. Remove one before adding more.'); }}>
          <Icon icon="plus" size={21}/>
        </button>
      </div>)}
    </div>
    {!matches.length && <Empty>No matches in the loaded exercises. Try another name or muscle{more ? ', or load more exercises' : ''}.</Empty>}
    {status && <p class="note" role="status">{status}</p>}
    {more && <button type="button" class="secondary" onClick={loadMore} disabled={!loadMore}>Load more exercises</button>}
    <p class="note">You can set resistance in {unit} when you edit your plan. No resistance is sent to a machine.</p>
  </>;
}

function ExercisePage({ query, add, group, unit }: { query: Query; group: string; add: LibraryProps['add']; unit: Unit }) {
  const initial = useData(query, 'exercises', { group, page: 1 });
  const [extra, setExtra] = useState<Exercise[]>([]);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [more, setMore] = useState(true);
  const [life] = useState(() => new AbortController());
  useEffect(() => () => life.abort(), [life]);
  async function load() {
    setBusy(true);
    setMessage('');
    try {
      const data = await query('exercises', { group, page: page + 1 });
      if (life.signal.aborted) return;
      setExtra(items => [...items, ...data.items]);
      setPage(n => n + 1);
      setMore(data.more);
    } catch (err) { if (!life.signal.aborted) setMessage(problemText(err)); }
    finally { if (!life.signal.aborted) setBusy(false); }
  }
  return <>
    <Wait state={initial} label="exercise library"/>
    {initial.data && <Exercises items={Array.from(new Map([...initial.data.items, ...extra].map(e => [e.id, e])).values())}
      unit={unit} add={add} more={initial.data.more && more} loadMore={busy ? undefined : load}
      status={busy ? 'Loading more exercises…' : message}/>}
  </>;
}

function Groups({ access, add }: Pick<LibraryProps, 'access' | 'add'>) {
  const state = useData(access.query, 'groups', {});
  const [selected, choose] = useState('');
  const group = selected || state.data?.items[0]?.id;
  return <>
    <Wait state={state} label="exercise groups"/>
    {state.data && (group ? <>
      <label class="inline-field">Exercise group<select value={group} onChange={e => choose(e.currentTarget.value)}>
        {state.data.items.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
      </select></label>
      <ExercisePage key={group} group={group} query={access.query} unit={access.unit} add={add}/>
    </> : <Empty>No exercise groups were returned for this account.</Empty>)}
  </>;
}

export function Library({ access, add, draft, edit, count, exercisesFirst }: LibraryProps) {
  const [tab, setTab] = useState<'workouts' | 'exercises' | CatalogType>(access.mode === 'guest' || exercisesFirst ? 'exercises' : 'workouts');
  return <>
    <SectionTitle title="Library" description={access.mode === 'account' ? 'Browse your saved workouts, exercises, courses and programs.' :
      'Use these examples as a starting point, or add your own exercise in Plan.'}>
      <button type="button" class="primary" onClick={edit}><Icon icon="plan" size={18}/>{count ? `Edit plan (${count})` : 'Open plan'}</button>
    </SectionTitle>
    {access.mode !== 'guest' && <Toggle label="Library view" value={tab} choices={[
      ['workouts', access.mode === 'account' ? 'My workouts' : 'Sample workouts'], ['exercises', 'Exercises'],
      ['courses', 'Courses'], ['programs', 'Programs'],
    ]} onChange={setTab}/>}
    {tab === 'courses' || tab === 'programs' ? <Catalog key={tab} query={access.query} type={tab}/> :
      tab === 'workouts' ? <Templates access={access} draft={draft}/> : access.mode === 'account' ?
      <Groups access={access} add={add}/> : <Exercises unit={access.unit} items={localExercises} add={add}/>}
  </>;
}
