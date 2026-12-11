/* GCI India: Exams & Questions (mock tests) + Awards.  Lazy-loaded (admin screens and student screens).
   Needs supabase/014_exams_and_awards.sql.  Helpers come from app.js / auth.js / account.js / admin.js. */
window.GCI_EXAM = true;
const _exaB = () => (typeof admBase === 'function' ? admBase() : '/admin');
const _exaCid = () => (typeof admCenterId === 'function' ? admCenterId() : null);
const EXA = { exams: null, busy: false, q: {}, assign: {}, stu: null, stuBusy: false, enr: {}, sel: new Set(), selFor: '', imp: null, eq: null,
  res: {}, awards: null, grants: null, eaw: null, awBusy: false, err: '' };
const exaMiss = e => /relation|does not exist|schema cache|gci_exam|gci_award|function|hide_result/i.test((e && e.message) || '');
const exaErr = e => exaMiss(e) ? 'Exam tables are missing or outdated. Run supabase/014_exams_and_awards.sql and then supabase/015_official_tests.sql in Supabase → SQL Editor.' : friendly(e);
const exaNum = (n, d = 1) => (n === null || n === undefined || isNaN(n)) ? '–' : String(Math.round(n * Math.pow(10, d)) / Math.pow(10, d));
const exaDate = iso => iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '–';
const exaIni = n => (String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('') || '?').toUpperCase();
const exaPill = (t, c) => `<span class="adm-pill" style="${c}">${t}</span>`;
const EXA_OK = 'background:#d1fae5;color:#065f46', EXA_BAD = 'background:#fee2e2;color:#991b1b', EXA_WAIT = 'background:#fef3c7;color:#92400e', EXA_GREY = 'background:#eef0f6;color:#475069';
const exaDownload = (name, text, type = 'text/csv') => { const b = new Blob(['\uFEFF' + text], { type: type + ';charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
const exaCsv = rows => rows.map(r => r.map(c => '"' + String(c ?? '').replace(/"/g, '""') + '"').join(',')).join('\r\n');

/* ============================================================ ADMIN ROUTER */
function examAdminView(b, x) {
  if (b === 'exams') return exaList();
  if (b === 'exam') return exaForm(x);
  if (b === 'exam-questions') return exaQuestions(+x);
  if (b === 'exam-send') return exaSendView(+x);
  if (b === 'exam-results') return exaResults(+x);
  if (b === 'awards') return awList();
  if (b === 'award-send') return awSendView(+x);
  return exaList();
}

/* ---------- exam list ---------- */
async function exaLoad() {
  EXA.busy = true; EXA.err = '';
  const [e, q, a, t] = await Promise.all([sb.from('gci_exams').select('*').order('created_at', { ascending: false }), sb.from('gci_questions').select('exam_id').limit(50000), sb.from('gci_exam_assign').select('exam_id').limit(50000), sb.from('gci_exam_attempts').select('exam_id').limit(50000)]);
  if (e.error) { EXA.err = exaErr(e.error); toast(EXA.err, 'err'); }
  const cn = r => { const o = {}; (r.data || []).forEach(x => o[x.exam_id] = (o[x.exam_id] || 0) + 1); return o; };
  EXA.exams = e.data || []; EXA.nq = cn(q); EXA.na = cn(a); EXA.nt = cn(t); EXA.busy = false; route(1);
}
function exaList() {
  const add = `<a href="${_exaB()}/exam/new" class="btn bg-white text-black">+ Create exam</a>`;
  if (!EXA.exams) { if (!EXA.busy) exaLoad(); return bar('Exams & questions', add) + spinner(); }
  const cname = id => ((A.courses || []).find(c => c.id === id) || {}).title;
  const cards = EXA.exams.map(x => `<div class="card p-4 exa-card ${x.published ? '' : 'opacity-70'}">
    <div class="flex flex-wrap items-start justify-between gap-3"><div class="min-w-0"><b class="text-base">${esc(x.title)}</b> ${x.published ? '' : exaPill('Hidden', EXA_WAIT)} ${x.hide_result ? exaPill('🔒 Official · result hidden from students', 'background:#ede9fe;color:#5b21b6') : ''}
      <div class="text-xs text-ov mt-1">${x.course_id && cname(x.course_id) ? esc(cname(x.course_id)) + ' · ' : ''}⏱ ${x.duration_min} min · Pass ${x.pass_percent}%${+x.negative_marks ? ' · −' + x.negative_marks + ' per wrong' : ''}</div></div>
      <label class="text-xs font-semibold flex items-center gap-2"><input type="checkbox" class="accent-black w-4 h-4" ${x.published ? 'checked' : ''} onchange="exaToggle(${x.id},this.checked)"> Visible to students</label></div>
    <div class="exa-chips"><span><b>${EXA.nq[x.id] || 0}</b> questions</span><span><b>${EXA.na[x.id] || 0}</b> students sent</span><span><b>${EXA.nt[x.id] || 0}</b> attempts</span></div>
    <div class="flex flex-wrap gap-2 mt-3"><a class="btn bp" href="${_exaB()}/exam-questions/${x.id}">Questions</a><a class="btn bp" style="background:#ff6f61" href="${_exaB()}/exam-send/${x.id}">Send to students</a><a class="btn bs" href="${_exaB()}/exam-results/${x.id}">Results</a><a class="btn bs" href="${_exaB()}/exam/${x.id}">Edit</a><button class="btn bs text-red-700" onclick="exaDelete(${x.id})">Delete</button></div></div>`).join('');
  return bar('Exams & questions', add) + `<div class="adm-wrap">${EXA.err ? `<div class="card p-4 text-sm bg-red-50 mb-4">${esc(EXA.err)}</div>` : ''}<div class="card p-4 text-sm bg-teal-50 mb-5"><b>How it works:</b> 1) Create an exam → 2) Add questions one by one or upload an Excel/CSV sheet → 3) Choose students and press <b>Send</b>. Students see it in <b>My mock tests</b> and you see every score in <b>Results</b>.</div>
  <div class="flex flex-col gap-3">${cards || '<div class="card p-8 text-center text-ov">No exams yet. Press <b>+ Create exam</b>.</div>'}</div></div>`;
}
async function exaToggle(id, v) { const { error } = await sb.from('gci_exams').update({ published: v }).eq('id', id); if (error) toast(exaErr(error), 'err'); EXA.exams = null; route(1); }
async function exaDelete(id) {
  if (!confirm('Delete this exam with all its questions, student assignments and results? This cannot be undone.')) return;
  const { error } = await sb.from('gci_exams').delete().eq('id', id); if (error) return toast(exaErr(error), 'err');
  toast('Exam deleted.'); EXA.exams = null; delete EXA.q[id]; route(1);
}

/* ---------- exam form ---------- */
function exaForm(x) {
  const isNew = x === 'new';
  if (!EXA.exams) { if (!EXA.busy) exaLoad(); return bar(isNew ? 'Create exam' : 'Edit exam') + spinner(); }
  const e = isNew ? { title: '', course_id: null, description: '', duration_min: 30, pass_percent: 40, negative_marks: 0, published: true, hide_result: false } : EXA.exams.find(r => r.id === +x);
  if (!e) return msgV('Exam not found', '', _exaB() + '/exams', 'Back to exams');
  const co = '<option value="">— Not linked to a course —</option>' + (A.courses || []).map(c => `<option value="${c.id}" ${c.id === e.course_id ? 'selected' : ''}>${esc(c.title)}</option>`).join('');
  return bar(isNew ? 'Create exam' : 'Edit exam') + `<div class="adm-wrap"><form onsubmit="exaSave(event,${isNew ? 0 : e.id})" class="card p-5 flex flex-col gap-4" style="max-width:760px">
   ${lbl('Exam / mock test name', inp('title', e.title, 'required maxlength="150" placeholder="e.g. CCC Mock Test 1"'))}
   ${lbl('Course (optional)', `<select name="course_id" class="${IN} mt-1 font-normal">${co}</select>`, 'Only for your own organising. You still choose students yourself when sending.')}
   <div class="grid sm:grid-cols-3 gap-4">${lbl('Time (minutes)', inp('duration_min', e.duration_min, 'type="number" min="1" max="600" required'))}${lbl('Pass marks (%)', inp('pass_percent', e.pass_percent, 'type="number" min="0" max="100" required'))}${lbl('Negative marking', inp('negative_marks', e.negative_marks, 'type="number" min="0" max="10" step="0.25"'), 'Marks cut for each wrong answer. 0 = none.')}</div>
   ${lbl('Instructions for students', area('description', e.description, 4, 'maxlength="2000" placeholder="e.g. 50 questions, 60 minutes. Do not refresh the page."'))}
   <label class="text-sm font-semibold flex items-center gap-2"><input type="checkbox" name="published" class="accent-black w-4 h-4" ${e.published ? 'checked' : ''}> Visible to the students I send it to</label>
   <label class="exa-off"><input type="checkbox" name="hide_result" class="accent-black w-4 h-4" ${e.hide_result ? 'checked' : ''}><span><b>🔒 Official test: hide the result from students</b><small>After submitting, the student sees only “Test submitted”. No score, no correct/wrong count, no answers. They can attempt it <b>only once</b>. Only you (admin) see correct, wrong and skipped in <b>Results</b>. Leave it off for normal practice mock tests.</small></span></label>
   <div class="flex gap-3"><button class="btn bp py-3 px-8">${isNew ? 'Save & add questions' : 'Save'}</button><a href="${_exaB()}/exams" class="btn bs py-3">Cancel</a></div></form></div>`;
}
async function exaSave(ev, id) {
  ev.preventDefault(); const f = ev.target, btn = f.querySelector('button.bp'); btn.disabled = true;
  const row = { title: f.title.value.trim(), course_id: f.course_id.value ? +f.course_id.value : null, description: f.description.value.trim(), duration_min: +f.duration_min.value || 30, pass_percent: Math.min(100, Math.max(0, +f.pass_percent.value || 0)), negative_marks: Math.max(0, +f.negative_marks.value || 0), published: f.published.checked, hide_result: f.hide_result.checked };
  if (!id && _exaCid()) row.center_id = _exaCid();
  const { data, error } = id ? await sb.from('gci_exams').update(row).eq('id', id).select().single() : await sb.from('gci_exams').insert(row).select().single();
  btn.disabled = false; if (error) return toast(exaErr(error), 'err');
  EXA.exams = null; toast('Saved ✔'); go(id ? _exaB() + '/exams' : _exaB() + '/exam-questions/' + data.id);
}

/* ---------- questions ---------- */
async function exaLoadQ(eid) {
  EXA.q[eid] = 'busy'; const { data, error } = await sb.from('gci_questions').select('*').eq('exam_id', eid).order('sort').order('id').limit(5000);
  if (error) { toast(exaErr(error), 'err'); EXA.q[eid] = []; } else EXA.q[eid] = data || []; route(1);
}
function exaQuestions(eid) {
  if (!EXA.exams) { if (!EXA.busy) exaLoad(); return bar('Questions') + spinner(); }
  const ex = EXA.exams.find(r => r.id === eid); if (!ex) return msgV('Exam not found', '', _exaB() + '/exams', 'Back to exams');
  if (!EXA.q[eid]) { exaLoadQ(eid); return bar(ex.title) + spinner(); } if (EXA.q[eid] === 'busy') return bar(ex.title) + spinner();
  const qs = EXA.q[eid], eq = EXA.eq && qs.find(r => r.id === EXA.eq) || { q: '', opt_a: '', opt_b: '', opt_c: '', opt_d: '', correct: 'A', marks: 1, explanation: '' };
  const tot = qs.reduce((n, r) => n + r.marks, 0);
  const list = qs.map((r, i) => `<div class="card p-4"><div class="flex justify-between gap-3"><div class="min-w-0"><b>${i + 1}. ${esc(r.q)}</b>
    <div class="exa-opts">${['A', 'B', 'C', 'D'].map(L => { const t = r['opt_' + L.toLowerCase()]; return t ? `<div class="${r.correct === L ? 'ok' : ''}"><b>${L}.</b> ${esc(t)}${r.correct === L ? ' ✔' : ''}</div>` : ''; }).join('')}</div>
    ${r.explanation ? `<p class="text-xs text-ov mt-2">💡 ${esc(r.explanation)}</p>` : ''}</div>
    <div class="text-right shrink-0"><span class="text-xs text-ov">${r.marks} mark${r.marks > 1 ? 's' : ''}</span><div class="flex gap-2 mt-2"><button class="btn bs" onclick="EXA.eq=${r.id};route(1);window.scrollTo(0,0)">Edit</button><button class="btn bs text-red-700" onclick="exaDelQ(${eid},${r.id})">Delete</button></div></div></div></div>`).join('');
  const tpl = `<div class="exa-tabs"><button class="on" id="exa-t1" onclick="exaTab(1)">✍️ Add one by one</button><button id="exa-t2" onclick="exaTab(2)">📊 Upload Excel / CSV / Paste</button></div>`;
  return bar(ex.title, `<a class="btn bp" style="background:#ff6f61" href="${_exaB()}/exam-send/${eid}">Send to students →</a><a class="btn bs" href="${_exaB()}/exams">All exams</a>`) + `<div class="adm-wrap">
   <div class="exa-sum"><b>${qs.length}</b> questions · <b>${tot}</b> total marks · ${ex.duration_min} min · pass ${ex.pass_percent}%</div>${tpl}
   <div id="exa-p1"><form onsubmit="exaSaveQ(event,${eid})" class="card p-5 flex flex-col gap-3" style="max-width:820px"><h3 class="font-extrabold">${EXA.eq ? 'Edit question' : 'New question'}</h3>
    ${lbl('Question', area('q', eq.q, 3, 'required maxlength="2000"'))}
    <div class="grid sm:grid-cols-2 gap-3">${['A', 'B', 'C', 'D'].map(L => lbl('Option ' + L + (L > 'B' ? ' (optional)' : ''), inp('opt_' + L.toLowerCase(), eq['opt_' + L.toLowerCase()], (L < 'C' ? 'required ' : '') + 'maxlength="500"'))).join('')}</div>
    <div class="grid sm:grid-cols-2 gap-3">${lbl('Correct answer', `<select name="correct" class="${IN} mt-1 font-normal">${['A', 'B', 'C', 'D'].map(L => `<option ${eq.correct === L ? 'selected' : ''}>${L}</option>`).join('')}</select>`)}${lbl('Marks', inp('marks', eq.marks, 'type="number" min="1" max="100"'))}</div>
    ${lbl('Explanation (shown to the student after the test)', area('explanation', eq.explanation, 2, 'maxlength="2000"'))}
    <div class="flex gap-3"><button class="btn bp py-3 px-8">${EXA.eq ? 'Update question' : 'Add question'}</button>${EXA.eq ? '<button type="button" class="btn bs py-3" onclick="EXA.eq=null;route(1)">Cancel edit</button>' : ''}</div></form></div>
   <div id="exa-p2" hidden><div class="card p-5" style="max-width:820px"><h3 class="font-extrabold">Upload many questions at once</h3>
    <p class="text-sm text-ov mt-1">Keep these columns in the first row: <b>Question, A, B, C, D, Correct, Marks, Explanation</b>. “Correct” can be A/B/C/D (or 1–4). Marks and Explanation are optional. Hindi works too.</p>
    <div class="flex flex-wrap gap-2 mt-3"><button class="btn bs" onclick="exaTemplate()">⬇ Download sample sheet</button><label class="btn bp cursor-pointer">Choose Excel / CSV file<input type="file" accept=".xlsx,.xls,.csv,.tsv,.txt" class="hidden" onchange="exaFile(this)" style="display:none"></label></div>
    <label class="text-sm font-semibold block mt-4">…or copy the rows from Excel and paste here<textarea id="exa-paste" rows="4" class="${IN} mt-1 font-normal" placeholder="Paste the cells here (with the header row)"></textarea></label>
    <button class="btn bs mt-2" onclick="exaPaste()">Read pasted rows</button><div id="exa-imp" class="mt-4">${exaImpHtml(eid)}</div></div></div>
   <div class="adm-h3">Questions in this exam (${qs.length})</div><div class="flex flex-col gap-3">${list || '<div class="card p-8 text-center text-ov">No questions yet. Add the first one above.</div>'}</div></div>`;
}
function exaTab(n) { $('#exa-p1').hidden = n !== 1; $('#exa-p2').hidden = n !== 2; $('#exa-t1').className = n === 1 ? 'on' : ''; $('#exa-t2').className = n === 2 ? 'on' : ''; }
async function exaSaveQ(ev, eid) {
  ev.preventDefault(); const f = ev.target, btn = f.querySelector('button.bp'); btn.disabled = true;
  const row = { q: f.q.value.trim(), opt_a: f.opt_a.value.trim(), opt_b: f.opt_b.value.trim(), opt_c: f.opt_c.value.trim(), opt_d: f.opt_d.value.trim(), correct: f.correct.value, marks: Math.max(1, +f.marks.value || 1), explanation: f.explanation.value.trim() };
  if (!row['opt_' + row.correct.toLowerCase()]) { btn.disabled = false; return toast('The correct answer ' + row.correct + ' has no text. Fill that option or pick another.', 'err'); }
  let r; if (EXA.eq) r = await sb.from('gci_questions').update(row).eq('id', EXA.eq); else { const mx = (EXA.q[eid] || []).reduce((n, q) => Math.max(n, q.sort), 0); r = await sb.from('gci_questions').insert({ ...row, exam_id: eid, sort: mx + 1 }); }
  btn.disabled = false; if (r.error) return toast(exaErr(r.error), 'err');
  toast(EXA.eq ? 'Question updated ✔' : 'Question added ✔'); EXA.eq = null; delete EXA.q[eid]; EXA.exams = null; route(1);
}
async function exaDelQ(eid, id) { if (!confirm('Delete this question?')) return; const { error } = await sb.from('gci_questions').delete().eq('id', id); if (error) return toast(exaErr(error), 'err'); delete EXA.q[eid]; EXA.exams = null; route(1); }

/* ---------- Excel / CSV import ---------- */
function exaTemplate() {
  exaDownload('GCI_exam_questions_sample.csv', exaCsv([['Question', 'A', 'B', 'C', 'D', 'Correct', 'Marks', 'Explanation'],
    ['What does CPU stand for?', 'Central Processing Unit', 'Computer Personal Unit', 'Central Program Utility', 'Control Process Unit', 'A', 1, 'CPU is the brain of the computer.'],
    ['Which shortcut copies the selected text?', 'Ctrl+V', 'Ctrl+C', 'Ctrl+X', 'Ctrl+Z', 'B', 1, ''],
    ['Excel file extension is…', '.docx', '.pptx', '.xlsx', '.pdf', 'C', 2, 'Excel workbooks use .xlsx']]));
}
function exaParseDelim(text) {
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  const first = text.split(/\r?\n/)[0] || '', cnt = ch => first.split(ch).length - 1, d = cnt('\t') > 0 && cnt('\t') >= cnt(',') ? '\t' : cnt(';') > cnt(',') ? ';' : ',';
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true; else if (c === d) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c; }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); } return rows;
}
function exaLoadXlsx() {
  return window.XLSX ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = ok; s.onerror = () => no(new Error('GCI: Could not load the Excel reader. Check your internet, or save the sheet as CSV and upload that.')); document.head.appendChild(s); });
}
async function exaFile(input) {
  const f = input.files[0]; if (!f) return;
  try {
    let rows;
    if (/\.(csv|tsv|txt)$/i.test(f.name)) rows = exaParseDelim(await f.text());
    else { await exaLoadXlsx(); const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' }); rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '', raw: false }); }
    exaPrep(rows, f.name);
  } catch (e) { toast(friendly(e), 'err'); }
  input.value = '';
}
function exaPaste() { const t = ($('#exa-paste') || {}).value || ''; if (!t.trim()) return toast('Paste the rows first.', 'err'); exaPrep(exaParseDelim(t), 'pasted rows'); }
function exaPrep(rows, name) {
  rows = rows.filter(r => r.some(c => String(c ?? '').trim() !== ''));
  const items = [], errors = [];
  if (!rows.length) { EXA.imp = { items, errors: ['The file is empty.'], name }; return exaImpShow(); }
  let map = { q: 0, a: 1, b: 2, c: 3, d: 4, correct: 5, marks: 6, exp: 7 }, hasH = false;
  const h = rows[0].map(c => String(c ?? '').trim().toLowerCase()), fi = re => h.findIndex(c => re.test(c));
  if (h.some(c => /^(questions?|ques|q|प्रश्न)\.?(\s*(text|no\.?))?$/.test(c))) {
    hasH = true; const m2 = { q: fi(/^(questions?|ques|q|प्रश्न)\.?(\s*(text|no\.?))?$/), a: fi(/^(a|opt(ion)?[ _.]*(a|1))$/), b: fi(/^(b|opt(ion)?[ _.]*(b|2))$/), c: fi(/^(c|opt(ion)?[ _.]*(c|3))$/), d: fi(/^(d|opt(ion)?[ _.]*(d|4))$/), correct: fi(/^(correct|answer|ans|right)/), marks: fi(/^(marks?|points?)/), exp: fi(/^(explanation|reason|solution)/) };
    ['q', 'a', 'b', 'correct'].forEach(k => { if (m2[k] < 0) m2[k] = map[k]; }); ['c', 'd', 'marks', 'exp'].forEach(k => { if (m2[k] < 0) m2[k] = map[k]; }); map = m2;
  }
  (hasH ? rows.slice(1) : rows).forEach((r, i) => {
    const ln = i + (hasH ? 2 : 1), g = k => String(r[map[k]] ?? '').trim(), q = g('q'), o = [g('a'), g('b'), g('c'), g('d')]; let c = g('correct');
    if (!q) return errors.push(`Row ${ln}: question is empty`);
    if (!o[0] || !o[1]) return errors.push(`Row ${ln}: options A and B are needed`);
    c = c.replace(/^(option|opt)\s*/i, ''); const cu = c.toUpperCase(); let L = '';
    if (/^[A-D]$/.test(cu)) L = cu; else if (/^[1-4]$/.test(c)) L = 'ABCD'[+c - 1]; else { const k = o.findIndex(v => v && v.toLowerCase() === c.toLowerCase()); if (k >= 0) L = 'ABCD'[k]; }
    if (!L) return errors.push(`Row ${ln}: correct answer “${c}” is not A, B, C or D`);
    if (!o['ABCD'.indexOf(L)]) return errors.push(`Row ${ln}: correct answer ${L} has an empty option`);
    items.push({ q: q.slice(0, 2000), opt_a: o[0].slice(0, 500), opt_b: o[1].slice(0, 500), opt_c: o[2].slice(0, 500), opt_d: o[3].slice(0, 500), correct: L, marks: Math.min(100, Math.max(1, parseInt(g('marks')) || 1)), explanation: g('exp').slice(0, 2000) });
  });
  EXA.imp = { items, errors, name }; exaImpShow();
}
function exaImpShow() { const el = $('#exa-imp'); if (el) el.innerHTML = exaImpHtml(EXA.curExam); }
function exaImpHtml(eid) {
  EXA.curExam = eid; const I = EXA.imp; if (!I) return '';
  const prev = I.items.slice(0, 5).map((r, i) => `<tr class="border-t border-slate-200"><td class="p-2">${i + 1}</td><td class="p-2">${esc(r.q)}</td><td class="p-2">${esc(r.opt_a)} | ${esc(r.opt_b)}${r.opt_c ? ' | ' + esc(r.opt_c) : ''}${r.opt_d ? ' | ' + esc(r.opt_d) : ''}</td><td class="p-2 text-center"><b>${r.correct}</b></td><td class="p-2 text-center">${r.marks}</td></tr>`).join('');
  return `<div class="card p-4 ${I.items.length ? 'bg-teal-50' : 'bg-red-50'}"><b>${esc(I.name)}:</b> ${I.items.length} valid question(s)${I.errors.length ? `, <span class="text-red-700">${I.errors.length} row(s) skipped</span>` : ''}.
   ${I.errors.length ? `<ul class="text-xs text-red-700 mt-2 list-disc pl-5">${I.errors.slice(0, 8).map(e => `<li>${esc(e)}</li>`).join('')}${I.errors.length > 8 ? `<li>…and ${I.errors.length - 8} more</li>` : ''}</ul>` : ''}
   ${prev ? `<div class="overflow-x-auto mt-3"><table class="w-full text-xs"><thead><tr class="text-left text-ov"><th class="p-2">#</th><th class="p-2">Question</th><th class="p-2">Options</th><th class="p-2">Ans</th><th class="p-2">Marks</th></tr></thead><tbody>${prev}</tbody></table>${I.items.length > 5 ? `<p class="text-xs text-ov mt-1">Showing the first 5 of ${I.items.length}.</p>` : ''}</div>` : ''}
   <div class="flex gap-2 mt-3">${I.items.length ? `<button class="btn bp" id="exa-go" onclick="exaImport(${eid})">Import ${I.items.length} question(s)</button>` : ''}<button class="btn bs" onclick="EXA.imp=null;exaImpShow()">Cancel</button></div></div>`;
}
async function exaImport(eid) {
  const I = EXA.imp; if (!I || !I.items.length) return; const b = $('#exa-go'); if (b) { b.disabled = true; b.textContent = 'Importing…'; }
  const mx = (Array.isArray(EXA.q[eid]) ? EXA.q[eid] : []).reduce((n, q) => Math.max(n, q.sort), 0), rows = I.items.map((x, i) => ({ ...x, exam_id: eid, sort: mx + i + 1 }));
  for (let i = 0; i < rows.length; i += 200) { const { error } = await sb.from('gci_questions').insert(rows.slice(i, i + 200)); if (error) { toast(exaErr(error), 'err'); if (b) { b.disabled = false; b.textContent = 'Try again'; } return; } }
  toast(rows.length + ' questions imported ✔'); EXA.imp = null; delete EXA.q[eid]; EXA.exams = null; route(1);
}

/* ============================================================ STUDENT PICKER (shared by exams and awards) */
async function exaStudentsLoad() {
  EXA.stuBusy = true;
  const cid = _exaCid();
  let pq = sb.from('profiles').select('id,full_name,mobile,state,is_admin,center_id,created_at').order('created_at', { ascending: false }).limit(3000);
  if (cid) pq = pq.eq('center_id', cid);
  let p = await pq;
  if (p.error) p = await sb.from('profiles').select('id,full_name,mobile,state,created_at').order('created_at', { ascending: false }).limit(3000);
  const e = await sb.from('enrollments').select('user_id,course_id').limit(30000);
  if (p.error) toast(exaErr(p.error), 'err');
  EXA.enr = {}; (e.data || []).forEach(r => (EXA.enr[r.user_id] = EXA.enr[r.user_id] || new Set()).add(r.course_id));
  EXA.stu = (p.data || []).filter(s => !s.is_admin); EXA.stuBusy = false; route(1);
}
function exaPicker(done, doneLabel) {
  const cs = (A.courses || []).map(c => `<option value="${c.id}">Enrolled in: ${esc(c.title)}</option>`).join('');
  const rows = EXA.stu.map(s => { const c = [...(EXA.enr[s.id] || [])].join(','); return `<label class="exa-st" data-s="${esc(((s.full_name || '') + ' ' + (s.mobile || '')).toLowerCase())}" data-c=",${c}," data-d="${done.has(s.id) ? 1 : 0}"><input type="checkbox" value="${s.id}" onchange="exaPickToggle(this)" ${EXA.sel.has(s.id) ? 'checked' : ''}><span class="exa-av">${esc(exaIni(s.full_name))}</span><span class="exa-nm"><b>${esc(s.full_name || '(no name)')}</b><small>${esc(s.mobile || 'no mobile')}${s.state ? ' · ' + esc(s.state) : ''}</small></span>${done.has(s.id) ? exaPill(doneLabel, EXA_OK) : ''}</label>`; }).join('');
  return `<div class="exa-pick"><div class="exa-tools"><input id="exa-q" oninput="exaPickFilter()" placeholder="🔍 Search name or mobile" class="${IN} font-normal"><select id="exa-c" onchange="exaPickFilter()" class="${IN} font-normal"><option value="all">All students (${EXA.stu.length})</option>${cs}</select>
   <label class="text-sm flex items-center gap-2 whitespace-nowrap"><input type="checkbox" id="exa-h" class="accent-black w-4 h-4" onchange="exaPickFilter()"> Hide ${esc(doneLabel.toLowerCase())}</label></div>
   <div class="exa-bar"><button class="btn bs" onclick="exaPickAll(true)">Select all shown</button><button class="btn bs" onclick="exaPickAll(false)">Clear</button><span class="text-sm"><b id="exa-cnt">${EXA.sel.size}</b> selected · <span id="exa-shown">${EXA.stu.length}</span> shown</span></div>
   <div class="exa-list" id="exa-list">${rows || '<div class="p-8 text-center text-ov text-sm">No students have registered yet.</div>'}</div></div>`;
}
function exaPickFilter() {
  const q = ($('#exa-q').value || '').trim().toLowerCase(), c = $('#exa-c').value, h = $('#exa-h').checked; let n = 0;
  document.querySelectorAll('#exa-list .exa-st').forEach(r => { const ok = (!q || r.dataset.s.includes(q)) && (c === 'all' || r.dataset.c.includes(',' + c + ',')) && !(h && r.dataset.d === '1'); r.style.display = ok ? '' : 'none'; if (ok) n++; });
  $('#exa-shown').textContent = n;
}
function exaPickToggle(el) { el.checked ? EXA.sel.add(el.value) : EXA.sel.delete(el.value); $('#exa-cnt').textContent = EXA.sel.size; }
function exaPickAll(on) { document.querySelectorAll('#exa-list .exa-st').forEach(r => { if (r.style.display === 'none') return; const i = r.querySelector('input'); i.checked = on; on ? EXA.sel.add(i.value) : EXA.sel.delete(i.value); }); $('#exa-cnt').textContent = EXA.sel.size; }
function exaSelFor(key) { if (EXA.selFor !== key) { EXA.sel = new Set(); EXA.selFor = key; } }

/* ---------- send exam ---------- */
async function exaAssignLoad(eid) { EXA.assign[eid] = 'busy'; const { data, error } = await sb.from('gci_exam_assign').select('user_id').eq('exam_id', eid).limit(20000); if (error) toast(exaErr(error), 'err'); EXA.assign[eid] = new Set((data || []).map(r => r.user_id)); route(1); }
function exaSendView(eid) {
  if (!EXA.exams) { if (!EXA.busy) exaLoad(); return bar('Send exam') + spinner(); }
  const ex = EXA.exams.find(r => r.id === eid); if (!ex) return msgV('Exam not found', '', _exaB() + '/exams', 'Back to exams');
  if (!EXA.stu) { if (!EXA.stuBusy) exaStudentsLoad(); return bar('Send: ' + ex.title) + spinner(); }
  if (!EXA.assign[eid]) { exaAssignLoad(eid); return bar('Send: ' + ex.title) + spinner(); } if (EXA.assign[eid] === 'busy') return bar('Send: ' + ex.title) + spinner();
  exaSelFor('exam' + eid); const done = EXA.assign[eid], nq = EXA.nq[eid] || 0;
  return bar('Send: ' + ex.title, `<a class="btn bs" href="${_exaB()}/exam-questions/${eid}">Questions (${nq})</a><a class="btn bs" href="${_exaB()}/exam-results/${eid}">Results</a>`) + `<div class="adm-wrap">
   ${nq ? '' : `<div class="card p-4 text-sm bg-red-50 mb-4">This exam has <b>no questions</b> yet. <a class="text-p underline font-bold" href="${_exaB()}/exam-questions/${eid}">Add questions first</a>.</div>`}${ex.published ? '' : '<div class="card p-4 text-sm mb-4" style="background:#fffbeb">This exam is set to <b>hidden</b>. Students will not see it until you tick “Visible” on the Exams page.</div>'}
   <div class="card p-4 text-sm bg-teal-50 mb-4">Choose the students who should get this test, then press <b>Send</b>. It appears in their profile under <b>My mock tests</b>. Already sent to <b>${done.size}</b> student(s).</div>
   ${exaPicker(done, 'Sent')}
   <div class="exa-foot"><button class="btn bp py-3 px-8" style="background:#ff6f61" onclick="exaSend(${eid})">📤 Send to selected students</button><button class="btn bs py-3" onclick="exaUnsend(${eid})">Take back from selected</button></div></div>`;
}
async function exaSend(eid) {
  const ids = [...EXA.sel]; if (!ids.length) return toast('Select at least one student.', 'err');
  if (!(EXA.nq[eid] || 0) && !confirm('This exam has no questions yet. Send anyway?')) return;
  const rows = ids.map(u => ({ exam_id: eid, user_id: u }));
  for (let i = 0; i < rows.length; i += 500) { const { error } = await sb.from('gci_exam_assign').upsert(rows.slice(i, i + 500), { onConflict: 'exam_id,user_id', ignoreDuplicates: true }); if (error) return toast(exaErr(error), 'err'); }
  toast('Sent to ' + ids.length + ' student(s) ✔'); EXA.sel = new Set(); delete EXA.assign[eid]; EXA.exams = null; route(1);
}
async function exaUnsend(eid) {
  const ids = [...EXA.sel].filter(u => EXA.assign[eid] && EXA.assign[eid].has && EXA.assign[eid].has(u)); if (!ids.length) return toast('Select students who already have this exam.', 'err');
  if (!confirm('Take this exam back from ' + ids.length + ' student(s)? Their past results stay saved.')) return;
  const { error } = await sb.from('gci_exam_assign').delete().eq('exam_id', eid).in('user_id', ids); if (error) return toast(exaErr(error), 'err');
  toast('Taken back from ' + ids.length + ' student(s).'); EXA.sel = new Set(); delete EXA.assign[eid]; EXA.exams = null; route(1);
}

/* ---------- results ---------- */
async function exaResLoad(eid) {
  EXA.res[eid] = 'busy';
  const [a, t] = await Promise.all([sb.from('gci_exam_assign').select('user_id,assigned_at').eq('exam_id', eid).limit(20000), sb.from('gci_exam_attempts').select('id,user_id,percent,score,total,correct_n,wrong_n,skipped_n,passed,time_taken_sec,submitted_at').eq('exam_id', eid).order('submitted_at', { ascending: false }).limit(20000)]);
  if (a.error || t.error) toast(exaErr(a.error || t.error), 'err'); EXA.res[eid] = { as: a.data || [], at: t.data || [] }; route(1);
}
function exaResults(eid) {
  if (!EXA.exams) { if (!EXA.busy) exaLoad(); return bar('Results') + spinner(); }
  const ex = EXA.exams.find(r => r.id === eid); if (!ex) return msgV('Exam not found', '', _exaB() + '/exams', 'Back to exams');
  if (!EXA.stu) { if (!EXA.stuBusy) exaStudentsLoad(); return bar('Results') + spinner(); }
  if (!EXA.res[eid]) { exaResLoad(eid); return bar('Results: ' + ex.title) + spinner(); } if (EXA.res[eid] === 'busy') return bar('Results: ' + ex.title) + spinner();
  const R = EXA.res[eid], nm = {}; EXA.stu.forEach(s => nm[s.id] = s);
  const by = {}; R.at.forEach(r => { const o = by[r.user_id] = by[r.user_id] || { n: 0, best: 0, last: r.percent, lastAt: r.submitted_at, time: r.time_taken_sec, sc: r.score, tot: r.total, c: r.correct_n, w: r.wrong_n, s: r.skipped_n }; o.n++; o.best = Math.max(o.best, +r.percent); });
  const users = [...new Set([...R.as.map(r => r.user_id), ...Object.keys(by)])];
  const rows = users.map(u => ({ u, s: nm[u] || {}, a: by[u] })).sort((x, y) => (y.a ? y.a.best : -1) - (x.a ? x.a.best : -1));
  const att = rows.filter(r => r.a), avg = att.length ? att.reduce((n, r) => n + r.a.best, 0) / att.length : null, pass = att.filter(r => r.a.best >= ex.pass_percent).length;
  const tr = rows.map(r => { const ok = r.a && r.a.best >= ex.pass_percent, wa = r.s.mobile ? `https://wa.me/91${esc(r.s.mobile)}?text=${encodeURIComponent('Hello ' + (r.s.full_name || '') + ', this is GCI India about your test "' + ex.title + '".')}` : '';
    return `<tr class="border-t border-slate-200"><td class="p-3"><b>${esc(r.s.full_name || '(unknown)')}</b><div class="text-xs text-ov">${esc(r.s.mobile || '')}</div></td><td class="p-3 text-center">${r.a ? exaNum(r.a.sc) + '/' + exaNum(r.a.tot) : '–'}</td><td class="p-3 text-center" style="color:#047857;font-weight:700">${r.a ? r.a.c : '–'}</td><td class="p-3 text-center" style="color:#b91c1c;font-weight:700">${r.a ? r.a.w : '–'}</td><td class="p-3 text-center">${r.a ? r.a.s : '–'}</td><td class="p-3 text-center">${r.a ? exaNum(r.a.best) + '%' : '–'}</td><td class="p-3 text-center">${r.a ? r.a.n : 0}</td><td class="p-3 text-center whitespace-nowrap">${r.a ? exaDate(r.a.lastAt) : '–'}</td><td class="p-3">${!r.a ? exaPill('Not attempted', EXA_WAIT) : ok ? exaPill('Passed', EXA_OK) : exaPill('Needs practice', EXA_BAD)}</td><td class="p-3 text-right">${wa ? `<a class="text-p underline text-xs" target="_blank" rel="noopener" href="${wa}">WhatsApp</a>` : ''}</td></tr>`; }).join('');
  EXA.csvRows = [['Student', 'Mobile', 'Score (last attempt)', 'Out of', 'Correct', 'Wrong', 'Skipped', 'Best %', 'Attempts', 'Last attempt', 'Status'], ...rows.map(r => [r.s.full_name || '', r.s.mobile || '', r.a ? r.a.sc : '', r.a ? r.a.tot : '', r.a ? r.a.c : '', r.a ? r.a.w : '', r.a ? r.a.s : '', r.a ? r.a.best : '', r.a ? r.a.n : 0, r.a ? exaDate(r.a.lastAt) : '', !r.a ? 'Not attempted' : r.a.best >= ex.pass_percent ? 'Passed' : 'Needs practice'])];
  const st = (i, c, n, l) => `<div class="adm-stat"><div class="adm-ic" style="background:${c}"><span class="ms">${i}</span></div><div><b>${n}</b><span class="l">${l}</span></div></div>`;
  return bar('Results: ' + ex.title + (ex.hide_result ? ' 🔒' : ''), `<button class="btn bs" onclick="exaDownload('${esc(ex.title).replace(/[^\w]+/g, '_')}_results.csv',exaCsv(EXA.csvRows))">⬇ Download Excel (CSV)</button><a class="btn bs" href="${_exaB()}/exam-send/${eid}">Send to more</a>`) + `<div class="adm-wrap">
   <div class="adm-stats" style="margin-top:0">${st('send', '#4a74e6', R.as.length, 'Students sent')}${st('task_alt', '#10b981', att.length, 'Attempted')}${st('percent', '#f59e0b', avg === null ? '–' : exaNum(avg) + '%', 'Average (best score)')}${st('emoji_events', '#ff6f61', att.length ? Math.round(pass * 100 / att.length) + '%' : '–', 'Pass rate (' + ex.pass_percent + '%+)')}</div>
   <div class="card mt-4 overflow-x-auto"><table class="w-full text-sm"><thead><tr class="text-left text-xs uppercase text-ov"><th class="p-3">Student</th><th class="p-3 text-center">Score (last)</th><th class="p-3 text-center">Correct</th><th class="p-3 text-center">Wrong</th><th class="p-3 text-center">Skipped</th><th class="p-3 text-center">Best %</th><th class="p-3 text-center">Attempts</th><th class="p-3 text-center">Last attempt</th><th class="p-3">Status</th><th class="p-3"></th></tr></thead><tbody>${tr || '<tr><td class="p-8 text-center text-ov" colspan="10">Nobody has been sent this exam yet.</td></tr>'}</tbody></table></div>
   ${ex.hide_result ? '<p class="text-xs mt-3" style="color:#5b21b6"><b>🔒 Official test:</b> students cannot see any of these numbers. Only admins can.</p>' : ''}<p class="text-xs text-ov mt-3">Use these results to see who is ready for the real exam and who needs more practice.</p></div>`;
}

/* ============================================================ AWARDS (admin) */
async function awLoad() {
  EXA.awBusy = true; const [a, g] = await Promise.all([sb.from('gci_awards').select('*').order('created_at', { ascending: false }), sb.from('gci_award_grants').select('award_id,user_id').limit(50000)]);
  if (a.error) { EXA.err = exaErr(a.error); toast(EXA.err, 'err'); } EXA.awards = a.data || []; EXA.grants = g.data || []; EXA.awBusy = false; route(1);
}
const AW_EMOJI = ['🏆', '🥇', '🥈', '🥉', '🌟', '🎖️', '🏅', '👑', '🎓', '💻', '🚀', '🔥', '📚', '✅', '💯', '🎯'];
function awList() {
  if (!EXA.awards) { if (!EXA.awBusy) awLoad(); return bar('Awards') + spinner(); }
  const e = EXA.eaw && EXA.awards.find(r => r.id === EXA.eaw) || { title: '', description: '', emoji: '🏆', color: '#f59e0b' };
  const cnt = {}; EXA.grants.forEach(g => cnt[g.award_id] = (cnt[g.award_id] || 0) + 1);
  const cards = EXA.awards.map(a => `<div class="card p-4 flex gap-4 items-start"><div class="aw-badge" style="background:${esc(a.color)}">${esc(a.emoji)}</div><div class="min-w-0 flex-1"><b>${esc(a.title)}</b><p class="text-xs text-ov mt-1">${esc(a.description)}</p><div class="text-xs mt-2">${exaPill('Given to ' + (cnt[a.id] || 0), EXA_GREY)}</div>
    <div class="flex flex-wrap gap-2 mt-3"><a class="btn bp" style="background:#ff6f61" href="${_exaB()}/award-send/${a.id}">Send to students</a><button class="btn bs" onclick="EXA.eaw=${a.id};route(1);window.scrollTo(0,0)">Edit</button><button class="btn bs text-red-700" onclick="awDelete(${a.id})">Delete</button></div></div></div>`).join('');
  return bar('Awards') + `<div class="adm-wrap">${EXA.err ? `<div class="card p-4 text-sm bg-red-50 mb-4">${esc(EXA.err)}</div>` : ''}
   <form onsubmit="awSave(event)" class="card p-5 flex flex-col gap-4" style="max-width:760px"><h3 class="font-extrabold">${EXA.eaw ? 'Edit award' : 'Create a new award'}</h3>
    ${lbl('Award name', inp('title', e.title, 'required maxlength="120" placeholder="e.g. Best Typing Speed, Top Scorer, 100% Attendance"'))}
    ${lbl('Message on the award', area('description', e.description, 2, 'maxlength="1000" placeholder="e.g. Awarded for outstanding performance in the CCC mock tests."'))}
    <div><div class="text-sm font-semibold">Icon</div><div class="aw-emojis">${AW_EMOJI.map(x => `<button type="button" onclick="document.getElementById('aw-emoji').value='${x}'">${x}</button>`).join('')}</div>
     <div class="flex items-center gap-3 mt-2"><input id="aw-emoji" name="emoji" value="${esc(e.emoji)}" maxlength="8" class="${IN} font-normal" style="width:90px;text-align:center;font-size:20px"><label class="text-sm font-semibold flex items-center gap-2">Colour <input type="color" name="color" value="${esc(e.color)}" style="width:44px;height:36px;border:0;background:none"></label></div></div>
    <div class="flex gap-3"><button class="btn bp py-3 px-8">${EXA.eaw ? 'Update award' : 'Create award'}</button>${EXA.eaw ? '<button type="button" class="btn bs py-3" onclick="EXA.eaw=null;route(1)">Cancel edit</button>' : ''}</div></form>
   <div class="adm-h3">Your awards (${EXA.awards.length})</div><div class="grid gap-3" style="grid-template-columns:repeat(auto-fill,minmax(320px,1fr))">${cards || '<div class="card p-8 text-center text-ov">No awards yet. Create the first one above.</div>'}</div></div>`;
}
async function awSave(ev) {
  ev.preventDefault(); const f = ev.target, btn = f.querySelector('button.bp'); btn.disabled = true;
  const row = { title: f.title.value.trim(), description: f.description.value.trim(), emoji: (f.emoji.value.trim() || '🏆').slice(0, 8), color: f.color.value };
  if (!EXA.eaw && _exaCid()) row.center_id = _exaCid();
  const r = EXA.eaw ? await sb.from('gci_awards').update(row).eq('id', EXA.eaw) : await sb.from('gci_awards').insert(row);
  btn.disabled = false; if (r.error) return toast(exaErr(r.error), 'err'); toast('Saved ✔'); EXA.eaw = null; EXA.awards = null; route(1);
}
async function awDelete(id) { if (!confirm('Delete this award? It will also disappear from every student who received it.')) return; const { error } = await sb.from('gci_awards').delete().eq('id', id); if (error) return toast(exaErr(error), 'err'); EXA.awards = null; route(1); }
function awSendView(id) {
  if (!EXA.awards) { if (!EXA.awBusy) awLoad(); return bar('Send award') + spinner(); }
  const a = EXA.awards.find(r => r.id === id); if (!a) return msgV('Award not found', '', _exaB() + '/awards', 'Back to awards');
  if (!EXA.stu) { if (!EXA.stuBusy) exaStudentsLoad(); return bar('Send award') + spinner(); }
  exaSelFor('award' + id); const done = new Set(EXA.grants.filter(g => g.award_id === id).map(g => g.user_id));
  return bar('Send award', `<a class="btn bs" href="${_exaB()}/awards">All awards</a>`) + `<div class="adm-wrap">
   <div class="card p-4 flex gap-4 items-center mb-4"><div class="aw-badge" style="background:${esc(a.color)}">${esc(a.emoji)}</div><div><b>${esc(a.title)}</b><p class="text-xs text-ov">${esc(a.description)}</p></div></div>
   ${lbl('Personal note for the winner(s) (optional)', inp('note', '', 'id="aw-note" maxlength="500" placeholder="e.g. Congratulations! Keep it up."'))}<div class="h-4"></div>
   ${exaPicker(done, 'Has award')}
   <div class="exa-foot"><button class="btn bp py-3 px-8" style="background:#ff6f61" onclick="awSend(${id})">🏆 Send award to selected</button><button class="btn bs py-3" onclick="awRevoke(${id})">Take back from selected</button></div></div>`;
}
async function awSend(id) {
  const ids = [...EXA.sel]; if (!ids.length) return toast('Select at least one student.', 'err'); const note = ($('#aw-note') || {}).value || '';
  const rows = ids.map(u => ({ award_id: id, user_id: u, note: note.trim().slice(0, 500) }));
  for (let i = 0; i < rows.length; i += 500) { const { error } = await sb.from('gci_award_grants').upsert(rows.slice(i, i + 500), { onConflict: 'award_id,user_id' }); if (error) return toast(exaErr(error), 'err'); }
  toast('Award sent to ' + ids.length + ' student(s) 🎉'); EXA.sel = new Set(); EXA.awards = null; route(1);
}
async function awRevoke(id) {
  const has = new Set(EXA.grants.filter(g => g.award_id === id).map(g => g.user_id)), ids = [...EXA.sel].filter(u => has.has(u)); if (!ids.length) return toast('Select students who already have this award.', 'err');
  if (!confirm('Take this award back from ' + ids.length + ' student(s)?')) return;
  const { error } = await sb.from('gci_award_grants').delete().eq('award_id', id).in('user_id', ids); if (error) return toast(exaErr(error), 'err');
  toast('Award taken back.'); EXA.sel = new Set(); EXA.awards = null; route(1);
}

/* ============================================================ STUDENT SIDE: mock tests + awards */
const EXS = { list: null, busy: false, id: 0, phase: 'intro', qs: [], ans: {}, idx: 0, deadline: 0, dur: 0, res: null, awards: null, awBusy: false, iv: null, err: '', sending: false };
const exsKey = id => 'gci_exam_' + id;
const exsHead = (t, s) => `<section class="exs-hero"><div class="${sec}"><h1>${t}</h1>${s ? `<p>${s}</p>` : ''}</div></section>`;
function examStudentView(a, b) {
  if (a === 'my-awards') return exsAwards();
  if (a === 'mock-test') return exsTest(+b);
  return exsList();
}
async function exsLoadList() {
  EXS.busy = true; const { data, error } = await sb.rpc('gci_my_exams'); if (error) { EXS.err = exaErr(error); toast(EXS.err, 'err'); }
  EXS.list = data || []; EXS.busy = false; route(1);
}
function exsList() {
  if (!EXS.list) { if (!EXS.busy) exsLoadList(); return exsHead('My mock tests') + spinner(); }
  const cards = EXS.list.map(x => { const tried = +x.attempts > 0, ok = tried && !x.hide_result && +x.best_percent >= x.pass_percent;
    return `<div class="card p-5 exs-card"><div class="flex flex-wrap items-start justify-between gap-2"><div class="min-w-0"><b class="text-lg">${esc(x.title)}</b>${x.course_title ? `<div class="text-xs text-ov">${esc(x.course_title)}</div>` : ''}</div>${x.hide_result ? (tried ? exaPill('Submitted ✔', EXA_OK) : exaPill('🔒 Official test', 'background:#ede9fe;color:#5b21b6')) : tried ? exaPill(ok ? 'Passed ✔' : 'Keep practising', ok ? EXA_OK : EXA_WAIT) : exaPill('New', 'background:#dbeafe;color:#1e40af')}</div>
     ${x.description ? `<p class="text-sm text-ov mt-2">${esc(x.description).slice(0, 220)}</p>` : ''}
     <div class="exa-chips"><span>📝 <b>${x.q_count}</b> questions</span><span>⏱ <b>${x.duration_min}</b> min</span><span>🎯 Pass <b>${x.pass_percent}%</b></span>${+x.negative_marks ? `<span>➖ ${x.negative_marks} per wrong</span>` : ''}</div>
     ${tried && !x.hide_result ? `<div class="exs-score"><div><small>Best score</small><b>${exaNum(x.best_percent)}%</b></div><div><small>Last score</small><b>${exaNum(x.last_percent)}%</b></div><div><small>Attempts</small><b>${x.attempts}</b></div></div>` : ''}
     ${x.hide_result && tried ? `<p class="text-sm mt-4" style="color:#065f46"><b>Your answers were submitted on ${exaDate(x.last_at)}.</b> Your teacher will share the result.</p>` : `<a class="btn bp mt-4" href="/mock-test/${x.exam_id}">${tried ? 'Take it again' : 'Start test'} →</a>`}</div>`; }).join('');
  return exsHead('My mock tests', 'Practice tests sent to you by GCI India. Take them as many times as you like.') + `<section class="${sec} py-8">${EXS.err ? `<div class="card p-4 text-sm bg-red-50 mb-4">${esc(EXS.err)}</div>` : ''}<div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">${cards || '<div class="card p-8 text-center text-ov" style="grid-column:1/-1">No tests have been sent to you yet.<br>Your teacher will send mock tests here before your exam.</div>'}</div></section>`;
}
function exsReset(id) { clearInterval(EXS.iv); window.onbeforeunload = null; Object.assign(EXS, { id, phase: 'intro', qs: [], ans: {}, idx: 0, deadline: 0, res: null, sending: false }); }
function exsTest(id) {
  if (!EXS.list) { if (!EXS.busy) exsLoadList(); return exsHead('Mock test') + spinner(); }
  if (EXS.id !== id) {
    exsReset(id);
    try { const s = JSON.parse(sessionStorage.getItem(exsKey(id)) || 'null'); if (s && s.qs && s.qs.length) { Object.assign(EXS, { phase: 'run', qs: s.qs, ans: s.ans || {}, idx: s.idx || 0, deadline: s.deadline, dur: s.dur }); setTimeout(exsTick, 0); } } catch (e) { }
  }
  const x = EXS.list.find(r => r.exam_id === id); if (!x) return msgV('Test not found', 'This test is not available for you. Ask your teacher to send it again.', '/mock-tests', 'My mock tests');
  if (EXS.phase === 'run') return exsRun(x);
  if (EXS.phase === 'result') return exsResult(x);
  return exsHead(esc(x.title), x.course_title ? esc(x.course_title) : '') + `<section class="${sec} py-8"><div class="card p-6 exs-intro">
    <div class="exa-chips" style="margin-top:0"><span>📝 <b>${x.q_count}</b> questions</span><span>🏁 <b>${x.total_marks}</b> marks</span><span>⏱ <b>${x.duration_min}</b> minutes</span><span>🎯 Pass <b>${x.pass_percent}%</b></span>${+x.negative_marks ? `<span>➖ ${x.negative_marks} marks for each wrong answer</span>` : ''}</div>
    ${x.description ? `<h3 class="font-bold mt-5">Instructions</h3><p class="text-sm mt-1" style="white-space:pre-line">${esc(x.description)}</p>` : ''}
    <ul class="text-sm text-ov mt-4 list-disc pl-5 flex flex-col gap-1"><li>The timer starts when you press <b>Start</b> and the test submits itself when time ends.</li><li>You can move between questions and change answers before you submit.</li>${x.hide_result ? '<li><b>This is an official test.</b> You can submit it only once, and your result will be shared by your teacher.</li>' : ''}<li>Do not close this page during the test. If it refreshes, your answers are kept.</li></ul>
    ${+x.q_count && x.hide_result && +x.attempts > 0 ? '<p class="mt-5 font-semibold" style="color:#065f46">✔ You have already submitted this test.</p>' : +x.q_count ? `<button class="btn bp mt-6 py-3 px-8" id="exs-start" onclick="exsStart(${id})">▶ Start test</button>` : '<p class="mt-5 text-red-700 font-semibold">This test has no questions yet. Please check later.</p>'} <a href="/mock-tests" class="btn bs mt-6 py-3">Back</a></div></section>`;
}
async function exsStart(id) {
  const b = $('#exs-start'); if (b) { b.disabled = true; b.textContent = 'Loading questions…'; }
  const { data, error } = await sb.rpc('gci_exam_questions', { p_exam: id });
  if (error) { toast(exaErr(error), 'err'); if (b) { b.disabled = false; b.textContent = '▶ Start test'; } return; }
  const x = EXS.list.find(r => r.exam_id === id); EXS.qs = data || []; EXS.ans = {}; EXS.idx = 0; EXS.dur = x.duration_min * 60; EXS.deadline = Date.now() + EXS.dur * 1000; EXS.phase = 'run'; exsSave(); route(1); window.scrollTo(0, 0); setTimeout(exsTick, 0);
}
function exsSave() { try { sessionStorage.setItem(exsKey(EXS.id), JSON.stringify({ qs: EXS.qs, ans: EXS.ans, idx: EXS.idx, deadline: EXS.deadline, dur: EXS.dur })); } catch (e) { } }
const exsFmt = s => { s = Math.max(0, s); const h = Math.floor(s / 3600), m2 = Math.floor(s % 3600 / 60), c = s % 60; return (h ? h + ':' : '') + String(m2).padStart(2, '0') + ':' + String(c).padStart(2, '0'); };
function exsTick() {
  clearInterval(EXS.iv); window.onbeforeunload = e => { if (EXS.phase === 'run') { e.preventDefault(); e.returnValue = ''; } };
  const step = () => { if (EXS.phase !== 'run') { clearInterval(EXS.iv); window.onbeforeunload = null; return; } const el = $('#extime'); const left = Math.round((EXS.deadline - Date.now()) / 1000);
    if (el) { el.textContent = exsFmt(left); el.parentNode.classList.toggle('low', left <= 60); }
    if (left <= 0) { clearInterval(EXS.iv); exsSubmit(true); } };
  step(); EXS.iv = setInterval(step, 1000);
}
function exsRun(x) {
  return `<section class="exs-bar"><div class="${sec} flex items-center justify-between gap-3"><b class="truncate">${esc(x.title)}</b><span class="exs-timer"><span class="ms">timer</span><b id="extime">${exsFmt(Math.round((EXS.deadline - Date.now()) / 1000))}</b></span></div></section>
  <section class="${sec} py-6"><div id="exrun">${exsRunInner()}</div></section>`;
}
function exsRunInner() {
  const q = EXS.qs[EXS.idx], n = EXS.qs.length, a = EXS.ans, done = Object.keys(a).filter(k => a[k]).length;
  const opts = ['A', 'B', 'C', 'D'].map(L => { const t = q['opt_' + L.toLowerCase()]; return t ? `<button class="exs-opt ${a[q.id] === L ? 'sel' : ''}" onclick="exsPick(${q.id},'${L}')"><span>${L}</span>${esc(t)}</button>` : ''; }).join('');
  const pal = EXS.qs.map((r, i) => `<button class="${i === EXS.idx ? 'cur' : ''} ${a[r.id] ? 'done' : ''}" onclick="exsGo(${i})">${i + 1}</button>`).join('');
  return `<div class="exs-grid"><div class="card p-5"><div class="text-xs text-ov font-semibold">Question ${EXS.idx + 1} of ${n} · ${q.marks} mark${q.marks > 1 ? 's' : ''}</div><h2 class="exs-q">${esc(q.q)}</h2><div class="exs-opts">${opts}</div>
    <div class="flex flex-wrap gap-2 mt-5"><button class="btn bs" ${EXS.idx ? '' : 'disabled'} onclick="exsGo(${EXS.idx - 1})">← Previous</button>${a[q.id] ? `<button class="btn bs" onclick="exsPick(${q.id},'')">Clear answer</button>` : ''}${EXS.idx < n - 1 ? `<button class="btn bp" onclick="exsGo(${EXS.idx + 1})">Next →</button>` : `<button class="btn bp" style="background:#10b981" onclick="exsConfirm()">Finish & submit</button>`}</div></div>
   <div class="card p-4 exs-side"><div class="text-sm font-bold">Answered ${done} / ${n}</div><div class="exs-bar2"><i style="width:${Math.round(done * 100 / n)}%"></i></div><div class="exs-pal">${pal}</div><button class="btn bp w-full mt-3" style="background:#10b981" onclick="exsConfirm()">Submit test</button></div></div>`;
}
function exsPaint() { const el = $('#exrun'); if (el) el.innerHTML = exsRunInner(); }
function exsPick(qid, L) { if (L) EXS.ans[qid] = L; else delete EXS.ans[qid]; exsSave(); exsPaint(); }
function exsGo(i) { if (i < 0 || i >= EXS.qs.length) return; EXS.idx = i; exsSave(); exsPaint(); window.scrollTo(0, 0); }
function exsConfirm() {
  const un = EXS.qs.filter(r => !EXS.ans[r.id]).length;
  if (confirm(un ? `You have ${un} unanswered question(s). Submit the test now?` : 'Submit the test now?')) exsSubmit(false);
}
async function exsSubmit(auto) {
  if (EXS.sending) return; EXS.sending = true; clearInterval(EXS.iv);
  const used = Math.min(EXS.dur, Math.max(0, Math.round(EXS.dur - (EXS.deadline - Date.now()) / 1000)));
  if (auto) toast('Time is over. Submitting your test…');
  const { data, error } = await sb.rpc('gci_submit_exam', { p_exam: EXS.id, p_answers: EXS.ans, p_time: used });
  EXS.sending = false;
  if (error) { toast(exaErr(error) + ' Your answers are saved on this page; press Submit again.', 'err'); if (EXS.phase === 'run') { EXS.deadline = Math.max(EXS.deadline, Date.now() + 1000 * 30); exsTick(); } return; }
  EXS.res = data; EXS.phase = 'result'; EXS.list = null; window.onbeforeunload = null; try { sessionStorage.removeItem(exsKey(EXS.id)); } catch (e) { }
  route(1); window.scrollTo(0, 0);
}
function exsResult(x) {
  const r = EXS.res; if (!r) { exsReset(EXS.id); return exsTest(EXS.id); }
  if (r.hidden) return exsHead('Test submitted', esc(x.title)) + `<section class="${sec} py-8"><div class="card p-8 text-center" style="max-width:640px;margin:0 auto"><div style="font-size:64px">✅</div><h2 class="text-2xl font-extrabold mt-2">Your test has been submitted</h2><p class="text-ov mt-2">Thank you! Your answers are saved. This was an official test, so your result will be shared with you by your teacher.</p><a class="btn bp mt-6" href="/mock-tests">Back to my tests</a></div></section>`;
  const col = r.passed ? '#10b981' : '#f59e0b', used = Math.min(EXS.dur || 0, 99999);
  const rev = (r.review || []).map((q, i) => { const ok = q.yours && q.yours === q.correct;
    return `<div class="card p-4 exs-rv ${!q.yours ? 'skip' : ok ? 'ok' : 'bad'}"><div class="text-xs font-bold">${!q.yours ? '⏭ Skipped' : ok ? '✔ Correct' : '✘ Wrong'} · Q${i + 1} · ${q.marks} mark${q.marks > 1 ? 's' : ''}</div><b class="block mt-1">${esc(q.q)}</b>
     <div class="exa-opts mt-2">${['a', 'b', 'c', 'd'].map(k => { const L = k.toUpperCase(); if (!q[k]) return ''; const cls = L === q.correct ? 'ok' : L === q.yours ? 'bad' : ''; return `<div class="${cls}"><b>${L}.</b> ${esc(q[k])}${L === q.correct ? ' ✔ correct' : ''}${L === q.yours && L !== q.correct ? ' ✘ your answer' : ''}</div>`; }).join('')}</div>
     ${q.explanation ? `<p class="text-xs mt-2">💡 ${esc(q.explanation)}</p>` : ''}</div>`; }).join('');
  return exsHead('Test result', esc(x.title)) + `<section class="${sec} py-8"><div class="card p-6 exs-res"><div class="exs-ring" style="background:conic-gradient(${col} ${r.percent * 3.6}deg,#e6e9f2 0)"><div><b>${exaNum(r.percent)}%</b><small>${exaNum(r.score)} / ${r.total}</small></div></div>
    <div><h2 class="text-2xl font-extrabold" style="color:${col}">${r.passed ? 'Well done! You passed 🎉' : 'Good effort! Keep practising 💪'}</h2><p class="text-sm text-ov mt-1">Pass mark is ${r.pass_percent}%. ${r.passed ? 'You are on track for the real exam.' : 'Review the answers below and try again.'}</p>
     <div class="exa-chips"><span>✔ <b>${r.correct}</b> correct</span><span>✘ <b>${r.wrong}</b> wrong</span><span>⏭ <b>${r.skipped}</b> skipped</span></div>
     <div class="flex flex-wrap gap-2 mt-4"><button class="btn bp" onclick="exsReset(0);route(1)">Try again</button><a class="btn bs" href="/mock-tests">All my tests</a></div></div></div>
   <h3 class="text-xl font-bold mt-8 mb-3">Review your answers</h3><div class="flex flex-col gap-3">${rev}</div></section>`;
}

/* ---------- my awards ---------- */
async function exsAwLoad() { EXS.awBusy = true; const { data, error } = await sb.rpc('gci_my_awards'); if (error) toast(exaErr(error), 'err'); EXS.awards = data || []; EXS.awBusy = false; route(1); }
function exsAwards() {
  if (!EXS.awards) { if (!EXS.awBusy) exsAwLoad(); return exsHead('My awards') + spinner(); }
  const cards = EXS.awards.map((a, i) => `<div class="card p-5 text-center aw-card"><div class="aw-badge big" style="background:${esc(a.color)}">${esc(a.emoji)}</div><b class="text-lg block mt-3">${esc(a.title)}</b>${a.description ? `<p class="text-sm text-ov mt-1">${esc(a.description)}</p>` : ''}${a.note ? `<p class="text-sm mt-2" style="font-style:italic">“${esc(a.note)}”</p>` : ''}<div class="text-xs text-ov mt-3">Awarded on ${exaDate(a.granted_at)}</div><button class="btn bs mt-3" onclick="exsAwPrint(${i})">🖨 Print certificate</button></div>`).join('');
  return exsHead('My awards', 'Recognition you have earned at GCI India.') + `<section class="${sec} py-8"><div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">${cards || '<div class="card p-8 text-center text-ov" style="grid-column:1/-1">No awards yet. Keep learning and taking mock tests: your first award is coming! 🌟</div>'}</div></section>`;
}
function exsAwPrint(i) {
  const a = EXS.awards[i]; if (!a) return; const o = (typeof GCI_ORG !== 'undefined' && GCI_ORG) || {}, nm = (S.profile && S.profile.full_name) || S.user.email;
  const w = window.open('', '_blank'); if (!w) return toast('Please allow pop-ups to print the certificate.', 'err');
  w.document.write(`<!doctype html><meta charset="utf-8"><title>Award - ${esc(a.title)}</title><style>@page{size:A4 landscape;margin:0}body{margin:0;font-family:Georgia,serif;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#fff}.c{width:1000px;height:690px;box-sizing:border-box;border:14px double ${esc(a.color)};padding:40px;text-align:center;position:relative}.e{font-size:84px}.t{font-size:44px;font-weight:bold;color:#1c1d1f;margin:6px 0}.n{font-size:40px;color:${esc(a.color)};border-bottom:2px solid #ccc;display:inline-block;padding:0 40px;margin:10px 0}.s{margin-top:60px;display:flex;justify-content:space-between;font-size:16px;padding:0 40px}p{font-size:20px;color:#444;margin:8px 60px}</style>
  <div class="c"><div style="letter-spacing:6px;color:#777">${esc(o.name || 'GLOBAL COMPUTER INSTITUTE')}</div><div class="e">${esc(a.emoji)}</div><div class="t">${esc(a.title)}</div><p>This award is proudly presented to</p><div class="n">${esc(nm)}</div>${a.description ? `<p>${esc(a.description)}</p>` : ''}${a.note ? `<p><i>“${esc(a.note)}”</i></p>` : ''}<div class="s"><span>Date: ${exaDate(a.granted_at)}</span><span>${esc(o.signatory || 'Director')}<br><small>${esc(o.signatoryTitle || 'GCI India')}</small></span></div></div><script>setTimeout(function(){print()},400)<\/script>`);
  w.document.close();
}
