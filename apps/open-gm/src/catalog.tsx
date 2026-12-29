import { useEffect, useState } from 'preact/hooks';
import { dayKey, shift, validDay, type CatalogCard, type CatalogDetail, type CatalogType, type Query } from './model.ts';
import { calendarFile } from './plans.ts';
import { Dialog, Empty, Icon, Search, useData, Wait, download } from './ui.tsx';

const simplify = (v: string) => v.normalize('NFKD').replace(/\p{M}/gu, '').toLocaleLowerCase().trim();
function facts(row: CatalogCard) {
  return [
    row.weeks && row.weeks + (row.weeks === 1 ? ' week' : ' weeks'),
    row.frequency && row.frequency + '× a week',
    row.minutes && row.minutes + ' min', row.difficulty, ...row.categories,
    row.favorite && 'Favorite', row.inactive && 'Unavailable',
  ].filter(Boolean).join(' · ');
}

function CalendarExport({ data, type }: { data: CatalogDetail; type: CatalogType }) {
  const [start, setStart] = useState(dayKey());
  const program = type === 'programs';
  const available = program ? data.schedule.flatMap(week => week.days.flatMap(day => day.courses.flatMap(course =>
    course && !course.inactive ? [{
      title: course.title, offset: (week.number - 1) * 7 + day.number - 1,
      description: data.item.title + ' · Week ' + week.number + ', day ' + day.number,
    }] : []))) : [{ title: data.item.title, offset: 0, description: facts(data.item) }];
  if (!available.length || data.item.inactive) return null;
  const events = validDay(start) ? available.map(({ title, offset, description }) =>
    ({ title, description, day: shift(start, offset) })) : [];
  const valid = events.length > 0 && events.every(e => validDay(e.day));
  return <section class="course-export">
    <h3>Personal calendar</h3>
    <p class="note">Download {program ? 'the listed workouts' : 'a reminder'} as an .ics file. This leaves your Speediance calendar unchanged.</p>
    <div class="actions">
      <label>{program ? 'Program start' : 'Course date'}<input type="date" min="2000-01-01" max="2099-12-31"
        value={start} onInput={e => setStart(e.currentTarget.value)}/></label>
      <button type="button" class="secondary" disabled={!valid} onClick={() =>
        download('open-gm-' + type + '.ics', 'text/calendar;charset=utf-8', calendarFile(events))}>
        <Icon icon="download" size={17}/>Download calendar
      </button>
    </div>
    {!valid && <p class="note" role="status">Choose a date that keeps all events between 2000 and 2099.</p>}
  </section>;
}

function Detail({ type, item, query, close, nested = false }: {
  type: CatalogType; item: CatalogCard; query: Query; close: () => void; nested?: boolean;
}) {
  const state = useData(query, 'detail', { type, id: item.id });
  const [current, select] = useState<CatalogCard | null>(null);
  const data = state.data;
  return <>
    <Dialog title={data?.item.title || item.title} close={close}>
      {nested && <button type="button" class="quiet back-program" onClick={close}><Icon icon="left" size={16}/>Back to program</button>}
      <Wait state={state} label={type === 'courses' ? 'course' : 'program'}/>
      {data && <>
        <p class="course-facts">{facts(data.item)}</p>
        {data.summary && <p>{data.summary}</p>}
        {type === 'courses' ? <>
          <h3>Exercises</h3>
          {data.movements.length ? <ol class="course-moves">
            {data.movements.map((move, i) => <li key={i}>
              {move ? <><strong>{move.name}</strong><small>{[move.goal, move.muscle].filter(Boolean).join(' · ')}</small></>
                : <small>Check access to this exercise in the Speediance app.</small>}
            </li>)}
          </ol> : <Empty>Individual exercises aren’t listed for this course.</Empty>}
        </> : <>
          <h3>Program schedule</h3>
          {data.schedule.length ? data.schedule.map((week, i) => <details key={i} open={!i} class="program-week">
            <summary>Week {week.number}</summary>
            {week.days.map((day, j) => <div class="program-day" key={j}>
              <span>Day {day.number}</span>
              <div>{!day.courses.length ? <small>Rest day</small> : day.courses.map((course, k) =>
                course && !course.inactive ? <button key={k} type="button" aria-haspopup="dialog" onClick={() => select(course)}>
                  <span>{course.title}<small>{facts(course)}</small></span><Icon icon="right" size={17}/>
                </button> : <small key={k}>Course unavailable</small>)}</div>
            </div>)}
          </details>) : <Empty>No weekly schedule was provided for this program.</Empty>}
        </>}
        <CalendarExport data={data} type={type}/>
      </>}
    </Dialog>
    {current && <Detail item={current} query={query} type="courses" close={() => select(null)} nested/>}
  </>;
}

export function Catalog({ query, type }: { query: Query; type: CatalogType }) {
  const [page, next] = useState(1);
  const state = useData(query, 'catalog', { type, page });
  const [items, setItems] = useState<CatalogCard[]>([]);
  const [more, setMore] = useState(false);
  const [current, select] = useState<CatalogCard | null>(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [level, setLevel] = useState('');
  const [favorites, setFavorites] = useState(false);
  useEffect(() => {
    if (!state.data) return;
    const unique = new Map(items.map(item => [item.id, item]));
    const before = unique.size;
    for (const row of state.data.items) if (!unique.has(row.id)) unique.set(row.id, row);
    setMore(state.data.more && unique.size > before);
    setItems([...unique.values()]);
  }, [state.data]);
  const categories = [...new Set(items.flatMap(row => row.categories))].sort((a, b) => a.localeCompare(b));
  const levels = ['Beginner', 'Intermediate', 'Advanced'].filter(d => items.some(row => row.difficulty === d));
  const q = simplify(search);
  const matches = items.filter(row => (!category || row.categories.includes(category))
    && (!level || row.difficulty === level) && (!favorites || row.favorite)
    && (!q || simplify([row.title, ...row.categories].join(' ')).includes(q)));
  const filtered = !!(search || category || level || favorites);
  return <section class="catalog">
    {!!items.length && <>
      <div class="catalog-filters">
        <Search label={'Search ' + type} value={search} set={setSearch}/>
        <select value={category} aria-label="Category" onChange={e => setCategory(e.currentTarget.value)}>
          <option value="">All categories</option>{categories.map(c => <option key={c}>{c}</option>)}
        </select>
        <select value={level} aria-label="Difficulty" onChange={e => setLevel(e.currentTarget.value)}>
          <option value="">All levels</option>{levels.map(d => <option key={d}>{d}</option>)}
        </select>
      </div>
      <div class="subheading result-status">
        <p class="note" role="status">{matches.length} of {items.length} loaded {type}{more ? ' · More available' : ''}</p>
        <div class="actions">
          {items.some(row => row.favorite) && <button type="button" class="quiet" aria-pressed={favorites}
            onClick={() => setFavorites(v => !v)}>{favorites && <Icon icon="check" size={16}/>}Favorites only</button>}
          {filtered && <button type="button" class="text-button" onClick={() => {
            setSearch(''); setLevel(''); setCategory(''); setFavorites(false);
          }}>Clear filters</button>}
        </div>
      </div>
      <div class="exercise-grid">
        {matches.map(row => <button type="button" key={row.id} disabled={row.inactive} aria-haspopup="dialog" class="session"
          onClick={() => select(row)}>
          <span class="copy-mark"><Icon icon={type === 'courses' ? 'training' : 'calendar'}/></span>
          <span class="session-copy"><strong>{row.title}</strong><small>{facts(row)}</small></span>
          {!row.inactive && <Icon icon="right" size={17}/>}
        </button>)}
      </div>
      {!matches.length && <Empty>No matches in the loaded {type}. Clear filters{more ? ' or load more' : ''} to see more options.</Empty>}
    </>}
    <Wait state={state} label={type}/>
    {state.data && !state.data.items.length && !items.length && <Empty>No {type} are listed for this account.</Empty>}
    {current && <Detail item={current} query={query} type={type} close={() => select(null)}/>}
    {state.data && more && <button type="button" class="secondary" onClick={() => next(n => n + 1)}>Load more {type}</button>}
  </section>;
}
