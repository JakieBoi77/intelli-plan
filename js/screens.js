// Screen templates. Each returns HTML built from the state `S`; clicks are handled in app.js through data-act.

const ICONS = {
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    tasks: '<path d="M3 6l2 2 3-4M3 13l2 2 3-4M3 20l2 2 3-4M12 6h9M12 13h9M12 20h9"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 2v5M16 2v5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    bell: '<path d="M6 10a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 21h4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
    up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 13l5 5 9-11"/>',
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
const icon = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const CAT_ICON = { work: 'work', home: 'home', personal: 'star' };
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Builds a button attribute string, e.g. act('go', 'tasks')
const act = (a, v) => `data-act="${a}"${v != null ? ` data-v="${esc(v)}"` : ''}`;
const iconBtn = (n, label, a, v, extra = '') => `<button class="icon-btn" ${act(a, v)} aria-label="${esc(label)}" title="${esc(label)}" ${extra}>${icon(n)}</button>`;
const kindOf = t => t.prot ? 'shield' : t.kind === 'fixed' ? 'lock' : 'flex';
const KIND_LABEL = { shield: 'Protected time', lock: 'Fixed commitment', flex: 'Flexible task' };
const kindIcon = (t, cls) => `<span role="img" aria-label="${KIND_LABEL[kindOf(t)]}" title="${KIND_LABEL[kindOf(t)]}">${icon(kindOf(t), cls)}</span>`;
const pillCat = t => `<span class="pill cat c-${t.cat}">${icon(CAT_ICON[t.cat], 'sm')}${CATS[t.cat]}</span>`;
const head = (title, left = '', right = '') => `<header class="head">${left || '<span class="icon-btn"></span>'}<h2>${title}</h2>${right || '<span class="icon-btn"></span>'}</header>`;
const backBtn = () => iconBtn('left', 'Back', 'back');
const option = (v, label, cur) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${label}</option>`;
const seg = (a, items, cur) => `<div class="seg" role="group">${items.map(([v, l]) => `<button ${act(a, v)} class="${v === cur ? 'on' : ''}" aria-pressed="${v === cur}">${l}</button>`).join('')}</div>`;
const toggle = (a, v, on, label, hint = '') => `<button class="toggle" role="switch" aria-checked="${on}" ${act(a, v)}><div>${label}${hint ? `<small>${hint}</small>` : ''}</div><span class="sw"></span></button>`;
const relDay = d => d === S.today ? 'Today' : d === addDays(S.today, 1) ? 'Tomorrow' : d === addDays(S.today, -1) ? 'Yesterday' : '';
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

function repeatText(r) {
    if (r.type === 'never') return '';
    if (r.type === 'weekly') return 'Every ' + [1, 2, 3, 4, 5, 6, 0].filter(d => r.days.includes(d)).map(d => DAY_SHORT[d]).join(', ');
    if (r.type === 'custom') return r.every === 1 ? `Every ${r.unit.slice(0, -1)}` : `Every ${r.every} ${r.unit}`;
    return { daily: 'Every day', monthly: 'Every month', yearly: 'Every year' }[r.type];
}

function dateNav(d, a) {
    return `<div class="date-nav">${iconBtn('left', 'Previous day', a, -1)}<b>${fmtDateYear(d)}<small>${relDay(d) || '&nbsp;'}</small></b>${iconBtn('right', 'Next day', a, 1)}</div>`;
}

const SCREENS = {};

/* ---------- 1. Home ---------- */
SCREENS.home = () => {
    const greeting = S.now < 720 ? 'Good morning' : S.now < 1020 ? 'Good afternoon' : 'Good evening';
    const today = timedOn(S.today);
    const cur = today.find(t => !t.done && t.start <= S.now && endOf(t) > S.now);
    const next = today.find(t => !t.done && t.start > S.now) || timedOn(addDays(S.today, 1))[0];
    const flex = tasksOn(S.today).filter(t => t.kind === 'flex');
    const done = flex.filter(t => t.done).length;
    const card = (a, v, ic, title, sub) => `<button class="card menu-card" ${act(a, v)}><span class="ic">${icon(ic)}</span><div><b>${title}</b><span class="muted small-text">${sub}</span></div>${icon('right')}</button>`;
    return head('IntelliPlan', iconBtn('menu', 'Menu', 'sheet', 'menu'),
        `<button class="icon-btn" ${act('sheet', 'notes')} aria-label="Notifications (${S.notes.length})">${icon('bell')}${S.notes.length ? `<span class="badge">${S.notes.length}</span>` : ''}</button>`) +
    `<div class="body">
        <div class="greet"><h2>${greeting}, ${esc(S.settings.name.split(' ')[0])}!</h2><p class="muted">Let's plan your day</p></div>
        <button class="now-card" ${act('openDay', S.today)}>
            <small>Right now · ${fmtDate(S.today)}</small>
            <b>${cur ? `${esc(cur.title)} until ${fmtTime(endOf(cur))}` : 'Free time'}</b>
            <span class="next" style="display:block">Next: ${next ? `${esc(next.title)}, ${next.date === S.today ? '' : 'tomorrow '}${fmtTime(next.start)}` : 'nothing planned'}</span>
        </button>
        ${card('openTasks', S.today, 'tasks', "Today's Items", flex.length ? `${done} of ${flex.length} flexible tasks done` : 'No flexible tasks today')}
        ${card('newTask', null, 'plus', 'New Task', 'Add a task or a fixed commitment')}
        ${card('nav', 'calendar', 'cal', 'Calendar', 'See your day, week or month')}
    </div>`;
};

/* ---------- 2. New / edit task ---------- */
SCREENS.form = () => {
    const f = S.draft, e = f.errors, fixed = f.kind === 'fixed', r = f.repeat;
    const err = k => e[k] ? `<p class="err" role="alert">${e[k]}</p>` : '';
    const bad = k => e[k] ? 'class="bad" aria-invalid="true"' : '';
    const repeat = `<div class="field"><label for="f-rep">Repeat</label>
        <select id="f-rep" data-f="rtype">${[['never', 'Never'], ['daily', 'Every day'], ['weekly', 'Every week'], ['monthly', 'Every month'], ['yearly', 'Every year'], ['custom', 'Custom']].map(([v, l]) => option(v, l, r.type)).join('')}</select>
        ${r.type === 'weekly' ? `<div class="days">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button ${act('formDay', d)} class="${r.days.includes(d) ? 'on' : ''}" aria-pressed="${r.days.includes(d)}" aria-label="${DAY_LONG[d]}">${DAY_LETTERS[d]}</button>`).join('')}</div>${err('days')}` : ''}
        ${r.type === 'custom' ? `<div class="row" style="margin-top:10px"><input type="number" min="1" max="99" data-f="every" value="${r.every}" aria-label="Repeat every"><select data-f="unit" aria-label="Unit">${['days', 'weeks', 'months'].map(u => option(u, u, r.unit)).join('')}</select></div>${err('every')}` : ''}
    </div>`;
    const when = fixed ? `
        <div class="field"><label for="f-date">Date</label><input id="f-date" type="date" data-f="date" value="${f.date}" ${bad('date')}>${err('date')}</div>
        <div class="field"><div class="row">
            <div><label class="label" for="f-s">Start</label><input id="f-s" type="time" data-f="from" value="${f.from}" ${bad('time')}></div>
            <div><label class="label" for="f-e">End</label><input id="f-e" type="time" data-f="to" value="${f.to}" ${bad('time')}></div>
        </div>${err('time')}</div>${repeat}` : `
        <div class="field"><label for="f-due">Due date <i>(optional)</i></label><input id="f-due" type="date" data-f="due" value="${f.due}" ${bad('due')}>${err('due')}</div>
        <div class="field ${f.due ? "" : "hidden"}" id="dt-wrap"><label for="f-dt">Due time</label><select id="f-dt" data-f="dueTime">${option('', 'End of day', f.dueTime)}${[540, 600, 660, 720, 780, 840, 900, 960, 1020, 1080, 1140, 1200].map(m => option(m, fmtTime(m), f.dueTime)).join('')}</select></div>
        <div class="field"><span class="label">Estimated time <i>(optional)</i></span><div class="row">
            <select data-f="h" aria-label="Hours">${[0, 1, 2, 3, 4].map(h => option(h, plural(h, 'hour'), f.h)).join('')}</select>
            <select data-f="m" aria-label="Minutes">${[...new Set([0, 5, 10, 15, 20, 25, 30, 40, 45, 50, f.m])].sort((a, b) => a - b).map(m => option(m, `${m} min`, f.m)).join('')}</select>
        </div>${f.h + f.m ? '' : `<p class="muted small-text">Left blank, we'll plan for ${fmtDur(S.settings.dur)}.</p>`}</div>${repeat}`;
    return head(f.id ? 'Edit Task' : 'New Task', backBtn()) + `<div class="body">
        <div class="field"><label for="f-title">Task name</label><input id="f-title" type="text" maxlength="60" placeholder="Enter task name" data-f="title" value="${esc(f.title)}" ${bad('title')}>${err('title')}</div>
        <div class="field"><span class="label">Category</span><div class="chips" role="group" aria-label="Category">${Object.keys(CATS).map(c => `<button class="chip cat c-${c} ${f.cat === c ? 'on' : ''}" aria-pressed="${f.cat === c}" ${act('formCat', c)}>${icon(CAT_ICON[c], 'sm')}${CATS[c]}</button>`).join('')}</div>${err('cat')}</div>
        ${toggle('formFixed', null, fixed, 'Fixed commitment', 'Happens at a set time and never moves')}
        <div style="height:10px"></div>
        ${when}
        <button class="more" ${act('formMore')} aria-expanded="${f.more}"><span>More options${fixed && f.travel && !f.more ? ` <span class="muted small-text" style="font-weight:400">(includes ${fmtDur(f.travel)} travel)</span>` : ''}</span> ${icon('down')}</button>
        ${f.more ? `
            <div class="field"><span class="label">Priority</span>${seg('formPri', [['1', 'Low'], ['2', 'Medium'], ['3', 'High']], String(f.pri))}</div>
            ${toggle('formProt', null, f.prot, 'Protected time', "Keep this time free when plans change")}
            ${fixed ? `<div class="field"><label for="f-tr">Travel time <i>(optional)</i></label><select id="f-tr" data-f="travel">${[0, 5, 10, 15, 20, 30, 60, 90].map(m => option(m, m ? fmtDur(m) : 'None', f.travel)).join('')}</select></div>` : ''}` : ''}
    </div><div class="foot"><button class="btn primary grow" ${act('saveTask')}>${icon('check')}${f.id ? 'Save changes' : 'Save task'}</button></div>`;
};

/* ---------- 3. My Tasks ---------- */
function taskList() {
    return tasksOn(S.taskDate)
        .filter(t => (S.typeFilter === 'both' || t.kind === S.typeFilter) && (!S.catFilter || t.cat === S.catFilter))
        .sort((a, b) => a.kind !== b.kind ? (a.kind === 'flex' ? -1 : 1) : a.kind === 'fixed' ? a.start - b.start : 0);
}
const unfinished = () => S.tasks.filter(t => t.kind === 'flex' && !t.done && t.date <= S.today);

SCREENS.tasks = () => {
    const all = taskList();
    const list = all.filter(t => S.status === 'all' || (S.status === 'done') === t.done);
    const done = all.filter(t => t.done).length;
    const flex = list.filter(t => t.kind === 'flex');
    const carry = S.taskDate === S.today && S.now >= S.settings.workEnd ? unfinished().length : 0;
    const row = t => {
        const i = flex.indexOf(t), name = esc(t.title);
        const late = t.due && !t.done && (S.today > t.due || pastDue(t, t.date, t.start == null ? 0 : endOf(t)));
        return `<article class="card task c-${t.cat} ${t.done ? 'done' : ''}">
            <button class="check" role="checkbox" aria-checked="${t.done}" aria-label="${name} done" ${act('toggleDone', t.id)}><span>${t.done ? icon('check', 'sm') : ''}</span></button>
            <div class="main"><b>${name} <span class="muted dur">(${fmtDur(t.dur)})</span></b>
                <div class="meta">${kindIcon(t, 'sm')}<span>${t.start == null ? 'No time set yet' : fmtRange(t.start, t.dur)}</span></div>
                <div class="meta">${pillCat(t)}${t.kind === 'flex' ? `<span>${PRIORITY[t.pri]} priority</span>` : ''}${t.due ? `<span class="${late ? 'pill warn' : ''}">${late ? 'Was due' : 'Due'} ${t.due === S.today ? 'today' : fmtDate(t.due)}${t.dueTime != null ? `, ${fmtTime(t.dueTime)}` : ''}</span>` : ''}${t.repeat.type !== 'never' ? `<span>${repeatText(t.repeat)}</span>` : ''}</div>
            </div>
            <div class="tools">${t.kind === 'flex' ? iconBtn('up', `Move ${t.title} up`, 'rankUp', t.id, i === 0 ? 'disabled' : '') : '<span></span>'}${iconBtn('edit', `Edit ${t.title}`, 'editTask', t.id)}
                ${t.kind === 'flex' ? iconBtn('down', `Move ${t.title} down`, 'rankDown', t.id, i === flex.length - 1 ? 'disabled' : '') : '<span></span>'}${iconBtn('trash', `Delete ${t.title}`, 'deleteTask', t.id)}</div>
        </article>`;
    };
    return head('My Tasks', '', iconBtn('plus', 'New task', 'newTask')) + `<div class="body">
        ${seg('status', [['all', 'All'], ['pending', 'Pending'], ['done', 'Done']], S.status)}
        ${dateNav(S.taskDate, 'taskDay')}
        <div class="progress" role="progressbar" aria-label="Tasks done" aria-valuenow="${done}" aria-valuemax="${all.length}"><div style="width:${all.length ? done / all.length * 100 : 0}%"></div></div>
        <div class="between small-text muted"><span>${flex.length > 1 ? 'Priority: rearrange with arrows' : ''}</span><span>Done ${done} of ${all.length}</span></div>
        ${flex.length > 1 ? '<p class="section">Top priority</p>' : '<div style="height:14px"></div>'}
        ${list.map(row).join('') || `<p class="empty">${all.length ? `No ${S.status} tasks here.` : 'No tasks match this day and these filters.'}</p>`}
        ${flex.length > 1 && flex.length === list.length ? '<p class="section" style="margin-top:4px">Bottom priority</p>' : ''}
        ${carry ? `<button class="btn" style="width:100%" ${act('carry')}>${icon('right')}Move ${plural(carry, 'unfinished task')} to tomorrow</button>` : ''}
    </div>
    <div class="filters"><select data-set="catFilter" aria-label="Category filter">${option('', 'All categories', S.catFilter)}${Object.entries(CATS).map(([v, l]) => option(v, l, S.catFilter)).join('')}</select>
        ${seg('typeFilter', [['flex', 'Flexible'], ['fixed', 'Fixed'], ['both', 'Both']], S.typeFilter)}</div>`;
};

/* ---------- 4. Calendar ---------- */
const calTabs = () => seg('calMode', [['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly']], S.calMode);
const dots = d => {
    const h = tasksOn(d).reduce((n, t) => n + t.dur, 0);
    return `<span class="dots">${'<i></i>'.repeat(h === 0 ? 0 : h < 180 ? 1 : h < 400 ? 2 : 3)}</span>`;
};
const currentAppt = () => timedOn(S.today).find(t => t.kind === 'fixed' && !t.done && t.start <= S.now && S.now <= endOf(t));

function dailyView() {
    const d = S.calDate, sug = suggestions(d), isToday = d === S.today, appt = isToday && currentAppt();
    const rows = timedOn(d).map(t => ({ at: t.start, t }));
    timedOn(d).forEach(t => { if (t.travel) rows.push({ at: t.start - t.travel, travel: t }); });
    dayGaps(d).forEach(g => rows.push({ at: g.start, gap: g }));
    rows.sort((a, b) => a.at - b.at);
    let nowShown = !isToday;
    const nowLine = () => { nowShown = true; return `<div class="nowline" ${appt ? '' : 'id="now"'}><span>${fmtTime(S.now)}</span></div>`; };
    const html = rows.map(r => {
        const t = r.t, line = !nowShown && (r.at >= S.now || (t && endOf(t) > S.now && t === appt)) ? nowLine() : '';
        let box;
        if (r.gap) {
            const g = r.gap, s = sug.get(g.start), len = g.end - g.start;
            const more = gapChoices(d, g).filter(x => x !== s).length;
            box = `<div class="gap ${s ? 'sug' : ''}"><div class="between"><span class="muted">Free · ${fmtDur(len)}</span>${more && !s ? `<button class="link" ${act('gapSheet', `${g.start},${g.end}`)}>Choose a task</button>` : ''}</div>
                ${s ? `<p>${icon('bulb', 'sm')} Suggested: <b>${esc(s.title)} (${fmtDur(s.dur)})</b></p><div class="acts"><button class="btn primary small" ${act('useGap', `${s.id},${g.start}`)}>Add here</button>${more ? `<button class="btn small" ${act('gapSheet', `${g.start},${g.end}`)}>Other tasks</button>` : ''}</div>` : ''}</div>`;
        } else if (r.travel) {
            box = `<div class="travel">${icon('car', 'sm')}Travel to ${esc(r.travel.title)} · ${fmtDur(r.travel.travel)}</div>`;
        } else {
            const now = t === appt, ended = now && S.now >= endOf(t);
            const prompt = ended && !S.lateDismissed.includes(t.id);
            box = `<div class="block c-${t.cat} ${now ? 'now' : ''} ${t.done ? 'done' : ''} ${!now && isToday && endOf(t) <= S.now ? 'past' : ''}" style="min-height:${Math.max(46, Math.min(100, t.dur * 0.7))}px">
                <div class="between"><b>${esc(t.title)} <span class="muted dur">(${fmtDur(t.dur)})</span></b>${kindIcon(t)}</div>
                <span class="small-text muted">${now ? (ended ? `Scheduled to end ${fmtTime(endOf(t))}` : `In progress, ends ${fmtTime(endOf(t))}`) : `until ${fmtTime(endOf(t))}`}${t.done ? ' · Done' : ''}</span>
                ${prompt ? `<div class="late"><div><b>Running late?</b><br><span class="small-text">We can adjust the rest of your day.</span></div>${iconBtn('x', 'Dismiss', 'dismissLate', t.id)}</div>` : ''}
                ${now ? `<div class="acts"><button class="btn small ${prompt ? 'primary' : ''}" ${act('delay', t.id)}>Ran long</button><button class="btn small" ${act('complete', t.id)}>Complete</button></div>` : ''}
            </div>`;
        }
        return `${line}<div class="slot" ${t && t === appt ? 'id="now"' : ''}><span class="t">${fmtTime(r.at)}</span>${box}</div>`;
    }).join('');
    return `${dateNav(d, 'calDay')}<p class="muted small-text" style="text-align:center">Personalized daily plan</p>
        <div class="legend"><span>${icon('lock', 'sm')}Fixed</span><span>${icon('flex', 'sm')}Flexible</span><span>${icon('shield', 'sm')}Protected</span></div>
        ${html || '<p class="empty">Nothing planned for this day.</p>'}${nowShown ? '' : nowLine()}`;
}

function weeklyView() {
    const first = weekStart(S.calDate), days = [0, 1, 2, 3, 4, 5, 6].map(i => addDays(first, i));
    return `<div class="date-nav">${iconBtn('left', 'Previous week', 'calDay', -7)}<b>${fmtDate(first).slice(5)} – ${fmtDateYear(days[6]).slice(5)}</b>${iconBtn('right', 'Next week', 'calDay', 7)}</div>
        <div class="week">${days.map(d => `<button ${act('openDay', d)} class="${d === S.today ? 'today-cell' : ''}" aria-label="${fmtDate(d)}, open daily view">${DAY_LETTERS[weekday(d)]}<b>${toDate(d).getDate()}</b>${dots(d)}</button>`).join('')}</div>
        ${days.map(d => `<p class="section" id="day-${d}">${fmtDateYear(d)}${relDay(d) ? ` · ${relDay(d)}` : ''}</p><div class="card agenda">${timedOn(d).map(t => `<button class="c-${t.cat}" ${act('openDay', d)}><span class="t">${fmtTime(t.start)}<br>${fmtTime(endOf(t))}</span><span class="x"><b>${esc(t.title)}</b><small>${CATS[t.cat]} · ${fmtDur(t.dur)}${t.repeat.type !== 'never' ? ` · ${repeatText(t.repeat)}` : ''}</small></span>${kindIcon(t)}</button>`).join('') || '<p class="muted pad">Nothing planned</p>'}</div>`).join('')}`;
}

function monthlyView() {
    const x = toDate(S.month), days = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(), sel = S.monthSel;
    const items = timedOn(sel);
    return `<div class="date-nav">${iconBtn('left', 'Previous month', 'calMonth', -1)}<b>${MONTHS[x.getMonth()]} ${x.getFullYear()}</b>${iconBtn('right', 'Next month', 'calMonth', 1)}</div>
        <div class="month">${DAY_LETTERS.map(l => `<span>${l}</span>`).join('')}${'<i></i>'.repeat(x.getDay())}${Array.from({ length: days }, (_, i) => { const d = addDays(S.month, i); return `<button ${act('monthSel', d)} class="${d === sel ? 'sel' : ''} ${d === S.today ? 'today-cell' : ''}" aria-label="${fmtDate(d)}" aria-pressed="${d === sel}">${i + 1}${dots(d)}</button>`; }).join('')}</div>
        <p class="muted small-text" style="text-align:center">More dots mean a busier day</p>
        <div class="card day-sum"><b>${fmtDateYear(sel)}</b>${items.map(t => `<div class="line c-${t.cat}">${icon(CAT_ICON[t.cat], 'sm')}<span>${esc(t.title)} · <span class="muted">${fmtRange(t.start, t.dur)}</span></span></div>`).join('') || '<p class="muted">Nothing planned</p>'}
            <button class="btn primary" style="width:100%;margin-top:10px" ${act('openDay', sel)}>View daily schedule</button></div>`;
}

SCREENS.calendar = () => head({ daily: 'Daily Schedule', weekly: 'Weekly Schedule', monthly: 'Calendar' }[S.calMode], '', iconBtn('plus', 'New task', 'newTask')) +
    `<div class="body">${calTabs()}${{ daily: dailyView, weekly: weeklyView, monthly: monthlyView }[S.calMode]()}</div>`;

/* ---------- 5. Lock screen notifications ---------- */
// The text depends on the current plan, so changes made in earlier steps show up here.
function momentNote() {
    const m = MOMENTS.find(x => x.id === S.moment);
    if (!m.setting || !S.settings[m.setting]) return null;
    if (m.id === 'gap') {
        const g = dayGaps(S.today)[0], open = g && g.start === S.now, s = open && suggestions(S.today).get(g.start);
        if (!open) {
            const t = timedOn(S.today).find(x => x.start === S.now && x.kind === 'flex');
            return t ? { title: `Time for: ${t.title}`, text: `${fmtDur(t.dur)}, planned for this gap.`, open: 'gap' } : null;
        }
        return { title: `You have ${fmtDur(g.end - g.start)} free!`, text: s ? `Good time for: ${s.title} (${fmtDur(s.dur)}) before your next appointment.` : 'Open your schedule to choose a task that fits.', open: 'gap' };
    }
    if (m.id === 'late') {
        const a = currentAppt();
        return a && S.now >= endOf(a) && { title: 'Appointment running late?', text: `Your appointment is scheduled to end at ${fmtTime(endOf(a))}. Do you need more time?`, open: 'gap', btns: [['noteDelay', 'Report delay'], ['noteFinished', 'Finished!']] };
    }
    if (m.id === 'break') {
        const g = freeIn(S.today, S.now, 1320)[0];
        if (!g) return null;
        const next = timedOn(S.today).find(t => t.start >= g.end);
        return { title: 'Take time for yourself!', text: `You have ${fmtDur(g.end - g.start)} until ${next ? (next.travel ? `you leave for ${next.title}` : next.title) : 'the end of the day'}. Take a few minutes to read or relax.`, open: 'gap', btns: [['noteBreak', 'Add to schedule'], ['noteDismiss', 'No thanks']] };
    }
    const left = unfinished();
    return left.length
        ? { title: `You have ${plural(left.length, 'unfinished task')}`, text: `Move ${left.map(t => t.title).join(', ')} to tomorrow?`, open: 'wrap', btns: [['noteCarry', 'Yes, move'], ['noteDecide', 'Let me decide']] }
        : { title: 'All done for today!', text: 'Every flexible task is finished. Enjoy your evening.', open: 'wrap' };
}

SCREENS.lock = () => {
    const n = S.lock.note;
    return `<div class="lock">${icon('lock')}<div class="big">${fmtTime(S.now).replace(/ .m/, '')}</div><div>${DAY_LONG[weekday(S.today)]}, ${MONTHS[toDate(S.today).getMonth()]} ${toDate(S.today).getDate()}</div>
        ${n ? `<div class="note"><button class="open" ${act('noteOpen')}><span class="app"><em>${icon('cal', 'sm')}</em><span>IntelliPlan</span>now</span><b>${esc(n.title)}</b><span>${esc(n.text)}</span></button>
            ${n.btns ? `<div class="acts">${n.btns.map(([a, l], i) => `<button class="btn small grow ${i ? '' : 'primary'}" ${act(a)}>${l}</button>`).join('')}</div>` : ''}</div>` : '<p style="margin-top:32px">No new notifications</p>'}
        <button class="unlock" ${act('unlock')}>Swipe up to open</button></div>`;
};

/* ---------- 6. Suggested Changes ---------- */
SCREENS.suggest = () => {
    const { id, min, idx, plan } = S.delay, a = byId(id), o = plan.options[idx], n = plan.options.length;
    const when = (d, s, dur) => `${d === a.date ? '' : `${fmtDate(d)}, `}${fmtRange(s, dur)}`;
    const stays = o ? plan.later.filter(t => !o.moves.some(m => m.id === t.id)) : [];
    return head('Suggested Changes', backBtn(), iconBtn('x', 'Close', 'keepOriginal')) + `<div class="body">
        <div class="card pad"><div class="between"><b>${icon('clock', 'sm')} ${min}-minute delay</b>${kindIcon(a)}</div>
            <p>${esc(a.title)}</p><p><s class="muted">${fmtRange(a.start, a.dur)}</s> &nbsp;<b>${fmtRange(a.start, a.dur + min)}</b></p></div>
        ${plan.clashes.length ? `<p class="notice">This runs into ${plan.clashes.map(t => `${esc(t.title)} at ${fmtTime(t.start)}`).join(' and ')}. Fixed and protected times are never moved, so you may need to adjust it yourself.</p>` : ''}
        ${!o ? '<p class="notice">We could not find another free time for the tasks this affects. Keep the original plan, or edit the tasks yourself.</p>' : `
        <div class="opt-nav">${n > 1 ? iconBtn('left', 'Previous option', 'optNav', -1) : ''}<div><b>Option ${idx + 1} of ${n}</b>${idx === 0 && n > 1 ? ' <span class="pill cat c-home" style="--c:var(--primary-dark);--cs:var(--primary-soft)">Recommended</span>' : ''}<br>${o.moves.length ? o.title : 'Just extend the appointment'}</div>${n > 1 ? iconBtn('right', 'Next option', 'optNav', 1) : ''}</div>
        ${o.moves.length ? `<p class="muted small-text" style="text-align:center">${o.why}</p>` : ''}
        <p class="section">What moves (${o.moves.length})</p>
        ${o.moves.map(m => { const t = byId(m.id), late = pastDue(t, m.date, m.start + t.dur); return `<div class="card move c-${t.cat}"><div class="between"><b>${esc(t.title)} <span class="muted dur">(${fmtDur(t.dur)})</span></b>${kindIcon(t)}</div><div class="times"><s>${fmtRange(t.start, t.dur)}</s>${icon('right', 'sm')}<b>${when(m.date, m.start, t.dur)}</b></div>${late ? `<span class="pill warn">After its due date (${fmtDate(t.due)})</span>` : ''}</div>`; }).join('') || '<p class="muted">Nothing else needs to change.</p>'}
        <p class="section">What stays the same</p>
        <div class="card">${stays.map(t => `<div class="stay c-${t.cat}">${kindIcon(t, 'sm')}<span>${esc(t.title)}</span><small class="muted">${fmtRange(t.start, t.dur)}</small></div>`).join('') || '<p class="muted pad">Nothing else is planned today.</p>'}</div>`}
    </div><div class="foot"><button class="btn grow" ${act('keepOriginal')}>Keep original</button>${o ? `<button class="btn primary grow" ${act('acceptPlan')}>${icon('check')}Accept</button>` : ''}</div>`;
};

/* ---------- 7. Delay Report ---------- */
SCREENS.delay = () => {
    const { id, min } = S.delay, a = byId(id);
    return head('Delay Report', backBtn(), iconBtn('x', 'Close', 'keepOriginal')) + `<div class="body">
        <p class="section">Appointment running late</p>
        <div class="card pad"><div class="between"><b>${esc(a.title)}</b>${kindIcon(a)}</div><span class="muted">${fmtRange(a.start, a.dur)}</span></div>
        <p class="section">How much time do you need?</p>
        <div class="row delay-chips">${[5, 10, 15, 30].map(m => `<button class="chip ${m === min ? 'on' : ''}" aria-pressed="${m === min}" ${act('delayMin', m)}>+${m} min</button>`).join('')}</div>
        <div class="card new-end"><span>New expected end time</span><b>${fmtTime(endOf(a) + min)}</b></div>
    </div><div class="foot"><button class="btn primary grow" ${act('suggest')}>Suggest changes</button></div>`;
};

/* ---------- 8. Profile & Settings ---------- */
SCREENS.profile = () => {
    const s = S.settings, sel = (k, label, opts) => `<div class="field"><label for="s-${k}">${label}</label><select id="s-${k}" data-setting="${k}">${opts.map(([v, l]) => option(v, l, k === 'hours' ? `${s.workStart}-${s.workEnd}` : s[k])).join('')}</select></div>`;
    const initials = s.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
    return head('Profile & Settings') + `<div class="body">
        <div class="card person"><span class="avatar">${esc(initials)}</span><div class="n"><b>${esc(s.name)}</b></div>${iconBtn('edit', 'Edit name', 'sheet', 'name')}</div>
        <button class="card menu-card" style="margin-top:12px" ${act('sheet', 'import')}><span class="ic">${icon('import')}</span><div><b>Import tasks or calendar</b><span class="muted small-text">${Object.values(s.sources).filter(Boolean).length} of 3 connected</span></div>${icon('right')}</button>
        <p class="section">Planning preferences</p>
        <div class="card group">
            <div class="row">${sel('hours', 'Work hours', [['420-900', '7 am – 3 pm'], ['480-1020', '8 am – 5 pm'], ['540-1020', '9 am – 5 pm'], ['600-1080', '10 am – 6 pm']])}
            ${sel('travel', 'Default travel', [0, 5, 10, 15, 20, 30, 60].map(m => [m, m ? fmtDur(m) : 'None']))}</div>
            ${sel('order', 'Scheduling priority', [['smart', 'Smart mode'], ['both', 'Deadline + priority'], ['deadline', 'Earliest deadline first'], ['priority', 'Highest priority first'], ['short', 'Shortest task first']])}
            ${sel('dur', 'Default task duration', [15, 30, 45, 60].map(m => [m, fmtDur(m)]))}
            ${toggle('setting', 'auto', s.auto, 'Auto-schedule', 'Find a time for new flexible tasks')}
            ${toggle('setting', 'prot', s.prot, 'Protected time', 'Never move protected time when plans change')}
        </div>
        <p class="section">Notifications</p>
        <div class="card group">${toggle('setting', 'remind', s.remind, 'Task reminders')}${toggle('setting', 'late', s.late, 'Running late alerts')}${toggle('setting', 'free', s.free, 'Free-time suggestions')}</div>
    </div>`;
};

/* ---------- Sheets ---------- */
const SHEETS = {
    menu: () => `<div class="drawer" role="dialog" aria-label="Menu"><h3>IntelliPlan</h3>${[
        ['openDay', S.today, 'cal', "Today's schedule"], ['menuCal', 'weekly', 'cal', 'This week'], ['menuCal', 'monthly', 'cal', 'This month'],
        ['openTasks', S.today, 'tasks', 'My Tasks'], ['sheet', 'import', 'import', 'Import tasks or calendar'], ['nav', 'profile', 'user', 'Profile & Settings']]
        .map(([a, v, ic, l]) => `<button class="list-btn" ${act(a, v)}>${icon(ic)}<div>${l}</div></button>`).join('')}</div>`,
    notes: () => sheet('Notifications', S.notes.map((n, i) => `<button class="list-btn" ${act('noteFromList', i)}>${icon('bell')}<div><b>${esc(n.title)}</b><br><span class="muted small-text">${esc(n.when)} · ${esc(n.text)}</span></div></button>`).join('') || '<p class="empty">You have no notifications.</p>'),
    name: () => sheet('Edit name', `<div class="field"><label for="name-in">Name</label><input id="name-in" type="text" maxlength="40" value="${esc(S.settings.name)}"></div><button class="btn primary" style="width:100%" ${act('saveName')}>Save</button>`),
    import: () => sheet('Import tasks or calendar', [['clinic', 'Clinic calendar', 'Patient appointments'], ['notes', 'Phone notes', 'Adds 2 tasks from your to-do note'], ['google', 'Google Calendar', 'Adds a parent-teacher meeting']]
        .map(([k, l, h]) => S.settings.sources[k]
            ? `<div class="list-btn">${icon('check')}<div><b>${l}</b><br><span class="muted small-text">Connected</span></div></div>`
            : `<div class="list-btn">${icon('import')}<div><b>${l}</b><br><span class="muted small-text">${h}</span></div><button class="btn small" ${act('connect', k)}>Connect</button></div>`).join('')),
    gap: () => {
        const g = S.sheet.gap;
        return sheet('Tasks that fit', `<p class="muted">${fmtRange(g.start, g.end - g.start)} · ${fmtDur(g.end - g.start)} free</p>${gapChoices(S.calDate, g).map(t => `<button class="list-btn c-${t.cat}" ${act('useGap', `${t.id},${g.start}`)}>${icon(CAT_ICON[t.cat])}<div><b>${esc(t.title)} (${fmtDur(t.dur)})</b><br><span class="muted small-text">${PRIORITY[t.pri]} priority · ${t.start == null ? 'no time set yet' : `now at ${fmtTime(t.start)}`}</span></div>${icon('plus')}</button>`).join('')}`);
    },
    remove: () => {
        const t = byId(S.sheet.id);
        return sheet('Delete repeating task?', `<p class="muted" style="margin-bottom:14px">${esc(t.title)} · ${repeatText(t.repeat)}</p><div style="display:grid;gap:10px"><button class="btn" ${act('removeOne', t.id)}>Only ${fmtDate(t.date)}</button><button class="btn" ${act('removeAll', t.id)}>This and all later ones</button></div>`);
    },
};
const sheet = (title, html) => `<div class="sheet" role="dialog" aria-label="${title}"><div class="between"><h3>${title}</h3>${iconBtn('x', 'Close', 'closeSheet')}</div>${html}</div>`;
