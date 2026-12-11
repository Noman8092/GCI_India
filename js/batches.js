/* GCI India: Batches & Attendance.  Lazy-loaded (needs exams.js for the student picker). Needs supabase/017_batches_attendance.sql. */
window.GCI_BAT = true;
const _batB = () => (typeof admBase === 'function' ? admBase() : '/admin');
const _batCid = () => (typeof admCenterId === 'function' ? admCenterId() : null);
const BAT = { list: null, busy: false, cnt: {}, mem: {}, mk: null, day: '', rep: {}, month: '', err: '' };
const batErr = e => /relation|does not exist|schema cache|gci_batch|gci_attend/i.test((e && e.message) || '') ? 'Batch tables are missing. Run supabase/017_batches_attendance.sql in Supabase → SQL Editor.' : friendly(e);
const batToday = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);
const BAT_ST = { present: ['P', '#10b981', 'Present'], absent: ['A', '#ef4444', 'Absent'], leave: ['L', '#f59e0b', 'Leave'] };
const batDate = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '–';
const batMonthRange = ym => { const [y, m] = ym.split('-').map(Number), last = new Date(y, m, 0).getDate(); return { from: ym + '-01', to: ym + '-' + String(last).padStart(2, '0'), days: last }; };
const batNm = id => { const s = (EXA.stu || []).find(r => r.id === id) || {}; return s; };

/* ============================================================ ADMIN */
function batchAdminView(b, x) {
  if (b === 'batch') return batForm(x);
  if (b === 'batch-students') return batStu(+x);
  if (b === 'attendance') return batMark(x ? +x : 0);
  if (b === 'attendance-report') return batRep(x ? +x : 0);
  return batList();
}
async function batLoad() {
  BAT.busy = true; BAT.err = '';
  const [b, s] = await Promise.all([sb.from('gci_batches').select('*').order('created_at', { ascending: false }), sb.from('gci_batch_students').select('batch_id').limit(50000)]);
  if (b.error) { BAT.err = batErr(b.error); toast(BAT.err, 'err'); } BAT.cnt = {}; (s.data || []).forEach(r => BAT.cnt[r.batch_id] = (BAT.cnt[r.batch_id] || 0) + 1);
  BAT.list = b.data || []; BAT.busy = false; route(1);
}
function batList() {
  const add = `<a href="${_batB()}/batch/new" class="btn bg-white text-black">+ Add batch</a>`;
  if (!BAT.list) { if (!BAT.busy) batLoad(); return bar('Batches', add) + spinner(); }
  const cname = id => ((A.courses || []).find(c => c.id === id) || {}).title;
  const cards = BAT.list.map(x => `<div class="card p-4 ${x.active ? '' : 'opacity-70'}"><div class="flex flex-wrap justify-between gap-2"><div class="min-w-0"><b class="text-base">${esc(x.name)}</b> ${x.active ? '' : '<span class="adm-pill" style="background:#eef0f6;color:#475069">Inactive</span>'}<div class="text-xs text-ov mt-1">${x.course_id && cname(x.course_id) ? esc(cname(x.course_id)) + ' · ' : ''}${esc(x.timing || 'Timing not set')}${x.teacher ? ' · 👨‍🏫 ' + esc(x.teacher) : ''}</div><div class="text-xs text-ov">${batDate(x.start_date)}${x.end_date ? ' → ' + batDate(x.end_date) : ''}</div></div><div class="exa-chips" style="margin:0"><span><b>${BAT.cnt[x.id] || 0}</b> students</span></div></div>
    <div class="flex flex-wrap gap-2 mt-3"><a class="btn bp" style="background:#ff6f61" href="${_batB()}/attendance/${x.id}">Take attendance</a><a class="btn bp" href="${_batB()}/batch-students/${x.id}">Students</a><a class="btn bs" href="${_batB()}/attendance-report/${x.id}">Report</a><a class="btn bs" href="${_batB()}/batch/${x.id}">Edit</a><button class="btn bs text-red-700" onclick="batDelete(${x.id})">Delete</button></div></div>`).join('');
  return bar('Batches', add) + `<div class="adm-wrap">${BAT.err ? `<div class="card p-4 text-sm bg-red-50 mb-4">${esc(BAT.err)}</div>` : ''}<div class="card p-4 text-sm bg-teal-50 mb-5"><b>How it works:</b> 1) Create a batch → 2) Add its students → 3) Every class day press <b>Take attendance</b> → 4) Open <b>Report</b> for the monthly sheet. Students see their own attendance in <b>My batch &amp; attendance</b>.</div><div class="flex flex-col gap-3">${cards || '<div class="card p-8 text-center text-ov">No batches yet. Press <b>+ Add batch</b>.</div>'}</div></div>`;
}
function batForm(x) {
  const isNew = x === 'new'; if (!BAT.list) { if (!BAT.busy) batLoad(); return bar('Batch') + spinner(); }
  const e = isNew ? { name: '', course_id: null, timing: '', teacher: '', start_date: batToday(), end_date: '', active: true } : BAT.list.find(r => r.id === +x);
  if (!e) return msgV('Batch not found', '', _batB() + '/batches', 'Back to batches');
  const co = '<option value="">— Not linked to a course —</option>' + (A.courses || []).map(c => `<option value="${c.id}" ${c.id === e.course_id ? 'selected' : ''}>${esc(c.title)}</option>`).join('');
  return bar(isNew ? 'Add batch' : 'Edit batch') + `<div class="adm-wrap"><form onsubmit="batSave(event,${isNew ? 0 : e.id})" class="card p-5 flex flex-col gap-4" style="max-width:720px">
   ${lbl('Batch name', inp('name', e.name, 'required maxlength="100" placeholder="e.g. CCC Morning Batch"'))}
   ${lbl('Course (optional)', `<select name="course_id" class="${IN} mt-1 font-normal">${co}</select>`)}
   <div class="grid sm:grid-cols-2 gap-4">${lbl('Timing', inp('timing', e.timing, 'maxlength="100" placeholder="e.g. Mon–Sat, 7:00–8:00 AM"'))}${lbl('Teacher', inp('teacher', e.teacher, 'maxlength="80"'))}</div>
   <div class="grid sm:grid-cols-2 gap-4">${lbl('Start date', inp('start_date', e.start_date || '', 'type="date"'))}${lbl('End date (optional)', inp('end_date', e.end_date || '', 'type="date"'))}</div>
   <label class="text-sm font-semibold flex items-center gap-2"><input type="checkbox" name="active" class="accent-black w-4 h-4" ${e.active ? 'checked' : ''}> Batch is running (active)</label>
   <div class="flex gap-3"><button class="btn bp py-3 px-8">${isNew ? 'Save & add students' : 'Save'}</button><a href="${_batB()}/batches" class="btn bs py-3">Cancel</a></div></form></div>`;
}
async function batSave(ev, id) {
  ev.preventDefault(); const f = ev.target, b = f.querySelector('button.bp'); b.disabled = true;
  const row = { name: f.name.value.trim(), course_id: f.course_id.value ? +f.course_id.value : null, timing: f.timing.value.trim(), teacher: f.teacher.value.trim(), start_date: f.start_date.value || null, end_date: f.end_date.value || null, active: f.active.checked };
  if (!id && _batCid()) row.center_id = _batCid();
  const { data, error } = id ? await sb.from('gci_batches').update(row).eq('id', id).select().single() : await sb.from('gci_batches').insert(row).select().single();
  b.disabled = false; if (error) return toast(batErr(error), 'err'); BAT.list = null; toast('Saved ✔'); go(id ? _batB() + '/batches' : _batB() + '/batch-students/' + data.id);
}
async function batDelete(id) { if (!confirm('Delete this batch with its student list and ALL its attendance? This cannot be undone.')) return; const { error } = await sb.from('gci_batches').delete().eq('id', id); if (error) return toast(batErr(error), 'err'); toast('Batch deleted.'); BAT.list = null; route(1); }

/* ---- students of a batch ---- */
async function batMemLoad(id) { BAT.mem[id] = 'busy'; const { data, error } = await sb.from('gci_batch_students').select('user_id').eq('batch_id', id).limit(5000); if (error) toast(batErr(error), 'err'); BAT.mem[id] = new Set((data || []).map(r => r.user_id)); route(1); }
function batStu(id) {
  if (!BAT.list) { if (!BAT.busy) batLoad(); return bar('Batch students') + spinner(); }
  const bt = BAT.list.find(r => r.id === id); if (!bt) return msgV('Batch not found', '', _batB() + '/batches', 'Back to batches');
  if (!EXA.stu) { if (!EXA.stuBusy) exaStudentsLoad(); return bar(bt.name) + spinner(); }
  if (!BAT.mem[id]) { batMemLoad(id); return bar(bt.name) + spinner(); } if (BAT.mem[id] === 'busy') return bar(bt.name) + spinner();
  exaSelFor('batch' + id);
  return bar('Students: ' + bt.name, `<a class="btn bp" style="background:#ff6f61" href="${_batB()}/attendance/${id}">Take attendance</a><a class="btn bs" href="${_batB()}/batches">All batches</a>`) + `<div class="adm-wrap"><div class="card p-4 text-sm bg-teal-50 mb-4">Choose students and press <b>Add to batch</b>. Now in this batch: <b>${BAT.mem[id].size}</b>. Tip: filter by course to pick everyone enrolled in it.</div>
   ${exaPicker(BAT.mem[id], 'In batch')}<div class="exa-foot"><button class="btn bp py-3 px-8" style="background:#ff6f61" onclick="batAdd(${id})">➕ Add to batch</button><button class="btn bs py-3" onclick="batRemove(${id})">Remove selected from batch</button></div></div>`;
}
async function batAdd(id) {
  const ids = [...EXA.sel]; if (!ids.length) return toast('Select at least one student.', 'err'); const rows = ids.map(u => ({ batch_id: id, user_id: u }));
  for (let i = 0; i < rows.length; i += 500) { const { error } = await sb.from('gci_batch_students').upsert(rows.slice(i, i + 500), { onConflict: 'batch_id,user_id', ignoreDuplicates: true }); if (error) return toast(batErr(error), 'err'); }
  toast(ids.length + ' student(s) added ✔'); EXA.sel = new Set(); delete BAT.mem[id]; BAT.list = null; route(1);
}
async function batRemove(id) {
  const ids = [...EXA.sel].filter(u => BAT.mem[id] && BAT.mem[id].has && BAT.mem[id].has(u)); if (!ids.length) return toast('Select students who are in this batch.', 'err');
  if (!confirm('Remove ' + ids.length + ' student(s) from this batch? Their old attendance stays saved.')) return;
  const { error } = await sb.from('gci_batch_students').delete().eq('batch_id', id).in('user_id', ids); if (error) return toast(batErr(error), 'err');
  toast('Removed.'); EXA.sel = new Set(); delete BAT.mem[id]; BAT.list = null; route(1);
}

/* ---- take attendance ---- */
function batMark(id) {
  if (!BAT.list) { if (!BAT.busy) batLoad(); return bar('Take attendance') + spinner(); }
  if (!id) return bar('Take attendance') + `<div class="adm-wrap"><p class="text-sm text-ov mb-3">Choose a batch:</p><div class="grid gap-3" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${BAT.list.filter(x => x.active).map(x => `<a class="card p-4 block" href="${_batB()}/attendance/${x.id}"><b>${esc(x.name)}</b><div class="text-xs text-ov mt-1">${esc(x.timing || '')} · ${BAT.cnt[x.id] || 0} students</div></a>`).join('') || '<div class="card p-8 text-center text-ov">No active batches. <a class="text-p underline" href="${_batB()}/batch/new">Create one</a>.</div>'}</div></div>`;
  const bt = BAT.list.find(r => r.id === id); if (!bt) return msgV('Batch not found', '', _batB() + '/batches', 'Back to batches');
  if (!EXA.stu) { if (!EXA.stuBusy) exaStudentsLoad(); return bar(bt.name) + spinner(); }
  if (!BAT.day) BAT.day = batToday();
  if (!BAT.mk || BAT.mk.id !== id || BAT.mk.day !== BAT.day) { if (!BAT.mk || !BAT.mk.loading) batMkLoad(id, BAT.day); return bar('Attendance: ' + bt.name) + spinner(); }
  const M = BAT.mk, rows = M.members.map(u => ({ u, s: batNm(u) })).sort((a, b) => (a.s.full_name || '').localeCompare(b.s.full_name || ''));
  const cnt = k => rows.filter(r => M.rows[r.u] === k).length, un = rows.filter(r => !M.rows[r.u]).length;
  const list = rows.map(r => `<div class="sup-row"><span class="exa-av">${esc(exaIni(r.s.full_name))}</span><div class="min-w-0 flex-1"><b>${esc(r.s.full_name || '(unknown)')}</b><small>${esc(r.s.mobile || '')}</small></div><div class="bat-btns">${Object.keys(BAT_ST).map(k => `<button class="${M.rows[r.u] === k ? 'on' : ''}" style="--c:${BAT_ST[k][1]}" onclick="batSet('${r.u}','${k}')" title="${BAT_ST[k][2]}">${BAT_ST[k][0]}</button>`).join('')}</div></div>`).join('');
  return bar('Attendance: ' + bt.name, `<a class="btn bs" href="${_batB()}/attendance-report/${id}">Monthly report</a><a class="btn bs" href="${_batB()}/batches">All batches</a>`) + `<div class="adm-wrap">
   <div class="flex flex-wrap gap-3 items-end mb-4"><label class="text-sm font-semibold">Date<input type="date" value="${BAT.day}" max="${batToday()}" onchange="BAT.day=this.value||batToday();BAT.mk=null;route(1)" class="${IN} mt-1 font-normal"></label><span class="text-sm text-ov pb-2">${batDate(BAT.day)}${M.saved ? ' · <b style="color:#047857">already saved, you can edit</b>' : ''}</span></div>
   <div class="exa-chips" style="margin:0 0 12px"><span style="background:#d1fae5">✔ <b>${cnt('present')}</b> present</span><span style="background:#fee2e2">✘ <b>${cnt('absent')}</b> absent</span><span style="background:#fef3c7">L <b>${cnt('leave')}</b> leave</span><span><b>${un}</b> not marked</span></div>
   <div class="flex flex-wrap gap-2 mb-3"><button class="btn bs" onclick="batAll('present')">All present</button><button class="btn bs" onclick="batAll('absent')">All absent</button><button class="btn bs" onclick="batAll('')">Clear</button></div>
   <div class="card overflow-hidden">${list || '<div class="p-10 text-center text-ov">No students in this batch yet. <a class="text-p underline" href="${_batB()}/batch-students/' + id + '">Add students</a>.</div>'}</div>
   ${rows.length ? `<div class="exa-foot"><button class="btn bp py-3 px-8" style="background:#ff6f61" onclick="batSaveAtt(${id})">💾 Save attendance</button></div>` : ''}</div>`;
}
async function batMkLoad(id, day) {
  BAT.mk = { id, day, loading: true, members: [], rows: {} };
  const [m, a] = await Promise.all([sb.from('gci_batch_students').select('user_id').eq('batch_id', id).limit(5000), sb.from('gci_attendance').select('user_id,status').eq('batch_id', id).eq('day', day).limit(5000)]);
  if (m.error || a.error) toast(batErr(m.error || a.error), 'err'); const rows = {}; (a.data || []).forEach(r => rows[r.user_id] = r.status);
  BAT.mk = { id, day, members: (m.data || []).map(r => r.user_id), rows, saved: (a.data || []).length > 0 }; route(1);
}
function batSet(u, k) { BAT.mk.rows[u] = BAT.mk.rows[u] === k ? '' : k; route(1); }
function batAll(k) { BAT.mk.members.forEach(u => BAT.mk.rows[u] = k); route(1); }
async function batSaveAtt(id) {
  const M = BAT.mk, mark = M.members.filter(u => M.rows[u]), unm = M.members.filter(u => !M.rows[u]);
  if (!mark.length && !unm.length) return;
  if (unm.length && mark.length && !confirm(unm.length + ' student(s) are not marked. Save anyway? (They will have no attendance for this day.)')) return;
  const now = new Date().toISOString(), rows = mark.map(u => ({ batch_id: id, user_id: u, day: M.day, status: M.rows[u], marked_at: now }));
  for (let i = 0; i < rows.length; i += 500) { const { error } = await sb.from('gci_attendance').upsert(rows.slice(i, i + 500), { onConflict: 'batch_id,user_id,day' }); if (error) return toast(batErr(error), 'err'); }
  if (unm.length) { const { error } = await sb.from('gci_attendance').delete().eq('batch_id', id).eq('day', M.day).in('user_id', unm); if (error) return toast(batErr(error), 'err'); }
  toast('Attendance saved ✔ (' + mark.length + ' students)'); BAT.mk = null; delete BAT.rep[id]; route(1);
}

/* ---- monthly report ---- */
async function batRepLoad(id, ym) {
  BAT.rep[id] = { ym, loading: true }; const r = batMonthRange(ym);
  const [m, a] = await Promise.all([sb.from('gci_batch_students').select('user_id').eq('batch_id', id).limit(5000), sb.from('gci_attendance').select('user_id,day,status').eq('batch_id', id).gte('day', r.from).lte('day', r.to).limit(50000)]);
  if (m.error || a.error) toast(batErr(m.error || a.error), 'err'); BAT.rep[id] = { ym, members: (m.data || []).map(x => x.user_id), att: a.data || [] }; route(1);
}
function batRep(id) {
  if (!BAT.list) { if (!BAT.busy) batLoad(); return bar('Attendance report') + spinner(); }
  if (!id) return batMark(0);
  const bt = BAT.list.find(r => r.id === id); if (!bt) return msgV('Batch not found', '', _batB() + '/batches', 'Back to batches');
  if (!EXA.stu) { if (!EXA.stuBusy) exaStudentsLoad(); return bar(bt.name) + spinner(); }
  if (!BAT.month) BAT.month = batToday().slice(0, 7);
  const R = BAT.rep[id]; if (!R || R.ym !== BAT.month) { if (!R || !R.loading) batRepLoad(id, BAT.month); return bar('Report: ' + bt.name) + spinner(); }
  const mr = batMonthRange(BAT.month), map = {}; R.att.forEach(a => (map[a.user_id] = map[a.user_id] || {})[+a.day.slice(8)] = a.status);
  const dd = Array.from({ length: mr.days }, (_, i) => i + 1), rows = R.members.map(u => ({ u, s: batNm(u), d: map[u] || {} })).sort((a, b) => (a.s.full_name || '').localeCompare(b.s.full_name || ''));
  const days = new Set(R.att.map(a => +a.day.slice(8))).size, tally = d => { const v = Object.values(d); return { p: v.filter(x => x === 'present').length, a: v.filter(x => x === 'absent').length, l: v.filter(x => x === 'leave').length }; };
  const tr = rows.map(r => { const t = tally(r.d), pc = days ? Math.round(t.p * 100 / days) : 0; return `<tr class="border-t border-slate-200"><td class="p-2 whitespace-nowrap sticky left-0 bg-white"><b>${esc(r.s.full_name || '(unknown)')}</b></td>${dd.map(i => { const s = r.d[i]; return `<td class="p-1 text-center text-xs font-bold" style="color:${s ? BAT_ST[s][1] : '#cbd0de'}">${s ? BAT_ST[s][0] : '·'}</td>`; }).join('')}<td class="p-2 text-center" style="color:#047857;font-weight:700">${t.p}</td><td class="p-2 text-center" style="color:#b91c1c;font-weight:700">${t.a}</td><td class="p-2 text-center">${t.l}</td><td class="p-2 text-center"><b>${pc}%</b></td></tr>`; }).join('');
  BAT.csv = [['Student', 'Mobile', ...dd.map(String), 'Present', 'Absent', 'Leave', 'Attendance %'], ...rows.map(r => { const t = tally(r.d); return [r.s.full_name || '', r.s.mobile || '', ...dd.map(i => r.d[i] ? BAT_ST[r.d[i]][0] : ''), t.p, t.a, t.l, days ? Math.round(t.p * 100 / days) : 0]; })];
  return bar('Report: ' + bt.name, `<button class="btn bs" onclick="exaDownload('attendance_${esc(BAT.month)}.csv',exaCsv(BAT.csv))">⬇ Download Excel (CSV)</button><a class="btn bs" href="${_batB()}/attendance/${id}">Take attendance</a>`) + `<div class="adm-wrap"><div class="flex flex-wrap gap-3 items-end mb-4"><label class="text-sm font-semibold">Month<input type="month" value="${BAT.month}" onchange="BAT.month=this.value||''; route(1)" class="${IN} mt-1 font-normal"></label><span class="text-sm text-ov pb-2">${days} class day(s) recorded · P = present, A = absent, L = leave</span></div>
   <div class="card overflow-x-auto"><table class="w-full text-sm"><thead><tr class="text-xs text-ov"><th class="p-2 text-left sticky left-0 bg-white">Student</th>${dd.map(i => `<th class="p-1 text-center">${i}</th>`).join('')}<th class="p-2">P</th><th class="p-2">A</th><th class="p-2">L</th><th class="p-2">%</th></tr></thead><tbody>${tr || `<tr><td class="p-8 text-center text-ov" colspan="${dd.length + 5}">No students in this batch.</td></tr>`}</tbody></table></div></div>`;
}

/* ============================================================ STUDENT: /my-batch */
const BATS = { list: null, busy: false, att: {}, month: '', err: '' };
async function batsLoad() {
  BATS.busy = true; const m = await sb.from('gci_batch_students').select('batch_id'); if (m.error) { BATS.err = batErr(m.error); toast(BATS.err, 'err'); }
  const ids = (m.data || []).map(r => r.batch_id); let b = [], a = [];
  if (ids.length) { const [x, y] = await Promise.all([sb.from('gci_batches').select('*').in('id', ids), sb.from('gci_attendance').select('batch_id,day,status').order('day', { ascending: false }).limit(3000)]); b = x.data || []; a = y.data || []; }
  BATS.att = {}; a.forEach(r => (BATS.att[r.batch_id] = BATS.att[r.batch_id] || []).push(r)); BATS.list = b; BATS.busy = false; route(1);
}
function batchStudentView() {
  const head = (t, s) => `<section class="exs-hero"><div class="${sec}"><h1>${t}</h1>${s ? `<p>${s}</p>` : ''}</div></section>`;
  if (!BATS.list) { if (!BATS.busy) batsLoad(); return head('My batch & attendance') + spinner(); }
  if (!BATS.month) BATS.month = batToday().slice(0, 7);
  const mr = batMonthRange(BATS.month), [yy, mm] = BATS.month.split('-').map(Number), prev = new Date(yy, mm - 2, 1), next = new Date(yy, mm, 1), fmt = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  const label = new Date(yy, mm - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }), nav = `<div class="flex items-center gap-2"><button class="btn bs" onclick="BATS.month='${fmt(prev)}';route(1)">‹</button><b>${label}</b><button class="btn bs" onclick="BATS.month='${fmt(next)}';route(1)" ${fmt(next) > batToday().slice(0, 7) ? 'disabled' : ''}>›</button></div>`;
  const cards = BATS.list.map(bt => {
    const all = BATS.att[bt.id] || [], mo = all.filter(r => r.day.startsWith(BATS.month)), by = {}; mo.forEach(r => by[+r.day.slice(8)] = r.status);
    const c = k => all.filter(r => r.status === k).length, tot = all.length, pcAll = tot ? Math.round(c('present') * 100 / tot) : null, first = new Date(yy, mm - 1, 1).getDay();
    const cells = Array.from({ length: first }, () => '<i></i>').join('') + Array.from({ length: mr.days }, (_, i) => { const s = by[i + 1]; return `<span class="${s ? 'm' : ''}" style="${s ? 'background:' + BAT_ST[s][1] : ''}" title="${s ? BAT_ST[s][2] : ''}">${i + 1}</span>`; }).join('');
    return `<div class="card p-5"><div class="flex flex-wrap justify-between gap-2"><div><b class="text-lg">${esc(bt.name)}</b><div class="text-sm text-ov mt-1">${esc(bt.timing || '')}${bt.teacher ? ' · 👨‍🏫 ' + esc(bt.teacher) : ''}</div><div class="text-xs text-ov">Started ${batDate(bt.start_date)}</div></div>${nav}</div>
     <div class="exs-score"><div><small>Overall attendance</small><b>${pcAll === null ? '–' : pcAll + '%'}</b></div><div><small>Present</small><b style="color:#047857">${c('present')}</b></div><div><small>Absent</small><b style="color:#b91c1c">${c('absent')}</b></div><div><small>Leave</small><b>${c('leave')}</b></div></div>
     <div class="bat-cal"><b>Su</b><b>Mo</b><b>Tu</b><b>We</b><b>Th</b><b>Fr</b><b>Sa</b>${cells}</div><p class="text-xs text-ov mt-2"><span style="color:#10b981">●</span> Present &nbsp;<span style="color:#ef4444">●</span> Absent &nbsp;<span style="color:#f59e0b">●</span> Leave</p></div>`; }).join('');
  return head('My batch & attendance', 'Your class timing and daily attendance.') + `<section class="${sec} py-8">${BATS.err ? `<div class="card p-4 text-sm bg-red-50 mb-4">${esc(BATS.err)}</div>` : ''}<div class="flex flex-col gap-5">${cards || '<div class="card p-8 text-center text-ov">You have not been added to a batch yet. Your teacher will add you.</div>'}</div></section>`;
}
