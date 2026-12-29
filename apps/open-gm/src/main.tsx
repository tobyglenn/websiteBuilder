import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { connect, local, problemText, ready, type Access } from './client.ts';
import { Machine } from './illustration.tsx';
import { Library } from './library.tsx';
import { dayKey, type Exercise, type Plan, type Region, type Session, type Unit } from './model.ts';
import { Planner } from './planner.tsx';
import { emptyPlan, moveFor } from './plans.ts';
import { History, Month, Progress, SessionDialog, Week } from './training.tsx';
import { Dialog, Icon, type SymbolName } from './ui.tsx';

function Brand() {
  return <div class="brand"><img src="/open-gm/mark.png" alt="" width={48} height={48}/>
    <strong>Open GM</strong><span>Web</span></div>;
}
function Privacy() {
  return <>
    <p>This is an independent project by Toby On Fitness Tech. Speediance doesn’t operate or support it. Speediance’s account interface can change.</p>
    <h3>When you sign in</h3>
    <p>Your browser sends your email, password, time zone and chosen region over HTTPS to our first-party Cloudflare Worker. It forwards the sign-in to Speediance in that region. Only Speediance verifies the credentials.</p>
    <p>The Worker handles your password only for sign-in. It returns an encrypted session to this tab for up to 30 minutes. It reads your history, calendar, saved workouts, exercises, courses and programs on request. It can’t edit your account or operate a Gym Monster.</p>
    <h3>What stays here</h3>
    <p>Open GM Web uses no tracking scripts, cookies or database. It keeps your session, training data and draft in memory. Cloudflare processes network metadata such as your IP address for delivery and rate limits. Speediance’s own records and retention still apply.</p>
    <p>Sign out or close this tab to remove its working copy. Reloading also ends the session. This doesn’t sign you out of Speediance’s other apps. Sessions expire even while you edit. Save a private copy of your plan if you need it later.</p>
    <h3>Files and sample mode</h3>
    <p>Files you download or add to a calendar can contain training details. Delete them separately. Sample workouts use fictional data. Opening a plan file reads it in your browser only.</p>
    <p><a href="/projects/open-gm/">Open GM project and support</a></p>
  </>;
}

function Footer({ open }: { open: () => void }) {
  return <footer class="site-width"><a href="/projects/open-gm/">About Open GM</a>
    <button class="text-button" onClick={open}>Privacy & sign-in</button>
    <a href="/open-gm/licenses.txt" target="_blank" rel="noreferrer noopener">Credits</a>
    <a href="/" class="home">Toby On Fitness Tech</a>
  </footer>;
}

function Welcome({ start, end, message, privacy }: {
  start: (access: Access) => void; end: () => void; message: string; privacy: () => void;
}) {
  const [step, setStep] = useState<'loading' | 'ready' | 'offline'>('loading');
  const [attempt, check] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, report] = useState('');
  const [show, reveal] = useState(false);
  const [unit, choose] = useState<Unit>('lb');
  const active = useRef<AbortController | null>(null);
  useEffect(() => {
    const guard = new AbortController();
    active.current = guard;
    setStep('loading');
    ready(guard.signal).then(ok => { if (!guard.signal.aborted) setStep(ok ? 'ready' : 'offline'); })
      .catch(() => { if (!guard.signal.aborted) setStep('offline'); });
    return () => guard.abort();
  }, [attempt]);
  async function signIn(form: HTMLFormElement) {
    const guard = active.current;
    if (!guard || busy || step !== 'ready') return;
    const values = new FormData(form);
    const email = String(values.get('email') ?? '');
    const password = String(values.get('password') ?? '');
    const region = values.get('region') === 'EU' ? 'EU' : 'Global' as Region;
    (form.elements.namedItem('password') as HTMLInputElement).value = '';
    reveal(false); report(''); setBusy(true);
    const waiting = connect(email, password, region, unit, guard.signal, end);
    values.delete('password');
    try {
      const access = await waiting;
      if (guard.signal.aborted) access.close(); else start(access);
    } catch (err) { if (!guard.signal.aborted) report(problemText(err)); }
    finally { if (!guard.signal.aborted) setBusy(false); }
  }
  return <div class="app welcome">
    <header class="site-width mainbar"><Brand/><a href="/projects/open-gm/">Apps & setup<Icon icon="right" size={16}/></a></header>
    <main id="main" class="site-width landing">
      <section class="intro">
        <h1>Review your lifts.<br/>Plan the next session.</h1>
        <p>Explore your Gym Monster history, check your calendar and build workouts in your browser.</p>
        <Machine/>
        <p class="install">For voice or machine controls, use the <a href="/projects/open-gm/">installed apps</a>.</p>
      </section>
      <section class="entry" aria-label="Account access">
        {message && <p class="error" role="status">{message}</p>}
        {step === 'loading' && <p class="checking" role="status">Checking account access…</p>}
        {step === 'offline' && <div class="offline">
          <h2>Account access is offline</h2>
          <p>Build a plan in this browser or explore a sample week while the connection is unavailable.</p>
          <button class="secondary" onClick={() => check(v => v + 1)}><Icon icon="refresh" size={17}/>Check again</button>
        </div>}
        {step === 'ready' && <form method="post" onSubmit={e => { e.preventDefault(); signIn(e.currentTarget); }}>
          <h2>Sign in to Open GM</h2>
          <p class="intro-sub">Use your Speediance email and password for read-only access.</p>
          <label>Email<input required type="email" name="email" autoComplete="username" maxLength={254}
            inputMode="email" spellcheck={false} autoCapitalize="none" disabled={busy}/></label>
          <label for="access-password">Password</label>
          <div class="password">
            <input id="access-password" required {...(show ? {type: 'text' as const} : {type: 'password' as const})} name="password" maxLength={512} autoComplete="current-password" disabled={busy}/>
            <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => reveal(!show)}>{show ? 'Hide' : 'Show'}</button>
          </div>
          <div class="fields">
            <label>Account region<select name="region" disabled={busy}>
              <option value="Global">Global</option><option value="EU">Europe (EU)</option>
            </select></label>
            <label>Weight unit<select value={unit} onChange={e => choose(e.currentTarget.value as Unit)} disabled={busy}>
              <option value="lb">Pounds (lb)</option><option value="kg">Kilograms (kg)</option>
            </select></label>
          </div>
          <p class="note">Use the same unit as your Speediance app.</p>
          <button type="button" class="privacy" onClick={privacy}><Icon icon="lock" size={15}/>How we handle your sign-in</button>
          <p class="note compact">This independent site passes your login to Speediance through Cloudflare. Your password isn’t saved. Sessions last up to 30 minutes.</p>
          {error && <p class="error" role="alert">{error}</p>}
          <button type="submit" class="primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form>}
        <div class="explore">
          <button class="secondary" type="button" disabled={busy} onClick={() => start(local('sample', unit))}>Explore sample workouts</button>
          <button class="quiet" disabled={busy} onClick={() => start(local('guest', unit))}>Build a workout without signing in</button>
        </div>
      </section>
    </main>
    <Footer open={privacy}/>
  </div>;
}

const pages = [
  ['week', 'Week'], ['history', 'History'], ['progress', 'Progress'],
  ['calendar', 'Calendar'], ['library', 'Library'], ['plan', 'Plan'],
] as const satisfies readonly (readonly [SymbolName, string])[];
type Page = typeof pages[number][0];

function Workspace({ access, leave, expired, privacy }: {
  access: Access; leave: () => void; expired: () => void; privacy: () => void;
}) {
  const [page, select] = useState<Page>(access.mode === 'guest' ? 'plan' : 'week');
  const [session, setSession] = useState<Session | null>(null);
  const [plan, update] = useState<Plan>(() => emptyPlan(access.unit));
  const [dirty, mark] = useState(false);
  const [exercisesFirst, chooseExercises] = useState(false);
  const [refresh, tick] = useState(0);
  const [clock, setClock] = useState(Date.now());
  const today = dayKey(new Date(clock));
  const visible = pages.filter(([id]) => access.mode !== 'guest' || id === 'plan' || id === 'library');
  const main = useRef<HTMLElement | null>(null);
  const remaining = Math.max(0, Math.ceil((access.expires * 1000 - clock) / 60_000));
  useEffect(() => {
    function check() {
      setClock(Date.now());
      if (access.expires && Date.now() >= access.expires * 1000) expired();
    }
    const interval = setInterval(check, 10_000);
    const timeout = access.expires ? setTimeout(expired, Math.max(0, access.expires * 1000 - Date.now())) : undefined;
    const onPageHide = () => { if (access.mode === 'account') access.close(); };
    const onPageShow = (e: PageTransitionEvent) => { if (e.persisted && access.mode === 'account') expired(); };
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      document.removeEventListener('visibilitychange', check);
    };
  }, [access]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = true; };
    if (dirty) window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function show(next: Page, exercises = false) {
    setSession(null); chooseExercises(exercises); select(next);
    window.scrollTo({ top: 0, behavior: 'instant' });
    requestAnimationFrame(() => {
      // Keep focus in a field when a visitor has already begun editing.
      const area = main.current;
      if (area && !area.contains(document.activeElement)) area.focus({ preventScroll: true });
    });
  }
  function edit(value: Plan) { update(value); mark(true); }
  function replace(value: Plan) {
    if (dirty && !window.confirm('Replace the unsaved plan in this tab? Download it first if you need a copy.')) return;
    update(value); mark(!!(value.moves.length || value.name)); show('plan');
  }
  function add(item: Exercise) {
    if (plan.moves.length >= 100) return false;
    edit({ ...plan, moves: [...plan.moves, moveFor(item)] });
    return true;
  }
  const training = { access, today, open: setSession, showHistory: () => show('history'),
    startPlan: (date: string) => {
      if (plan.day !== date && plan.moves.length && !window.confirm('Move your current draft to the selected day?')) return;
      if (plan.day !== date) edit({ ...plan, day: date });
      show('plan');
    } };
  const exit = () => {
    if (!dirty || window.confirm('Leave and clear the unsaved plan? Download it first if you need a copy.')) leave();
  };
  const exitText = access.mode === 'account' ? 'Sign out' : access.mode === 'guest' ? 'Exit planner' : 'Exit sample';
  return <div class="app workspace">
    <header class="site-width mainbar">
      <Brand/>
      <div class="connection">
        {access.mode === 'account' && <button type="button" class="icon" title="Refresh account data" aria-label="Refresh account data"
          onClick={() => { access.refresh(); tick(n => n + 1); }}><Icon icon="refresh" size={18}/></button>}
        <span class="badge">{access.mode === 'account' ? `Read only · ${remaining} min` : access.mode === 'sample' ? 'Sample data' : 'Guest'}</span>
        <button type="button" class="text-button" onClick={exit}>{exitText}</button>
      </div>
    </header>
    <nav class="nav" aria-label="Open GM tools">
      <div class="site-width">
        {visible.map(([id, name]) => <button type="button" key={id} aria-current={page === id ? 'page' : undefined}
          onClick={() => show(id)}><Icon icon={id} size={19}/><span>{name}</span>
          {id === 'plan' && !!plan.moves.length && <b>{plan.moves.length}</b>}</button>)}
      </div>
    </nav>
    <main ref={main} id="main" tabIndex={-1} class="site-width content">
      {access.mode === 'account' && remaining <= 3 && <p role="alert" class="error">Your session ends soon. Download any draft now to keep it.</p>}
      {access.mode === 'sample' && <p class="sample-note">These workouts are examples. No account is connected.</p>}
      {page === 'week' && <Week key={refresh} {...training}/>}
      {page === 'history' && <History key={refresh} {...training}/>}
      {page === 'progress' && <Progress key={refresh} {...training}/>}
      {page === 'calendar' && <Month key={refresh} {...training}/>}
      {page === 'library' && <Library key={refresh} access={access} add={add} draft={replace} edit={() => show('plan')} count={plan.moves.length} exercisesFirst={exercisesFirst}/>}
      {page === 'plan' && <Planner plan={plan} set={edit} replace={replace} saved={() => mark(false)} browse={() => show('library', true)}/>}
    </main>
    <Footer open={privacy}/>
    {session && <SessionDialog access={access} s={session} close={() => setSession(null)} draft={replace}/>}
  </div>;
}

function App() {
  const [access, setAccess] = useState<Access | null>(null);
  const [message, report] = useState('');
  const [privacy, info] = useState(false);
  const current = useRef<Access | null>(null);
  function enter(next: Access) {
    current.current?.close();
    current.current = next;
    setAccess(next); info(false); report('');
    window.scrollTo(0, 0);
  }
  function close(expired = false) {
    current.current?.close();
    current.current = null;
    setAccess(null); info(false);
    report(expired ? 'Your session ended. Sign in again to see your workouts.' : '');
    window.scrollTo(0, 0);
  }
  const show = () => info(true);
  return <>
    <a class="skip" href="#main">Skip to main content</a>
    {access ? <Workspace access={access} leave={() => close()} expired={() => close(true)} privacy={show}/> :
      <Welcome start={enter} end={() => close(true)} message={message} privacy={show}/>}
    {privacy && <Dialog title="Privacy & sign-in" close={() => info(false)}><Privacy/></Dialog>}
  </>;
}

render(<App/>, document.getElementById('app')!);
