/* Family Life Chore Log
 * A small, no-build web app for logging home chores for the Family Life
 * merit badge (at least five regular chores for 90 days).
 * Everything is stored in this browser's localStorage. Nothing is sent anywhere.
 */
(() => {
  'use strict';

  // ---------- constants ----------
  const STORAGE_KEY = 'familyLifeChoreLog.v1';
  const GOAL_DAYS = 90;
  const MIN_CHORES = 5;
  const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const SUGGESTED = [
    { name: 'Make my bed', icon: '🛏️' },
    { name: 'Do the dishes', icon: '🍽️' },
    { name: 'Take out the trash', icon: '🗑️' },
    { name: 'Take out recycling', icon: '♻️' },
    { name: 'Feed the pets', icon: '🐾' },
    { name: 'Walk the dog', icon: '🐕' },
    { name: 'Do my laundry', icon: '🧺' },
    { name: 'Set or clear the table', icon: '🍴' },
    { name: 'Clean my room', icon: '🧸' },
    { name: 'Sweep or vacuum', icon: '🧹' },
    { name: 'Clean the bathroom', icon: '🧽' },
    { name: 'Yard work', icon: '🌿' },
    { name: 'Water the plants', icon: '🪴' },
    { name: 'Help cook dinner', icon: '🍳' },
    { name: 'Pack my lunch', icon: '🥪' },
    { name: 'Bring in the mail', icon: '📬' },
  ];
  const ICONS = ['⭐', '🛏️', '🍽️', '🗑️', '♻️', '🐾', '🐕', '🐈', '🐟', '🧺', '👕', '🍴', '🧸', '🧹', '🧽', '🚽',
    '🛁', '🌿', '🍂', '❄️', '🪴', '🍳', '🥪', '📬', '🛒', '🚗', '🪟', '📦', '🔧', '👶'];
  const CHEERS = ['Nice work!', 'Way to go!', 'Done and done!', 'Great job!', 'You rock!', 'Awesome!', 'Keep it up!', 'Checked off!'];

  const SVG = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.5 6 6 6-6 6"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16.5 9.5"/></svg>',
    progress: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 20h19"/><path d="m4 20 6-11 4 6.5 2.5-3.5L20 20"/><path d="M10 9V3.5l4 1.6-4 1.6"/></svg>',
    record: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 3h6v3.5H9zM9 11.5h6M9 15.5h4"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/></svg>',
  };
  const TABS = [['today', 'Today'], ['progress', 'Progress'], ['record', 'Record'], ['settings', 'Settings']];

  // ---------- helpers ----------
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  const pad = (n) => String(n).padStart(2, '0');
  const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const todayKey = () => toKey(new Date());
  const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return toKey(d); };
  const diffDays = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
  const isDateKey = (k) => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k);
  const fmt = (k, opts) => fromKey(k).toLocaleDateString(undefined, opts);
  const fmtShort = (k) => fmt(k, { month: 'short', day: 'numeric' });
  const fmtMed = (k) => fmt(k, { weekday: 'short', month: 'short', day: 'numeric' });
  const fmtFull = (k) => fmt(k, { month: 'long', day: 'numeric', year: 'numeric' });
  const minKey = (a, b) => (a < b ? a : b);
  const plural = (n, word, many) => `${n} ${n === 1 ? word : (many || word + 's')}`;
  const possessive = (name) => (/s$/i.test(name) ? `${name}’` : `${name}’s`);

  // ---------- state ----------
  function blankState() {
    return {
      version: 1,
      scout: { name: '', troop: '' },
      startDate: null,
      chores: [],
      log: {},
      notes: {},
      reflection: '',
      lastBackup: null,
      backupSnooze: null,
    };
  }

  function normalize(s) {
    const b = blankState();
    if (!s || typeof s !== 'object') return b;
    const out = { ...b, ...s };
    out.scout = { ...b.scout, ...(s.scout || {}) };
    out.chores = Array.isArray(s.chores) ? s.chores.filter((c) => c && c.id && c.name).map((c) => ({
      id: String(c.id),
      name: String(c.name),
      icon: c.icon || '⭐',
      schedule: cleanSched(c.schedule),
      since: isDateKey(c.since) ? c.since : null,
      archived: isDateKey(c.archived) ? c.archived : null,
    })) : [];
    out.log = {};
    if (s.log && typeof s.log === 'object') {
      for (const [k, v] of Object.entries(s.log)) if (isDateKey(k) && Array.isArray(v) && v.length) out.log[k] = v.map(String);
    }
    out.notes = {};
    if (s.notes && typeof s.notes === 'object') {
      for (const [k, v] of Object.entries(s.notes)) if (isDateKey(k) && v) out.notes[k] = String(v);
    }
    out.startDate = isDateKey(s.startDate) ? s.startDate : null;
    out.reflection = String(s.reflection || '');
    return out;
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return normalize(JSON.parse(raw));
    } catch (e) { /* fall through */ }
    return blankState();
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      toast('Could not save on this device. Make a backup from Settings.');
    }
  }

  let state = load();
  const ui = { view: 'today', date: todayKey(), lastToday: todayKey(), setupStep: 0, draft: null, pop: null, setupError: '' };

  // ---------- chores + schedule ----------
  function cleanSched(s) {
    const type = s && ['daily', 'days', 'asneeded'].includes(s.type) ? s.type : 'daily';
    let days = type === 'days' && Array.isArray(s.days) ? [...new Set(s.days.map(Number).filter((d) => d >= 0 && d <= 6))].sort() : [];
    if (type === 'days' && days.length === 7) return { type: 'daily', days: [] };
    if (type === 'days' && days.length === 0) return { type: 'asneeded', days: [] };
    return { type, days };
  }
  function setSchedType(s, type) {
    s.type = type;
    if (type === 'days' && !(s.days && s.days.length)) s.days = [new Date().getDay()];
  }
  function toggleSchedDay(s, d) {
    const days = s.days || [];
    const i = days.indexOf(d);
    if (i >= 0) { if (days.length > 1) days.splice(i, 1); } else days.push(d);
    s.days = days.sort();
  }
  function schedLabel(s) {
    if (!s || s.type === 'daily') return 'Every day';
    if (s.type === 'asneeded') return 'As needed';
    const d = (s.days || []).slice().sort();
    if (d.length === 7) return 'Every day';
    if (d.join() === '1,2,3,4,5') return 'Weekdays';
    if (d.join() === '0,6') return 'Weekends';
    return d.map((i) => WEEKDAYS[i]).join(', ');
  }
  function scheduleControls(s) {
    const type = s.type || 'daily';
    const days = s.days || [];
    const opts = [['daily', 'Every day'], ['days', 'Some days'], ['asneeded', 'As needed']];
    return `<div class="seg" role="group" aria-label="How often">
      ${opts.map(([v, l]) => `<button type="button" class="seg-btn ${type === v ? 'on' : ''}" data-sched-type="${v}" aria-pressed="${type === v}">${l}</button>`).join('')}
    </div>
    ${type === 'days' ? `<div class="weekdays" role="group" aria-label="Which days">${WEEKDAYS.map((w, i) => `<button type="button" class="wd ${days.includes(i) ? 'on' : ''}" data-sched-day="${i}" aria-pressed="${days.includes(i)}" aria-label="${w}">${w.slice(0, 2)}</button>`).join('')}</div>` : ''}`;
  }

  const choreById = (id) => state.chores.find((c) => c.id === id);
  const choreStart = (c) => (c.since && c.since > state.startDate ? c.since : state.startDate);
  function choreActiveOn(c, k) {
    if (k < choreStart(c)) return false;
    if (c.archived && k >= c.archived) return false;
    return true;
  }
  function isDue(c, k) {
    if (!choreActiveOn(c, k)) return false;
    const s = c.schedule || { type: 'daily' };
    if (s.type === 'daily') return true;
    if (s.type === 'days') return (s.days || []).includes(fromKey(k).getDay());
    return false;
  }
  const doneOn = (k) => state.log[k] || [];
  const isDone = (id, k) => doneOn(k).includes(id);
  function toggleDone(id, k) {
    const arr = doneOn(k).slice();
    const i = arr.indexOf(id);
    if (i >= 0) arr.splice(i, 1); else arr.push(id);
    if (arr.length) state.log[k] = arr; else delete state.log[k];
    save();
    return i < 0;
  }
  function hasAnyLog(id, from, to) {
    return Object.keys(state.log).some((k) => (!from || k >= from) && (!to || k <= to) && state.log[k].includes(id));
  }

  // ---------- progress math ----------
  function dayStatus(k) {
    const today = todayKey();
    if (!state.startDate || k < state.startDate) return 'before';
    if (k > today) return 'future';
    const due = state.chores.filter((c) => isDue(c, k));
    const done = doneOn(k).filter((id) => choreById(id));
    const dueDone = due.filter((c) => done.includes(c.id)).length;
    if (due.length ? dueDone === due.length : done.length > 0) return 'full';
    if (done.length > 0) return 'partial';
    return k === today ? 'pending' : 'missed';
  }

  function summary() {
    const today = todayKey();
    const start = state.startDate;
    const end = addDays(start, GOAL_DAYS - 1);
    const dayNum = diffDays(start, today) + 1;
    let perfect = 0, logged = 0, total = 0, best = 0, run = 0;
    for (let k = start; k <= today; k = addDays(k, 1)) {
      const st = dayStatus(k);
      if (st === 'full') { perfect++; run++; best = Math.max(best, run); } else if (k !== today) run = 0;
      const n = doneOn(k).filter((id) => choreById(id)).length;
      if (n) logged++;
      total += n;
    }
    let streak = 0;
    let k = today;
    if (dayStatus(k) !== 'full') k = addDays(k, -1);
    while (k >= start && dayStatus(k) === 'full') { streak++; k = addDays(k, -1); }
    return {
      today, start, end, dayNum,
      shownDay: Math.min(dayNum, GOAL_DAYS),
      daysLeft: Math.max(0, GOAL_DAYS - dayNum),
      complete: dayNum > GOAL_DAYS,
      perfect, logged, total, streak, best,
      recordEnd: minKey(today, end),
    };
  }

  function choreStats(c, from, to) {
    let done = 0, due = 0;
    for (let k = from; k <= to; k = addDays(k, 1)) {
      if (isDue(c, k)) due++;
      if (isDone(c.id, k)) done++;
    }
    return { done, due };
  }

  function recordChores(s) {
    return state.chores.filter((c) => !c.archived || hasAnyLog(c.id, s.start, s.end));
  }

  // ---------- rendering ----------
  const app = document.getElementById('app');

  function render() {
    if (!state.startDate) {
      app.innerHTML = renderSetup();
      return;
    }
    let body;
    switch (ui.view) {
      case 'progress': body = renderProgress(); break;
      case 'record': body = renderRecord(); break;
      case 'settings': body = renderSettings(); break;
      default: body = renderToday();
    }
    app.innerHTML = `${renderHeader()}${renderNav()}<main id="main">${body}</main>${renderFooter()}`;
    ui.pop = null;
  }

  function renderHeader() {
    const name = state.scout.name.trim();
    return `<header class="topbar">
      <div class="brand">
        <img src="icons/icon.svg" alt="" width="38" height="38">
        <div>
          <div class="brand-title" id="brand-title">${name ? esc(possessive(name)) + ' Chore Log' : 'Chore Log'}</div>
          <div class="brand-sub" id="brand-sub">${brandSub()}</div>
        </div>
      </div>
    </header>`;
  }
  const brandSub = () => `Family Life Merit Badge${state.scout.troop.trim() ? ' · Troop ' + esc(state.scout.troop.trim()) : ''}`;

  function renderNav() {
    return `<nav class="tabs" aria-label="Sections">${TABS.map(([id, label]) =>
      `<a href="#${id}" class="tab ${ui.view === id ? 'active' : ''}" ${ui.view === id ? 'aria-current="page"' : ''}>${SVG[id]}<span>${label}</span></a>`).join('')}</nav>`;
  }

  function renderFooter() {
    return `<footer class="footer">Your log is saved in this browser on this device. Save a backup from Settings now and then.<br>Made for a Scout working on the Family Life merit badge. Not an official Scouting America site.</footer>`;
  }

  function greeting() {
    const h = new Date().getHours();
    const part = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    const n = state.scout.name.trim();
    return n ? `${part}, ${esc(n)}!` : `${part}!`;
  }

  // ----- Today -----
  function renderToday() {
    const s = summary();
    const k = ui.date;
    const isToday = k === s.today;
    const chores = state.chores.filter((c) => choreActiveOn(c, k));
    const due = chores.filter((c) => isDue(c, k));
    const extra = chores.filter((c) => !isDue(c, k));
    const done = doneOn(k);
    const dueDone = due.filter((c) => done.includes(c.id)).length;
    const allDone = due.length > 0 && dueDone === due.length;
    const note = state.notes[k] || '';
    const dayOfK = diffDays(s.start, k) + 1;

    return `
      <section class="hello">
        <h1>${isToday ? greeting() : 'Catching up'}</h1>
        <div class="datenav">
          <button class="icon-btn" data-action="prev-day" ${k <= s.start ? 'disabled' : ''} aria-label="Previous day">${SVG.prev}</button>
          <label class="date-pill">${SVG.cal}<span>${isToday ? 'Today' : fmtMed(k)}</span>
            <input type="date" data-action="pick-day" min="${s.start}" max="${s.today}" value="${k}" aria-label="Pick a day to log">
          </label>
          <button class="icon-btn" data-action="next-day" ${isToday ? 'disabled' : ''} aria-label="Next day">${SVG.next}</button>
        </div>
      </section>

      ${renderHero(s)}
      ${needsBackup() ? `<div class="banner"><p>💾 Your log only lives on this device. Save a backup so you never lose your 90 days.</p><button class="btn primary" data-action="backup">Save backup</button><button class="btn ghost" data-action="snooze-backup">Later</button></div>` : ''}
      ${!isToday ? `<div class="banner past"><p>You're logging <strong>${fmt(k, { weekday: 'long', month: 'long', day: 'numeric' })}</strong> (day ${dayOfK}).</p><button class="btn ghost" data-action="go-today">Back to today</button></div>` : ''}

      <section class="chores">
        <div class="section-head"><h2>${isToday ? 'Today’s chores' : 'Chores for this day'}</h2>${due.length ? `<span class="count ${allDone ? 'good' : ''}">${dueDone} of ${due.length} done</span>` : ''}</div>
        ${allDone ? `<div class="all-done"><span>🎉</span>All done${isToday ? ' for today' : ''}! ${isToday ? 'Your family thanks you.' : ''}</div>` : ''}
        ${due.length ? `<div class="chore-grid">${due.map((c) => choreCard(c, k)).join('')}</div>` : `<p class="empty">Nothing is scheduled ${isToday ? 'today' : 'this day'}. Tap any chore below that you did.</p>`}
      </section>

      ${extra.length ? `<section class="chores">
        <div class="section-head"><h2>Other chores</h2></div>
        <p class="hint sub">Not scheduled ${isToday ? 'today' : 'this day'}. Tap one if you did it anyway.</p>
        <div class="chore-grid compact">${extra.map((c) => choreCard(c, k)).join('')}</div>
      </section>` : ''}

      <details class="note" ${note ? 'open' : ''}>
        <summary>📝 ${note ? 'Note for this day' : 'Add a note (optional)'}</summary>
        <textarea data-field="note" rows="3" maxlength="500" placeholder="Anything worth remembering? Did you help with something extra? How did your family react?">${esc(note)}</textarea>
      </details>`;
  }

  function choreCard(c, k) {
    const done = isDone(c.id, k);
    return `<button type="button" class="chore-card ${done ? 'done' : ''} ${ui.pop === c.id ? 'pop' : ''}" data-action="toggle" data-id="${c.id}" aria-pressed="${done}">
      <span class="chore-icon" aria-hidden="true">${c.icon}</span>
      <span class="chore-name">${esc(c.name)}</span>
      <span class="chore-sched">${done ? 'Done!' : schedLabel(c.schedule)}</span>
      <span class="chore-check">${SVG.check}</span>
    </button>`;
  }

  function renderHero(s) {
    const pct = ((s.shownDay - 1) / (GOAL_DAYS - 1)) * 100;
    const marks = [[1, 'Start'], [30, '30'], [45, '45'], [60, '60'], [90, '90']];
    const pos = (d) => ((d - 1) / (GOAL_DAYS - 1)) * 100;
    const top = s.complete
      ? `<div><div class="hero-done">🏔️ You made it to the summit!</div><div class="hero-sub" style="text-align:left;margin-top:4px">All 90 days are done. <a href="#record">Print your record</a> for your counselor.</div></div>`
      : `<div class="hero-day">Day ${s.shownDay} <small>of ${GOAL_DAYS}</small></div>
         <div class="hero-sub">${s.daysLeft ? `${plural(s.daysLeft, 'day')} to go` : 'Last day!'}<br>Finish: ${fmtShort(s.end)}</div>`;
    return `<section class="card hero" aria-label="Progress toward 90 days">
      <div class="hero-top">${top}</div>
      <div class="trail" aria-hidden="true">
        <div class="trail-line"></div>
        <div class="trail-fill" style="width:${pct}%"></div>
        ${marks.map(([d, label], i) => {
          const last = i === marks.length - 1;
          return `${last ? `<span class="trail-mark summit" style="left:${pos(d)}%">⛰️</span>` : `<span class="trail-mark ${s.shownDay >= d ? 'reached' : ''}" style="left:${pos(d)}%"></span>`}
            <span class="trail-label ${i === 0 ? 'first' : ''} ${last ? 'last' : ''}" style="left:${pos(d)}%">${label}</span>`;
        }).join('')}
        ${s.complete ? '' : `<span class="trail-you" style="left:${pct}%">You</span>`}
      </div>
    </section>`;
  }

  function needsBackup() {
    const days = Object.keys(state.log).length;
    if (days < 5) return false;
    if (state.backupSnooze && todayKey() < state.backupSnooze) return false;
    if (!state.lastBackup) return true;
    return diffDays(toKey(new Date(state.lastBackup)), todayKey()) >= 14;
  }

  // ----- Progress -----
  function renderProgress() {
    const s = summary();
    const C = 2 * Math.PI * 52;
    const frac = s.shownDay / GOAL_DAYS;
    const pctText = Math.round(frac * 100);
    const chores = recordChores(s);
    return `
      <h1 class="page-title">Progress</h1>
      <section class="card ring-card">
        <div class="ring-wrap">
          <svg class="ring" viewBox="0 0 120 120" aria-hidden="true">
            <circle class="ring-bg" cx="60" cy="60" r="52"/>
            <circle class="ring-fg" cx="60" cy="60" r="52" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="${(C * (1 - frac)).toFixed(2)}" transform="rotate(-90 60 60)"/>
          </svg>
          <div class="ring-center"><div class="ring-num">${s.shownDay}</div><div class="ring-of">of ${GOAL_DAYS} days</div></div>
        </div>
        <div class="ring-text">
          <strong>${s.complete ? 'All 90 days done!' : `${pctText}% of the way there`}</strong>
          <span>Started ${fmtFull(s.start)}</span>
          <span>Finish line ${fmtFull(s.end)}</span>
        </div>
      </section>

      <div class="stat-grid">
        ${stat(s.perfect, 'Perfect days', '⭐')}
        ${stat(s.streak, 'Day streak', '🔥')}
        ${stat(s.best, 'Best streak', '🏆')}
        ${stat(s.total, 'Chores done', '✅')}
      </div>

      <section class="card">
        <div class="section-head"><h2>Your 90 days</h2><span class="hint">Tap a day to log it</span></div>
        ${renderCalendar(s)}
        <div class="legend">
          <span><i class="full"></i>All done</span>
          <span><i class="partial"></i>Some done</span>
          <span><i></i>None logged</span>
          <span><i class="future"></i>Coming up</span>
        </div>
        <p class="hint">A perfect day means every chore scheduled that day got done.</p>
      </section>

      <section class="card">
        <h2 style="margin-bottom:8px">How often you did each chore</h2>
        ${chores.map((c) => {
          const cs = choreStats(c, s.start, s.recordEnd);
          const p = cs.due ? Math.min(100, Math.round((cs.done / cs.due) * 100)) : 0;
          return `<div class="bar-row">
            <div class="bar-icon" aria-hidden="true">${c.icon}</div>
            <div>
              <div class="bar-top"><strong>${esc(c.name)}${c.archived ? ' <small style="color:var(--muted)">(stopped)</small>' : ''}</strong><span>${plural(cs.done, 'time')}</span></div>
              ${cs.due ? `<div class="bar"><span style="width:${p}%"></span></div><div class="bar-sub">${cs.done} of ${plural(cs.due, 'scheduled day')} · ${schedLabel(c.schedule)}</div>` : `<div class="bar-sub">${schedLabel(c.schedule)}</div>`}
            </div>
          </div>`;
        }).join('')}
      </section>`;
  }

  const stat = (n, label, icon) => `<div class="stat"><div class="stat-num"><span aria-hidden="true">${icon}</span>${n}</div><div class="stat-label">${label}</div></div>`;

  function renderCalendar(s) {
    const first = fromKey(s.start);
    const lead = first.getDay();
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push('<span class="cal-cell blank"></span>');
    for (let i = 0; i < GOAL_DAYS; i++) {
      const k = addDays(s.start, i);
      const st = dayStatus(k);
      const d = fromKey(k);
      const label = d.getDate() === 1 ? d.toLocaleDateString(undefined, { month: 'short' }) : d.getDate();
      const cls = ['cal-cell', st, d.getDate() === 1 ? 'month' : '', k === s.today ? 'is-today' : ''].join(' ');
      const aria = `${fmtMed(k)}, day ${i + 1}: ${({ full: 'all done', partial: 'some done', missed: 'nothing logged', pending: 'today', future: 'coming up' })[st] || ''}`;
      if (st === 'future') cells.push(`<span class="${cls}" aria-label="${aria}">${label}</span>`);
      else cells.push(`<button type="button" class="${cls}" data-action="goto-day" data-date="${k}" aria-label="${aria}">${label}</button>`);
    }
    return `<div class="cal">${WEEKDAYS.map((w) => `<span class="cal-head">${w.slice(0, 2)}</span>`).join('')}${cells.join('')}</div>`;
  }

  // ----- Record -----
  function renderRecord() {
    const s = summary();
    const chores = recordChores(s);
    const weeks = Math.ceil(GOAL_DAYS / 7);
    const name = state.scout.name.trim();
    const troop = state.scout.troop.trim();

    const weekRows = chores.map((c) => {
      const cells = [];
      let total = 0;
      for (let w = 0; w < weeks; w++) {
        const ws = addDays(s.start, w * 7);
        const we = addDays(s.start, Math.min(w * 7 + 6, GOAL_DAYS - 1));
        if (ws > s.today) { cells.push('<td class="future">–</td>'); continue; }
        let n = 0;
        for (let k = ws; k <= we; k = addDays(k, 1)) if (isDone(c.id, k)) n++;
        total += n;
        cells.push(`<td>${n}</td>`);
      }
      return `<tr><th scope="row">${c.icon} ${esc(c.name)}</th>${cells.join('')}<td class="total">${total}</td></tr>`;
    }).join('');

    const days = [];
    for (let k = s.start; k <= s.recordEnd; k = addDays(k, 1)) days.push(k);

    return `
      <section class="card record-head">
        <div class="eyebrow">Family Life Merit Badge · Requirement 3</div>
        <h1>Home Chore Record</h1>
        <dl class="meta">
          <div><dt>Scout</dt><dd>${esc(name) || '—'}</dd></div>
          ${troop ? `<div><dt>Troop</dt><dd>${esc(troop)}</dd></div>` : ''}
          <div><dt>90 days</dt><dd>${fmtShort(s.start)} – ${fmtFull(s.end)}</dd></div>
          <div><dt>Progress</dt><dd>${s.complete ? 'All 90 days complete' : `Day ${s.shownDay} of ${GOAL_DAYS}`}</dd></div>
        </dl>
        <p class="req"><strong>The requirement:</strong> list at least five regular chores at home, do them for 90 days, and keep a record of how often you do each one. Then talk with your counselor about how your chores affected your family.</p>
        <div class="btn-row no-print">
          <button class="btn primary" data-action="print">🖨️ Print or save as PDF</button>
          <button class="btn ghost" data-action="csv">Download spreadsheet</button>
        </div>
      </section>

      <section class="card">
        <h2 style="margin-bottom:8px">How often I did each chore</h2>
        <div class="table-wrap"><table>
          <thead><tr><th>Chore</th><th>How often</th><th>Times done</th><th>Scheduled days</th></tr></thead>
          <tbody>${chores.map((c) => {
            const cs = choreStats(c, s.start, s.recordEnd);
            return `<tr><th scope="row">${c.icon} ${esc(c.name)}${c.archived ? ` <small>(stopped ${fmtShort(c.archived)})</small>` : ''}</th><td>${schedLabel(c.schedule)}</td><td class="total">${cs.done}</td><td>${cs.due ? `${cs.due} <small>(${Math.round((cs.done / cs.due) * 100)}%)</small>` : '—'}</td></tr>`;
          }).join('')}</tbody>
          <tfoot><tr><td>All chores</td><td></td><td>${s.total}</td><td></td></tr></tfoot>
        </table></div>
      </section>

      <section class="card">
        <h2 style="margin-bottom:8px">Week by week</h2>
        <div class="table-wrap"><table>
          <thead><tr><th>Chore</th>${Array.from({ length: weeks }, (_, w) => `<th title="${fmtShort(addDays(s.start, w * 7))} – ${fmtShort(addDays(s.start, Math.min(w * 7 + 6, GOAL_DAYS - 1)))}">Wk ${w + 1}</th>`).join('')}<th>Total</th></tr></thead>
          <tbody>${weekRows}</tbody>
        </table></div>
        <p class="hint">Each number is how many days that week the chore got done. Week 1 starts ${fmtFull(s.start)}.</p>
      </section>

      <section class="card">
        <details class="daylog" id="daylog">
          <summary><h2>Day-by-day log</h2><span class="hint">${plural(days.length, 'day')}</span></summary>
          <div class="table-wrap"><table class="log-table">
            <thead><tr><th>Date</th><th>Day</th>${chores.map((c) => `<th title="${esc(c.name)}"><span class="th-icon">${c.icon}</span><span class="th-name">${esc(c.name)}</span></th>`).join('')}<th style="text-align:left">Note</th></tr></thead>
            <tbody>${days.map((k) => `<tr><td>${fmtMed(k)}</td><td>${diffDays(s.start, k) + 1}</td>${chores.map((c) => {
              if (isDone(c.id, k)) return '<td class="yes">✓</td>';
              return isDue(c, k) ? '<td class="no">·</td>' : '<td></td>';
            }).join('')}<td class="note-cell">${esc(state.notes[k] || '')}</td></tr>`).join('')}</tbody>
          </table></div>
          <p class="hint">✓ = done · dot = scheduled but not done · blank = not scheduled</p>
        </details>
      </section>

      <section class="card">
        <h2>How my chores helped my family</h2>
        <p class="hint no-print">Write down ideas to talk about with your counselor. What changed at home? How did your family feel about it? What did you learn?</p>
        <textarea class="no-print" data-field="reflection" rows="5" maxlength="3000" placeholder="My family had more time to…">${esc(state.reflection)}</textarea>
        <div class="print-only reflection-print" id="reflection-print">${esc(state.reflection)}</div>
      </section>

      <section class="card signatures" aria-hidden="true">
        <div class="sig"><span></span><small>Scout</small></div>
        <div class="sig"><span></span><small>Parent or guardian</small></div>
        <div class="sig"><span></span><small>Date</small></div>
      </section>`;
  }

  // ----- Settings -----
  function renderSettings() {
    const active = state.chores.filter((c) => !c.archived);
    const archived = state.chores.filter((c) => c.archived);
    const lb = state.lastBackup ? `Last backup: ${fmtFull(toKey(new Date(state.lastBackup)))}` : 'No backup saved yet';
    return `
      <h1 class="page-title">Settings</h1>
      <section class="card">
        <h2 style="margin-bottom:12px">About you</h2>
        <div class="row2">
          <label class="field"><span>First name</span><input type="text" data-field="name" value="${esc(state.scout.name)}" maxlength="30" autocomplete="given-name"></label>
          <label class="field"><span>Troop <em>(optional)</em></span><input type="text" data-field="troop" value="${esc(state.scout.troop)}" maxlength="10" inputmode="numeric"></label>
        </div>
        <label class="field" style="margin-bottom:4px"><span>First day of your 90 days</span><input type="date" data-field="start" value="${state.startDate}" max="${todayKey()}"></label>
        <p class="hint">Finish line: <strong>${fmtFull(addDays(state.startDate, GOAL_DAYS - 1))}</strong></p>
      </section>

      <section class="card">
        <div class="section-head"><h2>My chores</h2><span class="count ${active.length < MIN_CHORES ? 'warn' : ''}">${active.length} active</span></div>
        ${active.length < MIN_CHORES ? `<p class="warn-box">The badge needs at least ${MIN_CHORES} chores. Add ${MIN_CHORES - active.length} more.</p>` : ''}
        <ul class="chore-list">${active.map((c) => `<li><span class="cl-icon" aria-hidden="true">${c.icon}</span><div class="cl-text"><strong>${esc(c.name)}</strong><small>${schedLabel(c.schedule)}</small></div><button class="btn small ghost" data-action="edit-chore" data-id="${c.id}">Edit</button></li>`).join('')}</ul>
        <button class="btn ghost full" data-action="add-chore">+ Add a chore</button>
        ${archived.length ? `<details class="archived"><summary>Stopped chores (${archived.length})</summary><ul class="chore-list">${archived.map((c) => `<li><span class="cl-icon" aria-hidden="true">${c.icon}</span><div class="cl-text"><strong>${esc(c.name)}</strong><small>Stopped ${fmtShort(c.archived)}. Its history is kept.</small></div><button class="btn small ghost" data-action="unarchive" data-id="${c.id}">Bring back</button></li>`).join('')}</ul></details>` : ''}
      </section>

      <section class="card">
        <h2>Backup</h2>
        <p class="hint">Your log is saved in this browser on this device only. Every week or two, save a backup file and keep it somewhere safe, like an email to a parent or a cloud folder. You can restore it on any device.</p>
        <p class="hint"><strong>${lb}</strong></p>
        <div class="btn-row">
          <button class="btn primary" data-action="backup">💾 Save backup</button>
          <button class="btn ghost" data-action="restore">Restore a backup</button>
          <button class="btn ghost" data-action="csv">Download spreadsheet</button>
        </div>
      </section>

      <section class="card">
        <h2>Use it like an app</h2>
        <p class="hint">Add this page to your home screen so it opens like an app and your log stays safer. On iPhone or iPad, tap Share, then Add to Home Screen. On Android, tap the ⋮ menu, then Add to Home screen.</p>
      </section>

      <section class="card danger-zone">
        <h2>Start over</h2>
        <p class="hint">Erases your chores and your whole log on this device. Save a backup first if you might want it back.</p>
        <button class="btn danger" data-action="reset">Erase everything</button>
      </section>`;
  }

  // ----- Setup -----
  function renderSetup() {
    const d = ui.draft || (ui.draft = { name: '', troop: '', chores: [], start: todayKey() });
    const step = ui.setupStep;
    const dots = `<div class="steps" aria-hidden="true">${[0, 1, 2, 3].map((i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>`;
    const err = ui.setupError ? `<p class="error" role="alert">${esc(ui.setupError)}</p>` : '';

    if (step === 0) {
      return `<div class="setup">
        <div class="setup-hero">
          <img src="icons/icon.svg" width="76" height="76" alt="">
          <h1>Family Life Chore Log</h1>
          <p class="lead">For the Family Life merit badge: pick at least five regular chores at home, do them for 90 days, and keep a record of how often you do each one. This page keeps the record for you.</p>
        </div>
        ${dots}
        <div class="card">
          <label class="field"><span>Your first name</span><input type="text" data-draft="name" value="${esc(d.name)}" maxlength="30" autocomplete="given-name" placeholder="First name"></label>
          ${err}
          <label class="field" style="margin-bottom:0"><span>Troop number <em>(optional)</em></span><input type="text" data-draft="troop" value="${esc(d.troop)}" maxlength="10" inputmode="numeric"></label>
        </div>
        <div class="setup-bar"><button class="btn primary big" data-action="setup-next">Let’s go →</button></div>
        <p class="restore-line">Already have a backup file? <button class="linkish" data-action="restore">Restore it</button></p>
      </div>`;
    }

    if (step === 1) {
      const customs = d.chores.filter((c) => !SUGGESTED.some((sg) => sg.name === c.name));
      const options = [...SUGGESTED, ...customs];
      const n = d.chores.length;
      return `<div class="setup">
        ${dots}
        <h1 class="step-title">Pick your chores</h1>
        <p class="step-lead">Choose at least ${MIN_CHORES} chores you’ll do regularly. Add your own if they’re not here.</p>
        <div class="pick-grid">${options.map((o) => {
          const on = d.chores.some((c) => c.name === o.name);
          return `<button type="button" class="pick ${on ? 'on' : ''}" data-action="pick" data-name="${esc(o.name)}" data-icon="${esc(o.icon)}" aria-pressed="${on}"><span class="pick-icon" aria-hidden="true">${o.icon}</span>${esc(o.name)}</button>`;
        }).join('')}</div>
        <button class="btn ghost full" data-action="setup-add-custom">+ Add my own chore</button>
        <div class="setup-bar">
          <button class="btn ghost" data-action="setup-back">Back</button>
          <span class="count ${n >= MIN_CHORES ? 'good' : 'warn'}">${n} picked${n < MIN_CHORES ? ` · need ${MIN_CHORES - n} more` : ''}</span>
          <button class="btn primary" data-action="setup-next" ${n < MIN_CHORES ? 'disabled' : ''}>Next →</button>
        </div>
      </div>`;
    }

    if (step === 2) {
      return `<div class="setup">
        ${dots}
        <h1 class="step-title">How often?</h1>
        <p class="step-lead">Most chores are every day. Pick certain days for things like trash night.</p>
        <div class="card">${d.chores.map((c) => `<div class="sched-row" data-chore-id="${c.id}">
          <div class="sched-name"><span aria-hidden="true">${c.icon}</span>${esc(c.name)}</div>
          ${scheduleControls(c.schedule)}
        </div>`).join('')}</div>
        <div class="setup-bar">
          <button class="btn ghost" data-action="setup-back">Back</button>
          <button class="btn primary" data-action="setup-next">Next →</button>
        </div>
      </div>`;
    }

    return `<div class="setup">
      ${dots}
      <h1 class="step-title">When do your 90 days start?</h1>
      <p class="step-lead">Usually today. If you already started and kept track on paper, pick the day you started and fill in the days you missed.</p>
      <div class="card">
        <label class="field"><span>First day</span><input type="date" data-draft="start" value="${d.start}" max="${todayKey()}"></label>
        <p class="finish-line">Your finish line<strong id="finish-preview">${fmt(addDays(d.start, GOAL_DAYS - 1), { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</strong></p>
      </div>
      <div class="setup-bar">
        <button class="btn ghost" data-action="setup-back">Back</button>
        <button class="btn primary" data-action="setup-finish">Start my 90 days 🥾</button>
      </div>
    </div>`;
  }

  // ---------- modal, toast, confetti ----------
  function openModal(html, setup) {
    return new Promise((resolve) => {
      const prevFocus = document.activeElement;
      const back = document.createElement('div');
      back.className = 'modal-backdrop';
      back.innerHTML = `<div class="modal" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
      document.body.appendChild(back);
      document.body.classList.add('modal-open');
      const modal = back.querySelector('.modal');
      const onKey = (e) => { if (e.key === 'Escape') close(null); };
      function close(v) {
        back.remove();
        document.body.classList.remove('modal-open');
        document.removeEventListener('keydown', onKey);
        if (prevFocus && prevFocus.focus) prevFocus.focus({ preventScroll: true });
        resolve(v);
      }
      document.addEventListener('keydown', onKey);
      back.addEventListener('click', (e) => { if (e.target === back) close(null); });
      modal.focus({ preventScroll: true });
      setup(modal, close);
    });
  }

  function confirmBox({ title, body, ok = 'OK', cancel = 'Cancel', danger = false }) {
    return openModal(`<h2>${esc(title)}</h2><p>${body}</p>
      <div class="modal-actions"><span class="spacer"></span>
        <button type="button" class="btn ghost" data-m="cancel">${esc(cancel)}</button>
        <button type="button" class="btn ${danger ? 'danger' : 'primary'}" data-m="ok">${esc(ok)}</button>
      </div>`, (m, close) => {
      m.addEventListener('click', (e) => {
        const b = e.target.closest('[data-m]');
        if (b) close(b.dataset.m === 'ok');
      });
    });
  }

  function choreEditor({ chore = null, title, canRemove = false, withSchedule = true }) {
    const draft = {
      name: chore ? chore.name : '',
      icon: chore ? chore.icon : '⭐',
      schedule: JSON.parse(JSON.stringify(chore ? chore.schedule : { type: 'daily', days: [] })),
    };
    const html = `
      <h2>${esc(title)}</h2>
      <label class="field"><span>Chore name</span><input type="text" id="m-name" maxlength="40" value="${esc(draft.name)}" placeholder="Like: Unload the dishwasher"></label>
      <p class="error" id="m-error" hidden></p>
      <div class="field"><span>Pick an icon</span><div class="icon-grid">${ICONS.map((i) => `<button type="button" class="icon-opt ${i === draft.icon ? 'sel' : ''}" data-icon="${i}" aria-pressed="${i === draft.icon}">${i}</button>`).join('')}</div></div>
      ${withSchedule ? `<div class="field"><span>How often?</span><div id="m-sched">${scheduleControls(draft.schedule)}</div></div>` : ''}
      <div class="modal-actions">
        ${canRemove ? '<button type="button" class="btn danger-ghost" data-m="remove">Remove chore</button>' : ''}
        <span class="spacer"></span>
        <button type="button" class="btn ghost" data-m="cancel">Cancel</button>
        <button type="button" class="btn primary" data-m="save">Save</button>
      </div>`;
    return openModal(html, (m, close) => {
      const nameIn = m.querySelector('#m-name');
      const errEl = m.querySelector('#m-error');
      if (!chore) setTimeout(() => nameIn.focus(), 60);
      const redrawSched = () => { m.querySelector('#m-sched').innerHTML = scheduleControls(draft.schedule); };
      m.addEventListener('click', (e) => {
        const ic = e.target.closest('[data-icon]');
        if (ic) {
          draft.icon = ic.dataset.icon;
          m.querySelectorAll('.icon-opt').forEach((b) => { const on = b === ic; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
          return;
        }
        const st = e.target.closest('[data-sched-type]');
        if (st) { setSchedType(draft.schedule, st.dataset.schedType); redrawSched(); return; }
        const sd = e.target.closest('[data-sched-day]');
        if (sd) { toggleSchedDay(draft.schedule, Number(sd.dataset.schedDay)); redrawSched(); return; }
        const b = e.target.closest('[data-m]');
        if (!b) return;
        if (b.dataset.m === 'cancel') return close(null);
        if (b.dataset.m === 'remove') return close('remove');
        const name = nameIn.value.trim();
        if (!name) { errEl.textContent = 'Give your chore a name.'; errEl.hidden = false; nameIn.focus(); return; }
        close({ name, icon: draft.icon, schedule: cleanSched(draft.schedule) });
      });
      nameIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); m.querySelector('[data-m=save]').click(); } });
    });
  }

  let toastTimer;
  function toast(msg) {
    let t = document.querySelector('.toast');
    if (!t) {
      t = document.createElement('div');
      t.className = 'toast';
      t.setAttribute('role', 'status');
      document.body.appendChild(t);
    }
    t.textContent = msg;
    requestAnimationFrame(() => t.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  function confetti() {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const wrap = document.createElement('div');
    wrap.className = 'confetti';
    wrap.setAttribute('aria-hidden', 'true');
    const colors = ['#2f6b3f', '#e0a526', '#b8532d', '#4f8fc0', '#8fc48a', '#f5efe2'];
    for (let i = 0; i < 70; i++) {
      const p = document.createElement('i');
      p.style.left = Math.random() * 100 + 'vw';
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = Math.random() * 0.35 + 's';
      p.style.animationDuration = 1.3 + Math.random() * 1 + 's';
      p.style.setProperty('--x', (Math.random() * 2 - 1) * 140 + 'px');
      p.style.setProperty('--r', (Math.random() * 900 - 450) + 'deg');
      wrap.appendChild(p);
    }
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 3000);
  }

  // ---------- files: backup, restore, csv ----------
  async function saveFile(name, text, type) {
    const blob = new Blob([text], { type });
    const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    if (coarse && navigator.canShare && typeof File !== 'undefined') {
      const file = new File([blob], name, { type });
      if (navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: name }); return true; } catch (e) {
          if (e && e.name === 'AbortError') return false;
        }
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  }

  async function backup() {
    const payload = { app: 'family-life-chore-log', exported: new Date().toISOString(), data: state };
    const ok = await saveFile(`chore-log-backup-${todayKey()}.json`, JSON.stringify(payload, null, 2), 'application/json');
    if (!ok) return;
    state.lastBackup = new Date().toISOString();
    save();
    render();
    toast('Backup saved 💾');
  }

  function buildCSV() {
    const s = summary();
    const chores = recordChores(s);
    const q = (v) => {
      let t = String(v ?? '');
      if (/^[=+\-@]/.test(t)) t = "'" + t;
      return `"${t.replace(/"/g, '""')}"`;
    };
    const lines = [['Date', 'Day', ...chores.map((c) => c.name), 'Chores done', 'Note'].map(q).join(',')];
    for (let k = s.start; k <= s.recordEnd; k = addDays(k, 1)) {
      const marks = chores.map((c) => (isDone(c.id, k) ? 'Yes' : ''));
      lines.push([k, diffDays(s.start, k) + 1, ...marks, marks.filter(Boolean).length, state.notes[k] || ''].map(q).join(','));
    }
    lines.push(['Total times done', '', ...chores.map((c) => choreStats(c, s.start, s.recordEnd).done), s.total, ''].map(q).join(','));
    return '﻿' + lines.join('\r\n');
  }

  const restoreInput = document.getElementById('restore-file');
  restoreInput.addEventListener('change', async () => {
    const file = restoreInput.files && restoreInput.files[0];
    restoreInput.value = '';
    if (!file) return;
    let incoming;
    try {
      const parsed = JSON.parse(await file.text());
      incoming = normalize(parsed && parsed.data ? parsed.data : parsed);
    } catch (e) {
      toast('That file isn’t a chore log backup.');
      return;
    }
    if (!incoming.startDate || !incoming.chores.length) { toast('That file isn’t a chore log backup.'); return; }
    if (state.startDate) {
      const days = Object.keys(incoming.log).length;
      const ok = await confirmBox({
        title: 'Replace your log with this backup?',
        body: `The backup has ${plural(incoming.chores.length, 'chore')} and ${plural(days, 'logged day')}, starting ${fmtFull(incoming.startDate)}. Everything on this device now will be replaced.`,
        ok: 'Restore backup',
      });
      if (!ok) return;
    }
    state = incoming;
    save();
    ui.date = todayKey();
    ui.draft = null;
    ui.setupStep = 0;
    location.hash = '#today';
    route();
    toast('Backup restored');
  });

  // ---------- actions ----------
  function clampDate(k) {
    const t = todayKey();
    if (!isDateKey(k)) return t;
    if (k > t) return t;
    if (k < state.startDate) return state.startDate;
    return k;
  }

  async function removeChore(c) {
    const logged = hasAnyLog(c.id);
    if (logged) {
      const ok = await confirmBox({
        title: `Stop tracking “${c.name}”?`,
        body: 'It will leave your daily list, but the days you already did it stay in your record. You can bring it back later.',
        ok: 'Stop tracking',
      });
      if (!ok) return;
      c.archived = todayKey();
    } else {
      const ok = await confirmBox({ title: `Remove “${c.name}”?`, body: 'You haven’t logged this chore yet, so nothing will be lost.', ok: 'Remove', danger: true });
      if (!ok) return;
      state.chores = state.chores.filter((x) => x !== c);
    }
    save();
    render();
  }

  app.addEventListener('click', async (e) => {
    // schedule controls in setup step 2
    const row = e.target.closest('[data-chore-id]');
    if (row && ui.draft) {
      const c = ui.draft.chores.find((x) => x.id === row.dataset.choreId);
      const st = e.target.closest('[data-sched-type]');
      const sd = e.target.closest('[data-sched-day]');
      if (c && st) { setSchedType(c.schedule, st.dataset.schedType); render(); return; }
      if (c && sd) { toggleSchedDay(c.schedule, Number(sd.dataset.schedDay)); render(); return; }
    }

    const el = e.target.closest('[data-action]');
    if (!el || el.disabled) return;
    const action = el.dataset.action;
    const d = ui.draft;

    switch (action) {
      // --- setup ---
      case 'setup-next': {
        if (ui.setupStep === 0 && !d.name.trim()) { ui.setupError = 'Type your first name so it can go on your record.'; render(); app.querySelector('[data-draft=name]').focus(); return; }
        if (ui.setupStep === 1 && d.chores.length < MIN_CHORES) return;
        ui.setupError = '';
        ui.setupStep++;
        render();
        window.scrollTo(0, 0);
        break;
      }
      case 'setup-back':
        ui.setupStep = Math.max(0, ui.setupStep - 1);
        render();
        window.scrollTo(0, 0);
        break;
      case 'pick': {
        const name = el.dataset.name;
        const i = d.chores.findIndex((c) => c.name === name);
        if (i >= 0) d.chores.splice(i, 1);
        else d.chores.push({ id: uid(), name, icon: el.dataset.icon, schedule: { type: 'daily', days: [] } });
        render();
        break;
      }
      case 'setup-add-custom': {
        const res = await choreEditor({ title: 'Add your own chore', withSchedule: false });
        if (res && res !== 'remove') {
          if (!d.chores.some((c) => c.name.toLowerCase() === res.name.toLowerCase())) {
            d.chores.push({ id: uid(), name: res.name, icon: res.icon, schedule: { type: 'daily', days: [] } });
          }
          render();
        }
        break;
      }
      case 'setup-finish': {
        const start = clampStart(d.start);
        state = blankState();
        state.scout = { name: d.name.trim(), troop: d.troop.trim() };
        state.startDate = start;
        state.chores = d.chores.map((c) => ({ id: c.id, name: c.name, icon: c.icon, schedule: cleanSched(c.schedule), since: null, archived: null }));
        save();
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
        ui.draft = null;
        ui.setupStep = 0;
        ui.date = todayKey();
        if (location.hash !== '#today') location.hash = '#today';
        route();
        confetti();
        toast('Your 90 days have started!');
        break;
      }

      // --- today ---
      case 'toggle': {
        const k = ui.date;
        const dueList = state.chores.filter((c) => isDue(c, k));
        const before = dueList.length && dueList.every((c) => isDone(c.id, k));
        const added = toggleDone(el.dataset.id, k);
        const after = dueList.length && dueList.every((c) => isDone(c.id, k));
        ui.pop = el.dataset.id;
        render();
        if (added) {
          if (navigator.vibrate) navigator.vibrate(15);
          if (!before && after) { confetti(); toast('All done! 🎉'); } else toast(CHEERS[Math.floor(Math.random() * CHEERS.length)]);
        }
        break;
      }
      case 'prev-day': ui.date = clampDate(addDays(ui.date, -1)); render(); break;
      case 'next-day': ui.date = clampDate(addDays(ui.date, 1)); render(); break;
      case 'go-today': ui.date = todayKey(); render(); break;
      case 'pick-day':
        try { if (el.showPicker) el.showPicker(); } catch (err) { /* ignore */ }
        break;
      case 'goto-day':
        ui.date = clampDate(el.dataset.date);
        location.hash = '#today';
        break;
      case 'backup': await backup(); break;
      case 'snooze-backup':
        state.backupSnooze = addDays(todayKey(), 3);
        save();
        render();
        break;

      // --- record ---
      case 'print': {
        const dl = document.getElementById('daylog');
        const wasOpen = dl && dl.open;
        if (dl) dl.open = true;
        window.print();
        if (dl && !wasOpen) setTimeout(() => { dl.open = false; }, 500);
        break;
      }
      case 'csv':
        await saveFile(`chore-log-${todayKey()}.csv`, buildCSV(), 'text/csv');
        break;

      // --- settings ---
      case 'add-chore': {
        const res = await choreEditor({ title: 'Add a chore' });
        if (!res || res === 'remove') break;
        const t = todayKey();
        state.chores.push({ id: uid(), name: res.name, icon: res.icon, schedule: res.schedule, since: t > state.startDate ? t : null, archived: null });
        save();
        render();
        toast('Chore added');
        break;
      }
      case 'edit-chore': {
        const c = choreById(el.dataset.id);
        if (!c) break;
        const res = await choreEditor({ chore: c, title: 'Edit chore', canRemove: true });
        if (!res) break;
        if (res === 'remove') { await removeChore(c); break; }
        Object.assign(c, res);
        save();
        render();
        toast('Chore updated');
        break;
      }
      case 'unarchive': {
        const c = choreById(el.dataset.id);
        if (c) { c.archived = null; save(); render(); toast('Chore is back on your list'); }
        break;
      }
      case 'restore': restoreInput.click(); break;
      case 'reset': {
        const ok = await confirmBox({
          title: 'Erase everything?',
          body: 'This deletes your chores and your whole log from this device. It can’t be undone unless you have a backup file.',
          ok: 'Erase everything',
          danger: true,
        });
        if (!ok) break;
        try { localStorage.removeItem(STORAGE_KEY); } catch (err) { /* ignore */ }
        state = blankState();
        ui.draft = null;
        ui.setupStep = 0;
        history.replaceState(null, '', location.pathname);
        render();
        window.scrollTo(0, 0);
        break;
      }
      default: break;
    }
  });

  function clampStart(k) {
    const t = todayKey();
    if (!isDateKey(k) || k > t) return t;
    return k;
  }

  app.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.draft && ui.draft) {
      ui.draft[t.dataset.draft] = t.value;
      if (t.dataset.draft === 'start') {
        const prev = document.getElementById('finish-preview');
        const v = clampStart(t.value);
        if (prev) prev.textContent = fmt(addDays(v, GOAL_DAYS - 1), { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
      }
      return;
    }
    const field = t.dataset.field;
    if (!field) return;
    if (field === 'note') {
      const v = t.value;
      if (v.trim()) state.notes[ui.date] = v; else delete state.notes[ui.date];
      save();
    } else if (field === 'reflection') {
      state.reflection = t.value;
      const p = document.getElementById('reflection-print');
      if (p) p.textContent = t.value;
      save();
    } else if (field === 'name' || field === 'troop') {
      state.scout[field] = t.value;
      save();
      const title = document.getElementById('brand-title');
      const sub = document.getElementById('brand-sub');
      const n = state.scout.name.trim();
      if (title) title.textContent = n ? `${possessive(n)} Chore Log` : 'Chore Log';
      if (sub) sub.innerHTML = brandSub();
    }
  });

  app.addEventListener('change', async (e) => {
    const t = e.target;
    if (t.dataset.action === 'pick-day') {
      if (t.value) { ui.date = clampDate(t.value); render(); }
      return;
    }
    if (t.dataset.field === 'start') {
      const v = t.value;
      if (!isDateKey(v) || v > todayKey()) { t.value = state.startDate; toast('Pick today or an earlier day.'); return; }
      if (v === state.startDate) return;
      const hidden = Object.keys(state.log).some((k) => k < v);
      if (hidden) {
        const ok = await confirmBox({
          title: 'Change your start date?',
          body: 'Some days you logged are before this date. They will be left out of your 90-day record.',
          ok: 'Change it',
        });
        if (!ok) { t.value = state.startDate; return; }
      }
      state.startDate = v;
      if (ui.date < v) ui.date = v;
      save();
      render();
      toast('Start date updated');
    }
  });

  // ---------- routing + lifecycle ----------
  function route() {
    const h = location.hash.replace('#', '');
    ui.view = TABS.some((t) => t[0] === h) ? h : 'today';
    render();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    const t = todayKey();
    if (t !== ui.lastToday) {
      if (ui.date === ui.lastToday) ui.date = t;
      ui.lastToday = t;
      render();
    }
  });

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY && !document.querySelector('.modal-backdrop')) {
      state = load();
      render();
    }
  });

  window.addEventListener('beforeprint', () => {
    const dl = document.getElementById('daylog');
    if (dl) dl.open = true;
  });

  route();
})();
