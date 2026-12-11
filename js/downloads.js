/* GCI India: Downloads (syllabus, forms, notes...). Admin uploads, students Read / Download, admin deletes.
   Lazy-loaded. Admin screens also need exams.js (student picker). Needs supabase/019_downloads_internship.sql (private bucket "gci-downloads"). */
window.GCI_DL = true;
const _dlB = () => (typeof admBase === 'function' ? admBase() : '/admin');
const _dlCid = () => (typeof admCenterId === 'function' ? admCenterId() : null);
const DLB = 'gci-downloads', DL_CATS = ['Syllabus', 'Form', 'Notes', 'Question paper', 'Certificate', 'Other'];
const DL = { list: null, busy: false, tg: {}, lg: {}, sel: new Set(), cat: 'all', err: '' };
const dlErr = e => /relation|does not exist|schema cache|gci_download|bucket/i.test((e && e.message) || '') ? 'Downloads are not set up. Run supabase/019_downloads_internship.sql in Supabase → SQL Editor.' : friendly(e);
const dlSize = n => !n ? '' : n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
const dlDate = iso => iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '';
const dlIcon = d => { const n = (d.file_name || '').toLowerCase(); return d.link && !d.file_path ? 'link' : /\.pdf$/.test(n) ? 'picture_as_pdf' : /\.(docx?|txt)$/.test(n) ? 'description' : /\.xlsx?$/.test(n) ? 'table_chart' : /\.pptx?$/.test(n) ? 'slideshow' : /\.(png|jpe?g)$/.test(n) ? 'image' : /\.zip$/.test(n) ? 'folder_zip' : 'attach_file'; };
const dlSafe = n => n.normalize('NFKD').replace(/[^\w.\-]+/g, '_').replace(/_+/g, '_').slice(-80) || 'file';
async function dlSigned(path, name, dl) {
  const { data, error } = await sb.storage.from(DLB).createSignedUrl(path, 120, dl ? { download: name || true } : undefined);
  if (error) throw new Error(/not found/i.test(error.message) ? 'GCI: The file is missing from storage.' : error.message); return data.signedUrl;
}

/* ============================================================ ADMIN */
function downloadAdminView(b, x) { if (b === 'download') return dlForm(x); if (b === 'download-send') return dlSend(+x); return dlList(); }
async function dlLoad() {
  DL.busy = true; DL.err = ''; const [d, t, l] = await Promise.all([sb.from('gci_downloads').select('*').order('created_at', { ascending: false }).limit(2000), sb.from('gci_download_targets').select('download_id').limit(50000), sb.from('gci_download_log').select('download_id').limit(50000)]);
  if (d.error) { DL.err = dlErr(d.error); toast(DL.err, 'err'); } const cn = r => { const o = {}; (r.data || []).forEach(x => o[x.download_id] = (o[x.download_id] || 0) + 1); return o; };
  DL.tg = cn(t); DL.lg = cn(l); DL.list = d.data || []; DL.busy = false; route(1);
}
function dlList() {
  const add = `<a href="${_dlB()}/download/new" class="btn bg-white text-black">+ Add file</a>`;
  if (!DL.list) { if (!DL.busy) dlLoad(); return bar('Downloads', add) + spinner(); }
  const cats = ['all', ...new Set(DL.list.map(d => d.category))], rows = DL.list.filter(d => DL.cat === 'all' || d.category === DL.cat);
  const chips = cats.map(c => `<button class="${DL.cat === c ? 'on' : ''}" onclick="DL.cat='${esc(c).replace(/'/g, '')}';route(1)">${c === 'all' ? 'All' : esc(c)}</button>`).join('');
  const cards = rows.map(d => `<div class="sup-row"><input type="checkbox" ${DL.sel.has(d.id) ? 'checked' : ''} onchange="this.checked?DL.sel.add(${d.id}):DL.sel.delete(${d.id});document.getElementById('dl-sel').textContent=DL.sel.size"><span class="ms" style="font-size:34px;color:#ff6f61">${dlIcon(d)}</span>
    <div class="min-w-0 flex-1"><b>${esc(d.title)}</b><small>${esc(d.category)} · ${esc(d.file_name || 'link')}${d.file_size ? ' · ' + dlSize(d.file_size) : ''} · ${dlDate(d.created_at)}</small>
     <div class="exa-chips" style="margin-top:6px"><span>${d.audience === 'all' ? '👥 Everyone' : '🎯 ' + (DL.tg[d.id] || 0) + ' selected students'}</span><span>⬇ <b>${DL.lg[d.id] || 0}</b> opened${d.audience === 'selected' && DL.tg[d.id] ? ' of ' + DL.tg[d.id] : ''}</span></div></div>
    <div class="flex flex-wrap gap-2 justify-end"><button class="btn bs" onclick="dlOpen(${d.id},0)">View</button><a class="btn bs" href="${_dlB()}/download-send/${d.id}">Share</a><a class="btn bs" href="${_dlB()}/download/${d.id}">Edit</a><button class="btn bs text-red-700" onclick="dlDelete([${d.id}])">Delete</button></div></div>`).join('');
  return bar('Downloads', add) + `<div class="adm-wrap">${DL.err ? `<div class="card p-4 text-sm bg-red-50 mb-4">${esc(DL.err)}</div>` : ''}<div class="card p-4 text-sm bg-teal-50 mb-4"><b>How it works:</b> upload a syllabus, form or notes → choose <b>Everyone</b> or pick students → they <b>Read</b> or <b>Download</b> it in their dashboard. Once everyone has got it, <b>delete</b> the file to keep your storage and database light.</div>
   <div class="exa-tabs">${chips}</div><div class="flex flex-wrap gap-2 mb-3"><button class="btn bs text-red-700" onclick="dlDelete([...DL.sel])">🗑 Delete selected (<span id="dl-sel">${DL.sel.size}</span>)</button><button class="btn bs text-red-700" onclick="dlDelDone()">🧹 Delete files everyone has already opened</button><button class="btn bs text-red-700" onclick="dlDelOld()">Delete files older than 90 days</button></div>
   <div class="card overflow-hidden">${cards || '<div class="p-10 text-center text-ov">No files yet. Press <b>+ Add file</b>.</div>'}</div></div>`;
}
function dlForm(x) {
  const isNew = x === 'new'; if (!DL.list) { if (!DL.busy) dlLoad(); return bar('File') + spinner(); }
  const e = isNew ? { title: '', category: 'Syllabus', description: '', link: '', audience: 'all', file_name: '' } : DL.list.find(r => r.id === +x); if (!e) return msgV('File not found', '', _dlB() + '/downloads', 'Back to downloads');
  return bar(isNew ? 'Add file' : 'Edit file') + `<div class="adm-wrap"><form onsubmit="dlSave(event,${isNew ? 0 : e.id})" class="card p-5 flex flex-col gap-4" style="max-width:720px">
   ${lbl('Title', inp('title', e.title, 'required maxlength="150" placeholder="e.g. CCC Syllabus 2026"'))}
   <div class="grid sm:grid-cols-2 gap-4">${lbl('Type', `<select name="category" class="${IN} mt-1 font-normal">${DL_CATS.map(c => `<option ${c === e.category ? 'selected' : ''}>${c}</option>`).join('')}</select>`)}
   ${lbl('Who can see it', `<select name="audience" class="${IN} mt-1 font-normal"><option value="all" ${e.audience === 'all' ? 'selected' : ''}>Everyone (all students)</option><option value="selected" ${e.audience === 'selected' ? 'selected' : ''}>Only students I select</option></select>`)}</div>
   ${lbl('Short description (optional)', inp('description', e.description, 'maxlength="500"'))}
   ${lbl(isNew ? 'File (PDF, Word, Excel, PowerPoint, image, ZIP, up to 20 MB)' : 'Replace file (leave empty to keep: ' + esc(e.file_name || 'link only') + ')', '<input type="file" name="file" class="block mt-1 text-sm font-normal" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.png,.jpg,.jpeg,.txt">')}
   ${lbl('…or a link instead (Google Drive etc.)', inp('link', e.link, 'type="url" maxlength="500" placeholder="https://"'))}
   <div class="flex gap-3"><button class="btn bp py-3 px-8">${isNew ? 'Upload & save' : 'Save'}</button><a href="${_dlB()}/downloads" class="btn bs py-3">Cancel</a></div></form></div>`;
}
async function dlSave(ev, id) {
  ev.preventDefault(); const f = ev.target, b = f.querySelector('button.bp'), file = f.file.files[0], old = id ? DL.list.find(r => r.id === id) : null;
  if (file && file.size > 20971520) return toast('File is larger than 20 MB.', 'err'); if (!file && !f.link.value.trim() && !(old && old.file_path)) return toast('Choose a file or paste a link.', 'err');
  b.disabled = true; const old0 = b.textContent; b.textContent = 'Saving…';
  try {
    const cid = _dlCid();
    const row = { title: f.title.value.trim(), category: f.category.value, description: f.description.value.trim(), audience: f.audience.value, link: f.link.value.trim() };
    if (!id && cid) row.center_id = cid;
    if (file) { const path = (cid ? 'center_' + cid + '/' : '') + f.category.value.toLowerCase().replace(/\W+/g, '') + '/' + Date.now() + '_' + dlSafe(file.name), up = await sb.storage.from(DLB).upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false }); if (up.error) throw up.error; Object.assign(row, { file_path: path, file_name: file.name.slice(0, 200), file_size: file.size }); }
    const r = id ? await sb.from('gci_downloads').update(row).eq('id', id).select().single() : await sb.from('gci_downloads').insert(row).select().single(); if (r.error) { if (file) await sb.storage.from(DLB).remove([row.file_path]); throw r.error; }
    if (file && old && old.file_path) await sb.storage.from(DLB).remove([old.file_path]);
    DL.list = null; toast('Saved ✔'); go(row.audience === 'selected' && !id ? _dlB() + '/download-send/' + r.data.id : _dlB() + '/downloads');
  } catch (e) { toast(dlErr(e), 'err'); } b.disabled = false; b.textContent = old0;
}
async function dlOpen(id, dl, mine) {
  const d = ((mine ? DLS.list : DL.list) || []).find(r => r.id === id); if (!d) return;
  if (d.link && !d.file_path) { window.open(d.link, '_blank', 'noopener'); if (mine) sb.rpc('gci_download_mark', { p_id: id }); return; }
  const w = dl ? null : window.open('', '_blank'); try { const u = await dlSigned(d.file_path, d.file_name, dl);
    if (dl) { const a = document.createElement('a'); a.href = u; a.download = d.file_name || ''; document.body.appendChild(a); a.click(); a.remove(); } else if (w) w.location = u;
    if (mine) { sb.rpc('gci_download_mark', { p_id: id }).then(() => { DLS.seen.add(id); }); } } catch (e) { if (w) w.close(); toast(dlErr(e), 'err'); }
}
async function dlDelete(ids) {
  if (!ids.length) return toast('Select the files to delete first.', 'err'); if (!confirm('Delete ' + ids.length + ' file(s)? The stored file is removed for good and students will no longer see it.')) return;
  const paths = DL.list.filter(d => ids.includes(d.id) && d.file_path).map(d => d.file_path);
  if (paths.length) { const r = await sb.storage.from(DLB).remove(paths); if (r.error) return toast(dlErr(r.error), 'err'); }
  for (let i = 0; i < ids.length; i += 200) { const { error } = await sb.from('gci_downloads').delete().in('id', ids.slice(i, i + 200)); if (error) return toast(dlErr(error), 'err'); }
  toast(ids.length + ' file(s) deleted ✔'); DL.sel = new Set(); DL.list = null; route(1);
}
function dlDelDone() { const ids = DL.list.filter(d => d.audience === 'selected' && DL.tg[d.id] && (DL.lg[d.id] || 0) >= DL.tg[d.id]).map(d => d.id); if (!ids.length) return toast('No file has been opened by all its selected students yet.'); dlDelete(ids); }
function dlDelOld() { const cut = Date.now() - 90 * 864e5, ids = DL.list.filter(d => new Date(d.created_at).getTime() < cut).map(d => d.id); if (!ids.length) return toast('No file older than 90 days.'); dlDelete(ids); }
/* ---- share with selected students ---- */
async function dlTgLoad(id) { DL.tgs = DL.tgs || {}; DL.tgs[id] = 'busy'; const { data, error } = await sb.from('gci_download_targets').select('user_id').eq('download_id', id).limit(20000); if (error) toast(dlErr(error), 'err'); DL.tgs[id] = new Set((data || []).map(r => r.user_id)); route(1); }
function dlSend(id) {
  if (!DL.list) { if (!DL.busy) dlLoad(); return bar('Share') + spinner(); } const d = DL.list.find(r => r.id === id); if (!d) return msgV('File not found', '', _dlB() + '/downloads', 'Back to downloads');
  if (!EXA.stu) { if (!EXA.stuBusy) exaStudentsLoad(); return bar(d.title) + spinner(); } DL.tgs = DL.tgs || {}; if (!DL.tgs[id]) { dlTgLoad(id); return bar(d.title) + spinner(); } if (DL.tgs[id] === 'busy') return bar(d.title) + spinner();
  exaSelFor('dl' + id);
  return bar('Share: ' + d.title, `<a class="btn bs" href="${_dlB()}/downloads">All files</a>`) + `<div class="adm-wrap"><div class="card p-4 text-sm bg-teal-50 mb-4">${d.audience === 'all' ? 'This file is visible to <b>everyone</b>. To limit it, choose students below and press <b>Give access</b> (it will become “selected students only”).' : `Visible to <b>${DL.tgs[id].size}</b> selected student(s). <b>${DL.lg[id] || 0}</b> have opened it.`}</div>
   ${exaPicker(DL.tgs[id], 'Has access')}<div class="exa-foot"><button class="btn bp py-3 px-8" style="background:#ff6f61" onclick="dlGive(${id})">📤 Give access to selected</button><button class="btn bs py-3" onclick="dlTake(${id})">Remove access</button><button class="btn bs py-3" onclick="dlAll(${id})">Make visible to everyone</button></div></div>`;
}
async function dlGive(id) {
  const ids = [...EXA.sel]; if (!ids.length) return toast('Select at least one student.', 'err'); const rows = ids.map(u => ({ download_id: id, user_id: u }));
  for (let i = 0; i < rows.length; i += 500) { const { error } = await sb.from('gci_download_targets').upsert(rows.slice(i, i + 500), { onConflict: 'download_id,user_id', ignoreDuplicates: true }); if (error) return toast(dlErr(error), 'err'); }
  const u = await sb.from('gci_downloads').update({ audience: 'selected' }).eq('id', id); if (u.error) return toast(dlErr(u.error), 'err'); toast('Access given to ' + ids.length + ' student(s) ✔'); EXA.sel = new Set(); delete DL.tgs[id]; DL.list = null; route(1);
}
async function dlTake(id) {
  const ids = [...EXA.sel].filter(u => DL.tgs[id].has && DL.tgs[id].has(u)); if (!ids.length) return toast('Select students who have access.', 'err'); if (!confirm('Remove access for ' + ids.length + ' student(s)?')) return;
  const { error } = await sb.from('gci_download_targets').delete().eq('download_id', id).in('user_id', ids); if (error) return toast(dlErr(error), 'err'); toast('Access removed.'); EXA.sel = new Set(); delete DL.tgs[id]; DL.list = null; route(1);
}
async function dlAll(id) { const { error } = await sb.from('gci_downloads').update({ audience: 'all' }).eq('id', id); if (error) return toast(dlErr(error), 'err'); toast('Now visible to everyone ✔'); DL.list = null; route(1); }

/* ============================================================ STUDENT: /my-downloads */
const DLS = { list: null, busy: false, seen: new Set(), cat: 'all', err: '' };
async function dlsLoad() {
  DLS.busy = true; const [d, l] = await Promise.all([sb.from('gci_downloads').select('*').order('created_at', { ascending: false }).limit(500), sb.from('gci_download_log').select('download_id').limit(5000)]);
  if (d.error) { DLS.err = dlErr(d.error); toast(DLS.err, 'err'); } DLS.list = d.data || []; DLS.seen = new Set((l.data || []).map(r => r.download_id)); DLS.busy = false; route(1);
}
function downloadStudentView() {
  const head = (t, s) => `<section class="exs-hero"><div class="${sec}"><h1>${t}</h1>${s ? `<p>${s}</p>` : ''}</div></section>`;
  if (!DLS.list) { if (!DLS.busy) dlsLoad(); return head('Downloads') + spinner(); }
  const cats = ['all', ...new Set(DLS.list.map(d => d.category))], rows = DLS.list.filter(d => DLS.cat === 'all' || d.category === DLS.cat);
  const chips = cats.map(c => `<button class="${DLS.cat === c ? 'on' : ''}" onclick="DLS.cat='${esc(c).replace(/'/g, '')}';route(1)">${c === 'all' ? 'All' : esc(c)}</button>`).join('');
  const cards = rows.map(d => `<div class="card p-4 flex gap-4 items-start"><span class="ms" style="font-size:40px;color:#ff6f61">${dlIcon(d)}</span><div class="min-w-0 flex-1"><b>${esc(d.title)}</b>${DLS.seen.has(d.id) ? ' <span class="adm-pill" style="background:#d1fae5;color:#065f46">✔ Opened</span>' : ''}<div class="text-xs text-ov mt-1">${esc(d.category)}${d.file_size ? ' · ' + dlSize(d.file_size) : ''} · ${dlDate(d.created_at)}</div>${d.description ? `<p class="text-sm mt-1">${esc(d.description)}</p>` : ''}
    <div class="flex flex-wrap gap-2 mt-3"><button class="btn bp" onclick="dlOpen(${d.id},0,1)">${d.file_path ? '👁 Read' : '🔗 Open link'}</button>${d.file_path ? `<button class="btn bs" onclick="dlOpen(${d.id},1,1)">⬇ Download</button>` : ''}</div></div></div>`).join('');
  return head('Downloads', 'Syllabus, forms and study material from GCI India.') + `<section class="${sec} py-8">${DLS.err ? `<div class="card p-4 text-sm bg-red-50 mb-4">${esc(DLS.err)}</div>` : ''}<div class="exa-tabs">${chips}</div><div class="flex flex-col gap-3" style="max-width:820px">${cards || '<div class="card p-8 text-center text-ov">Nothing to download yet.</div>'}</div></section>`;
}
