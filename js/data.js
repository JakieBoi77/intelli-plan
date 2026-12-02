// Sample data, app state, and date/time helpers.
// Dates are 'YYYY-MM-DD' strings; times are minutes after midnight.

const CATS = { work: 'Work', home: 'Home', personal: 'Personal' };
const PRIORITY = { 1: 'Low', 2: 'Medium', 3: 'High' };
const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SUNDAY = '2026-11-29', MONDAY = '2026-11-30';

const toDate = d => new Date(d + 'T12:00:00');
const pad = n => String(n).padStart(2, '0');
const toIso = x => `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
const addDays = (d, n) => { const x = toDate(d); x.setDate(x.getDate() + n); return toIso(x); };
const addMonths = (d, n) => { // clamps to the last day, e.g. Jan 31 + 1 month = Feb 28
    const x = toDate(d), day = x.getDate();
    x.setDate(1);
    x.setMonth(x.getMonth() + n);
    x.setDate(Math.min(day, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate()));
    return toIso(x);
};
const weekday = d => toDate(d).getDay();
const weekStart = d => addDays(d, -((weekday(d) + 6) % 7));
const fmtDate = d => { const x = toDate(d); return `${DAY_SHORT[x.getDay()]}, ${MONTHS[x.getMonth()].slice(0, 3)} ${x.getDate()}`; };
const fmtDateYear = d => `${fmtDate(d)}, ${d.slice(0, 4)}`;
const fmtTime = m => `${Math.floor(m / 60) % 12 || 12}:${pad(m % 60)} ${m % 1440 < 720 ? 'am' : 'pm'}`;
const fmtRange = (s, dur) => `${fmtTime(s)} – ${fmtTime(s + dur)}`;
const fmtDur = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
const toMin = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const toHHMM = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

let nextId = 1;
function makeTask(o) {
    return {
        id: nextId++, title: '', cat: 'work', kind: 'flex', date: null, start: null, dur: 30,
        due: null, dueTime: null, pri: 1, prot: false, travel: 0,
        repeat: { type: 'never' }, series: null, done: false, ...o,
    };
}

function sampleTasks() {
    const list = [];
    const add = o => list.push(makeTask(o));
    const fixed = (date, title, start, end, o = {}) =>
        add({ title, date, start, dur: end - start, kind: 'fixed', done: date <= SUNDAY, ...o });
    const lunch = (d, s) => fixed(d, 'Lunch break', s, s + 30, { cat: 'personal', prot: true });

    for (let d = '2026-11-02'; d <= '2026-12-18'; d = addDays(d, 1)) {
        const w = weekday(d);
        if (w === 0) { fixed(d, 'Church', 600, 690, { cat: 'personal' }); continue; }
        if (w === 6) {
            if (toDate(d).getDate() < 8) fixed(d, 'Family time at the park', 960, 1080, { cat: 'home' });
            continue;
        }
        if (d === MONDAY) continue;
        if (d === '2026-12-01') { fixed(d, 'Medical conference', 480, 720); lunch(d, 720); }
        else { fixed(d, 'Patient appointments', 480, 720); lunch(d, 750); }
        fixed(d, 'Patient appointments', 780, 960);
    }

    fixed(MONDAY, 'Patient appointments', 480, 570);
    fixed(MONDAY, 'Patient appointments', 600, 690);
    fixed(MONDAY, 'Patient appointment', 690, 720);
    lunch(MONDAY, 750);
    fixed(MONDAY, 'Patient appointments', 780, 960);

    add({ title: 'Meal prep', cat: 'home', date: SUNDAY, start: 1020, dur: 45, pri: 2, done: true });
    add({ title: 'Review lab results', date: MONDAY, start: 960, dur: 20, due: MONDAY, dueTime: 1020, pri: 3 });
    add({ title: 'Call pharmacy', date: MONDAY, start: null, dur: 15, due: MONDAY, pri: 2 });
    add({ title: 'Go to the gym', cat: 'personal', date: MONDAY, start: 1140, dur: 60, pri: 1, prot: true });
    return list;
}

const MOMENTS = [
    { id: 'plan', when: 'Sun 9:30 pm', title: 'Plan tomorrow', hint: 'Add a chart review and a 6:00 pm soccer pickup.' },
    { id: 'gap', when: 'Mon 9:30 am', title: 'Use a gap', hint: 'Patients finished on time. Use 30 free minutes.', setting: 'free' },
    { id: 'late', when: 'Mon 12:00 pm', title: 'Fix the schedule', hint: 'An appointment is running 30 minutes late.', setting: 'late' },
    { id: 'break', when: 'Mon afternoon', title: 'Take a break', hint: 'The app finds time for Sarah herself.', setting: 'free' },
    { id: 'wrap', when: 'Mon 10:00 pm', title: 'Wrap up the day', hint: 'Check off work and move the rest to tomorrow.', setting: 'remind' },
];

let S; // the whole app state
function resetState() {
    nextId = 1;
    S = {
        today: SUNDAY, now: 1290, moment: 'plan', mondayReady: false,
        tasks: sampleTasks(),
        settings: {
            name: 'Sarah Mitchell', workStart: 480, workEnd: 1020, travel: 15, order: 'smart', dur: 30,
            auto: true, prot: true, remind: true, late: true, free: true,
            sources: { clinic: true, notes: false, google: false },
        },
        screen: 'home', back: [], lock: null, sheet: null, notes: [],
        calMode: 'daily', calDate: SUNDAY, monthSel: SUNDAY, month: '2026-11-01',
        taskDate: SUNDAY, status: 'all', typeFilter: 'flex', catFilter: '',
        draft: null, delay: null, lateDismissed: [],
    };
}
