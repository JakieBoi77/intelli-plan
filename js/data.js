const CATS = { work: 'Work', home: 'Home', personal: 'Personal' };
const PRIORITY = { 1: 'Low', 2: 'Medium', 3: 'High' };
const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SUNDAY = '2026-11-29';
const MONDAY = '2026-11-30';

const atTime = (hour, minute = 0) => hour * 60 + minute;
const NOON = atTime(12);
const MINUTES_PER_DAY = atTime(24);
const LAST_MINUTE_OF_DAY = MINUTES_PER_DAY - 1;

const pad = n => String(n).padStart(2, '0');
const toDate = isoDate => new Date(isoDate + 'T12:00:00');
const toIsoDate = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const daysInMonth = date => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();

function addDays(isoDate, days) {
    const date = toDate(isoDate);
    date.setDate(date.getDate() + days);
    return toIsoDate(date);
}

function addMonths(isoDate, months) {
    const date = toDate(isoDate);
    const dayOfMonth = date.getDate();
    date.setDate(1);
    date.setMonth(date.getMonth() + months);
    date.setDate(Math.min(dayOfMonth, daysInMonth(date)));
    return toIsoDate(date);
}

const weekday = isoDate => toDate(isoDate).getDay();
const weekStart = isoDate => addDays(isoDate, -((weekday(isoDate) + 6) % 7));

function fmtDate(isoDate) {
    const date = toDate(isoDate);
    return `${DAY_SHORT[date.getDay()]}, ${MONTHS[date.getMonth()].slice(0, 3)} ${date.getDate()}`;
}

const fmtDateYear = isoDate => `${fmtDate(isoDate)}, ${isoDate.slice(0, 4)}`;
const fmtClock = minutes => `${Math.floor(minutes / 60) % 12 || 12}:${pad(minutes % 60)}`;
const fmtTime = minutes => `${fmtClock(minutes)} ${minutes % MINUTES_PER_DAY < NOON ? 'am' : 'pm'}`;
const fmtRange = (start, dur) => `${fmtTime(start)} – ${fmtTime(start + dur)}`;

function fmtDur(minutes) {
    if (minutes < 60) return `${minutes} min`;
    const hours = `${Math.floor(minutes / 60)} h`;
    return minutes % 60 ? `${hours} ${minutes % 60} min` : hours;
}

function toMin(hhmm) {
    const [hours, minutes] = hhmm.split(':').map(Number);
    return atTime(hours, minutes);
}

const toHHMM = minutes => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

let nextId = 1;

function makeTask(fields) {
    return {
        id: nextId++,
        title: '',
        category: 'work',
        kind: 'flex',
        date: null,
        start: null,
        dur: 30,
        due: null,
        dueTime: null,
        priority: 1,
        isProtected: false,
        travel: 0,
        repeat: { type: 'never' },
        series: null,
        done: false,
        ...fields,
    };
}

function sampleTasks() {
    const tasks = [];
    const add = fields => tasks.push(makeTask(fields));
    const fixed = (date, title, start, end, fields = {}) =>
        add({ title, date, start, dur: end - start, kind: 'fixed', done: date <= SUNDAY, ...fields });
    const lunch = (date, start) => fixed(date, 'Lunch break', start, start + 30, { category: 'personal', isProtected: true });
    const morningAppointments = date => fixed(date, 'Patient appointments', atTime(8), NOON);
    const afternoonAppointments = date => fixed(date, 'Patient appointments', atTime(13), atTime(16));

    for (let date = '2026-11-02'; date <= '2026-12-18'; date = addDays(date, 1)) {
        const day = DAY_LONG[weekday(date)];
        const isFirstWeekOfMonth = toDate(date).getDate() <= 7;

        if (day === 'Sunday') {
            fixed(date, 'Church', atTime(10), atTime(11, 30), { category: 'personal' });
        } else if (day === 'Saturday') {
            if (isFirstWeekOfMonth) fixed(date, 'Family time at the park', atTime(16), atTime(18), { category: 'home' });
        } else if (date === '2026-12-01') {
            fixed(date, 'Medical conference', atTime(8), NOON);
            lunch(date, NOON);
            afternoonAppointments(date);
        } else if (date !== MONDAY) {
            morningAppointments(date);
            lunch(date, atTime(12, 30));
            afternoonAppointments(date);
        }
    }

    fixed(MONDAY, 'Patient appointments', atTime(8), atTime(9, 30));
    fixed(MONDAY, 'Patient appointments', atTime(10), atTime(11, 30));
    fixed(MONDAY, 'Patient appointment', atTime(11, 30), NOON);
    lunch(MONDAY, atTime(12, 30));
    afternoonAppointments(MONDAY);

    add({ title: 'Meal prep', category: 'home', date: SUNDAY, start: atTime(17), dur: 45, priority: 2, done: true });
    add({ title: 'Review lab results', date: MONDAY, start: atTime(16), dur: 20, due: MONDAY, dueTime: atTime(17), priority: 3 });
    add({ title: 'Call pharmacy', date: MONDAY, start: null, dur: 15, due: MONDAY, priority: 2 });
    add({ title: 'Go to the gym', category: 'personal', date: MONDAY, start: atTime(19), dur: 60, priority: 1, isProtected: true });
    return tasks;
}

const MOMENTS = [
    { id: 'plan', when: 'Sun 9:30 pm', title: 'Plan tomorrow', hint: 'Add a chart review and a 6:00 pm soccer pickup.' },
    { id: 'gap', when: 'Mon 9:30 am', title: 'Use a gap', hint: 'Patients finished on time. Use 30 free minutes.', setting: 'free' },
    { id: 'late', when: 'Mon 12:00 pm', title: 'Fix the schedule', hint: 'An appointment is running 30 minutes late.', setting: 'late' },
    { id: 'break', when: 'Mon afternoon', title: 'Take a break', hint: 'The app finds time for Sarah herself.', setting: 'free' },
    { id: 'wrap', when: 'Mon 10:00 pm', title: 'Wrap up the day', hint: 'Check off work and move the rest to tomorrow.', setting: 'remind' },
];

let state;

function resetState() {
    nextId = 1;
    state = {
        today: SUNDAY,
        now: atTime(21, 30),
        moment: 'plan',
        mondayReady: false,
        tasks: sampleTasks(),
        settings: {
            name: 'Sarah Mitchell',
            workStart: atTime(8),
            workEnd: atTime(17),
            travel: 15,
            order: 'smart',
            dur: 30,
            auto: true,
            protectTime: true,
            remind: true,
            late: true,
            free: true,
            sources: { clinic: true, notes: false, google: false },
        },
        screen: 'home',
        back: [],
        lock: null,
        sheet: null,
        notes: [],
        calMode: 'daily',
        calDate: SUNDAY,
        monthSel: SUNDAY,
        month: '2026-11-01',
        taskDate: SUNDAY,
        status: 'all',
        typeFilter: 'flex',
        catFilter: '',
        draft: null,
        delay: null,
        lateDismissed: [],
    };
}
