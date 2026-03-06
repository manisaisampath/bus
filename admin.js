// === admin.js — Attendance management & analytics ===

// Local date helper — avoids UTC timezone shift (important for IST users)
function localDateStr(date) {
    const d = date || new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

const STUDENTS = [
    { roll: '23331A4201', name: 'Arjun Sharma' }, { roll: '23331A4202', name: 'Priya Reddy' },
    { roll: '23331A4203', name: 'Rahul Kumar' }, { roll: '23331A4204', name: 'Sneha Patel' },
    { roll: '23331A4205', name: 'Vikram Singh' }, { roll: '23331A4206', name: 'Ananya Rao' },
    { roll: '23331A4207', name: 'Karthik Nair' }, { roll: '23331A4208', name: 'Divya Menon' },
    { roll: '23331A4209', name: 'Rohan Gupta' }, { roll: '23331A4210', name: 'Pooja Iyer' },
    { roll: '23331A4211', name: 'Aditya Verma' }, { roll: '23331A4212', name: 'Lakshmi Devi' },
    { roll: '23331A4213', name: 'Sanjay Yadav' }, { roll: '23331A4214', name: 'Meera Krishnan' },
    { roll: '23331A4215', name: 'Nikhil Tiwari' }, { roll: '23331A4216', name: 'Kavitha Bose' },
    { roll: '23331A4217', name: 'Suresh Babu' }, { roll: '23331A4218', name: 'Deepa Raj' },
    { roll: '23331A4219', name: 'Manish Joshi' }, { roll: '23331A4220', name: 'Asha Nair' },
    { roll: '23331A4221', name: 'Tarun Mehta' }, { roll: '23331A4222', name: 'Sunita Pillai' },
    { roll: '23331A4223', name: 'Abhishek Das' }, { roll: '23331A4224', name: 'Geeta Chopra' },
    { roll: '23331A4225', name: 'Rajesh Varma' }, { roll: '23331A4226', name: 'Nandini Kumar' },
    { roll: '23331A4227', name: 'Siddharth Rao' }, { roll: '23331A4228', name: 'Preethi Murthy' },
    { roll: '23331A4229', name: 'Ganesh Prasad' }, { roll: '23331A4230', name: 'Swathi Reddy' }
];

let todayMap = {}; // roll → 'present'|'absent'|null
let attendanceRecords = {}; // "YYYY-MM-DD_roll" → record
let donutChart = null;

const today = localDateStr();

async function initAdmin() {
    const ok = await requireAuth('admin');
    if (!ok) return;
    document.getElementById('today-date').textContent = new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    await loadTodayAttendance();
    renderAttendanceTable();
    updateStats();
}

// ============= TODAY TAB =============

async function loadTodayAttendance() {
    const { data } = await db.from('attendance').select('*').eq('date', today);
    if (data) {
        data.forEach(r => { todayMap[r.roll_no] = r.status; });
    }
}

function renderAttendanceTable() {
    const tbody = document.getElementById('att-body');
    tbody.innerHTML = '';
    STUDENTS.forEach((s, i) => {
        const status = todayMap[s.roll] || null;
        const row = document.createElement('tr');
        row.id = `row-${s.roll}`;
        row.innerHTML = `
      <td class="att-row-num">${i + 1}</td>
      <td><code style="font-size:.82rem;color:var(--primary)">${s.roll}</code></td>
      <td style="font-weight:500">${s.name}</td>
      <td id="status-${s.roll}">
        ${status ? `<span class="badge badge-${status}">${status === 'present' ? '✅ Present' : '❌ Absent'}</span>` : '<span style="color:var(--muted);font-size:.8rem">Not marked</span>'}
      </td>
      <td>
        <div style="display:flex;gap:6px">
          <button class="btn-present ${status === 'present' ? 'sel' : ''}" id="p-${s.roll}" onclick="setStatus('${s.roll}','present')">✅ Present</button>
          <button class="btn-absent ${status === 'absent' ? 'sel' : ''}" id="a-${s.roll}" onclick="setStatus('${s.roll}','absent')">❌ Absent</button>
        </div>
      </td>`;
        tbody.appendChild(row);
    });
}

function setStatus(roll, status) {
    todayMap[roll] = status;
    // Update badge
    const statusCell = document.getElementById('status-' + roll);
    statusCell.innerHTML = `<span class="badge badge-${status}">${status === 'present' ? '✅ Present' : '❌ Absent'}</span>`;
    // Update button styles
    document.getElementById('p-' + roll).className = 'btn-present' + (status === 'present' ? ' sel' : '');
    document.getElementById('a-' + roll).className = 'btn-absent' + (status === 'absent' ? ' sel' : '');
    updateStats();
}

function markAll(status) {
    STUDENTS.forEach(s => setStatus(s.roll, status));
}

function clearAll() {
    STUDENTS.forEach(s => { todayMap[s.roll] = null; });
    renderAttendanceTable();
    updateStats();
}

function updateStats() {
    const present = STUDENTS.filter(s => todayMap[s.roll] === 'present').length;
    const absent = STUDENTS.filter(s => todayMap[s.roll] === 'absent').length;
    document.getElementById('s-present').textContent = present;
    document.getElementById('s-absent').textContent = absent;
    const marked = present + absent;
    document.getElementById('s-pct').textContent = marked > 0 ? Math.round(present / marked * 100) + '%' : '—';
    document.getElementById('save-info').textContent =
        `${present} Present · ${absent} Absent · ${30 - marked} Unmarked`;
}

async function saveAttendance() {
    showToast('Saving attendance…', 'info');
    const upserts = STUDENTS
        .filter(s => todayMap[s.roll])
        .map(s => ({ roll_no: s.roll, student_name: s.name, date: today, status: todayMap[s.roll] }));

    if (upserts.length === 0) { showToast('Nothing to save — mark attendance first', 'error'); return; }

    // We need student UUIDs - fetch them
    const { data: profiles } = await db.from('student_profiles').select('id, roll_no');
    const idMap = {};
    if (profiles) profiles.forEach(p => { idMap[p.roll_no] = p.id; });

    const rows = upserts
        .filter(u => idMap[u.roll_no])
        .map(u => ({ student_id: idMap[u.roll_no], roll_no: u.roll_no, student_name: u.student_name, date: u.date, status: u.status, updated_at: new Date().toISOString() }));

    const { error } = await db.from('attendance').upsert(rows, { onConflict: 'student_id,date' });
    if (error) { showToast('Error saving: ' + error.message, 'error'); return; }
    showToast(`✅ Saved attendance for ${rows.length} students!`, 'success');
}

// ============= 30-DAY GRID TAB =============

async function loadGridData() {
    const end = new Date();
    const start = new Date(); start.setDate(start.getDate() - 29);
    const startStr = localDateStr(start);

    const { data, error } = await db.from('attendance').select('*').gte('date', startStr).order('date');
    attendanceRecords = {};
    if (error) showToast('Grid error: ' + error.message, 'error');
    if (data) data.forEach(r => {
        const dateKey = r.date ? r.date.substring(0, 10) : '';
        attendanceRecords[dateKey + '_' + r.roll_no] = r.status;
    });

    renderGrid(start, end);
}

function renderGrid(start, end) {
    const days = [];
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        days.push(localDateStr(new Date(d)));
    }

    // Header row
    const thead = document.getElementById('grid-head');
    thead.innerHTML = '<tr><th>Student</th>' + days.map(d => {
        const dt = new Date(d);
        return `<th title="${d}">${dt.getDate()}<br><span style="font-size:.6rem">${dt.toLocaleString('en', { month: 'short' })}</span></th>`;
    }).join('') + '<th>%</th></tr>';

    // Body rows
    const tbody = document.getElementById('grid-body');
    tbody.innerHTML = '';
    STUDENTS.forEach(s => {
        let pCount = 0, total = 0;
        const cells = days.map(d => {
            const key = d + '_' + s.roll;
            const st = attendanceRecords[key];
            if (st) total++;
            if (st === 'present') pCount++;
            const cls = st === 'present' ? 'P' : st === 'absent' ? 'A' : 'U';
            const label = st === 'present' ? 'P' : st === 'absent' ? 'A' : '·';
            return `<td><div class="grid-cell ${cls}" title="${d}: ${st || 'not marked'}">${label}</div></td>`;
        }).join('');
        const pct = total > 0 ? Math.round(pCount / total * 100) : 0;
        const pctColor = pct >= 75 ? 'var(--success)' : pct >= 50 ? 'var(--primary)' : 'var(--danger)';
        const row = document.createElement('tr');
        row.innerHTML = `<td title="${s.roll}">${s.name.split(' ')[0]} <span style="color:var(--muted);font-size:.68rem">${s.roll.slice(-4)}</span></td>${cells}<td><span style="font-weight:700;color:${pctColor};font-size:.8rem">${total > 0 ? pct + '%' : '—'}</span></td>`;
        tbody.appendChild(row);
    });
}

// ============= ANALYTICS TAB =============

async function loadAnalytics() {
    // Fetch last 30 days
    const end = new Date();
    const start = new Date(); start.setDate(start.getDate() - 29);
    const { data } = await db.from('attendance').select('*').gte('date', localDateStr(start));

    const statsMap = {};
    STUDENTS.forEach(s => { statsMap[s.roll] = { name: s.name, present: 0, total: 0 }; });
    if (data) data.forEach(r => {
        if (statsMap[r.roll_no]) {
            statsMap[r.roll_no].total++;
            if (r.status === 'present') statsMap[r.roll_no].present++;
        }
    });

    renderPctBars(statsMap);
    renderDonut(statsMap);
}

function renderPctBars(statsMap) {
    const el = document.getElementById('pct-bars');
    el.innerHTML = '';
    const sorted = STUDENTS.map(s => ({ ...s, ...statsMap[s.roll] }))
        .sort((a, b) => (b.total > 0 ? b.present / b.total : 0) - (a.total > 0 ? a.present / a.total : 0));
    sorted.forEach(s => {
        const pct = s.total > 0 ? Math.round(s.present / s.total * 100) : 0;
        const cls = pct >= 75 ? '' : pct >= 50 ? 'mid' : 'low';
        el.innerHTML += `
      <div class="pct-bar-row">
        <div class="pct-name" title="${s.name}">${s.name}</div>
        <div class="pct-fill-wrap"><div class="pct-fill ${cls}" style="width:${pct}%"></div></div>
        <div class="pct-num" style="color:${pct >= 75 ? 'var(--success)' : pct >= 50 ? 'var(--primary)' : 'var(--danger)'}">${s.total > 0 ? pct + '%' : '—'}</div>
      </div>`;
    });
}

function renderDonut(statsMap) {
    const totalPresent = Object.values(statsMap).reduce((a, s) => a + s.present, 0);
    const totalAbsent = Object.values(statsMap).reduce((a, s) => a + (s.total - s.present), 0);
    const ctx = document.getElementById('donut-chart').getContext('2d');
    if (donutChart) donutChart.destroy();
    donutChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Present', 'Absent', 'Not Marked'],
            datasets: [{
                data: [totalPresent, totalAbsent, 30 * 30 - totalPresent - totalAbsent],
                backgroundColor: ['rgba(16,185,129,.7)', 'rgba(239,68,68,.7)', 'rgba(100,116,139,.3)'],
                borderColor: ['#10b981', '#ef4444', '#475569'], borderWidth: 2
            }]
        },
        options: {
            responsive: true, cutout: '65%',
            plugins: {
                legend: { position: 'bottom', labels: { color: '#94a3b8', font: { family: 'Inter', size: 12 } } },
                title: { display: true, text: '30-Day Overall Attendance', color: '#e2e8f0', font: { family: 'Inter', size: 14, weight: '600' } }
            }
        }
    });
}

// ============= TABS =============

function switchTab(name) {
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    document.getElementById('tab-' + name).classList.add('active');
    event.target.classList.add('active');
    if (name === 'grid') loadGridData();
    if (name === 'analytics') loadAnalytics();
}

function showToast(msg, type = 'info') {
    const c = document.getElementById('toasts');
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.textContent = msg;
    c.appendChild(t);
    setTimeout(() => t.remove(), 4000);
}

initAdmin();
