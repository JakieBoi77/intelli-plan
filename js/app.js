const $ = selector => document.querySelector(selector);

const SCROLL_TARGET_MARGIN = 120;
const TOAST_DURATION_MS = 7000;
const DEFAULT_FIXED_TASK_LENGTH = 30;
const BREAK_LENGTH_LIMIT = 30;
const MIN_SWIPE_DISTANCE = 60;
const NEW_TASK_SEARCH_DAYS = 7;
const FIELDS_THAT_RESHAPE_FORM = ['rtype', 'h', 'm'];
const SCREENS_WITHOUT_NAV = ['lock', 'suggest'];

let lastViewKey = '';

function render() {
    const viewKey = [state.screen, state.calMode, state.calDate, state.month, state.taskDate].join('|');
    const isSameView = viewKey === lastViewKey;
    const oldBody = $('#screen .screen-body');
    const keptScroll = isSameView && oldBody ? oldBody.scrollTop : 0;
    const focus = selectorOfFocusedElement();
    const sheetWasOpen = !!$('#overlay').innerHTML;

    $('#screen').innerHTML = SCREENS[state.screen]();
    $('#status').innerHTML = statusBar();
    $('#nav').innerHTML = navTabs();
    $('#overlay').innerHTML = state.sheet ? html`<div class="backdrop" data-act="closeBackdrop">${SHEETS[state.sheet.type]()}</div>` : '';
    $('#moments').innerHTML = momentButtons();

    const screenHasBottomBar = !!$('#screen .filter-bar, #screen .screen-footer');
    $('.phone').classList.toggle('locked', state.screen === 'lock');
    $('#nav').classList.toggle('hidden', SCREENS_WITHOUT_NAV.includes(state.screen));
    $('#toast').classList.toggle('above-bottom-bar', screenHasBottomBar);

    restoreScroll(keptScroll);
    lastViewKey = viewKey;

    if (state.sheet && !sheetWasOpen) $('#overlay button, #overlay input').focus({ preventScroll: true });
    else if (focus && $(focus)) $(focus).focus({ preventScroll: true });
}

function restoreScroll(keptScroll) {
    const body = $('#screen .screen-body');
    const target = state.scrollTo && document.getElementById(state.scrollTo);
    if (body) body.scrollTop = target ? target.offsetTop - body.offsetTop - SCROLL_TARGET_MARGIN : keptScroll;
    state.scrollTo = null;
}

function selectorOfFocusedElement() {
    const el = document.activeElement;
    if (!el) return null;
    if (el.id) return '#' + el.id;
    if (el.dataset.act) {
        const value = el.dataset.v ? `[data-v="${CSS.escape(el.dataset.v)}"]` : '';
        return `[data-act="${el.dataset.act}"]${value}`;
    }
    if (el.dataset.f) return `[data-f="${el.dataset.f}"]`;
    return null;
}

const statusBar = () => html`
    <span>${fmtClock(state.now)}</span>
    <span class="status-icons">${smallIcon('bars')}${smallIcon('wifi')}${smallIcon('batt')}</span>`;

const NAV_TABS = [['home', 'home', 'Home'], ['tasks', 'tasks', 'Tasks'], ['calendar', 'cal', 'Calendar'], ['profile', 'user', 'Profile']];
const TAB_OF_SUBSCREEN = { form: 'tasks', delay: 'calendar' };

function navTabs() {
    const currentTab = TAB_OF_SUBSCREEN[state.screen] || state.screen;
    return html`${NAV_TABS.map(([screen, iconName, label]) => {
        const isOn = screen === currentTab;
        return html`
            <button ${onClick('nav', screen)} class="${isOn && 'selected'}" ${isOn && raw('aria-current="page"')}>
                <span>${icon(iconName)}</span>${label}
            </button>`;
    })}`;
}

const momentButtons = () => html`${MOMENTS.map(moment => {
    const isOn = moment.id === state.moment;
    return html`
        <button class="moment ${isOn && 'selected'}" ${onClick('moment', moment.id)} aria-pressed="${String(isOn)}">
            <span>${moment.when}</span><b>${moment.title}</b><span class="moment-hint">${moment.hint}</span>
        </button>`;
})}`;

let toastTimer;
let toastsShown = 0;

function toast(message, ...buttons) {
    clearTimeout(toastTimer);
    toastsShown++;
    const el = $('#toast');
    el.innerHTML = html`<span>${message}</span>${buttons.map(([label]) => html`<button>${label}</button>`)}`;
    el.querySelectorAll('button').forEach((button, i) => {
        const [, onPress] = buttons[i];
        button.onclick = () => {
            hideToast();
            onPress();
            render();
        };
    });
    el.classList.add('visible');
    toastTimer = setTimeout(hideToast, TOAST_DURATION_MS);
}

const hideToast = () => $('#toast').classList.remove('visible');

const undoButton = tasksBefore => ['Undo', () => { state.tasks = tasksBefore; }];

function changeTasksWithUndo(change, message) {
    const before = structuredClone(state.tasks);
    change();
    toast(message, undoButton(before));
}

function openScreen(screen) {
    if (state.screen !== 'lock') state.back.push(state.screen);
    state.screen = screen;
    state.sheet = null;
}

function switchTab(screen) {
    state.back = [];
    state.screen = screen;
    state.sheet = null;
}

const monthStart = date => date.slice(0, 8) + '01';

function scrollToNowIfToday() {
    if (state.calMode === 'daily' && state.calDate === state.today) state.scrollTo = 'now';
}

function openDay(date) {
    if (state.screen !== 'calendar') openScreen('calendar');
    state.calMode = 'daily';
    state.calDate = date;
    state.sheet = null;
    scrollToNowIfToday();
}

function showTodaySchedule() {
    switchTab('calendar');
    state.calMode = 'daily';
    state.calDate = state.today;
    state.scrollTo = 'now';
}

function openTasks(date) {
    switchTab('tasks');
    state.taskDate = date;
    state.status = 'all';
    state.typeFilter = 'flex';
    state.catFilter = '';
}

const isTooLateToPlanToday = () => state.now >= EVENING_START;
const firstPlanningDay = () => isTooLateToPlanToday() ? addDays(state.today, 1) : state.today;
const earlierDate = (a, b) => a && a < b ? a : b;

function insertInPriorityOrder(task) {
    const i = state.tasks.findIndex(t => t.date === task.date && t.kind === 'flex' && t.priority < task.priority);
    if (task.kind === 'flex' && i >= 0) state.tasks.splice(i, 0, task);
    else state.tasks.push(task);
}

function dropTask(task) {
    state.tasks = state.tasks.filter(t => t !== task);
}

const DEFAULT_REPEAT = { type: 'never', days: [], every: 2, unit: 'weeks' };

function openForm(task) {
    state.draft = task ? draftFromTask(task) : blankDraft();
    openScreen('form');
}

function draftFromTask(task) {
    const isFixed = task.kind === 'fixed';
    return {
        id: task.id,
        title: task.title,
        category: task.category,
        kind: task.kind,
        date: task.date,
        from: isFixed ? toHHMM(task.start) : '',
        to: isFixed ? toHHMM(endOf(task)) : '',
        due: task.due || '',
        dueTime: task.dueTime ?? '',
        h: Math.floor(task.dur / 60),
        m: task.dur % 60,
        priority: task.priority,
        isProtected: task.isProtected,
        travel: task.travel,
        repeat: { ...DEFAULT_REPEAT, days: [], ...structuredClone(task.repeat) },
        more: false,
        errors: {},
    };
}

function blankDraft() {
    const planDay = firstPlanningDay();
    const isViewingLaterDay = state.screen === 'tasks' && state.taskDate > planDay;
    return {
        id: null,
        title: '',
        category: '',
        kind: 'flex',
        date: isViewingLaterDay ? state.taskDate : planDay,
        from: '',
        to: '',
        due: '',
        dueTime: '',
        h: 0,
        m: 0,
        priority: 1,
        isProtected: false,
        travel: state.settings.travel,
        repeat: { ...DEFAULT_REPEAT, days: [] },
        more: false,
        errors: {},
    };
}

function validate(draft) {
    const errors = {};
    const isNew = draft.id == null;
    if (!draft.title.trim()) errors.title = 'Enter a task name.';
    if (!draft.category) errors.category = 'Choose a category.';

    if (draft.kind === 'fixed') {
        if (!draft.date) errors.date = 'Choose a date.';
        else if (isNew && draft.date < state.today) errors.date = 'Choose today or a later date.';

        if (!draft.from || !draft.to) errors.time = 'Choose a start and end time.';
        else if (toMin(draft.to) <= toMin(draft.from)) errors.time = 'The end time must be after the start time.';
    } else if (draft.due && isNew && draft.due < state.today) {
        errors.due = 'Choose today or a later date.';
    }

    if (draft.repeat.type === 'weekly' && !draft.repeat.days.length) errors.days = 'Choose at least one day.';
    if (draft.repeat.type === 'custom' && !(draft.repeat.every >= 1)) errors.every = 'Enter 1 or more.';
    return errors;
}

function repeatFrom(draft) {
    const { type, days, every, unit } = draft.repeat;
    if (type === 'weekly') return { type, days };
    if (type === 'custom') return { type, every, unit };
    return { type };
}

function taskFieldsFrom(draft) {
    const isFixed = draft.kind === 'fixed';
    const estimate = atTime(draft.h, draft.m);
    return {
        title: draft.title.trim(),
        category: draft.category,
        kind: draft.kind,
        priority: draft.priority,
        isProtected: draft.isProtected,
        repeat: repeatFrom(draft),
        travel: isFixed ? draft.travel : 0,
        dur: isFixed ? toMin(draft.to) - toMin(draft.from) : estimate || state.settings.dur,
        due: isFixed ? null : draft.due || null,
        dueTime: isFixed || !draft.due || draft.dueTime === '' ? null : +draft.dueTime,
    };
}

function schedulingIsUnchanged(old, fields) {
    const sameRepeat = (old.repeat.type === 'never' && fields.repeat.type === 'never') ||
        JSON.stringify(old.repeat) === JSON.stringify(fields.repeat);
    const sameConstraints = ['category', 'dur', 'due', 'dueTime'].every(key => old[key] === fields[key]);
    return old.kind === 'flex' && fields.kind === 'flex' && sameConstraints && sameRepeat;
}

function updateInPlace(old, fields) {
    if (fields.repeat.type === 'never') {
        Object.assign(old, fields);
        return;
    }
    const isThisOrUpcomingRepeat = t => t === old || (t.series === old.series && t.date >= old.date && !t.done);
    state.tasks
        .filter(isThisOrUpcomingRepeat)
        .forEach(t => Object.assign(t, { ...fields, due: t.due, dueTime: t.dueTime }));
}

function removeWithUpcomingRepeats(old) {
    const isUpcomingRepeat = t => old.series && t.series === old.series && t.date > old.date && !t.done;
    state.tasks = state.tasks.filter(t => t !== old && !isUpcomingRepeat(t));
}

function firstDateFor(draft, fields) {
    if (fields.kind === 'fixed') return draft.date;
    if (fields.repeat.type !== 'never') return draft.due || firstPlanningDay();
    return earlierDate(draft.due, firstPlanningDay());
}

function createAndPlanTasks(draft, fields, old) {
    const isFixed = fields.kind === 'fixed';
    const repeats = fields.repeat.type !== 'never';
    const first = firstDateFor(draft, fields);
    const made = [];
    let allPlaced = true;

    repeatDates(first, fields.repeat).forEach((date, i) => {
        const task = makeTask({ ...fields, date, done: !!old && old.done && i === 0 });
        if (repeats) task.series = made.length ? made[0].id : task.id;

        if (isFixed) {
            task.start = toMin(draft.from);
        } else if (repeats) {
            task.due = date;
            allPlaced = autoPlace(task, date, date) && allPlaced;
        } else {
            allPlaced = autoPlace(task, first, draft.due || addDays(first, NEW_TASK_SEARCH_DAYS));
        }
        made.push(task);
        insertInPriorityOrder(task);
    });
    return { made, allPlaced };
}

function saveTask() {
    const draft = state.draft;
    draft.errors = validate(draft);
    if (Object.keys(draft.errors).length) {
        render();
        const firstError = $('.field-error');
        if (firstError) firstError.scrollIntoView({ block: 'center' });
        return;
    }

    const old = draft.id != null ? byId(draft.id) : null;
    const fields = taskFieldsFrom(draft);
    const before = structuredClone(state.tasks);

    let made = [old];
    let allPlaced = true;
    if (old && schedulingIsUnchanged(old, fields)) {
        updateInPlace(old, fields);
    } else {
        if (old) removeWithUpcomingRepeats(old);
        ({ made, allPlaced } = createAndPlanTasks(draft, fields, old));
    }

    const message = fields.kind === 'fixed' ? afterSavingFixed(made, old) : afterSavingFlexible(made[0], old, allPlaced);
    state.draft = null;
    toast(message, undoButton(before));
}

function afterSavingFixed(made, old) {
    const moved = made.flatMap(makeRoomFor);
    const clash = made.find(overlapsImmovableTask);
    let message = old ? 'Changes saved' : 'Task saved';
    if (clash) message += `. It overlaps another commitment on ${fmtDate(clash.date)}`;
    else if (moved.length) message += `. ${plural(moved.length, 'flexible task')} made room for it`;

    const firstDate = made[0].date;
    switchTab('calendar');
    state.calMode = 'weekly';
    state.calDate = firstDate;
    state.scrollTo = 'day-' + firstDate;
    return message;
}

function afterSavingFlexible(task, old, allPlaced) {
    let message = old ? 'Changes saved' : 'Task saved';
    if (!state.settings.auto) message += '. Choose a time for it in your calendar';
    else if (!allPlaced) message += '. No free time fits it yet';
    else if (task.start != null) message += `. Planned for ${fmtDate(task.date)}, ${fmtTime(task.start)}`;
    openTasks(task.date);
    return message;
}

const overlapsImmovableTask = task => timedOn(task.date).some(other =>
    other.id !== task.id && isImmovable(other) && other.start < endOf(task) && endOf(other) > task.start);

function swapWithNeighbour(id, direction) {
    const shownFlexTasks = filteredTasks().filter(t => t.kind === 'flex' && matchesStatus(t));
    const task = byId(+id);
    const neighbour = shownFlexTasks[shownFlexTasks.indexOf(task) + direction];
    if (!neighbour) return;
    const i = state.tasks.indexOf(task);
    const j = state.tasks.indexOf(neighbour);
    state.tasks[i] = neighbour;
    state.tasks[j] = task;
}

function carryToTomorrow() {
    const tasks = unfinishedTasks();
    const tomorrow = addDays(state.today, 1);
    const dayName = DAY_LONG[weekday(tomorrow)];
    const before = structuredClone(state.tasks);

    tasks.forEach(task => {
        task.date = tomorrow;
        task.start = null;
        task.start = findSlot(task, tomorrow, { ignoring: [task.id] });
    });

    const withoutTime = tasks.filter(t => t.start == null).length;
    const withoutTimeNote = withoutTime ? ` (${withoutTime} without a set time)` : '';
    toast(`${plural(tasks.length, 'task')} moved to ${dayName}${withoutTimeNote}`,
        [`View ${dayName}`, () => openDay(tomorrow)],
        undoButton(before));
    clearNotes('wrap');
}

const MOMENT_TIME = {
    plan: atTime(21, 30),
    gap: atTime(9, 30),
    late: NOON,
    break: atTime(16, 15),
    wrap: atTime(22),
};

function addSundayPlansIfSkipped() {
    if (state.mondayReady) return;
    state.mondayReady = true;
    const hasMondayTask = pattern => state.tasks.some(t => pattern.test(t.title) && t.date === MONDAY);

    if (!hasMondayTask(/chart/i)) {
        const chartReview = makeTask({ title: 'Chart review', date: MONDAY, dur: 30, due: MONDAY, priority: 2 });
        const isFreeAfterLastMorningPatient = freeIn(MONDAY, NOON, atTime(12, 30)).some(gap => gapLength(gap) === 30);
        if (isFreeAfterLastMorningPatient) chartReview.start = NOON;
        else autoPlace(chartReview, MONDAY, MONDAY);
        insertInPriorityOrder(chartReview);
    }
    if (!hasMondayTask(/soccer/i)) {
        insertInPriorityOrder(makeTask({ title: 'Soccer pickup', category: 'home', kind: 'fixed', date: MONDAY, start: atTime(18), dur: 30, travel: 15 }));
    }
}

function restorePlanFromBeforeDelay() {
    if (!state.beforeDelay) return;
    state.tasks = state.beforeDelay;
    state.beforeDelay = null;
}

function markEndedCommitmentsDone(momentId) {
    const isMonday = momentId !== 'plan';
    const stillRunningAtNow = momentId === 'late';
    state.tasks.filter(t => t.date === MONDAY && t.kind === 'fixed').forEach(t => {
        const end = endOf(t);
        t.done = isMonday && (end < state.now || (end === state.now && !stillRunningAtNow));
    });
}

function showOnLockScreen(momentId) {
    const note = momentNote();
    state.lock = { note };
    state.screen = 'lock';
    clearNotes(momentId);
    if (note) state.notes.unshift({ id: momentId, when: fmtTime(state.now), ...note });
}

function setMoment(id) {
    hideToast();
    if (id === 'late') restorePlanFromBeforeDelay();
    Object.assign(state, { moment: id, sheet: null, delay: null, back: [], lateDismissed: [] });

    const isMonday = id !== 'plan';
    state.today = isMonday ? MONDAY : SUNDAY;
    state.now = MOMENT_TIME[id];
    if (isMonday) addSundayPlansIfSkipped();
    if (id === 'break') {
        const firstFreeGap = freeIn(MONDAY, MOMENT_TIME.break, DAY_END).find(gap => gapLength(gap) >= SHORTEST_USEFUL_GAP);
        if (firstFreeGap) state.now = firstFreeGap.start;
    }
    markEndedCommitmentsDone(id);

    state.calDate = state.taskDate = state.monthSel = state.today;
    state.month = '2026-11-01';
    state.calMode = 'daily';

    if (isMonday) {
        showOnLockScreen(id);
    } else {
        state.screen = 'home';
        state.notes = [];
    }
}

function clearNotes(id) {
    state.notes = state.notes.filter(n => n.id !== id);
}

function dismissOnLock(message) {
    clearNotes(state.moment);
    state.lock.note = null;
    if (message) toast(message);
}

function startDelay(id) {
    state.delay = { id: +id, min: 30, idx: 0 };
    if (state.screen === 'lock') state.back = ['calendar'];
    openScreen('delay');
}

function importSample(source) {
    if (source === 'notes') {
        const day = firstPlanningDay();
        [['Sign referral letters', 15], ['Reply to emails', 20]].forEach(([title, dur]) => {
            const task = makeTask({ title, dur, priority: 1 });
            autoPlace(task, day, addDays(day, NEW_TASK_SEARCH_DAYS));
            insertInPriorityOrder(task);
        });
        toast('2 tasks added from your phone notes');
    } else {
        insertInPriorityOrder(makeTask({ title: 'Parent-teacher meeting', category: 'home', kind: 'fixed', date: '2026-12-03', start: atTime(18), dur: 30, travel: 15 }));
        toast('Parent-teacher meeting added on Thu, Dec 3');
    }
}

function openFromNote(note) {
    if (note.open === 'wrap') openTasks(state.today);
    else openDay(state.today);
}

const wrapIndex = (index, count) => (index + count) % count;

const toggleIn = (list, item) => list.includes(item) ? list.filter(x => x !== item) : [...list, item];

const ACTIONS = {
    reset: () => {
        resetState();
        hideToast();
    },
    moment: setMoment,
    nav: screen => {
        switchTab(screen);
        if (screen === 'tasks') openTasks(state.today);
        if (screen === 'calendar') scrollToNowIfToday();
    },
    back: () => { state.screen = state.back.pop() || 'home'; },
    sheet: type => { state.sheet = { type }; },
    closeBackdrop: () => { state.sheet = null; },
    closeSheet: () => { state.sheet = null; },
    menuCal: mode => {
        switchTab('calendar');
        state.calMode = mode;
        state.calDate = state.monthSel = state.today;
        state.month = monthStart(state.today);
    },
    openDay,
    openTasks,

    newTask: () => openForm(),
    formCategory: category => {
        state.draft.category = category;
        delete state.draft.errors.category;
    },
    formFixed: () => {
        const draft = state.draft;
        draft.kind = draft.kind === 'fixed' ? 'flex' : 'fixed';
        draft.errors = {};
    },
    formMore: () => { state.draft.more = !state.draft.more; },
    formPriority: priority => { state.draft.priority = +priority; },
    formProtected: () => { state.draft.isProtected = !state.draft.isProtected; },
    formDay: day => {
        const repeat = state.draft.repeat;
        repeat.days = toggleIn(repeat.days, +day);
    },
    saveTask,

    status: status => { state.status = status; },
    typeFilter: type => { state.typeFilter = type; },
    taskDay: days => { state.taskDate = addDays(state.taskDate, +days); },
    toggleDone: id => {
        const task = byId(+id);
        task.done = !task.done;
    },
    rankUp: id => swapWithNeighbour(id, -1),
    rankDown: id => swapWithNeighbour(id, 1),
    editTask: id => openForm(byId(+id)),
    deleteTask: id => {
        const task = byId(+id);
        const askWhichRepeatsToDelete = () => { state.sheet = { type: 'remove', id: task.id }; };
        if (task.series) askWhichRepeatsToDelete();
        else changeTasksWithUndo(() => dropTask(task), `Deleted ${task.title}`);
    },
    removeOne: id => {
        const task = byId(+id);
        state.sheet = null;
        changeTasksWithUndo(() => dropTask(task), `Deleted ${task.title}`);
    },
    removeAll: id => {
        const task = byId(+id);
        state.sheet = null;
        changeTasksWithUndo(() => {
            state.tasks = state.tasks.filter(t => t.series !== task.series || t.date < task.date);
        }, `Deleted repeating ${task.title}`);
    },
    carry: carryToTomorrow,

    calMode: mode => {
        state.calMode = mode;
        if (mode === 'monthly') {
            state.monthSel = state.calDate;
            state.month = monthStart(state.calDate);
        }
        scrollToNowIfToday();
    },
    calDay: days => {
        state.calDate = addDays(state.calDate, +days);
        scrollToNowIfToday();
    },
    calMonth: months => {
        state.month = addMonths(state.month, +months);
        const isCurrentMonth = state.month === monthStart(state.today);
        state.monthSel = isCurrentMonth ? state.today : state.month;
        state.calDate = state.monthSel;
    },
    monthSel: date => { state.monthSel = state.calDate = date; },
    gapSheet: range => {
        const [start, end] = range.split(',').map(Number);
        state.sheet = { type: 'gap', gap: { start, end } };
    },
    useGap: value => {
        const [id, start] = value.split(',').map(Number);
        const task = byId(id);
        state.sheet = null;
        changeTasksWithUndo(() => {
            task.date = state.calDate;
            task.start = start;
        }, `${task.title} added at ${fmtTime(start)}`);
        clearNotes('gap');
    },
    complete: id => {
        const task = byId(+id);
        clearNotes('late');
        changeTasksWithUndo(() => { task.done = true; }, `${task.title} complete`);
    },
    dismissLate: id => { state.lateDismissed.push(+id); },

    delay: startDelay,
    delayMin: minutes => { state.delay.min = +minutes; },
    suggest: () => {
        state.delay.plan = recoveryOptions(byId(state.delay.id), state.delay.min);
        state.delay.idx = 0;
        openScreen('suggest');
    },
    optNav: step => {
        const delay = state.delay;
        delay.idx = wrapIndex(delay.idx + +step, delay.plan.options.length);
    },
    keepOriginal: () => {
        showTodaySchedule();
        toast('Original plan kept');
    },
    acceptPlan: () => {
        const { id, min, idx, plan } = state.delay;
        const choice = plan.options[idx];
        const movedTitles = choice.moves.map(m => byId(m.id).title);
        const before = structuredClone(state.tasks);

        byId(id).dur += min;
        choice.moves.forEach(m => Object.assign(byId(m.id), { date: m.date, start: m.start }));
        if (state.moment === 'late') state.beforeDelay = structuredClone(before);
        clearNotes('late');
        showTodaySchedule();

        const summary = movedTitles.length ? `Moved: ${movedTitles.join(', ')}` : 'Nothing else moved';
        toast(`Schedule updated. ${summary}`, ['Undo', () => {
            state.tasks = before;
            state.beforeDelay = null;
        }]);
    },

    unlock: () => switchTab('home'),
    noteOpen: () => {
        const note = state.lock.note;
        clearNotes(state.moment);
        switchTab('home');
        openFromNote(note);
    },
    noteFromList: index => {
        const [note] = state.notes.splice(+index, 1);
        state.sheet = null;
        openFromNote(note);
    },
    noteDelay: () => {
        const appt = runningAppointment();
        clearNotes(state.moment);
        state.calDate = state.today;
        startDelay(appt.id);
    },
    noteFinished: () => {
        runningAppointment().done = true;
        dismissOnLock('Appointment marked as finished');
    },
    noteBreak: () => {
        const gap = freeIn(state.today, state.now, DAY_END)[0];
        const dur = Math.min(BREAK_LENGTH_LIMIT, gapLength(gap));
        const breakTask = makeTask({ title: 'Personal break', category: 'personal', kind: 'fixed', isProtected: true, date: state.today, start: state.now, dur });
        changeTasksWithUndo(() => insertInPriorityOrder(breakTask), `${fmtDur(dur)} break added to your schedule`);
        dismissOnLock();
    },
    noteDismiss: () => dismissOnLock('Okay, nothing was added'),
    noteDecide: () => {
        clearNotes(state.moment);
        openTasks(state.today);
    },
    noteCarry: () => {
        clearNotes(state.moment);
        openTasks(state.today);
        carryToTomorrow();
    },

    setting: key => { state.settings[key] = !state.settings[key]; },
    saveName: () => {
        const name = $('#name-in').value.trim();
        if (name) state.settings.name = name;
        state.sheet = null;
    },
    connect: source => {
        state.settings.sources[source] = true;
        importSample(source);
    },
};

document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const clickedInsideSheet = el.dataset.act === 'closeBackdrop' && e.target !== el;
    if (clickedInsideSheet) return;

    const screenBefore = state.screen;
    const toastsBefore = toastsShown;
    ACTIONS[el.dataset.act](el.dataset.v);
    render();

    const leftScreen = state.screen !== screenBefore;
    const showedNewToast = toastsShown !== toastsBefore;
    if (leftScreen && !showedNewToast) hideToast();
});

document.addEventListener('input', e => {
    const field = e.target.dataset.f;
    const draft = state.draft;
    if (!field || !draft) return;
    const value = e.target.value;

    clearFieldError(e.target, field, draft);
    updateDraft(draft, field, value);

    if (field === 'due') $('#dt-wrap').classList.toggle('hidden', !value);
    if (field === 'from' && value && !draft.to) fillInEndTime(draft, value);
    if (FIELDS_THAT_RESHAPE_FORM.includes(field)) render();
});

function fillInEndTime(draft, start) {
    draft.to = toHHMM(Math.min(toMin(start) + DEFAULT_FIXED_TASK_LENGTH, LAST_MINUTE_OF_DAY));
    $('#f-e').value = draft.to;
}

function clearFieldError(input, field, draft) {
    const group = input.closest('.field');
    if (group) {
        group.querySelectorAll('.field-error').forEach(el => el.remove());
        group.querySelectorAll('.invalid').forEach(el => el.classList.remove('invalid'));
    }
    const errorKey = field === 'from' || field === 'to' ? 'time' : field;
    delete draft.errors[errorKey];
}

const taskDateOf = draft => (draft.kind === 'fixed' ? draft.date : draft.due) || firstPlanningDay();

function updateDraft(draft, field, value) {
    switch (field) {
        case 'h':
        case 'm':
        case 'travel':
            draft[field] = +value;
            break;
        case 'every':
            draft.repeat.every = +value;
            break;
        case 'unit':
            draft.repeat.unit = value;
            break;
        case 'rtype':
            draft.repeat.type = value;
            if (value === 'weekly' && !draft.repeat.days.length) draft.repeat.days = [weekday(taskDateOf(draft))];
            break;
        default:
            draft[field] = value;
    }
}

document.addEventListener('change', e => {
    const { setting, set: stateKey } = e.target.dataset;
    const value = e.target.value;
    if (stateKey) state[stateKey] = value;
    else if (setting === 'hours') [state.settings.workStart, state.settings.workEnd] = value.split('-').map(Number);
    else if (setting === 'order') state.settings.order = value;
    else if (setting) state.settings[setting] = +value;
    else return;
    render();
});

document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && state.sheet) {
        state.sheet = null;
        render();
    }
});

let swipeStartY = null;

document.addEventListener('pointerdown', e => {
    const isOnLockScreen = state.screen === 'lock' && e.target.closest('.lock-screen');
    swipeStartY = isOnLockScreen ? e.clientY : null;
});

document.addEventListener('pointerup', e => {
    const swipedUp = swipeStartY != null && swipeStartY - e.clientY > MIN_SWIPE_DISTANCE;
    if (swipedUp) {
        ACTIONS.unlock();
        render();
    }
    swipeStartY = null;
});

resetState();
render();
