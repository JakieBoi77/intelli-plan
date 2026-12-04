const DAY_START = atTime(9);
const DAY_END = atTime(22);
const EVENING_START = atTime(20);
const LATE_AFTERNOON = atTime(15);
const SHORTEST_USEFUL_GAP = 10;
const BREAK_LENGTH = 30;
const DAYS_TO_TRY_MOVING = 4;

const endOf = task => task.start + task.dur;
const gapLength = gap => gap.end - gap.start;
const byId = id => state.tasks.find(t => t.id === id);
const tasksOn = date => state.tasks.filter(t => t.date === date);
const timedOn = date => tasksOn(date).filter(t => t.start != null).sort((a, b) => a.start - b.start);
const isImmovable = task => task.kind === 'fixed' || (task.isProtected && state.settings.protectTime);
const isWeekend = date => [0, 6].includes(weekday(date));

function pastDue(task, date, end) {
    if (!task.due) return false;
    const endsAfterDueTime = date === task.due && task.dueTime != null && end > task.dueTime;
    return date > task.due || endsAfterDueTime;
}

function allowedHours(category, date) {
    const { workStart, workEnd } = state.settings;
    if (isWeekend(date)) return category === 'work' ? null : [DAY_START, DAY_END];
    return category === 'work' ? [workStart, workEnd] : [workEnd, DAY_END];
}

function freeIn(date, from, to, { ignoring = [], alsoBusy = [] } = {}) {
    const busy = timedOn(date)
        .filter(t => !ignoring.includes(t.id))
        .map(t => [t.start - t.travel, endOf(t)])
        .concat(alsoBusy)
        .sort((a, b) => a[0] - b[0]);

    const gaps = [];
    let freeFrom = date === state.today ? Math.max(from, state.now) : from;
    for (const [busyStart, busyEnd] of busy) {
        if (busyStart >= to) break;
        if (busyStart > freeFrom) gaps.push({ start: freeFrom, end: busyStart });
        freeFrom = Math.max(freeFrom, busyEnd);
    }
    if (freeFrom < to) gaps.push({ start: freeFrom, end: to });
    return gaps;
}

function dayGaps(date) {
    if (date < state.today) return [];
    const { workStart, workEnd } = state.settings;
    const periods = isWeekend(date) ? [[DAY_START, DAY_END]] : [[workStart, workEnd], [workEnd, DAY_END]];
    return periods
        .flatMap(([from, to]) => freeIn(date, from, to))
        .filter(gap => gapLength(gap) >= SHORTEST_USEFUL_GAP);
}

const dueSortKey = task => (task.due || '9999') + String(task.dueTime ?? MINUTES_PER_DAY).padStart(4, '0');
const earliestDue = (a, b) => dueSortKey(a).localeCompare(dueSortKey(b));
const highestPriority = (a, b) => b.priority - a.priority;
const shortest = (a, b) => a.dur - b.dur;

const TASK_ORDERS = {
    smart: (a, b) => earliestDue(a, b) || highestPriority(a, b) || shortest(a, b),
    both: (a, b) => earliestDue(a, b) || highestPriority(a, b),
    deadline: earliestDue,
    priority: highestPriority,
    short: shortest,
};
const inPreferredOrder = (a, b) => TASK_ORDERS[state.settings.order](a, b);

function fitsGap(task, date, gap) {
    const hours = allowedHours(task.category, date);
    if (!hours) return false;
    const [earliest, latest] = hours;
    return gap.start >= earliest && gap.start + task.dur <= Math.min(gap.end, latest);
}

const isUnscheduledFlexTask = task => task.kind === 'flex' && !task.done && task.start == null;

function suggestedTaskByGap(date, ignoring = []) {
    const waiting = state.tasks
        .filter(t => isUnscheduledFlexTask(t) && t.date <= date && !ignoring.includes(t.id))
        .sort(inPreferredOrder);

    const suggestions = new Map();
    for (const gap of dayGaps(date)) {
        const i = waiting.findIndex(t => fitsGap(t, date, gap));
        if (i >= 0) suggestions.set(gap.start, waiting.splice(i, 1)[0]);
    }
    return suggestions;
}

function couldMoveIntoGap(task, date, gap) {
    if (task.start == null) return task.date <= date;
    return task.date === date && task.start > gap.start && !isImmovable(task);
}

const tasksThatFitGap = (date, gap) => state.tasks
    .filter(t => t.kind === 'flex' && !t.done && fitsGap(t, date, gap) && couldMoveIntoGap(t, date, gap))
    .sort(inPreferredOrder);

function findSlot(task, date, { from = 0, hours, keepSuggestionsFree, ...freeOptions } = {}) {
    const allowed = hours || allowedHours(task.category, date);
    if (!allowed || date < state.today) return null;

    const [earliest, latest] = allowed;
    const hasDueTimeToday = task.due === date && task.dueTime != null;
    const until = hasDueTimeToday ? Math.min(latest, task.dueTime) : latest;
    const reserved = keepSuggestionsFree ? suggestedTaskByGap(date, freeOptions.ignoring) : new Map();
    const gap = freeIn(date, Math.max(earliest, from), until, freeOptions)
        .find(g => gapLength(g) >= task.dur && !reserved.has(g.start));
    return gap ? gap.start : null;
}

function autoPlace(task, firstDate, lastDate) {
    task.start = null;
    task.date = firstDate;
    if (!state.settings.auto) return false;

    for (let date = firstDate; date <= lastDate; date = addDays(date, 1)) {
        const start = findSlot(task, date, { ignoring: [task.id], keepSuggestionsFree: true });
        if (start != null) {
            task.date = date;
            task.start = start;
            return true;
        }
    }
    return false;
}

function makeRoomFor(commitment) {
    const from = commitment.start - commitment.travel;
    const to = endOf(commitment);
    const overlapping = timedOn(commitment.date).filter(t =>
        t.id !== commitment.id && !isImmovable(t) && !t.done && t.start < to && endOf(t) > from);
    overlapping.forEach(t => autoPlace(t, t.date, t.date));
    return overlapping;
}

const repeatsMonthlyOrLonger = repeat =>
    ['monthly', 'yearly'].includes(repeat.type) || (repeat.type === 'custom' && repeat.unit === 'months');

function nthRepeat(first, repeat, n) {
    switch (repeat.type) {
        case 'daily':
        case 'weekly':
            return addDays(first, n);
        case 'monthly':
            return addMonths(first, n);
        case 'yearly':
            return addMonths(first, 12 * n);
        case 'custom':
            if (repeat.unit === 'months') return addMonths(first, n * repeat.every);
            return addDays(first, n * repeat.every * (repeat.unit === 'weeks' ? 7 : 1));
    }
}

function repeatDates(first, repeat) {
    if (repeat.type === 'never') return [first];

    const last = addDays(first, repeatsMonthlyOrLonger(repeat) ? 400 : 12 * 7);
    const dates = [];
    for (let n = 0; n < 500; n++) {
        const date = nthRepeat(first, repeat, n);
        if (date > last) break;
        if (repeat.type === 'weekly' && !repeat.days.includes(weekday(date))) continue;
        dates.push(date);
    }
    return dates;
}

function recoveryOptions(appt, delay) {
    const date = appt.date;
    const newEnd = endOf(appt) + delay;
    const later = timedOn(date).filter(t => t.id !== appt.id && !t.done && endOf(t) > endOf(appt));
    const displaced = later.filter(t => !isImmovable(t) && t.start < newEnd);
    const clashes = later.filter(t => isImmovable(t) && t.start - t.travel < newEnd);
    const ignoring = [appt.id, ...displaced.map(t => t.id)];

    const planWith = findTime => {
        const alsoBusy = [[appt.start - appt.travel, newEnd]];
        const moves = [];
        for (const task of displaced) {
            const slot = findTime(task, { ignoring, alsoBusy });
            if (!slot) return null;
            moves.push({ id: task.id, ...slot });
            if (slot.date === date) alsoBusy.push([slot.start, slot.start + task.dur]);
        }
        return { moves, alsoBusy };
    };

    const laterToday = hours => (task, options) => {
        const start = findSlot(task, date, { ...options, from: newEnd, hours });
        return start == null ? null : { date, start };
    };

    const onAnotherDay = () => {
        const bookedByDate = {};
        return (task, { ignoring }) => {
            for (let i = 1; i <= DAYS_TO_TRY_MOVING; i++) {
                const day = addDays(date, i);
                const booked = bookedByDate[day] || [];
                const start = findSlot(task, day, { ignoring, alsoBusy: booked });
                if (start == null) continue;
                bookedByDate[day] = [...booked, [start, start + task.dur]];
                return { date: day, start };
            }
            return null;
        };
    };

    const breakAfterLastPatient = alsoBusy => {
        const canStartLater = t => {
            const laterStart = t.start + BREAK_LENGTH;
            return findSlot(t, date, { from: laterStart, ignoring: [...ignoring, t.id], alsoBusy }) === laterStart;
        };
        const task = later.find(t => !isImmovable(t) && !displaced.includes(t) &&
            t.category === 'work' && t.start >= LATE_AFTERNOON && canStartLater(t));
        return task && { id: task.id, date, start: task.start + BREAK_LENGTH };
    };

    const options = [];
    const addOption = (title, why, plan) => {
        if (plan) options.push({ title, why, moves: plan.moves });
    };

    addOption('Fit it in later today', 'Stays inside your usual hours with the fewest changes.', planWith(laterToday()));
    if (displaced.length) {
        const evening = planWith(laterToday([EVENING_START, DAY_END]));
        if (evening) {
            const breakMove = breakAfterLastPatient(evening.alsoBusy);
            if (breakMove) evening.moves.push(breakMove);
            const why = breakMove ? 'Gives you a break after your last patient.' : 'Keeps the rest of your day as it is.';
            addOption('Finish it this evening', why, evening);
        }
        addOption('Move it to another day', 'Frees up the rest of today.', planWith(onAnotherDay()));
    }

    const missesADueDate = option => option.moves.some(move => {
        const task = byId(move.id);
        return pastDue(task, move.date, move.start + task.dur);
    });
    options.sort((a, b) => missesADueDate(a) - missesADueDate(b));
    return { newEnd, later, clashes, options };
}
