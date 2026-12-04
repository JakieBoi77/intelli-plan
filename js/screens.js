const ICONS = {
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    tasks: '<path d="M3 6l2 2 3-4M3 13l2 2 3-4M3 20l2 2 3-4M12 6h9M12 13h9M12 20h9"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 2v5M16 2v5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    bell: '<path d="M6 10a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 21h4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    right: '<path d="M9 5l7 7-7 7"/>',
    up: '<path d="M6 15l6-6 6 6"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 13l5 5 9-11"/>',
    edit: '<path d="M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    flex: '<path d="M20 8a8 8 0 0 0-15-1M4 3v5h5M4 16a8 8 0 0 0 15 1M20 21v-5h-5"/>',
    shield: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 12l2 2 4-4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    car: '<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v2M17 16v2"/>',
    work: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V5h6v3M3 13h18"/>',
    star: '<path d="M12 3l3 6 6 1-4.500 4.500 1 6.500-5.500-3-5.500 3 1-6.500L3 10l6-1z"/>',
    bulb: '<path d="M9 18h6M10 21h4M8 15a6 6 0 1 1 8 0z"/>',
    import: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
    bars: '<path d="M4 20v-3M9 20v-7M14 20v-11M19 20V5"/>',
    wifi: '<path d="M2 9c6-5 14-5 20 0M6 13c4-3 8-3 12 0M12 18h.01"/>',
    batt: '<rect x="2" y="8" width="17" height="9" rx="2"/><path d="M22 11v3"/>',
};
const CATEGORY_ICON = { work: 'work', home: 'home', personal: 'star' };
const KIND_LABEL = { shield: 'Protected time', lock: 'Fixed commitment', flex: 'Flexible task' };

const WEEKDAYS_FROM_MONDAY = [1, 2, 3, 4, 5, 6, 0];
const REPEAT_CHOICES = [['never', 'Never'], ['daily', 'Every day'], ['weekly', 'Every week'], ['monthly', 'Every month'], ['yearly', 'Every year'], ['custom', 'Custom']];
const DUE_TIME_CHOICES = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map(hour => atTime(hour));
const HOUR_CHOICES = [0, 1, 2, 3, 4];
const MINUTE_CHOICES = [0, 5, 10, 15, 20, 25, 30, 40, 45, 50];
const TASK_TRAVEL_CHOICES = [0, 5, 10, 15, 20, 30, 60, 90];
const PRIORITY_CHOICES = [['1', 'Low'], ['2', 'Medium'], ['3', 'High']];
const WORK_HOUR_CHOICES = [['420-900', '7 am – 3 pm'], ['480-1020', '8 am – 5 pm'], ['540-1020', '9 am – 5 pm'], ['600-1080', '10 am – 6 pm']];
const DEFAULT_TRAVEL_CHOICES = [0, 5, 10, 15, 20, 30, 60];
const ORDER_CHOICES = [['smart', 'Smart mode'], ['both', 'Deadline + priority'], ['deadline', 'Earliest deadline first'], ['priority', 'Highest priority first'], ['short', 'Shortest task first']];
const DURATION_CHOICES = [15, 30, 45, 60];

const icon = (name, { small = false } = {}) => html`<svg class="icon ${small && 'small'}" viewBox="0 0 24 24" aria-hidden="true">${raw(ICONS[name])}</svg>`;
const smallIcon = name => icon(name, { small: true });

const onClick = (action, value) => value == null
    ? html`data-act="${action}"`
    : html`data-act="${action}" data-v="${value}"`;

const iconBtn = (name, label, action, value, { disabled = false } = {}) => html`
    <button class="icon-button" ${onClick(action, value)} aria-label="${label}" title="${label}" ${disabled && 'disabled'}>${icon(name)}</button>`;

const kindOf = task => task.isProtected ? 'shield' : task.kind === 'fixed' ? 'lock' : 'flex';

function kindIcon(task, { small = false } = {}) {
    const kind = kindOf(task);
    return html`<span role="img" aria-label="${KIND_LABEL[kind]}" title="${KIND_LABEL[kind]}">${icon(kind, { small })}</span>`;
}

const categoryPill = task => html`
    <span class="pill category-colored category-${task.category}">${smallIcon(CATEGORY_ICON[task.category])}${CATS[task.category]}</span>`;

const HEADER_SPACER = html`<span class="icon-button"></span>`;

const header = (title, left, right) => html`
    <header class="screen-header">${left || HEADER_SPACER}<h2>${title}</h2>${right || HEADER_SPACER}</header>`;

const backButton = () => iconBtn('left', 'Back', 'back');

const selectOption = (value, label, current) => html`
    <option value="${value}" ${String(value) === String(current) && 'selected'}>${label}</option>`;

const segmented = (action, choices, current) => html`
    <div class="segmented" role="group">
        ${choices.map(([value, label]) => html`
            <button ${onClick(action, value)} class="${value === current && 'selected'}" aria-pressed="${String(value === current)}">${label}</button>`)}
    </div>`;

const toggle = (action, value, isOn, label, hint) => html`
    <button class="toggle" role="switch" aria-checked="${String(isOn)}" ${onClick(action, value)}>
        <div>${label}${hint && html`<small>${hint}</small>`}</div>
        <span class="switch"></span>
    </button>`;

const menuCard = (action, value, iconName, title, subtitle, cls = '') => html`
    <button class="card menu-card ${cls}" ${onClick(action, value)}>
        <span class="menu-card-icon">${icon(iconName)}</span>
        <div><b>${title}</b><span class="text-muted small-text">${subtitle}</span></div>
        ${icon('right')}
    </button>`;

const fullWidthBtn = (action, value, label, cls = '') => html`
    <button class="button full-width ${cls}" ${onClick(action, value)}>${label}</button>`;

const listButton = (action, value, iconName, content, { cls = '', trailing } = {}) => html`
    <button class="list-button ${cls}" ${onClick(action, value)}>${icon(iconName)}<div>${content}</div>${trailing}</button>`;

function relativeDay(date) {
    if (date === state.today) return 'Today';
    if (date === addDays(state.today, 1)) return 'Tomorrow';
    if (date === addDays(state.today, -1)) return 'Yesterday';
    return '';
}

const withValueIncluded = (choices, value) => [...new Set([...choices, value])].sort((a, b) => a - b);

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

function repeatText(repeat) {
    switch (repeat.type) {
        case 'never': return '';
        case 'daily': return 'Every day';
        case 'monthly': return 'Every month';
        case 'yearly': return 'Every year';
        case 'weekly': return 'Every ' + WEEKDAYS_FROM_MONDAY.filter(d => repeat.days.includes(d)).map(d => DAY_SHORT[d]).join(', ');
        case 'custom': return repeat.every === 1 ? `Every ${repeat.unit.slice(0, -1)}` : `Every ${repeat.every} ${repeat.unit}`;
    }
}

function greeting(minutes) {
    if (minutes < NOON) return 'Good morning';
    if (minutes < atTime(17)) return 'Good afternoon';
    return 'Good evening';
}

function dateNav(date, action) {
    return html`
        <div class="date-navigator">
            ${iconBtn('left', 'Previous day', action, -1)}
            <b>${fmtDateYear(date)}<small>${relativeDay(date) || raw('&nbsp;')}</small></b>
            ${iconBtn('right', 'Next day', action, 1)}
        </div>`;
}

const SCREENS = {};

SCREENS.home = () => {
    const { now, today, notes, settings } = state;
    const timedToday = timedOn(today);
    const current = timedToday.find(t => !t.done && t.start <= now && endOf(t) > now);
    const next = timedToday.find(t => !t.done && t.start > now) || timedOn(addDays(today, 1))[0];
    const flexToday = tasksOn(today).filter(t => t.kind === 'flex');
    const doneCount = flexToday.filter(t => t.done).length;
    const firstName = settings.name.split(' ')[0];

    const nowText = current ? `${current.title} until ${fmtTime(endOf(current))}` : 'Free time';
    const nextText = next
        ? `${next.title}, ${next.date === today ? '' : 'tomorrow '}${fmtTime(next.start)}`
        : 'nothing planned';
    const tasksSummary = flexToday.length
        ? `${doneCount} of ${flexToday.length} flexible tasks done`
        : 'No flexible tasks today';

    const bellButton = html`
        <button class="icon-button" ${onClick('sheet', 'notes')} aria-label="Notifications (${notes.length})">
            ${icon('bell')}${notes.length > 0 && html`<span class="notification-count">${notes.length}</span>`}
        </button>`;

    return html`
        ${header('IntelliPlan', iconBtn('menu', 'Menu', 'sheet', 'menu'), bellButton)}
        <div class="screen-body">
            <div class="greeting">
                <h2>${greeting(now)}, ${firstName}!</h2>
                <p class="text-muted">Let's plan your day</p>
            </div>
            <button class="now-card" ${onClick('openDay', today)}>
                <small>Right now · ${fmtDate(today)}</small>
                <b>${nowText}</b>
                <span class="next-up">Next: ${nextText}</span>
            </button>
            ${menuCard('openTasks', today, 'tasks', "Today's Items", tasksSummary)}
            ${menuCard('newTask', null, 'plus', 'New Task', 'Add a task or a fixed commitment')}
            ${menuCard('nav', 'calendar', 'cal', 'Calendar', 'See your day, week or month')}
        </div>`;
};

SCREENS.form = () => {
    const draft = state.draft;
    const isFixed = draft.kind === 'fixed';
    const isEditing = draft.id != null;

    return html`
        ${header(isEditing ? 'Edit Task' : 'New Task', backButton())}
        <div class="screen-body">
            <div class="field">
                <label for="f-title">Task name</label>
                <input id="f-title" type="text" maxlength="60" placeholder="Enter task name" data-f="title" value="${draft.title}" ${invalidAttrs(draft, 'title')}>
                ${fieldError(draft, 'title')}
            </div>
            <div class="field">
                <span class="field-label">Category</span>
                <div class="chip-group" role="group" aria-label="Category">
                    ${Object.keys(CATS).map(category => categoryChip(category, draft.category === category))}
                </div>
                ${fieldError(draft, 'category')}
            </div>
            ${toggle('formFixed', null, isFixed, 'Fixed commitment', 'Happens at a set time and never moves')}
            <div class="spacer small"></div>
            ${isFixed ? fixedTimeFields(draft) : flexibleTimeFields(draft)}
            ${repeatField(draft)}
            ${moreOptions(draft)}
        </div>
        <div class="screen-footer">
            <button class="button primary grow" ${onClick('saveTask')}>${icon('check')}${isEditing ? 'Save changes' : 'Save task'}</button>
        </div>`;
};

const fieldError = (draft, key) => draft.errors[key] && html`<p class="field-error" role="alert">${draft.errors[key]}</p>`;
const invalidAttrs = (draft, key) => draft.errors[key] && raw('class="invalid" aria-invalid="true"');

const categoryChip = (category, isOn) => html`
    <button class="chip category-colored category-${category} ${isOn && 'selected'}" aria-pressed="${String(isOn)}" ${onClick('formCategory', category)}>
        ${smallIcon(CATEGORY_ICON[category])}${CATS[category]}
    </button>`;

function fixedTimeFields(draft) {
    return html`
        <div class="field">
            <label for="f-date">Date</label>
            <input id="f-date" type="date" data-f="date" value="${draft.date}" ${invalidAttrs(draft, 'date')}>
            ${fieldError(draft, 'date')}
        </div>
        <div class="field">
            <div class="row">
                <div>
                    <label class="field-label" for="f-s">Start</label>
                    <input id="f-s" type="time" data-f="from" value="${draft.from}" ${invalidAttrs(draft, 'time')}>
                </div>
                <div>
                    <label class="field-label" for="f-e">End</label>
                    <input id="f-e" type="time" data-f="to" value="${draft.to}" ${invalidAttrs(draft, 'time')}>
                </div>
            </div>
            ${fieldError(draft, 'time')}
        </div>`;
}

function flexibleTimeFields(draft) {
    const minuteChoices = withValueIncluded(MINUTE_CHOICES, draft.m);
    const noEstimate = draft.h + draft.m === 0;

    return html`
        <div class="field">
            <label for="f-due">Due date <i>(optional)</i></label>
            <input id="f-due" type="date" data-f="due" value="${draft.due}" ${invalidAttrs(draft, 'due')}>
            ${fieldError(draft, 'due')}
        </div>
        <div class="field ${!draft.due && 'hidden'}" id="dt-wrap">
            <label for="f-dt">Due time</label>
            <select id="f-dt" data-f="dueTime">
                ${selectOption('', 'End of day', draft.dueTime)}
                ${DUE_TIME_CHOICES.map(m => selectOption(m, fmtTime(m), draft.dueTime))}
            </select>
        </div>
        <div class="field">
            <span class="field-label">Estimated time <i>(optional)</i></span>
            <div class="row">
                <select data-f="h" aria-label="Hours">${HOUR_CHOICES.map(h => selectOption(h, plural(h, 'hour'), draft.h))}</select>
                <select data-f="m" aria-label="Minutes">${minuteChoices.map(m => selectOption(m, `${m} min`, draft.m))}</select>
            </div>
            ${noEstimate && html`<p class="text-muted small-text">Left blank, we'll plan for ${fmtDur(state.settings.dur)}.</p>`}
        </div>`;
}

function repeatField(draft) {
    const repeat = draft.repeat;
    const weekdayButton = day => {
        const isOn = repeat.days.includes(day);
        return html`<button ${onClick('formDay', day)} class="${isOn && 'selected'}" aria-pressed="${String(isOn)}" aria-label="${DAY_LONG[day]}">${DAY_LETTERS[day]}</button>`;
    };

    return html`
        <div class="field">
            <label for="f-rep">Repeat</label>
            <select id="f-rep" data-f="rtype">${REPEAT_CHOICES.map(([value, label]) => selectOption(value, label, repeat.type))}</select>
            ${repeat.type === 'weekly' && html`
                <div class="weekday-picker">${WEEKDAYS_FROM_MONDAY.map(weekdayButton)}</div>
                ${fieldError(draft, 'days')}`}
            ${repeat.type === 'custom' && html`
                <div class="row repeat-every">
                    <input type="number" min="1" max="99" data-f="every" value="${repeat.every}" aria-label="Repeat every">
                    <select data-f="unit" aria-label="Unit">${['days', 'weeks', 'months'].map(u => selectOption(u, u, repeat.unit))}</select>
                </div>
                ${fieldError(draft, 'every')}`}
        </div>`;
}

function moreOptions(draft) {
    const isFixed = draft.kind === 'fixed';
    const travelHint = isFixed && draft.travel > 0 && !draft.more;

    return html`
        <button class="more-options" ${onClick('formMore')} aria-expanded="${String(draft.more)}">
            <span>More options${travelHint && html` <span class="text-muted small-text hint">(includes ${fmtDur(draft.travel)} travel)</span>`}</span>
            ${icon('down')}
        </button>
        ${draft.more && html`
            <div class="field">
                <span class="field-label">Priority</span>
                ${segmented('formPriority', PRIORITY_CHOICES, String(draft.priority))}
            </div>
            ${toggle('formProtected', null, draft.isProtected, 'Protected time', 'Keep this time free when plans change')}
            ${isFixed && html`
                <div class="field">
                    <label for="f-tr">Travel time <i>(optional)</i></label>
                    <select id="f-tr" data-f="travel">${TASK_TRAVEL_CHOICES.map(m => selectOption(m, m ? fmtDur(m) : 'None', draft.travel))}</select>
                </div>`}`}`;
}

function flexibleFirstThenByStartTime(a, b) {
    if (a.kind !== b.kind) return a.kind === 'flex' ? -1 : 1;
    return a.kind === 'fixed' ? a.start - b.start : 0;
}

function filteredTasks() {
    const { typeFilter, catFilter } = state;
    const matchesType = task => typeFilter === 'both' || task.kind === typeFilter;
    const matchesCategory = task => !catFilter || task.category === catFilter;
    return tasksOn(state.taskDate)
        .filter(task => matchesType(task) && matchesCategory(task))
        .sort(flexibleFirstThenByStartTime);
}

const matchesStatus = task => state.status === 'all' || (state.status === 'done') === task.done;
const unfinishedTasks = () => state.tasks.filter(t => t.kind === 'flex' && !t.done && t.date <= state.today);

function isOverdue(task) {
    if (!task.due || task.done) return false;
    const plannedEnd = task.start == null ? 0 : endOf(task);
    return state.today > task.due || pastDue(task, task.date, plannedEnd);
}

SCREENS.tasks = () => {
    const all = filteredTasks();
    const shown = all.filter(matchesStatus);
    const doneCount = all.filter(t => t.done).length;
    const flexShown = shown.filter(t => t.kind === 'flex');
    const canRank = flexShown.length > 1;
    const isEvening = state.taskDate === state.today && state.now >= state.settings.workEnd;
    const carryCount = isEvening ? unfinishedTasks().length : 0;
    const percentDone = all.length ? doneCount / all.length * 100 : 0;
    const emptyText = all.length ? `No ${state.status} tasks here.` : 'No tasks match this day and these filters.';

    return html`
        ${header('My Tasks', '', iconBtn('plus', 'New task', 'newTask'))}
        <div class="screen-body">
            ${segmented('status', [['all', 'All'], ['pending', 'Pending'], ['done', 'Done']], state.status)}
            ${dateNav(state.taskDate, 'taskDay')}
            <div class="progress-bar" role="progressbar" aria-label="Tasks done" aria-valuenow="${doneCount}" aria-valuemax="${all.length}">
                <div style="width:${percentDone}%"></div>
            </div>
            <div class="space-between small-text text-muted">
                <span>${canRank && 'Priority: rearrange with arrows'}</span>
                <span>Done ${doneCount} of ${all.length}</span>
            </div>
            ${canRank ? html`<p class="section-title">Top priority</p>` : html`<div class="spacer"></div>`}
            ${shown.length ? shown.map(task => taskCard(task, flexShown)) : html`<p class="empty-message">${emptyText}</p>`}
            ${canRank && flexShown.length === shown.length && html`<p class="section-title close-above">Bottom priority</p>`}
            ${carryCount > 0 && fullWidthBtn('carry', null, html`${icon('right')}Move ${plural(carryCount, 'unfinished task')} to tomorrow`)}
        </div>
        <div class="filter-bar">
            <select data-set="catFilter" aria-label="Category filter">
                ${selectOption('', 'All categories', state.catFilter)}
                ${Object.entries(CATS).map(([value, label]) => selectOption(value, label, state.catFilter))}
            </select>
            ${segmented('typeFilter', [['flex', 'Flexible'], ['fixed', 'Fixed'], ['both', 'Both']], state.typeFilter)}
        </div>`;
};

const EMPTY_TOOL_CELL = html`<span></span>`;

function taskCard(task, flexShown) {
    const isFlex = task.kind === 'flex';
    const position = flexShown.indexOf(task);
    const time = task.start == null ? 'No time set yet' : fmtRange(task.start, task.dur);
    const rankButton = (dir, action, isEnd) => isFlex
        ? iconBtn(dir, `Move ${task.title} ${dir}`, action, task.id, { disabled: isEnd })
        : EMPTY_TOOL_CELL;

    return html`
        <article class="card task-card category-${task.category} ${task.done && 'done'}">
            <button class="checkbox" role="checkbox" aria-checked="${String(task.done)}" aria-label="${task.title} done" ${onClick('toggleDone', task.id)}>
                <span>${task.done && smallIcon('check')}</span>
            </button>
            <div class="task-details">
                <b>${task.title} <span class="text-muted duration">(${fmtDur(task.dur)})</span></b>
                <div class="task-meta">${kindIcon(task, { small: true })}<span>${time}</span></div>
                <div class="task-meta">
                    ${categoryPill(task)}
                    ${isFlex && html`<span>${PRIORITY[task.priority]} priority</span>`}
                    ${task.due && dueLabel(task)}
                    ${task.repeat.type !== 'never' && html`<span>${repeatText(task.repeat)}</span>`}
                </div>
            </div>
            <div class="task-tools">
                ${rankButton('up', 'rankUp', position === 0)}
                ${iconBtn('edit', `Edit ${task.title}`, 'editTask', task.id)}
                ${rankButton('down', 'rankDown', position === flexShown.length - 1)}
                ${iconBtn('trash', `Delete ${task.title}`, 'deleteTask', task.id)}
            </div>
        </article>`;
}

function dueLabel(task) {
    const late = isOverdue(task);
    const day = task.due === state.today ? 'today' : fmtDate(task.due);
    const time = task.dueTime != null ? `, ${fmtTime(task.dueTime)}` : '';
    return html`<span class="${late && 'pill warning'}">${late ? 'Was due' : 'Due'} ${day}${time}</span>`;
}

const CALENDAR_TITLE = { daily: 'Daily Schedule', weekly: 'Weekly Schedule', monthly: 'Calendar' };

SCREENS.calendar = () => {
    const view = { daily: dailyView, weekly: weeklyView, monthly: monthlyView }[state.calMode];
    return html`
        ${header(CALENDAR_TITLE[state.calMode], '', iconBtn('plus', 'New task', 'newTask'))}
        <div class="screen-body">
            ${segmented('calMode', [['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly']], state.calMode)}
            ${view()}
        </div>`;
};

const BUSY_DOT_THRESHOLDS = [1, 180, 400];

function busyDots(date) {
    const plannedMinutes = tasksOn(date).reduce((sum, t) => sum + t.dur, 0);
    const dotCount = BUSY_DOT_THRESHOLDS.filter(threshold => plannedMinutes >= threshold).length;
    return html`<span class="busy-dots">${Array(dotCount).fill(html`<i></i>`)}</span>`;
}

const runningAppointment = () => timedOn(state.today)
    .find(t => t.kind === 'fixed' && !t.done && t.start <= state.now && state.now <= endOf(t));

function scheduleRows(date) {
    const timed = timedOn(date);
    const rows = [
        ...timed.map(task => ({ at: task.start, task })),
        ...timed.filter(t => t.travel).map(task => ({ at: task.start - task.travel, travelTo: task })),
        ...dayGaps(date).map(gap => ({ at: gap.start, gap })),
    ];
    return rows.sort((a, b) => a.at - b.at);
}

function dailyView() {
    const date = state.calDate;
    const isToday = date === state.today;
    const running = isToday && runningAppointment();
    const suggested = suggestedTaskByGap(date);
    const scrollTarget = raw('id="now"');

    let nowLineShown = !isToday;
    const nowLine = () => {
        nowLineShown = true;
        return html`<div class="now-line" ${!running && scrollTarget}><span>${fmtTime(state.now)}</span></div>`;
    };

    const slots = scheduleRows(date).map(row => {
        const task = row.task;
        const isRunning = !!task && task === running;
        const lineHere = !nowLineShown && (row.at >= state.now || (isRunning && endOf(task) > state.now));

        let box;
        if (row.gap) box = gapBox(date, row.gap, suggested.get(row.gap.start));
        else if (row.travelTo) box = travelBox(row.travelTo);
        else box = taskBlock(task, isToday, isRunning);

        return html`
            ${lineHere && nowLine()}
            <div class="schedule-row" ${isRunning && scrollTarget}><span class="time">${fmtTime(row.at)}</span>${box}</div>`;
    });

    return html`
        ${dateNav(date, 'calDay')}
        <p class="text-muted small-text text-center">Personalized daily plan</p>
        <div class="kind-legend">
            <span>${smallIcon('lock')}Fixed</span>
            <span>${smallIcon('flex')}Flexible</span>
            <span>${smallIcon('shield')}Protected</span>
        </div>
        ${slots.length ? slots : html`<p class="empty-message">Nothing planned for this day.</p>`}
        ${!nowLineShown && nowLine()}`;
}

function gapBox(date, gap, suggestion) {
    const otherCount = tasksThatFitGap(date, gap).filter(t => t !== suggestion).length;
    const range = `${gap.start},${gap.end}`;

    return html`
        <div class="free-gap ${suggestion && 'has-suggestion'}">
            <div class="space-between">
                <span class="text-muted">Free · ${fmtDur(gapLength(gap))}</span>
                ${otherCount > 0 && !suggestion && html`<button class="link-button" ${onClick('gapSheet', range)}>Choose a task</button>`}
            </div>
            ${suggestion && html`
                <p>${smallIcon('bulb')} Suggested: <b>${suggestion.title} (${fmtDur(suggestion.dur)})</b></p>
                <div class="actions">
                    <button class="button primary small" ${onClick('useGap', `${suggestion.id},${gap.start}`)}>Add here</button>
                    ${otherCount > 0 && html`<button class="button small" ${onClick('gapSheet', range)}>Other tasks</button>`}
                </div>`}
        </div>`;
}

const travelBox = task => html`
    <div class="travel-row">${smallIcon('car')}Travel to ${task.title} · ${fmtDur(task.travel)}</div>`;

const BLOCK_HEIGHT = { min: 46, max: 100, perMinute: 0.7 };
const blockHeight = dur => Math.max(BLOCK_HEIGHT.min, Math.min(BLOCK_HEIGHT.max, dur * BLOCK_HEIGHT.perMinute));

function taskBlock(task, isToday, isRunning) {
    const end = endOf(task);
    const hasOverrun = isRunning && state.now >= end;
    const askIfLate = hasOverrun && !state.lateDismissed.includes(task.id);
    const isPast = !isRunning && isToday && end <= state.now;

    let status = `until ${fmtTime(end)}`;
    if (isRunning) status = hasOverrun ? `Scheduled to end ${fmtTime(end)}` : `In progress, ends ${fmtTime(end)}`;

    return html`
        <div class="schedule-block category-${task.category} ${isRunning && 'running'} ${task.done && 'done'} ${isPast && 'past'}" style="min-height:${blockHeight(task.dur)}px">
            <div class="space-between">
                <b>${task.title} <span class="text-muted duration">(${fmtDur(task.dur)})</span></b>
                ${kindIcon(task)}
            </div>
            <span class="small-text text-muted">${status}${task.done && ' · Done'}</span>
            ${askIfLate && html`
                <div class="late-prompt">
                    <div><b>Running late?</b><br><span class="small-text">We can adjust the rest of your day.</span></div>
                    ${iconBtn('x', 'Dismiss', 'dismissLate', task.id)}
                </div>`}
            ${isRunning && html`
                <div class="actions">
                    <button class="button small ${askIfLate && 'primary'}" ${onClick('delay', task.id)}>Ran long</button>
                    <button class="button small" ${onClick('complete', task.id)}>Complete</button>
                </div>`}
        </div>`;
}

function weeklyView() {
    const first = weekStart(state.calDate);
    const days = [0, 1, 2, 3, 4, 5, 6].map(i => addDays(first, i));

    const dayButton = date => html`
        <button ${onClick('openDay', date)} class="${date === state.today && 'today'}" aria-label="${fmtDate(date)}, open daily view">
            ${DAY_LETTERS[weekday(date)]}<b>${toDate(date).getDate()}</b>${busyDots(date)}
        </button>`;

    return html`
        <div class="date-navigator">
            ${iconBtn('left', 'Previous week', 'calDay', -7)}
            <b>${fmtDate(first).slice(5)} – ${fmtDateYear(days[6]).slice(5)}</b>
            ${iconBtn('right', 'Next week', 'calDay', 7)}
        </div>
        <div class="week-strip">${days.map(dayButton)}</div>
        ${days.map(dayAgenda)}`;
}

function dayAgenda(date) {
    const items = timedOn(date);
    const rel = relativeDay(date);
    return html`
        <p class="section-title" id="day-${date}">${fmtDateYear(date)}${rel && ` · ${rel}`}</p>
        <div class="card agenda">
            ${items.length ? items.map(task => agendaItem(task, date)) : html`<p class="text-muted padded">Nothing planned</p>`}
        </div>`;
}

function agendaItem(task, date) {
    const repeat = task.repeat.type !== 'never' ? ` · ${repeatText(task.repeat)}` : '';
    return html`
        <button class="category-${task.category}" ${onClick('openDay', date)}>
            <span class="time">${fmtTime(task.start)}<br>${fmtTime(endOf(task))}</span>
            <span class="agenda-details"><b>${task.title}</b><small>${CATS[task.category]} · ${fmtDur(task.dur)}${repeat}</small></span>
            ${kindIcon(task)}
        </button>`;
}

function monthlyView() {
    const month = toDate(state.month);
    const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const dates = Array.from({ length: daysInMonth }, (_, i) => addDays(state.month, i));
    const selected = state.monthSel;
    const items = timedOn(selected);

    const dayButton = (date, i) => html`
        <button ${onClick('monthSel', date)} class="${date === selected && 'selected'} ${date === state.today && 'today'}" aria-label="${fmtDate(date)}" aria-pressed="${String(date === selected)}">
            ${i + 1}${busyDots(date)}
        </button>`;

    const summaryLine = task => html`
        <div class="summary-line category-${task.category}">
            ${smallIcon(CATEGORY_ICON[task.category])}
            <span>${task.title} · <span class="text-muted">${fmtRange(task.start, task.dur)}</span></span>
        </div>`;

    return html`
        <div class="date-navigator">
            ${iconBtn('left', 'Previous month', 'calMonth', -1)}
            <b>${MONTHS[month.getMonth()]} ${month.getFullYear()}</b>
            ${iconBtn('right', 'Next month', 'calMonth', 1)}
        </div>
        <div class="month-grid">
            ${DAY_LETTERS.map(letter => html`<span>${letter}</span>`)}
            ${Array(month.getDay()).fill(html`<i></i>`)}
            ${dates.map(dayButton)}
        </div>
        <p class="text-muted small-text text-center">More dots mean a busier day</p>
        <div class="card day-summary">
            <b>${fmtDateYear(selected)}</b>
            ${items.length ? items.map(summaryLine) : html`<p class="text-muted">Nothing planned</p>`}
            ${fullWidthBtn('openDay', selected, 'View daily schedule', 'primary space-above')}
        </div>`;
}

function momentNote() {
    const moment = MOMENTS.find(m => m.id === state.moment);
    if (!moment.setting || !state.settings[moment.setting]) return null;
    return MOMENT_NOTES[moment.id]();
}

const plannedTaskNote = task => ({
    title: `Time for: ${task.title}`,
    text: `${fmtDur(task.dur)}, planned for this gap.`,
    open: 'gap',
});

const MOMENT_NOTES = {
    gap() {
        const gap = dayGaps(state.today)[0];
        const gapStartsNow = gap && gap.start === state.now;
        if (!gapStartsNow) {
            const taskPlannedForNow = timedOn(state.today).find(t => t.start === state.now && t.kind === 'flex');
            return taskPlannedForNow ? plannedTaskNote(taskPlannedForNow) : null;
        }
        const suggestion = suggestedTaskByGap(state.today).get(gap.start);
        return {
            title: `You have ${fmtDur(gapLength(gap))} free!`,
            text: suggestion
                ? `Good time for: ${suggestion.title} (${fmtDur(suggestion.dur)}) before your next appointment.`
                : 'Open your schedule to choose a task that fits.',
            open: 'gap',
        };
    },

    late() {
        const appt = runningAppointment();
        if (!appt || state.now < endOf(appt)) return null;
        return {
            title: 'Appointment running late?',
            text: `Your appointment is scheduled to end at ${fmtTime(endOf(appt))}. Do you need more time?`,
            open: 'gap',
            buttons: [['noteDelay', 'Report delay'], ['noteFinished', 'Finished!']],
        };
    },

    break() {
        const gap = freeIn(state.today, state.now, DAY_END)[0];
        if (!gap) return null;
        const next = timedOn(state.today).find(t => t.start >= gap.end);
        let until = 'the end of the day';
        if (next) until = next.travel ? `you leave for ${next.title}` : next.title;
        return {
            title: 'Take time for yourself!',
            text: `You have ${fmtDur(gapLength(gap))} until ${until}. Take a few minutes to read or relax.`,
            open: 'gap',
            buttons: [['noteBreak', 'Add to schedule'], ['noteDismiss', 'No thanks']],
        };
    },

    wrap() {
        const left = unfinishedTasks();
        if (!left.length) {
            return { title: 'All done for today!', text: 'Every flexible task is finished. Enjoy your evening.', open: 'wrap' };
        }
        return {
            title: `You have ${plural(left.length, 'unfinished task')}`,
            text: `Move ${left.map(t => t.title).join(', ')} to tomorrow?`,
            open: 'wrap',
            buttons: [['noteCarry', 'Yes, move'], ['noteDecide', 'Let me decide']],
        };
    },
};

SCREENS.lock = () => {
    const note = state.lock.note;
    const today = toDate(state.today);
    return html`
        <div class="lock-screen">
            ${icon('lock')}
            <div class="lock-clock">${fmtClock(state.now)}</div>
            <div>${DAY_LONG[today.getDay()]}, ${MONTHS[today.getMonth()]} ${today.getDate()}</div>
            ${note ? lockNote(note) : html`<p class="no-notes">No new notifications</p>`}
            <button class="unlock-button" ${onClick('unlock')}>Swipe up to open</button>
        </div>`;
};

const lockNote = note => html`
    <div class="notification">
        <button class="notification-content" ${onClick('noteOpen')}>
            <span class="notification-app"><em>${smallIcon('cal')}</em><span>IntelliPlan</span>now</span>
            <b>${note.title}</b>
            <span>${note.text}</span>
        </button>
        ${note.buttons && html`
            <div class="actions">
                ${note.buttons.map(([action, label], i) => html`<button class="button small grow ${i === 0 && 'primary'}" ${onClick(action)}>${label}</button>`)}
            </div>`}
    </div>`;

SCREENS.suggest = () => {
    const { id, min, idx, plan } = state.delay;
    const appt = byId(id);
    const choice = plan.options[idx];
    const clashText = plan.clashes.map(t => `${t.title} at ${fmtTime(t.start)}`).join(' and ');

    return html`
        ${header('Suggested Changes', backButton(), iconBtn('x', 'Close', 'keepOriginal'))}
        <div class="screen-body">
            <div class="card padded">
                <div class="space-between"><b>${smallIcon('clock')} ${min}-minute delay</b>${kindIcon(appt)}</div>
                <p>${appt.title}</p>
                <p><s class="text-muted">${fmtRange(appt.start, appt.dur)}</s> &nbsp;<b>${fmtRange(appt.start, appt.dur + min)}</b></p>
            </div>
            ${plan.clashes.length > 0 && html`
                <p class="warning-notice">This runs into ${clashText}. Fixed and protected times are never moved, so you may need to adjust it yourself.</p>`}
            ${choice
                ? planDetails(appt, plan, idx)
                : html`<p class="warning-notice">We could not find another free time for the tasks this affects. Keep the original plan, or edit the tasks yourself.</p>`}
        </div>
        <div class="screen-footer">
            <button class="button grow" ${onClick('keepOriginal')}>Keep original</button>
            ${choice && html`<button class="button primary grow" ${onClick('acceptPlan')}>${icon('check')}Accept</button>`}
        </div>`;
};

function planDetails(appt, plan, idx) {
    const choice = plan.options[idx];
    const count = plan.options.length;
    const moves = choice.moves;
    const stays = plan.later.filter(t => !moves.some(m => m.id === t.id));

    return html`
        <div class="option-navigator">
            ${count > 1 && iconBtn('left', 'Previous option', 'optNav', -1)}
            <div>
                <b>Option ${idx + 1} of ${count}</b>${idx === 0 && count > 1 && html` <span class="pill recommended">Recommended</span>`}
                <br>${moves.length ? choice.title : 'Just extend the appointment'}
            </div>
            ${count > 1 && iconBtn('right', 'Next option', 'optNav', 1)}
        </div>
        ${moves.length > 0 && html`<p class="text-muted small-text text-center">${choice.why}</p>`}
        <p class="section-title">What moves (${moves.length})</p>
        ${moves.length ? moves.map(move => moveCard(move, appt)) : html`<p class="text-muted">Nothing else needs to change.</p>`}
        <p class="section-title">What stays the same</p>
        <div class="card">
            ${stays.length ? stays.map(stayRow) : html`<p class="text-muted padded">Nothing else is planned today.</p>`}
        </div>`;
}

function moveCard(move, appt) {
    const task = byId(move.id);
    const missesDue = pastDue(task, move.date, move.start + task.dur);
    const otherDay = move.date === appt.date ? '' : `${fmtDate(move.date)}, `;
    return html`
        <div class="card move-card category-${task.category}">
            <div class="space-between"><b>${task.title} <span class="text-muted duration">(${fmtDur(task.dur)})</span></b>${kindIcon(task)}</div>
            <div class="move-times">
                <s>${fmtRange(task.start, task.dur)}</s>${smallIcon('right')}<b>${otherDay}${fmtRange(move.start, task.dur)}</b>
            </div>
            ${missesDue && html`<span class="pill warning">After its due date (${fmtDate(task.due)})</span>`}
        </div>`;
}

const stayRow = task => html`
    <div class="unchanged-row category-${task.category}">
        ${kindIcon(task, { small: true })}<span>${task.title}</span><small class="text-muted">${fmtRange(task.start, task.dur)}</small>
    </div>`;

SCREENS.delay = () => {
    const { id, min } = state.delay;
    const appt = byId(id);
    const minuteChip = m => html`
        <button class="chip ${m === min && 'selected'}" aria-pressed="${String(m === min)}" ${onClick('delayMin', m)}>+${m} min</button>`;

    return html`
        ${header('Delay Report', backButton(), iconBtn('x', 'Close', 'keepOriginal'))}
        <div class="screen-body">
            <p class="section-title">Appointment running late</p>
            <div class="card padded">
                <div class="space-between"><b>${appt.title}</b>${kindIcon(appt)}</div>
                <span class="text-muted">${fmtRange(appt.start, appt.dur)}</span>
            </div>
            <p class="section-title">How much time do you need?</p>
            <div class="row delay-choices">${[5, 10, 15, 30].map(minuteChip)}</div>
            <div class="card new-end-time"><span>New expected end time</span><b>${fmtTime(endOf(appt) + min)}</b></div>
        </div>
        <div class="screen-footer">
            <button class="button primary grow" ${onClick('suggest')}>Suggest changes</button>
        </div>`;
};

SCREENS.profile = () => {
    const settings = state.settings;
    const initials = settings.name.split(' ').map(word => word[0]).join('').slice(0, 2).toUpperCase();
    const connectedCount = Object.values(settings.sources).filter(Boolean).length;

    return html`
        ${header('Profile & Settings')}
        <div class="screen-body">
            <div class="card profile-card">
                <span class="avatar">${initials}</span>
                <div class="profile-name"><b>${settings.name}</b></div>
                ${iconBtn('edit', 'Edit name', 'sheet', 'name')}
            </div>
            ${menuCard('sheet', 'import', 'import', 'Import tasks or calendar', `${connectedCount} of 3 connected`, 'space-above')}

            <p class="section-title">Planning preferences</p>
            <div class="card settings-group">
                <div class="row">
                    ${settingSelect('hours', 'Work hours', WORK_HOUR_CHOICES)}
                    ${settingSelect('travel', 'Default travel', DEFAULT_TRAVEL_CHOICES.map(m => [m, m ? fmtDur(m) : 'None']))}
                </div>
                ${settingSelect('order', 'Scheduling priority', ORDER_CHOICES)}
                ${settingSelect('dur', 'Default task duration', DURATION_CHOICES.map(m => [m, fmtDur(m)]))}
                ${toggle('setting', 'auto', settings.auto, 'Auto-schedule', 'Find a time for new flexible tasks')}
                ${toggle('setting', 'protectTime', settings.protectTime, 'Protected time', 'Never move protected time when plans change')}
            </div>

            <p class="section-title">Notifications</p>
            <div class="card settings-group">
                ${toggle('setting', 'remind', settings.remind, 'Task reminders')}
                ${toggle('setting', 'late', settings.late, 'Running late alerts')}
                ${toggle('setting', 'free', settings.free, 'Free-time suggestions')}
            </div>
        </div>`;
};

function settingSelect(key, label, choices) {
    const { settings } = state;
    const current = key === 'hours' ? `${settings.workStart}-${settings.workEnd}` : settings[key];
    return html`
        <div class="field">
            <label for="s-${key}">${label}</label>
            <select id="s-${key}" data-setting="${key}">${choices.map(([value, text]) => selectOption(value, text, current))}</select>
        </div>`;
}

const sheet = (title, content) => html`
    <div class="bottom-sheet" role="dialog" aria-label="${title}">
        <div class="space-between"><h3>${title}</h3>${iconBtn('x', 'Close', 'closeSheet')}</div>
        ${content}
    </div>`;

const IMPORT_SOURCES = [
    ['clinic', 'Clinic calendar', 'Patient appointments'],
    ['notes', 'Phone notes', 'Adds 2 tasks from your to-do note'],
    ['google', 'Google Calendar', 'Adds a parent-teacher meeting'],
];

const SHEETS = {
    menu: () => html`
        <div class="side-menu" role="dialog" aria-label="Menu">
            <h3>IntelliPlan</h3>
            ${listButton('openDay', state.today, 'cal', "Today's schedule")}
            ${listButton('menuCal', 'weekly', 'cal', 'This week')}
            ${listButton('menuCal', 'monthly', 'cal', 'This month')}
            ${listButton('openTasks', state.today, 'tasks', 'My Tasks')}
            ${listButton('sheet', 'import', 'import', 'Import tasks or calendar')}
            ${listButton('nav', 'profile', 'user', 'Profile & Settings')}
        </div>`,

    notes: () => sheet('Notifications', state.notes.length
        ? state.notes.map((note, i) => listButton('noteFromList', i, 'bell', html`
            <b>${note.title}</b><br><span class="text-muted small-text">${note.when} · ${note.text}</span>`))
        : html`<p class="empty-message">You have no notifications.</p>`),

    name: () => sheet('Edit name', html`
        <div class="field">
            <label for="name-in">Name</label>
            <input id="name-in" type="text" maxlength="40" value="${state.settings.name}">
        </div>
        ${fullWidthBtn('saveName', null, 'Save', 'primary')}`),

    import: () => sheet('Import tasks or calendar', IMPORT_SOURCES.map(([key, label, hint]) => {
        const connected = state.settings.sources[key];
        return html`
            <div class="list-button">
                ${icon(connected ? 'check' : 'import')}
                <div><b>${label}</b><br><span class="text-muted small-text">${connected ? 'Connected' : hint}</span></div>
                ${!connected && html`<button class="button small" ${onClick('connect', key)}>Connect</button>`}
            </div>`;
    })),

    gap: () => {
        const gap = state.sheet.gap;
        const length = gapLength(gap);
        const choiceButton = task => listButton('useGap', `${task.id},${gap.start}`, CATEGORY_ICON[task.category], html`
            <b>${task.title} (${fmtDur(task.dur)})</b><br>
            <span class="text-muted small-text">${PRIORITY[task.priority]} priority · ${task.start == null ? 'no time set yet' : `now at ${fmtTime(task.start)}`}</span>`,
            { cls: `category-${task.category}`, trailing: icon('plus') });

        return sheet('Tasks that fit', html`
            <p class="text-muted">${fmtRange(gap.start, length)} · ${fmtDur(length)} free</p>
            ${tasksThatFitGap(state.calDate, gap).map(choiceButton)}`);
    },

    remove: () => {
        const task = byId(state.sheet.id);
        return sheet('Delete repeating task?', html`
            <p class="text-muted sheet-intro">${task.title} · ${repeatText(task.repeat)}</p>
            <div class="button-stack">
                <button class="button" ${onClick('removeOne', task.id)}>Only ${fmtDate(task.date)}</button>
                <button class="button" ${onClick('removeAll', task.id)}>This and all later ones</button>
            </div>`);
    },
};
