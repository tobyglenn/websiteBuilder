import { useRef, useState } from 'preact/hooks';
import { convert, type Plan, type PlanMove, type PlanSet, type Unit } from './model.ts';
import { calendarFile, checkedPlan, emptyPlan, fileLimit, moveFor, planText, readPlan, stats, writePlan } from './plans.ts';
import { download, duration, Empty, Icon, nice, SectionTitle, Toggle } from './ui.tsx';

type PlannerProps = {
  plan: Plan;
  set: (v: Plan) => void;
  replace: (v: Plan) => void;
  saved: () => void;
  browse: () => void;
};

function reorder<T>(items: T[], from: number, to: number) {
  const result = items.slice();
  result.splice(to, 0, ...result.splice(from, 1));
  return result;
}

function Editor({ move, pos, count, unit, update, remove, shift }: {
  move: PlanMove; pos: number; count: number; unit: Unit;
  update: (m: PlanMove) => void; remove: () => void; shift: (dir: number) => void;
}) {
  const patch = (i: number, values: Partial<PlanSet>) => update({
    ...move, sets: move.sets.map((s, j) => i === j ? { ...s, ...values } : s),
  });
  const number = (v: number) => Number.isFinite(v) ? v : '';
  return <fieldset class="plan-move">
    <legend>Exercise {pos + 1}</legend>
    <div class="move-head">
      <input aria-label={'Exercise ' + (pos + 1) + ' name'} value={move.name} required maxLength={160} placeholder="Exercise name"
        onInput={e => update({ ...move, name: e.currentTarget.value })}/>
      <div class="actions">
        <button type="button" class="icon" aria-label="Move exercise up" disabled={!pos} onClick={() => shift(-1)}><Icon icon="up"/></button>
        <button type="button" class="icon" aria-label="Move exercise down" disabled={pos === count - 1} onClick={() => shift(1)}><Icon icon="down"/></button>
        <button type="button" class="icon" aria-label="Remove exercise" onClick={remove}><Icon icon="trash" size={18}/></button>
      </div>
    </div>
    {move.sets.map((s, i) => {
      const prefix = 'Set ' + (i + 1) + ' ';
      const terminal = i === move.sets.length - 1 && pos === count - 1;
      return <div class="plan-set" role="group" aria-label={prefix.trim()} key={i}>
        <strong class="set-no">{i + 1}</strong>
        <label>Target
          <select value={s.kind} aria-label={prefix + 'target'} onChange={e => {
            const kind = e.currentTarget.value as PlanSet['kind'];
            patch(i, { kind, amount: kind === 'reps' ? 8 : 30, load: null, loadType: kind === 'vita' ? 'level' : 'weight' });
          }}>
            <option value="reps">Reps</option><option value="timer">Time</option><option value="vita">Vita</option>
          </select>
        </label>
        <label>{s.kind === 'reps' ? 'Reps' : 'Seconds'}
          <input type="number" min="1" max="86400" required step="1" inputMode="numeric" value={number(s.amount)}
            aria-label={prefix + (s.kind === 'reps' ? 'reps' : 'seconds')} onInput={e => patch(i, { amount: e.currentTarget.valueAsNumber })}/>
        </label>
        <label>{s.loadType === 'level' ? 'Level' : s.loadType === 'rm' ? 'RM' : 'Load (' + unit + ')'}
          <input type="number" min={s.loadType === 'level' ? 1 : 0} max={s.loadType === 'level' ? 10 : 10000}
            step={s.loadType === 'level' ? 1 : 'any'} inputMode="decimal" placeholder="—" value={s.load ?? ''}
            aria-label={prefix + 'load'} onInput={e => patch(i, { load: e.currentTarget.value === '' ? null : e.currentTarget.valueAsNumber })}/>
        </label>
        <label>Rest (s)
          <input type="number" min="0" max="86400" required step="1" inputMode="numeric" value={terminal ? '' : number(s.rest)}
            disabled={terminal} placeholder="—" aria-label={prefix + 'rest'} onInput={e => patch(i, { rest: e.currentTarget.valueAsNumber })}/>
        </label>
        <label>Side
          <select value={s.side} aria-label={prefix + 'side'} onChange={e => patch(i, { side: e.currentTarget.value as PlanSet['side'] })}>
            <option value="">Both</option><option value="L">Left</option><option value="R">Right</option>
          </select>
        </label>
        <button type="button" class="icon" disabled={move.sets.length < 2} aria-label={'Remove set ' + (i + 1)}
          onClick={() => update({ ...move, sets: move.sets.filter((_, n) => n !== i) })}><Icon icon="close" size={16}/></button>
      </div>;
    })}
    <div class="actions set-footer">
      <button type="button" class="quiet" disabled={move.sets.length >= 100}
        onClick={() => update({ ...move, sets: [...move.sets, { ...move.sets.at(-1)! }] })}><Icon icon="plus" size={17}/>Add set</button>
      {move.sets.length > 1 && <button type="button" class="quiet" onClick={() => update({ ...move,
        sets: move.sets.map(s => ({ ...move.sets[0], side: s.side })),
      })}>Repeat first set</button>}
    </div>
  </fieldset>;
}

export function Planner({ plan, set, replace, saved, browse }: PlannerProps) {
  const form = useRef<HTMLFormElement>(null);
  const pick = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [undo, remember] = useState<{ move: PlanMove; pos: number } | null>(null);
  const totals = stats(plan);
  const patch = (fields: Partial<Plan>) => { setNotice(''); setError(''); set({ ...plan, ...fields }); };
  function changeUnit(unit: Unit) {
    if (unit === plan.unit) return;
    patch({ unit, moves: plan.moves.map(m => ({ ...m, sets: m.sets.map(s => {
      if (s.load == null || s.loadType !== 'weight') return s;
      return { ...s, load: Number(convert(s.load, plan.unit, unit).toFixed(3)) };
    }) })) });
  }
  async function load(file?: File) {
    if (!file) return;
    try {
      if (file.size > fileLimit) throw new Error();
      const restored = readPlan(await file.text());
      setNotice(''); setError(''); remember(null);
      replace(restored);
    } catch {
      setError('Choose a valid Open GM web plan (.json, up to 1 MB). Your current plan is unchanged.');
    } finally { if (pick.current) pick.current.value = ''; }
  }
  function exportPlan(kind: 'ics' | 'json' | 'print') {
    setNotice(''); setError('');
    if (!form.current?.reportValidity()) return;
    try {
      const data = checkedPlan(plan);
      if (kind === 'print') { window.print(); return; }
      const content = kind === 'json' ? writePlan(data) : calendarFile([{ title: data.name, day: data.day, description: planText(data) }]);
      download(`open-gm-${data.day}.${kind}`, kind === 'ics' ? 'text/calendar;charset=utf-8' : 'application/json', content);
      if (kind === 'json') saved();
      setNotice(kind === 'json' ? 'Download requested. Use Open file to edit this plan again.' :
        'Calendar file prepared. Import it into your calendar as an all-day event.');
    } catch {
      setError('Name your workout and exercises, choose a date, and check every set before exporting.');
    }
  }
  function append() {
    patch({ moves: [...plan.moves, moveFor({ name: '', kind: 'reps', unilateral: false })] });
    requestAnimationFrame(() => {
      const inputs = form.current?.querySelectorAll<HTMLInputElement>('.move-head input');
      inputs?.[inputs.length - 1]?.focus();
    });
  }
  const disabled = !plan.moves.length;
  return <>
    <SectionTitle title="Workout plan" description="Edit privately in this tab. Download a copy before leaving.">
      <input ref={pick} hidden type="file" accept=".json,application/json" onChange={e => load(e.currentTarget.files?.[0])}/>
      <button class="secondary" type="button" onClick={() => pick.current?.click()}>Open file</button>
      <button class="quiet" type="button" onClick={() => { remember(null); setError(''); setNotice(''); replace(emptyPlan(plan.unit)); }}>New plan</button>
    </SectionTitle>
    <form ref={form} class="planner" onSubmit={e => e.preventDefault()} autoComplete="off">
      <div class="plan-controls">
        <label>Workout name<input type="text" value={plan.name} required maxLength={160} placeholder="e.g. Upper body strength"
          onInput={e => patch({ name: e.currentTarget.value })}/></label>
        <label>Training date<input type="date" min="2000-01-01" max="2099-12-31" value={plan.day} required
          onChange={e => patch({ day: e.currentTarget.value })}/></label>
        <div class="unit-row"><span>Plan unit</span>
          <Toggle value={plan.unit} label="Plan weight unit" choices={[['kg', 'kg'], ['lb', 'lb']]} onChange={changeUnit}/></div>
      </div>
      <div class="plan-layout">
        <div class="editor">
          {plan.moves.map((m, i) => <Editor key={i} move={m} unit={plan.unit} pos={i} count={plan.moves.length}
            update={move => patch({ moves: plan.moves.map((row, index) => index === i ? move : row) })}
            shift={dir => patch({ moves: reorder(plan.moves, i, i + dir) })}
            remove={() => { remember({ move: m, pos: i }); patch({ moves: plan.moves.filter((_, j) => j !== i) }); }}/>)}
          {undo && plan.moves.length < 100 && <button type="button" class="quiet" onClick={() => {
            const moves = plan.moves.slice();
            moves.splice(undo.pos, 0, undo.move);
            patch({ moves }); remember(null);
          }}>Undo removed exercise</button>}
          {!plan.moves.length && <Empty>Choose an exercise from Library or type your own to start building sets.</Empty>}
          <div class="actions add-actions">
            <button class="secondary" type="button" disabled={plan.moves.length >= 100} onClick={browse}><Icon icon="library" size={18}/>Browse exercises</button>
            <button class="secondary" type="button" disabled={plan.moves.length >= 100} onClick={append}><Icon icon="plus" size={18}/>Add my own</button>
          </div>
          <label>Notes<textarea rows={3} maxLength={2000} placeholder="Setup, tempo and cues" value={plan.notes}
            onInput={e => patch({ notes: e.currentTarget.value })}/></label>
        </div>
        <aside class="plan-summary">
          <h2>Training plan</h2>
          <dl class="facts">
            <div><dt>Exercises</dt><dd>{plan.moves.length}</dd></div>
            <div><dt>Sets</dt><dd>{totals.sets}</dd></div>
            <div><dt>Reps</dt><dd>{nice(totals.reps || 0)}</dd></div>
            <div><dt>Timed work</dt><dd>{duration(totals.timed || 0)}</dd></div>
            <div><dt>Rest</dt><dd>{duration(totals.rest || 0)}</dd></div>
            <div><dt>Volume</dt><dd>{nice(totals.volume || 0, 1)} {plan.unit}</dd></div>
          </dl>
          <p class="note">Volume counts loaded reps only. Rest excludes the final set. Plans never change your account or machine.</p>
          <button type="button" class="primary" disabled={disabled} onClick={() => exportPlan('json')}><Icon icon="download" size={17}/>Download plan</button>
          <button type="button" class="secondary" disabled={disabled} onClick={() => exportPlan('ics')}><Icon icon="calendar" size={17}/>Export to calendar</button>
          <button type="button" class="quiet" disabled={disabled} onClick={() => exportPlan('print')}><Icon icon="print" size={17}/>Print plan</button>
          <p role="status" class="flash-text">{notice}</p>
          {error && <p role="alert" class="error">{error}</p>}
        </aside>
      </div>
    </form>
    <pre class="paper">{planText(plan)}</pre>
  </>;
}
