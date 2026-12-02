// Rendering, navigation and all interactions.

const $ = s => document.querySelector(s);
let lastKey = '', toastTimer, toastCount = 0;

/* ---------- Rendering ---------- */
function render() {
    const key = [S.screen, S.calMode, S.calDate, S.month, S.taskDate].join('|');
    const old = $('#screen .body'), keep = key === lastKey && old ? old.scrollTop : 0;
    const a = document.activeElement;
    const focus = a && a.id ? '#' + a.id : a && a.dataset.act ? `[data-act="${a.dataset.act}"]${a.dataset.v ? `[data-v="${CSS.escape(a.dataset.v)}"]` : ''}` : a && a.dataset.f ? `[data-f="${a.dataset.f}"]` : null;

    $('#screen').innerHTML = SCREENS[S.screen]();
    $('#status').innerHTML = `<span>${fmtTime(S.now).replace(/ .m/, '')}</span><span class="right">${icon('bars', 'sm')}${icon('wifi', 'sm')}${icon('batt', 'sm')}</span>`;
    $('.phone').classList.toggle('locked', S.screen === 'lock');
    $('#nav').classList.toggle('hidden', S.screen === 'lock' || S.screen === 'suggest');
    const tab = { form: 'tasks', delay: 'calendar' }[S.screen] || S.screen;
    $('#nav').innerHTML = [['home', 'home', 'Home'], ['tasks', 'tasks', 'Tasks'], ['calendar', 'cal', 'Calendar'], ['profile', 'user', 'Profile']]
        .map(([s, ic, l]) => `<button ${act('nav', s)} class="${tab === s ? 'on' : ''}" ${tab === s ? 'aria-current="page"' : ''}><span>${icon(ic)}</span>${l}</button>`).join('');
    $('#toast').classList.toggle('raised', !!$('#screen .filters, #screen .foot'));
    const hadSheet = !!$('#overlay').innerHTML;
    $('#overlay').innerHTML = S.sheet ? `<div class="scrim" data-act="scrim">${SHEETS[S.sheet.type]()}</div>` : '';
    $('#moments').innerHTML = MOMENTS.map(m => `<button class="moment ${m.id === S.moment ? 'on' : ''}" ${act('moment', m.id)} aria-pressed="${m.id === S.moment}"><span>${m.when}</span><b>${m.title}</b><span class="m-hint">${m.hint}</span></button>`).join('');

    const body = $('#screen .body'), target = S.scrollTo && document.getElementById(S.scrollTo);
    if (body) body.scrollTop = target ? target.offsetTop - body.offsetTop - 120 : keep;
    S.scrollTo = null;
    lastKey = key;
    if (S.sheet && !hadSheet) $('#overlay button, #overlay input').focus({ preventScroll: true });
    else if (focus && $(focus)) $(focus).focus({ preventScroll: true });
}

function toast(msg, label, fn) {
    clearTimeout(toastTimer);
    toastCount++;
    const el = $('#toast');
    el.innerHTML = `<span>${esc(msg)}</span>${label ? `<button>${label}</button>` : ''}`;
    if (label) el.querySelector('button').onclick = () => { el.classList.remove('on'); fn(); render(); };
    el.classList.add('on');
    toastTimer = setTimeout(() => el.classList.remove('on'), 7000);
}
const hideToast = () => $('#toast').classList.remove('on');
function undoable(change, msg) {
    const before = structuredClone(S.tasks);
    change();
    toast(msg, 'Undo', () => { S.tasks = before; });
}

/* ---------- Navigation ---------- */
function go(screen) {
    if (S.screen !== 'lock') S.back.push(S.screen);
    S.screen = screen;
    S.sheet = null;
}
function goTab(screen) { S.back = []; S.screen = screen; S.sheet = null; }
function openDay(d) {
    if (S.screen !== 'calendar') go('calendar');
    S.calMode = 'daily';
    S.calDate = d;
    S.sheet = null;
    if (d === S.today) S.scrollTo = 'now';
}
function openTasks(d) { goTab('tasks'); S.taskDate = d; S.status = 'all'; S.typeFilter = 'flex'; S.catFilter = ''; }

/* ---------- Tasks ---------- */
// After 8 pm, new flexible tasks are planned from the next day.
const firstPlanDay = () => S.now >= 1200 ? addDays(S.today, 1) : S.today;

// Keeps each day's list ordered by priority when a task is added.
function insertTask(t) {
    const i = S.tasks.findIndex(x => x.date === t.date && x.kind === 'flex' && x.pri < t.pri);
    if (t.kind === 'flex' && i >= 0) S.tasks.splice(i, 0, t); else S.tasks.push(t);
}
function dropTask(t) { S.tasks = S.tasks.filter(x => x !== t); }

function openForm(t) {
    const today = firstPlanDay();
    S.draft = t ? {
        id: t.id, title: t.title, cat: t.cat, kind: t.kind, date: t.date,
        from: t.kind === 'fixed' ? toHHMM(t.start) : '', to: t.kind === 'fixed' ? toHHMM(endOf(t)) : '',
        due: t.due || '', dueTime: t.dueTime ?? '', h: Math.floor(t.dur / 60), m: t.dur % 60,
        pri: t.pri, prot: t.prot, travel: t.travel,
        repeat: { days: [], every: 2, unit: 'weeks', ...structuredClone(t.repeat) }, more: false, errors: {},
    } : {
        id: null, title: '', cat: '', kind: 'flex', date: S.taskDate > today && S.screen === 'tasks' ? S.taskDate : today,
        from: '', to: '', due: '', dueTime: '', h: 0, m: 0, pri: 1, prot: false, travel: S.settings.travel,
        repeat: { type: 'never', days: [], every: 2, unit: 'weeks' }, more: false, errors: {},
    };
    go('form');
}

function validate(f) {
    const e = {}, editing = f.id != null;
    if (!f.title.trim()) e.title = 'Enter a task name.';
    if (!f.cat) e.cat = 'Choose a category.';
    if (f.kind === 'fixed') {
        if (!f.date) e.date = 'Choose a date.';
        else if (!editing && f.date < S.today) e.date = 'Choose today or a later date.';
        if (!f.from || !f.to) e.time = 'Choose a start and end time.';
        else if (toMin(f.to) <= toMin(f.from)) e.time = 'The end time must be after the start time.';
    } else if (f.due && !editing && f.due < S.today) e.due = 'Choose today or a later date.';
    if (f.repeat.type === 'weekly' && !f.repeat.days.length) e.days = 'Choose at least one day.';
    if (f.repeat.type === 'custom' && !(f.repeat.every >= 1)) e.every = 'Enter 1 or more.';
    return e;
}

function saveTask() {
    const f = S.draft;
    f.errors = validate(f);
    if (Object.keys(f.errors).length) {
        render();
        const bad = $('.err');
        if (bad) bad.scrollIntoView({ block: 'center' });
        return;
    }
    const fixed = f.kind === 'fixed', old = f.id != null && byId(f.id);
    const r = f.repeat.type === 'weekly' ? { type: 'weekly', days: f.repeat.days }
        : f.repeat.type === 'custom' ? { type: 'custom', every: f.repeat.every, unit: f.repeat.unit } : { type: f.repeat.type };
    const base = {
        title: f.title.trim(), cat: f.cat, kind: f.kind, pri: f.pri, prot: f.prot, repeat: r,
        travel: fixed ? f.travel : 0, dur: fixed ? toMin(f.to) - toMin(f.from) : f.h * 60 + f.m || S.settings.dur,
        due: fixed ? null : f.due || null, dueTime: fixed || !f.due || f.dueTime === '' ? null : +f.dueTime,
    };
    const before = structuredClone(S.tasks);
    // An edit that does not affect timing keeps the planned time.
    const sameTiming = old && !fixed && old.kind === 'flex' && ['cat', 'dur', 'due', 'dueTime'].every(k => old[k] === base[k]);
    const simple = old && old.repeat.type === 'never' && r.type === 'never';
    const made = [];
    let placed = true;

    if (simple && sameTiming) { Object.assign(old, base); made.push(old); }
    else if (old && JSON.stringify(old.repeat) === JSON.stringify(r) && r.type !== 'never' && sameTiming) {
        S.tasks.filter(t => t === old || (t.series === old.series && t.date >= old.date && !t.done)).forEach(t => Object.assign(t, { ...base, due: t.due, dueTime: t.dueTime }));
        made.push(old);
    } else {
        if (old) S.tasks = S.tasks.filter(t => t !== old && !(old.series && t.series === old.series && t.date > old.date && !t.done));
        const plan = firstPlanDay();
        const first = fixed ? f.date : r.type === 'never' ? (f.due && f.due < plan ? f.due : plan) : f.due || plan;
        const dates = repeatDates(first, r);
        dates.forEach((d, i) => {
            const t = makeTask({ ...base, date: d, done: !!old && old.done && i === 0 });
            if (r.type !== 'never') t.series = made.length ? made[0].id : t.id;
            if (fixed) t.start = toMin(f.from);
            else if (r.type === 'never') placed = autoPlace(t, first, f.due && f.due >= first ? f.due : f.due || addDays(first, 7));
            else { t.due = d; placed = autoPlace(t, d, d) && placed; }
            made.push(t);
            insertTask(t);
        });
    }

    const t = made[0];
    let msg = old ? 'Changes saved' : 'Task saved';
    if (fixed) {
        const moved = made.flatMap(makeRoom);
        const clash = made.find(m => timedOn(m.date).some(x => x.id !== m.id && locked(x) && x.start < endOf(m) && endOf(x) > m.start));
        if (clash) msg += `. It overlaps another commitment on ${fmtDate(clash.date)}`;
        else if (moved.length) msg += `. ${plural(moved.length, 'flexible task')} made room for it`;
        goTab('calendar');
        S.calMode = 'weekly';
        S.calDate = t.date;
        S.scrollTo = 'day-' + t.date;
    } else {
        if (!S.settings.auto) msg += '. Choose a time for it in your calendar';
        else if (!placed) msg += '. No free time fits it yet';
        else if (t.start != null) msg += `. Planned for ${fmtDate(t.date)}, ${fmtTime(t.start)}`;
        openTasks(t.date);
    }
    S.draft = null;
    toast(msg, 'Undo', () => { S.tasks = before; });
}

function rank(id, dir) {
    const list = taskList().filter(t => t.kind === 'flex' && (S.status === 'all' || (S.status === 'done') === t.done));
    const t = byId(+id), other = list[list.indexOf(t) + dir];
    if (!other) return;
    const i = S.tasks.indexOf(t), j = S.tasks.indexOf(other);
    S.tasks[i] = other;
    S.tasks[j] = t;
}

function carryToTomorrow() {
    const list = unfinished(), d = addDays(S.today, 1);
    undoable(() => list.forEach(t => {
        t.date = d;
        t.start = null;
        t.start = findSlot(t, d, { except: [t.id] });
    }), '');
    const noTime = list.filter(t => t.start == null).length;
    const before = $('#toast button') && $('#toast button').onclick;
    toast(`${plural(list.length, 'task')} moved to ${DAY_LONG[weekday(d)]}${noTime ? ` (${noTime} without a set time)` : ''}`, `View ${DAY_LONG[weekday(d)]}`, () => openDay(d));
    const undo = document.createElement('button');
    undo.textContent = 'Undo';
    undo.onclick = before;
    $('#toast').append(undo);
    S.notes = S.notes.filter(n => n.id !== 'wrap');
}

/* ---------- Demo moments ---------- */
function prepareMonday() {
    if (S.mondayReady) return;
    S.mondayReady = true;
    const has = re => S.tasks.some(t => re.test(t.title) && t.date === MONDAY);
    if (!has(/chart/i)) {
        const t = makeTask({ title: 'Chart review', date: MONDAY, dur: 30, due: MONDAY, pri: 2 });
        if (freeIn(MONDAY, 720, 750).some(g => g.end - g.start === 30)) t.start = 720; else autoPlace(t, MONDAY, MONDAY);
        insertTask(t);
    }
    if (!has(/soccer/i)) insertTask(makeTask({ title: 'Soccer pickup', cat: 'home', kind: 'fixed', date: MONDAY, start: 1080, dur: 30, travel: 15 }));
}

function setMoment(id) {
    hideToast();
    if (id === 'late' && S.beforeDelay) { S.tasks = S.beforeDelay; S.beforeDelay = null; }
    S.moment = id;
    S.sheet = null;
    S.delay = null;
    S.back = [];
    S.lateDismissed = [];
    const monday = id !== 'plan';
    S.today = monday ? MONDAY : SUNDAY;
    S.now = { plan: 1290, gap: 570, late: 720, break: 975, wrap: 1320 }[id];
    if (monday) prepareMonday();
    if (id === 'break') {
        const g = freeIn(MONDAY, 975, 1320).find(x => x.end - x.start >= 10);
        if (g) S.now = g.start;
    }
    // Fixed commitments that have ended count as done, except the one that is running late.
    S.tasks.filter(t => t.date === MONDAY && t.kind === 'fixed').forEach(t => {
        t.done = monday && (endOf(t) < S.now || (endOf(t) === S.now && id !== 'late'));
    });
    S.calDate = S.taskDate = S.monthSel = S.today;
    S.month = '2026-11-01';
    S.calMode = 'daily';
    if (!monday) { S.screen = 'home'; S.notes = []; return; }
    const note = momentNote();
    S.lock = { note };
    S.screen = 'lock';
    S.notes = S.notes.filter(n => n.id !== id);
    if (note) S.notes.unshift({ id, when: fmtTime(S.now), ...note });
}
const clearNote = () => { S.notes = S.notes.filter(n => n.id !== S.moment); };
function dismissOnLock(msg) { clearNote(); S.lock.note = null; if (msg) toast(msg); }

function startDelay(id) {
    S.delay = { id: +id, min: 30, idx: 0 };
    if (S.screen === 'lock') S.back = ['calendar'];
    go('delay');
}

/* ---------- Click actions ---------- */
const ACTIONS = {
    reset: () => { resetState(); hideToast(); },
    moment: setMoment,
    nav: s => { goTab(s); if (s === 'tasks') openTasks(S.today); if (s === 'calendar' && S.calMode === 'daily' && S.calDate === S.today) S.scrollTo = 'now'; },
    back: () => { S.screen = S.back.pop() || 'home'; },
    sheet: type => { S.sheet = { type }; },
    scrim: () => { S.sheet = null; },
    closeSheet: () => { S.sheet = null; },
    menuCal: m => { goTab('calendar'); S.calMode = m; S.calDate = S.monthSel = S.today; S.month = S.today.slice(0, 8) + '01'; },
    openDay, openTasks,

    // Form
    newTask: () => openForm(),
    formCat: c => { S.draft.cat = c; delete S.draft.errors.cat; },
    formFixed: () => { const f = S.draft; f.kind = f.kind === 'fixed' ? 'flex' : 'fixed'; f.errors = {}; },
    formMore: () => { S.draft.more = !S.draft.more; },
    formPri: p => { S.draft.pri = +p; },
    formProt: () => { S.draft.prot = !S.draft.prot; },
    formDay: d => { const r = S.draft.repeat; r.days = r.days.includes(+d) ? r.days.filter(x => x !== +d) : [...r.days, +d]; },
    saveTask,

    // My Tasks
    status: v => { S.status = v; },
    typeFilter: v => { S.typeFilter = v; },
    taskDay: n => { S.taskDate = addDays(S.taskDate, +n); },
    toggleDone: id => { const t = byId(+id); t.done = !t.done; },
    rankUp: id => rank(id, -1),
    rankDown: id => rank(id, 1),
    editTask: id => openForm(byId(+id)),
    deleteTask: id => {
        const t = byId(+id);
        if (t.series) S.sheet = { type: 'remove', id: t.id };
        else undoable(() => dropTask(t), `Deleted ${t.title}`);
    },
    removeOne: id => { const t = byId(+id); S.sheet = null; undoable(() => dropTask(t), `Deleted ${t.title}`); },
    removeAll: id => { const t = byId(+id); S.sheet = null; undoable(() => { S.tasks = S.tasks.filter(x => x.series !== t.series || x.date < t.date); }, `Deleted repeating ${t.title}`); },
    carry: carryToTomorrow,

    // Calendar
    calMode: m => { S.calMode = m; if (m === 'monthly') { S.monthSel = S.calDate; S.month = S.calDate.slice(0, 8) + '01'; } if (m === 'daily' && S.calDate === S.today) S.scrollTo = 'now'; },
    calDay: n => { S.calDate = addDays(S.calDate, +n); if (S.calDate === S.today && S.calMode === 'daily') S.scrollTo = 'now'; },
    calMonth: n => { S.month = addMonths(S.month, +n); S.monthSel = S.month === S.today.slice(0, 8) + '01' ? S.today : S.month; S.calDate = S.monthSel; },
    monthSel: d => { S.monthSel = S.calDate = d; },
    gapSheet: v => { const [start, end] = v.split(',').map(Number); S.sheet = { type: 'gap', gap: { start, end } }; },
    useGap: v => {
        const [id, start] = v.split(',').map(Number), t = byId(id);
        S.sheet = null;
        undoable(() => { t.date = S.calDate; t.start = start; }, `${t.title} added at ${fmtTime(start)}`);
        S.notes = S.notes.filter(n => n.id !== 'gap');
    },
    complete: id => { const t = byId(+id); S.notes = S.notes.filter(n => n.id !== 'late'); undoable(() => { t.done = true; }, `${t.title} complete`); },
    dismissLate: id => { S.lateDismissed.push(+id); },

    // Delay and suggested changes
    delay: startDelay,
    delayMin: m => { S.delay.min = +m; },
    suggest: () => { S.delay.plan = buildOptions(byId(S.delay.id), S.delay.min); S.delay.idx = 0; go('suggest'); },
    optNav: n => { const d = S.delay, len = d.plan.options.length; d.idx = (d.idx + +n + len) % len; },
    keepOriginal: () => { goTab('calendar'); S.calMode = 'daily'; S.calDate = S.today; S.scrollTo = 'now'; toast('Original plan kept'); },
    acceptPlan: () => {
        const { id, min, idx, plan } = S.delay, o = plan.options[idx], moved = o.moves.map(m => byId(m.id).title);
        const before = structuredClone(S.tasks);
        byId(id).dur += min;
        o.moves.forEach(m => Object.assign(byId(m.id), { date: m.date, start: m.start }));
        if (S.moment === 'late') S.beforeDelay = structuredClone(before);
        S.notes = S.notes.filter(n => n.id !== 'late');
        goTab('calendar');
        S.calMode = 'daily';
        S.calDate = S.today;
        S.scrollTo = 'now';
        toast(`Schedule updated. ${moved.length ? `Moved: ${moved.join(', ')}` : 'Nothing else moved'}`, 'Undo', () => { S.tasks = before; S.beforeDelay = null; });
    },

    // Notifications
    unlock: () => goTab('home'),
    noteOpen: () => { const wrap = S.lock.note.open === 'wrap'; clearNote(); goTab('home'); wrap ? openTasks(S.today) : openDay(S.today); },
    noteFromList: i => { const n = S.notes.splice(+i, 1)[0]; S.sheet = null; n.open === 'wrap' ? openTasks(S.today) : openDay(S.today); },
    noteDelay: () => { const a = currentAppt(); clearNote(); S.calDate = S.today; startDelay(a.id); },
    noteFinished: () => { currentAppt().done = true; dismissOnLock('Appointment marked as finished'); },
    noteBreak: () => {
        const g = freeIn(S.today, S.now, 1320)[0], dur = Math.min(30, g.end - g.start);
        undoable(() => insertTask(makeTask({ title: 'Personal break', cat: 'personal', kind: 'fixed', prot: true, date: S.today, start: S.now, dur })), `${fmtDur(dur)} break added to your schedule`);
        dismissOnLock();
    },
    noteDismiss: () => dismissOnLock('Okay, nothing was added'),
    noteDecide: () => { clearNote(); openTasks(S.today); },
    noteCarry: () => { clearNote(); openTasks(S.today); carryToTomorrow(); },

    // Profile
    setting: k => { S.settings[k] = !S.settings[k]; },
    saveName: () => { const v = $('#name-in').value.trim(); if (v) S.settings.name = v; S.sheet = null; },
    connect: k => {
        S.settings.sources[k] = true;
        if (k === 'notes') {
            const day = firstPlanDay();
            [['Sign referral letters', 15], ['Reply to emails', 20]].forEach(([title, dur]) => {
                const t = makeTask({ title, dur, pri: 1 });
                autoPlace(t, day, addDays(day, 7));
                insertTask(t);
            });
            toast('2 tasks added from your phone notes');
        } else {
            insertTask(makeTask({ title: 'Parent-teacher meeting', cat: 'home', kind: 'fixed', date: '2026-12-03', start: 1080, dur: 30, travel: 15 }));
            toast('Parent-teacher meeting added on Thu, Dec 3');
        }
    },
};

/* ---------- Events ---------- */
document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled || (el.dataset.act === 'scrim' && e.target !== el)) return;
    const screen = S.screen, shown = toastCount;
    ACTIONS[el.dataset.act](el.dataset.v);
    render();
    if (S.screen !== screen && toastCount === shown) hideToast(); // messages do not follow the user to another screen
});

document.addEventListener('input', e => {
    const k = e.target.dataset.f, f = S.draft;
    if (!k || !f) return;
    const v = e.target.value, group = e.target.closest('.field');
    if (group) { // a corrected field should not keep showing its error
        group.querySelectorAll('.err').forEach(x => x.remove());
        group.querySelectorAll('.bad').forEach(x => x.classList.remove('bad'));
    }
    delete f.errors[['from', 'to'].includes(k) ? 'time' : k];
    if (['h', 'm', 'travel'].includes(k)) f[k] = +v;
    else if (k === 'every') f.repeat.every = +v;
    else if (k === 'unit') f.repeat.unit = v;
    else if (k === 'rtype') {
        f.repeat.type = v;
        if (v === 'weekly' && !f.repeat.days.length) f.repeat.days = [weekday((f.kind === 'fixed' ? f.date : f.due) || firstPlanDay())];
    } else f[k] = v;
    if (k === 'due') $('#dt-wrap').classList.toggle('hidden', !v);
    if (k === 'from' && v && !f.to) { f.to = toHHMM(Math.min(toMin(v) + 30, 1439)); $('#f-e').value = f.to; }
    if (['rtype', 'h', 'm'].includes(k)) render();
});

document.addEventListener('change', e => {
    const { setting, set } = e.target.dataset, v = e.target.value;
    if (set) S[set] = v;
    else if (setting === 'hours') [S.settings.workStart, S.settings.workEnd] = v.split('-').map(Number);
    else if (setting) S.settings[setting] = setting === 'order' ? v : +v;
    else return;
    render();
});

document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && S.sheet) { S.sheet = null; render(); }
});

// Swipe up on the lock screen
let swipeY = null;
document.addEventListener('pointerdown', e => { swipeY = S.screen === 'lock' && e.target.closest('.lock') ? e.clientY : null; });
document.addEventListener('pointerup', e => {
    if (swipeY != null && swipeY - e.clientY > 60) { ACTIONS.unlock(); render(); }
    swipeY = null;
});

resetState();
render();
