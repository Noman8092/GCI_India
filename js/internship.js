/* GCI India: Internship. Admin posts internships and manages applicants; students apply. Lazy-loaded. Admin screens also need exams.js (names). Needs supabase/019_downloads_internship.sql. */
window.GCI_INT = true;
const INT = { list: null, busy: false, apps: {}, cnt: {}, err: '', q: '' };
const intErr = e => /relation|does not exist|schema cache|gci_intern/i.test((e && e.message) || '') ? 'Internship tables are missing. Run supabase/019_downloads_internship.sql in Supabase → SQL Editor.' : friendly(e);
const intToday = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);
const intDate = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '–';
const INT_ST = { applied: ['Applied', 'background:#dbeafe;color:#1e40af'], shortlisted: ['Shortlisted', 'background:#fef3c7;color:#92400e'], selected: ['Selected 🎉', 'background:#d1fae5;color:#065f46'], rejected: ['Not selected', 'background:#fee2e2;color:#991b1b'] };
const intPill = s => `<span class="adm-pill" style="${(INT_ST[s] || INT_ST.applied)[1]}">${(INT_ST[s] || INT_ST.applied)[0]}</span>`;
const intStu = u => (typeof EXA !== 'undefined' && EXA.stu || []).find(s => s.id === u) || {};

/* ============================================================ ADMIN */
function internshipAdminView(b, x) { if (b === 'internship') return intForm(x); if (b === 'internship-apps') return intApps(+x); return intList(); }
async function intLoad() {
  INT.busy = true; INT.err = ''; const [i, a] = await Promise.all([sb.from('gci_internships').select('*').order('created_at', { ascending: false }), sb.from('gci_internship_apps').select('internship_id,status').limit(50000)]);
  if (i.error) { INT.err = intErr(i.error); toast(INT.err, 'err'); } INT.cnt = {}; (a.data || []).forEach(r => { const o = INT.cnt[r.internship_id] = INT.cnt[r.internship_id] || { n: 0, applied: 0, shortlisted: 0, selected: 0, rejected: 0 }; o.n++; o[r.status]++; });
  INT.list = i.data || []; INT.busy = false; route(1);
}
function intList() {
  const add = '<a href="/admin/internship/new" class="btn bg-white text-black">+ Add internship</a>';
  if (!INT.list) { if (!INT.busy) intLoad(); return bar('Internship', add) + spinner(); }
  const cards = INT.list.map(x => { const c = INT.cnt[x.id] || { n: 0, applied: 0, shortlisted: 0, selected: 0 }, over = x.last_date && x.last_date < intToday();
    return `<div class="card p-4 ${x.status === 'closed' ? 'opacity-70' : ''}"><div class="flex flex-wrap justify-between gap-2"><div class="min-w-0"><b class="text-base">${esc(x.title)}</b> <span class="adm-pill" style="${x.status === 'open' && !over ? 'background:#d1fae5;color:#065f46' : 'background:#eef0f6;color:#475069'}">${x.status === 'open' && !over ? 'Open' : 'Closed'}</span>
      <div class="text-xs text-ov mt-1">${esc(x.org || '')}${x.org ? ' · ' : ''}${esc(x.mode)}${x.duration ? ' · ' + esc(x.duration) : ''}${x.stipend ? ' · ' + esc(x.stipend) : ''}${x.seats ? ' · ' + x.seats + ' seats' : ''} · Last date ${intDate(x.last_date)}</div></div>
      <div class="exa-chips" style="margin:0"><span><b>${c.n}</b> applied</span><span><b>${c.shortlisted}</b> shortlisted</span><span><b>${c.selected}</b> selected</span></div></div>
     <div class="flex flex-wrap gap-2 mt-3"><a class="btn bp" style="background:#ff6f61" href="/admin/internship-apps/${x.id}">Applicants</a><a class="btn bs" href="/admin/internship/${x.id}">Edit</a><button class="btn bs" onclick="intToggle(${x.id},'${x.status === 'open' ? 'closed' : 'open'}')">${x.status === 'open' ? 'Close' : 'Reopen'}</button><button class="btn bs text-red-700" onclick="intDelete(${x.id})">Delete</button></div></div>`; }).join('');
  return bar('Internship', add) + `<div class="adm-wrap">${INT.err ? `<div class="card p-4 text-sm bg-red-50 mb-4">${esc(INT.err)}</div>` : ''}<div class="card p-4 text-sm bg-teal-50 mb-5"><b>How it works:</b> post an internship → students apply from <b>Internship</b> in their dashboard → open <b>Applicants</b> to shortlist, select or reject → delete old postings and applications to keep the database light.</div><div class="flex flex-col gap-3">${cards || '<div class="card p-8 text-center text-ov">No internships yet. Press <b>+ Add internship</b>.</div>'}</div></div>`;
}
function intForm(x) {
  const isNew = x === 'new'; if (!INT.list) { if (!INT.busy) intLoad(); return bar('Internship') + spinner(); }
  const e = isNew ? { title: '', org: 'GCI India', description: '', skills: '', duration: '', mode: 'Onsite', stipend: '', seats: 0, last_date: '', status: 'open' } : INT.list.find(r => r.id === +x); if (!e) return msgV('Internship not found', '', '/admin/internships', 'Back to internships');
  return bar(isNew ? 'Add internship' : 'Edit internship') + `<div class="adm-wrap"><form onsubmit="intSave(event,${isNew ? 0 : e.id})" class="card p-5 flex flex-col gap-4" style="max-width:760px">
   ${lbl('Internship title', inp('title', e.title, 'required maxlength="120" placeholder="e.g. Web Development Intern"'))}
   <div class="grid sm:grid-cols-2 gap-4">${lbl('Company / department', inp('org', e.org, 'maxlength="120"'))}${lbl('Mode', `<select name="mode" class="${IN} mt-1 font-normal">${['Onsite', 'Online', 'Hybrid'].map(m2 => `<option ${m2 === e.mode ? 'selected' : ''}>${m2}</option>`).join('')}</select>`)}</div>
   <div class="grid sm:grid-cols-3 gap-4">${lbl('Duration', inp('duration', e.duration, 'maxlength="60" placeholder="e.g. 3 months"'))}${lbl('Stipend', inp('stipend', e.stipend, 'maxlength="60" placeholder="e.g. ₹3000/month or Unpaid"'))}${lbl('Seats (0 = not fixed)', inp('seats', e.seats, 'type="number" min="0"'))}</div>
   ${lbl('Skills needed', inp('skills', e.skills, 'maxlength="300" placeholder="e.g. HTML, CSS, basic JavaScript"'))}
   ${lbl('Details', area('description', e.description, 5, 'maxlength="2000" placeholder="What will the intern do? Any conditions?"'))}
   ${lbl('Last date to apply', inp('last_date', e.last_date || '', 'type="date"'))}
   <label class="text-sm font-semibold flex items-center gap-2"><input type="checkbox" name="open" class="accent-black w-4 h-4" ${e.status === 'open' ? 'checked' : ''}> Open for applications</label>
   <div class="flex gap-3"><button class="btn bp py-3 px-8">Save</button><a href="/admin/internships" class="btn bs py-3">Cancel</a></div></form></div>`;
}
async function intSave(ev, id) {
  ev.preventDefault(); const f = ev.target, b = f.querySelector('button.bp'); b.disabled = true;
  const row = { title: f.title.value.trim(), org: f.org.value.trim(), mode: f.mode.value, duration: f.duration.value.trim(), stipend: f.stipend.value.trim(), seats: parseInt(f.seats.value) || 0, skills: f.skills.value.trim(), description: f.description.value.trim(), last_date: f.last_date.value || null, status: f.open.checked ? 'open' : 'closed' };
  const r = id ? await sb.from('gci_internships').update(row).eq('id', id) : await sb.from('gci_internships').insert(row); b.disabled = false; if (r.error) return toast(intErr(r.error), 'err'); toast('Saved ✔'); INT.list = null; go('/admin/internships');
}
async function intToggle(id, st) { const { error } = await sb.from('gci_internships').update({ status: st }).eq('id', id); if (error) return toast(intErr(error), 'err'); INT.list = null; route(1); }
async function intDelete(id) { if (!confirm('Delete this internship and ALL its applications? This cannot be undone.')) return; const { error } = await sb.from('gci_internships').delete().eq('id', id); if (error) return toast(intErr(error), 'err'); toast('Deleted.'); INT.list = null; delete INT.apps[id]; route(1); }
/* ---- applicants ---- */
async function intAppsLoad(id) { INT.apps[id] = 'busy'; const { data, error } = await sb.from('gci_internship_apps').select('*').eq('internship_id', id).order('created_at', { ascending: false }).limit(5000); if (error) toast(intErr(error), 'err'); INT.apps[id] = data || []; route(1); }
function intApps(id) {
  if (!INT.list) { if (!INT.busy) intLoad(); return bar('Applicants') + spinner(); } const it = INT.list.find(r => r.id === id); if (!it) return msgV('Internship not found', '', '/admin/internships', 'Back to internships');
  if (!EXA.stu) { if (!EXA.stuBusy) exaStudentsLoad(); return bar(it.title) + spinner(); } if (!INT.apps[id]) { intAppsLoad(id); return bar(it.title) + spinner(); } if (INT.apps[id] === 'busy') return bar(it.title) + spinner();
  const A2 = INT.apps[id], rows = A2.map(a => { const s = intStu(a.user_id), wa = s.mobile ? `https://wa.me/91${s.mobile}?text=${encodeURIComponent('Hello ' + (s.full_name || '') + ', this is GCI India about your internship application: ' + it.title)}` : '';
    return `<tr class="border-t border-slate-200"><td class="p-3"><b>${esc(s.full_name || '(unknown)')}</b><div class="text-xs text-ov">${esc(s.mobile || '')} · applied ${intDate(a.created_at.slice(0, 10))}</div></td><td class="p-3 text-sm" style="max-width:280px">${esc(a.message) || '<span class="text-ov">–</span>'}${a.resume_link ? `<div><a class="text-p underline text-xs" href="${esc(a.resume_link)}" target="_blank" rel="noopener">Resume / portfolio ↗</a></div>` : ''}</td>
     <td class="p-3"><select class="${IN} font-normal" onchange="intStatus(${a.id},${id},this.value)">${Object.keys(INT_ST).map(k => `<option value="${k}" ${k === a.status ? 'selected' : ''}>${INT_ST[k][0]}</option>`).join('')}</select></td>
     <td class="p-3 whitespace-nowrap">${wa ? `<a class="btn bs" target="_blank" rel="noopener" href="${wa}">💬</a> ` : ''}<button class="btn bs text-red-700" onclick="intDelApps([${a.id}],${id})">Delete</button></td></tr>`; }).join('');
  INT.csv = [['Student', 'Mobile', 'Status', 'Applied on', 'Message', 'Resume link'], ...A2.map(a => { const s = intStu(a.user_id); return [s.full_name || '', s.mobile || '', INT_ST[a.status][0], a.created_at.slice(0, 10), a.message, a.resume_link]; })];
  const n = k => A2.filter(a => a.status === k).length;
  return bar('Applicants: ' + it.title, `<button class="btn bs" onclick="exaDownload('internship_applicants.csv',exaCsv(INT.csv))">⬇ Download Excel (CSV)</button><a class="btn bs" href="/admin/internships">All internships</a>`) + `<div class="adm-wrap"><div class="exa-chips" style="margin:0 0 14px"><span><b>${A2.length}</b> applicants</span><span><b>${n('shortlisted')}</b> shortlisted</span><span><b>${n('selected')}</b> selected</span><span><b>${n('rejected')}</b> not selected</span></div>
   <div class="flex flex-wrap gap-2 mb-3"><button class="btn bs text-red-700" onclick="intDelApps(INT.apps[${id}].filter(a=>a.status==='rejected').map(a=>a.id),${id})">🗑 Delete “Not selected”</button><button class="btn bs text-red-700" onclick="intDelApps(INT.apps[${id}].map(a=>a.id),${id})">🗑 Delete all applicants</button></div>
   <div class="card overflow-x-auto"><table class="w-full text-sm"><thead><tr class="text-left text-xs uppercase text-ov"><th class="p-3">Student</th><th class="p-3">Message</th><th class="p-3">Status</th><th class="p-3"></th></tr></thead><tbody>${rows || '<tr><td colspan="4" class="p-10 text-center text-ov">No applications yet.</td></tr>'}</tbody></table></div></div>`;
}
async function intStatus(appId, id, st) { const { error } = await sb.from('gci_internship_apps').update({ status: st, updated_at: new Date().toISOString() }).eq('id', appId); if (error) return toast(intErr(error), 'err'); toast('Status updated ✔'); INT.list = null; delete INT.apps[id]; route(1); }
async function intDelApps(ids, id) {
  if (!ids.length) return toast('Nothing to delete.'); if (!confirm('Delete ' + ids.length + ' application(s)? This cannot be undone. (Tip: download the CSV first.)')) return;
  for (let i = 0; i < ids.length; i += 200) { const { error } = await sb.from('gci_internship_apps').delete().in('id', ids.slice(i, i + 200)); if (error) return toast(intErr(error), 'err'); }
  toast('Deleted ✔'); INT.list = null; delete INT.apps[id]; route(1);
}

/* ============================================================ STUDENT: /my-internship */
const INTS = { list: null, mine: {}, busy: false, open: 0, err: '' };
async function intsLoad() {
  INTS.busy = true; const [i, a] = await Promise.all([sb.from('gci_internships').select('*').order('created_at', { ascending: false }).limit(200), sb.from('gci_internship_apps').select('*').order('created_at', { ascending: false })]);
  if (i.error) { INTS.err = intErr(i.error); toast(INTS.err, 'err'); } INTS.mine = {}; (a.data || []).forEach(r => INTS.mine[r.internship_id] = r); INTS.list = i.data || []; INTS.busy = false; route(1);
}
function internshipStudentView() {
  const head = (t, s) => `<section class="exs-hero"><div class="${sec}"><h1>${t}</h1>${s ? `<p>${s}</p>` : ''}</div></section>`;
  if (!INTS.list) { if (!INTS.busy) intsLoad(); return head('Internship') + spinner(); }
  const today = intToday(), shown = INTS.list.filter(x => (x.status === 'open' && !(x.last_date && x.last_date < today)) || INTS.mine[x.id]);
  const cards = shown.map(x => { const a = INTS.mine[x.id], open = x.status === 'open' && !(x.last_date && x.last_date < today);
    return `<div class="card p-5"><div class="flex flex-wrap justify-between gap-2"><div><b class="text-lg">${esc(x.title)}</b><div class="text-xs text-ov mt-1">${esc(x.org || '')}${x.org ? ' · ' : ''}${esc(x.mode)}${x.duration ? ' · ' + esc(x.duration) : ''}${x.stipend ? ' · 💰 ' + esc(x.stipend) : ''}${x.seats ? ' · ' + x.seats + ' seats' : ''}</div></div>${a ? intPill(a.status) : ''}</div>
     ${x.skills ? `<p class="text-sm mt-2"><b>Skills:</b> ${esc(x.skills)}</p>` : ''}${x.description ? `<p class="text-sm mt-2" style="white-space:pre-line">${esc(x.description)}</p>` : ''}<p class="text-xs text-ov mt-2">Last date to apply: ${intDate(x.last_date)}</p>
     ${a ? `<p class="text-sm mt-3" style="color:#065f46"><b>You applied on ${intDate(a.created_at.slice(0, 10))}.</b>${a.status === 'applied' ? ' We will update the status here.' : ''}</p>${a.status === 'applied' ? `<button class="btn bs mt-2 text-red-700" onclick="intWithdraw(${a.id})">Withdraw application</button>` : ''}`
      : open ? (INTS.open === x.id ? `<form class="mt-4 flex flex-col gap-3" onsubmit="intApply(event,${x.id})"><label class="text-sm font-semibold">Why do you want this internship? (optional)<textarea name="message" rows="3" maxlength="1000" class="${IN} mt-1 font-normal"></textarea></label><label class="text-sm font-semibold">Resume / portfolio link (optional)<input name="resume" type="url" maxlength="500" placeholder="https://" class="${IN} mt-1 font-normal"></label><div class="flex gap-2"><button class="btn bp">Submit application</button><button type="button" class="btn bs" onclick="INTS.open=0;route(1)">Cancel</button></div></form>` : `<button class="btn bp mt-4" onclick="INTS.open=${x.id};route(1)">Apply now</button>`) : ''}</div>`; }).join('');
  return head('Internship', 'Apply for internships offered by GCI India.') + `<section class="${sec} py-8">${INTS.err ? `<div class="card p-4 text-sm bg-red-50 mb-4">${esc(INTS.err)}</div>` : ''}<div class="flex flex-col gap-4" style="max-width:820px">${cards || '<div class="card p-8 text-center text-ov">No internship is open right now. Please check again soon.</div>'}</div></section>`;
}
async function intApply(ev, id) {
  ev.preventDefault(); const f = ev.target, b = f.querySelector('button.bp'); b.disabled = true; const { error } = await sb.rpc('gci_internship_apply', { p_id: id, p_message: f.message.value, p_resume: f.resume.value });
  b.disabled = false; if (error) return toast(intErr(error), 'err'); toast('Application submitted ✔'); INTS.open = 0; INTS.list = null; route(1);
}
async function intWithdraw(appId) { if (!confirm('Withdraw your application?')) return; const { error } = await sb.from('gci_internship_apps').delete().eq('id', appId); if (error) return toast(intErr(error), 'err'); toast('Application withdrawn.'); INTS.list = null; route(1); }
