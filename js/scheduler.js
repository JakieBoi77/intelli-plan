// Planning logic: finds free time, suggests tasks for gaps, and proposes new plans after a delay.

const endOf = t => t.start + t.dur;
const byId = id => S.tasks.find(t => t.id === id);
const tasksOn = d => S.tasks.filter(t => t.date === d);
const timedOn = d => tasksOn(d).filter(t => t.start != null).sort((a, b) => a.start - b.start);
// Fixed commitments never move; protected time moves only if the user turns that setting off.
const locked = t => t.kind === 'fixed' || (t.prot && S.settings.prot);
const pastDue = (t, date, end) => !!t.due && (date > t.due || (date === t.due && t.dueTime != null && end > t.dueTime));
const isWeekend = d => [0, 6].includes(weekday(d));

// Work tasks go in work hours; home and personal tasks go outside them.
function windowFor(cat, date) {
    const { workStart, workEnd } = S.settings;
    if (cat === 'work') return isWeekend(date) ? null : [workStart, workEnd];
    return isWeekend(date) ? [540, 1320] : [workEnd, 1320];
}

function freeIn(date, from, to, { except = [], extra = [] } = {}) {
    const busy = timedOn(date).filter(t => !except.includes(t.id)).map(t => [t.start - t.travel, endOf(t)]).concat(extra);
    busy.sort((a, b) => a[0] - b[0]);
    const gaps = [];
    let at = date === S.today ? Math.max(from, S.now) : from;
    for (const [s, e] of busy) {
        if (s >= to) break;
        if (s > at) gaps.push({ start: at, end: s });
        at = Math.max(at, e);
    }
    if (at < to) gaps.push({ start: at, end: to });
    return gaps;
}

function dayGaps(date) {
    if (date < S.today) return [];
    const { workStart, workEnd } = S.settings;
    const parts = isWeekend(date) ? [[540, 1320]] : [[workStart, workEnd], [workEnd, 1320]];
    return parts.flatMap(([a, b]) => freeIn(date, a, b)).filter(g => g.end - g.start >= 10);
}

const dueKey = t => (t.due || '9999') + String(t.dueTime ?? 1440).padStart(4, '0');
const ORDERS = {
    smart: (a, b) => dueKey(a).localeCompare(dueKey(b)) || b.pri - a.pri || a.dur - b.dur,
    both: (a, b) => dueKey(a).localeCompare(dueKey(b)) || b.pri - a.pri,
    deadline: (a, b) => dueKey(a).localeCompare(dueKey(b)),
    priority: (a, b) => b.pri - a.pri,
    short: (a, b) => a.dur - b.dur,
};

const fitsGap = (t, date, gap) => {
    const w = windowFor(t.cat, date);
    return w && gap.start >= w[0] && gap.start + t.dur <= Math.min(gap.end, w[1]);
};

// Pairs each free gap with at most one task that has no time yet.
function suggestions(date, except = []) {
    const waiting = S.tasks.filter(t => !except.includes(t.id) && t.kind === 'flex' && !t.done && t.start == null && t.date <= date).sort(ORDERS[S.settings.order]);
    const result = new Map();
    for (const gap of dayGaps(date)) {
        const i = waiting.findIndex(t => fitsGap(t, date, gap));
        if (i >= 0) result.set(gap.start, waiting.splice(i, 1)[0]);
    }
    return result;
}

// Everything that could be done in a gap: tasks with no time yet, plus movable ones planned for later.
const gapChoices = (date, gap) => S.tasks
    .filter(t => t.kind === 'flex' && !t.done && fitsGap(t, date, gap) &&
        (t.start == null ? t.date <= date : t.date === date && t.start > gap.start && !locked(t)))
    .sort(ORDERS[S.settings.order]);

function findSlot(t, date, { from = 0, window, keepSuggested, ...opts } = {}) {
    const w = window || windowFor(t.cat, date);
    if (!w || date < S.today) return null;
    const to = t.due === date && t.dueTime != null ? Math.min(w[1], t.dueTime) : w[1];
    const taken = keepSuggested ? suggestions(date, opts.except) : new Map();
    const gap = freeIn(date, Math.max(w[0], from), to, opts).find(g => g.end - g.start >= t.dur && !taken.has(g.start));
    return gap ? gap.start : null;
}

// Gives a flexible task the first suitable time between two dates.
function autoPlace(t, first, last) {
    t.start = null;
    t.date = first;
    if (!S.settings.auto) return false;
    for (let d = first; d <= last; d = addDays(d, 1)) {
        const s = findSlot(t, d, { except: [t.id], keepSuggested: true });
        if (s != null) { t.date = d; t.start = s; return true; }
    }
    return false;
}

// Moves flexible tasks out of the way of a new fixed commitment.
function makeRoom(f) {
    const s = f.start - f.travel, e = endOf(f);
    const hit = timedOn(f.date).filter(t => t.id !== f.id && !locked(t) && !t.done && t.start < e && endOf(t) > s);
    hit.forEach(t => autoPlace(t, t.date, t.date));
    return hit;
}

function repeatDates(first, r) {
    if (r.type === 'never') return [first];
    const long = r.type === 'yearly' || r.type === 'monthly' || (r.type === 'custom' && r.unit === 'months');
    const last = addDays(first, long ? 400 : 84), out = [];
    for (let i = 0; i < 500; i++) {
        let d;
        if (r.type === 'daily') d = addDays(first, i);
        else if (r.type === 'weekly') {
            d = addDays(first, i);
            if (d <= last && !r.days.includes(weekday(d))) continue;
        }
        else if (r.type === 'monthly') d = addMonths(first, i);
        else if (r.type === 'yearly') d = addMonths(first, i * 12);
        else d = r.unit === 'months' ? addMonths(first, i * r.every) : addDays(first, i * r.every * (r.unit === 'weeks' ? 7 : 1));
        if (d > last) break;
        out.push(d);
    }
    return out;
}

// Builds up to three ways to recover from an appointment that runs `delay` minutes long.
function buildOptions(appt, delay) {
    const d = appt.date, end = endOf(appt), newEnd = end + delay;
    const later = timedOn(d).filter(t => t.id !== appt.id && !t.done && endOf(t) > end);
    const displaced = later.filter(t => !locked(t) && t.start < newEnd);
    const clashes = later.filter(t => locked(t) && t.start - t.travel < newEnd);
    const skip = [appt.id, ...displaced.map(t => t.id)];

    const plan = place => {
        const extra = [[appt.start - appt.travel, newEnd]], moves = [];
        for (const t of displaced) {
            const p = place(t, { except: skip, extra });
            if (!p) return null;
            moves.push({ id: t.id, ...p });
            if (p.date === d) extra.push([p.start, p.start + t.dur]);
        }
        return { moves, extra };
    };
    const sameDay = window => (t, o) => {
        const start = findSlot(t, d, { ...o, from: newEnd, window });
        return start == null ? null : { date: d, start };
    };
    const anotherDay = () => {
        const taken = {};
        return (t, o) => {
            for (let i = 1; i <= 4; i++) {
                const date = addDays(d, i), start = findSlot(t, date, { except: o.except, extra: taken[date] || [] });
                if (start == null) continue;
                (taken[date] = taken[date] || []).push([start, start + t.dur]);
                return { date, start };
            }
            return null;
        };
    };

    const options = [];
    const add = (title, why, p) => { if (p) options.push({ title, why, moves: p.moves }); };
    add('Fit it in later today', 'Stays inside your usual hours with the fewest changes.', plan(sameDay()));
    if (displaced.length) {
        const eve = plan(sameDay([1200, 1320]));
        if (eve) {
            // Open up a break after the last patient when a later work task can start 30 minutes later.
            const shift = later.find(t => !locked(t) && !displaced.includes(t) && t.cat === 'work' && t.start >= 900 &&
                findSlot(t, d, { from: t.start + 30, except: [...skip, t.id], extra: eve.extra }) === t.start + 30);
            if (shift) eve.moves.push({ id: shift.id, date: d, start: shift.start + 30 });
            add('Finish it this evening', shift ? 'Gives you a break after your last patient.' : 'Keeps the rest of your day as it is.', eve);
        }
        add('Move it to another day', 'Frees up the rest of today.', plan(anotherDay()));
    }
    options.forEach(o => { o.late = o.moves.some(m => pastDue(byId(m.id), m.date, m.start + byId(m.id).dur)); });
    options.sort((a, b) => a.late - b.late); // options that meet every due date come first
    return { newEnd, later, clashes, options };
}
