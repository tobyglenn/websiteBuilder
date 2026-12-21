// Mount once per homepage. A shared chart displays one public monthly series at a time.
export function mountTraining(panel, lang, signal) {
  const { training, archive, labels } = JSON.parse(
    panel.querySelector('[data-training-series]').textContent
  );
  const t = (key) => labels[key] || key;
  const $ = (id) => panel.querySelector('#' + id);
  let mode,
    run,
    rows = [],
    line = [],
    metric = false,
    cumulative = false,
    selected = -1,
    playing = null;
  function fmt(n, places = 0) {
    return n.toLocaleString(lang, { maximumFractionDigits: places });
  }
  function date(k) {
    return new Date(k + '-01T12:00:00').toLocaleDateString(lang, {
      month: 'short',
      year: 'numeric',
    });
  }
  function convert(v) {
    return v * (metric ? (run ? 1.609344 : 0.45359237) : 1);
  }
  function unitLabel() {
    return run ? (metric ? 'km' : 'mi') : metric ? 'kg' : 'lb';
  }
  function scales() {
    const ticks = Array.from(
      { length: 120 },
      (_, n) =>
        `<path d="M250 7V${n % 10 ? 15 : 25}" stroke="currentColor" stroke-opacity="${n % 10 ? 0.28 : 0.7}" transform="rotate(${n * 3} 250 250)"/>`
    ).join('');
    $('scale').innerHTML =
      `<g fill="none">${ticks}<circle cx="250" cy="250" r="217" stroke="currentColor" stroke-opacity=".16"/><circle id="progress" cx="250" cy="250" r="237" pathLength="100" stroke="var(--accent)" stroke-width="9" transform="rotate(-90 250 250)"/><circle id="pin2" cx="250" cy="13" r="9" fill="var(--ink)" stroke="var(--paper)" stroke-width="3"/></g>`;
  }
  function context(i, peak) {
    const active = rows[i < 0 ? peak : i],
      prior = rows[i - 1];
    const print = (v) => fmt(convert(v), run ? 1 : 0) + ' ' + unitLabel();
    const noun = t(
      run
        ? active.sessions === 1
          ? 'run'
          : 'runs'
        : active.sessions === 1
          ? 'workout'
          : 'workouts'
    );
    const label = date(active.period);
    let note = label + ' · ' + print(active.value) + ' · ' + fmt(active.sessions) + ' ' + noun;
    if (i < 0) note = t('peak month') + ' · ' + note;
    else if (!active.sessions) note = label + ' · ' + t('No recorded sessions');
    else if (prior && prior.value !== active.value) {
      const diff = active.value - prior.value;
      note +=
        ' (' + (diff > 0 ? '+' : '−') + print(Math.abs(diff)) + ' vs. ' + date(prior.period) + ')';
    }
    $('note').textContent = note;
    const target = i < 0 ? rows.at(-1).period : active.period;
    const distance = (v) => Math.abs(Date.parse(v.date) - Date.parse(target + '-15'));
    const candidates = archive[mode];
    $('related').hidden = !candidates.length;
    if (!candidates.length) return;
    const nearest = candidates.reduce((best, v) => (distance(v) < distance(best) ? v : best));
    const video =
      distance(nearest) < 92 * 86400000
        ? nearest
        : candidates.find((v) => /why running might|original vs/i.test(v.title)) || nearest;
    $('when').textContent =
      t(video.date.startsWith(target) ? 'Video that month' : 'Related video') +
      ' · ' +
      date(video.date.slice(0, 7));
    $('videoTitle').textContent = video.title + ' ↗';
    $('related').href = '/video/' + video.id + '/';
  }
  function stats(i) {
    const portion = i < 0 ? rows : cumulative ? rows.slice(0, i + 1) : [rows[i]];
    const sessions = portion.reduce((a, d) => a + d.sessions, 0);
    const total = portion.reduce((a, d) => a + d.value, 0);
    const peak = rows.reduce((best, d, idx) => (d.value > rows[best].value ? idx : best), 0);
    context(i, peak);
    const peakBtn = $('peak');
    peakBtn.firstElementChild.textContent = date(rows[peak].period);
    peakBtn.lastElementChild.textContent = t('peak month') + ' ↗';
    peakBtn.onclick = () => {
      stop();
      cumulative = false;
      chart();
      select(peak);
    };
    const start = portion[0].period,
      end = portion.at(-1).period;
    $('title').textContent = t(run ? 'My running log' : 'My lifting log');
    $('volume').textContent = fmt(convert(total), run && total < 500 ? 1 : 0);
    $('units').textContent = unitLabel();
    $('units').setAttribute('aria-label', unitLabel() + ' · ' + t('Switch units'));
    $('interval').textContent = start === end ? date(end) : date(start) + ' — ' + date(end);
    $('sessions').textContent = fmt(sessions);
    $('countLabel').textContent = t(
      run ? (sessions === 1 ? 'run' : 'runs') : sessions === 1 ? 'workout' : 'workouts'
    );
    $('average').textContent = sessions ? fmt(convert(total) / sessions, run ? 2 : 0) : '—';
    $('avgLabel').textContent = unitLabel() + ' ' + t(run ? 'per run' : 'per workout');
    const pct = i < 0 ? 1 : (i + 1) / rows.length;
    $('progress').setAttribute('stroke-dasharray', pct * 100 + ' 100');
    $('pin2').setAttribute('transform', 'rotate(' + pct * 360 + ' 250 250)');
    $('cursor').hidden = i < 0;
    $('reset').hidden = i < 0;
    $('hint').hidden = i >= 0;
    if (i >= 0) {
      const x = (i / Math.max(1, rows.length - 1)) * 100;
      $('cursor').style.left = x + '%';
      $('cursor').classList.toggle('end', x > 50);
      $('pin').style.top = 100 - line[i].y + '%';
      $('value').textContent =
        date(end) + ' · ' + fmt(convert(line[i].value), run ? 1 : 0) + ' ' + unitLabel();
      $('scrub').setAttribute('aria-valuetext', $('value').textContent);
    } else $('scrub').setAttribute('aria-valuetext', t('Show full range'));
  }
  function chart() {
    let volume = 0;
    line = rows.map((row) => {
      volume += row.value;
      return { value: cumulative ? volume : row.value };
    });
    const max = Math.max(...line.map((p) => p.value), 1);
    const w = $('plot').clientWidth || 800,
      h = $('plot').clientHeight || 150;
    const points = line.map((p, i) => {
      p.y = (p.value / max) * 95;
      return [(i / Math.max(1, line.length - 1)) * w, h * (1 - p.y / 100)];
    });
    const path = 'M' + points.map((p) => p.join(',')).join(' L');
    const grid = [0, 0.33, 0.66, 1]
      .map(
        (n) =>
          `<path d="M0 ${h * n}H${w}" stroke="currentColor" opacity=".14" stroke-dasharray="${n === 1 ? 'none' : '3 5'}"/>`
      )
      .join('');
    const bars = points
      .map(([x, y]) => `<path d="M${x} ${y}V${h}" stroke="var(--accent)" stroke-opacity=".34"/>`)
      .join('');
    $('plot').innerHTML =
      `<defs><linearGradient id="tint" x1="0" x2="0" y1="0" y2="1"><stop stop-color="var(--accent)" stop-opacity=".55"/><stop offset="1" stop-color="var(--accent)" stop-opacity=".02"/></linearGradient></defs>${grid}<path d="${path} L${w},${h} H0 Z" fill="url(#tint)"/>${bars}<path d="${path}" stroke="var(--accent)" stroke-width="2.6" stroke-linejoin="round" fill="none"/>`;
    // Leave space for localized month labels such as "nov. de 2026".
    const count = Math.min(Math.max(2, Math.floor(w / 98)), 8, rows.length);
    $('axis').innerHTML = Array.from(
      { length: count },
      (_, i) =>
        `<span>${date(rows[Math.round((i / Math.max(1, count - 1)) * (rows.length - 1))].period)}</span>`
    ).join('');
    $('month').setAttribute('aria-pressed', !cumulative);
    $('sum').setAttribute('aria-pressed', cumulative);
    stats(selected);
  }
  function stop() {
    clearInterval(playing);
    playing = null;
    $('play').innerHTML = '<span>▶</span> ' + t('Replay');
  }
  function select(i) {
    selected = i;
    $('scrub').value = Math.max(i, 0);
    stats(i);
  }
  function filter() {
    stop();
    selected = -1;
    const year = $('range').value;
    rows = training[mode].filter((r) => r.period.startsWith(year));
    $('scrub').max = rows.length - 1;
    $('scrub').value = 0;
    chart();
  }
  $('range').onchange = filter;
  $('reset').onclick = () => {
    stop();
    select(-1);
  };
  $('units').onclick = () => {
    metric = !metric;
    stats(selected);
  };
  $('scrub').oninput = (e) => {
    stop();
    select(+e.target.value);
  };
  $('scrub').onpointerdown = (e) => {
    stop();
    let b = e.target.getBoundingClientRect();
    select(
      Math.min(
        rows.length - 1,
        Math.max(0, Math.round(((e.clientX - b.left) / b.width) * (rows.length - 1)))
      )
    );
  };
  $('scrub').onkeydown = (e) => {
    if (e.key === 'Escape') {
      stop();
      select(-1);
    } else if (e.key === 'Home') {
      stop();
      select(0);
    }
  };
  $('month').onclick = () => {
    cumulative = false;
    chart();
  };
  $('sum').onclick = () => {
    cumulative = true;
    chart();
  };
  $('play').onclick = () => {
    if (playing) {
      stop();
      return;
    }
    if (selected < 0 || selected === rows.length - 1) select(0);
    if (rows.length < 2) return;
    $('play').innerHTML = '<span>Ⅱ</span> ' + t('Pause');
    playing = setInterval(
      () => {
        select(selected + 1);
        if (selected === rows.length - 1) stop();
      },
      Math.max(150, 6800 / rows.length)
    );
  };

  const prefix = lang === 'en' ? '' : '/' + lang;
  const storeKey = 'toft-training-switch';
  document.addEventListener(
    'home:language',
    () => {
      if (panel.hidden) return;
      try {
        sessionStorage.setItem(
          storeKey,
          JSON.stringify({ mode, year: $('range').value, metric, cumulative, selected })
        );
      } catch {}
    },
    { signal }
  );
  window.addEventListener(
    'resize',
    () => {
      if (!panel.hidden) chart();
    },
    { signal }
  );
  signal.addEventListener('abort', stop, { once: true });
  return (next) => {
    stop();
    if (panel.hidden) return;
    mode = next;
    run = mode === 'running';
    for (const el of panel.querySelectorAll('[data-cards]')) el.hidden = el.dataset.cards !== mode;
    $('byline').textContent = run ? 'Toby Peters  /  Garmin' : 'Toby Peters  /  Speediance';
    $('source').href = prefix + (run ? '/running/' : '/speediance/');
    $('source').textContent = t(run ? 'Garmin data' : 'Speediance data') + ' ↗';
    $('gear').href =
      '/gear/' + (run ? 'garmin-forerunner-265s' : 'speediance-gym-monster-2s') + '/';
    $('gear').textContent = run ? 'Forerunner 265S ↗' : 'Gym Monster 2S ↗';
    $('device').src = '/images/comparison/' + (run ? 'garmin-v3.jpg' : 'speediance-v3.png');
    $('device').alt = run ? 'Garmin Forerunner 265S' : 'Speediance';
    const years = Array.from(new Set(training[mode].map((d) => d.period.slice(0, 4)))).reverse();
    $('range').replaceChildren(
      new Option(t('All years'), ''),
      ...years.map((y) => new Option(y, y))
    );
    let saved;
    try {
      saved = JSON.parse(sessionStorage.getItem(storeKey));
      sessionStorage.removeItem(storeKey);
    } catch {}
    if (saved?.mode === mode) {
      if (years.includes(saved.year)) $('range').value = saved.year;
      metric = !!saved.metric;
      cumulative = !!saved.cumulative;
    }
    scales();
    filter();
    if (
      saved?.mode === mode &&
      Number.isInteger(saved.selected) &&
      saved.selected >= 0 &&
      saved.selected < rows.length
    )
      select(saved.selected);
  };
}
