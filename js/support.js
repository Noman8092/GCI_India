/* GCI India: Help & Support (query tickets).  Lazy-loaded.  Needs supabase/016_support_tickets.sql.
   - contactV():       public Contact Us form (visitors and students)  -> database
   - supStudentV():    /support  (student: ask a question, see admin replies)
   - supAdminView():   /admin/support  (admin: list, reply, close, delete) */
window.GCI_SUP = true;
const _supB = () => (typeof admBase === 'function' ? admBase() : '/admin');
const SUP = { list: null, busy: false, msgs: {}, open: 0, tab: 'open', q: '', sel: new Set(), err: '', sent: null, mbusy: false };
const SUP_CATS = ['Admission', 'Course / lessons', 'Payment / fees', 'Certificate', 'Exam / mock test', 'Login / account', 'Technical problem', 'Other'];
const supMiss = e => /relation|does not exist|schema cache|gci_ticket|function/i.test((e && e.message) || '');
const supErr = e => supMiss(e) ? 'Support tables are missing. Run supabase/016_support_tickets.sql in Supabase → SQL Editor.' : friendly(e);
const supTime = iso => iso ? new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }) : '';
const SUP_ST = { open: ['Waiting for reply', 'background:#fef3c7;color:#92400e'], answered: ['Answered', 'background:#d1fae5;color:#065f46'], closed: ['Closed', 'background:#eef0f6;color:#475069'] };
const supPill = s => `<span class="adm-pill" style="${(SUP_ST[s] || SUP_ST.open)[1]}">${(SUP_ST[s] || SUP_ST.open)[0]}</span>`;
const supOpts = sel => SUP_CATS.map(c => `<option ${c === sel ? 'selected' : ''}>${c}</option>`).join('');
const supHero = (t, s) => `<section class="exs-hero"><div class="${sec}"><h1>${t}</h1>${s ? `<p>${s}</p>` : ''}</div></section>`;
const supThread = (id, admin) => (SUP.msgs[id] || []).map(m => { const mine = admin ? m.sender === 'admin' : m.sender === 'student';
  return `<div class="sup-b ${mine ? 'me' : 'ot'}"><small>${m.sender === 'admin' ? 'GCI Support' : (admin ? 'Student' : 'You')} · ${supTime(m.created_at)}</small><div>${esc(m.body)}</div></div>`; }).join('');

/* ===================================================== PUBLIC: Contact Us form */
function contactV() {
  const p = S.profile || {}, a = window.GCI_ABOUT || {};
  if (SUP.sent) return supHero('Message received ✅', 'Thank you for contacting GCI India.') + `<section class="${sec} py-10"><div class="card p-8 text-center" style="max-width:620px;margin:0 auto"><div style="font-size:56px">📨</div><h2 class="text-xl font-extrabold mt-2">We have your message</h2><p class="text-ov mt-2">${SUP.sent.user ? 'Our team will reply soon. You can read the reply in <b>Help &amp; Support</b> in your dashboard.' : 'Our team will call you or message you on the mobile number you entered. ' + esc(a.hours || '')}</p><div class="flex flex-wrap gap-3 justify-center mt-5">${SUP.sent.user ? '<a class="btn bp" href="/support">Open Help &amp; Support</a>' : ''}<button class="btn bs" onclick="SUP.sent=null;route(1)">Send another message</button><a class="btn bs" href="/">Home</a></div></div></section>`;
  return supHero('Contact Us', 'Questions about a course, admission, payment or certificate? Send us a message and our team will reply.') + `<section class="${sec} py-10"><div class="grid lg:grid-cols-3 gap-6">
   <form class="card p-6 lg:col-span-2 flex flex-col gap-4" onsubmit="supSend(event,'contact')"><h2 class="text-xl font-extrabold">Send us a message</h2>
    <div class="grid sm:grid-cols-2 gap-4"><label class="text-sm font-semibold">Your name *<input name="name" required minlength="2" maxlength="80" value="${esc(p.full_name || '')}" class="${IN} mt-1 font-normal"></label>
     <label class="text-sm font-semibold">Mobile number *<input name="mobile" required inputmode="numeric" maxlength="10" pattern="[0-9]{10}" value="${esc(p.mobile || '')}" placeholder="10-digit number" class="${IN} mt-1 font-normal"></label></div>
    <div class="grid sm:grid-cols-2 gap-4"><label class="text-sm font-semibold">Email (optional)<input name="email" type="email" maxlength="120" value="${esc((S.user && S.user.email) || '')}" class="${IN} mt-1 font-normal"></label>
     <label class="text-sm font-semibold">Topic<select name="category" class="${IN} mt-1 font-normal">${supOpts('')}</select></label></div>
    <label class="text-sm font-semibold">Subject *<input name="subject" required minlength="3" maxlength="150" placeholder="e.g. Fees for CCC course" class="${IN} mt-1 font-normal"></label>
    <label class="text-sm font-semibold">Your message *<textarea name="message" required minlength="5" maxlength="3000" rows="5" class="${IN} mt-1 font-normal" placeholder="Write your question here…"></textarea></label>
    <input name="website" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px;opacity:0" aria-hidden="true">
    <div><button class="btn bp py-3 px-8">Send message</button></div></form>
   <div class="card p-6 h-fit"><h3 class="font-extrabold">Other ways to reach us</h3><p class="text-sm text-ov mt-2">${esc(a.hours || 'Monday to Saturday, 9 AM to 7 PM IST')}</p>${a.email ? `<p class="mt-3 text-sm"><span class="ms text-base">mail</span> <a class="text-p underline" href="mailto:${esc(a.email)}">${esc(a.email)}</a></p>` : ''}${a.address ? `<p class="mt-3 text-sm"><span class="ms text-base">location_on</span> ${esc(a.address)}</p>` : ''}
    ${S.user ? '<a href="/support" class="btn bs w-full mt-4">My queries &amp; replies</a>' : '<p class="text-xs text-ov mt-4">Tip: log in before sending, and you can read our reply inside your dashboard.</p>'}</div></div></section>`;
}

/* ===================================================== shared: send a query */
async function supSend(ev, source) {
  ev.preventDefault(); const f = ev.target, btn = f.querySelector('button.bp');
  if (f.website && f.website.value) { SUP.sent = { user: !!S.user }; return route(1); } /* honeypot */
  btn.disabled = true; const old = btn.textContent; btn.textContent = 'Sending…';
  const p = S.profile || {};
  const args = { p_name: (f.name ? f.name.value : p.full_name || (S.user && S.user.email) || '').trim(), p_mobile: f.mobile ? f.mobile.value : (p.mobile || ''), p_email: f.email ? f.email.value : ((S.user && S.user.email) || ''), p_category: f.category.value, p_subject: f.subject.value, p_message: f.message.value, p_source: source };
  const { data, error } = await sb.rpc('gci_ticket_create', args);
  btn.disabled = false; btn.textContent = old; if (error) return toast(supErr(error), 'err');
  if (source === 'contact') { SUP.sent = { user: !!S.user, id: data }; SUP.list = null; return route(1); }
  toast('Your query was sent ✔'); SUP.list = null; SUP.open = data; delete SUP.msgs[data]; route(1);
}

/* ===================================================== STUDENT: /support */
async function supLoad() {
  SUP.busy = true; SUP.err = ''; const { data, error } = await sb.from('gci_tickets').select('*').order('updated_at', { ascending: false }).limit(100);
  if (error) { SUP.err = supErr(error); toast(SUP.err, 'err'); } SUP.list = data || []; SUP.busy = false; route(1);
}
async function supLoadMsgs(id) {
  SUP.msgs[id] = []; const { data, error } = await sb.from('gci_ticket_msgs').select('*').eq('ticket_id', id).order('created_at').limit(500);
  if (error) toast(supErr(error), 'err'); SUP.msgs[id] = data || []; route(1);
}
function supStudentV() {
  if (!SUP.list) { if (!SUP.busy) supLoad(); return supHero('Help & Support') + spinner(); }
  const mine = SUP.list.map(t => { const open = SUP.open === t.id;
    if (open && !SUP.msgs[t.id]) supLoadMsgs(t.id);
    return `<div class="card p-4"><div class="flex flex-wrap justify-between gap-2 items-start cursor-pointer" onclick="SUP.open=${open ? 0 : t.id};route(1)"><div class="min-w-0"><b>${esc(t.subject)}</b><div class="text-xs text-ov">${esc(t.category)} · ${supTime(t.updated_at)}</div></div>${supPill(t.status)}</div>
     ${open ? `<div class="sup-thread">${SUP.msgs[t.id] ? supThread(t.id, false) || '<p class="text-sm text-ov">No messages.</p>' : '<p class="text-sm text-ov">Loading…</p>'}</div>
     ${t.status === 'closed' ? '<p class="text-xs text-ov mt-2">This query is closed. If you still need help, ask a new question.</p>' : `<form class="mt-3 flex flex-col gap-2" onsubmit="supStuReply(event,${t.id})"><textarea name="body" required maxlength="3000" rows="2" class="${IN} font-normal" placeholder="Write a reply…"></textarea><div><button class="btn bp">Send reply</button></div></form>`}` : ''}</div>`; }).join('');
  return supHero('Help & Support', 'Ask your question here. Our team replies inside this page.') + `<section class="${sec} py-8">${SUP.err ? `<div class="card p-4 text-sm bg-red-50 mb-4">${esc(SUP.err)}</div>` : ''}<div class="grid lg:grid-cols-5 gap-6">
   <form class="card p-5 lg:col-span-2 flex flex-col gap-3 h-fit" onsubmit="supSend(event,'help')"><h2 class="text-lg font-extrabold">Ask a new question</h2>
    <label class="text-sm font-semibold">Topic<select name="category" class="${IN} mt-1 font-normal">${supOpts('')}</select></label>
    <label class="text-sm font-semibold">Subject<input name="subject" required minlength="3" maxlength="150" placeholder="Short title of your problem" class="${IN} mt-1 font-normal"></label>
    <label class="text-sm font-semibold">Your message<textarea name="message" required minlength="5" maxlength="3000" rows="5" class="${IN} mt-1 font-normal" placeholder="Describe your question or problem…"></textarea></label>
    <div><button class="btn bp py-3 px-8">Send to GCI Support</button></div></form>
   <div class="lg:col-span-3"><h2 class="text-lg font-extrabold mb-3">My questions (${SUP.list.length})</h2><div class="flex flex-col gap-3">${mine || '<div class="card p-8 text-center text-ov">You have not asked anything yet.</div>'}</div></div></div></section>`;
}
async function supStuReply(ev, id) {
  ev.preventDefault(); const f = ev.target, b = f.querySelector('button'); b.disabled = true;
  const { error } = await sb.rpc('gci_ticket_reply', { p_ticket: id, p_body: f.body.value }); b.disabled = false; if (error) return toast(supErr(error), 'err');
  toast('Reply sent ✔'); delete SUP.msgs[id]; SUP.list = null; route(1);
}

/* ===================================================== ADMIN: /admin/support */
async function supAdminLoad() {
  SUP.busy = true; SUP.err = ''; const { data, error } = await sb.from('gci_tickets').select('*').order('updated_at', { ascending: false }).limit(1000);
  if (error) { SUP.err = supErr(error); toast(SUP.err, 'err'); } SUP.list = data || []; SUP.busy = false;
  A.newSup = SUP.list.filter(t => t.status === 'open').length; route(1);
}
function supAdminView(x) {
  if (x) return supAdminDetail(+x);
  if (!SUP.list) { if (!SUP.busy) supAdminLoad(); return bar('Help & Support') + spinner(); }
  const L = SUP.list, n = s => L.filter(t => t.status === s).length, q = SUP.q.trim().toLowerCase();
  const rows = L.filter(t => (SUP.tab === 'all' || t.status === SUP.tab) && (!q || (t.name + ' ' + t.mobile + ' ' + t.subject + ' ' + t.email).toLowerCase().includes(q)));
  const tabs = [['open', 'Waiting for reply'], ['answered', 'Answered'], ['closed', 'Closed'], ['all', 'All']].map(([k, l]) => `<button class="${SUP.tab === k ? 'on' : ''}" onclick="SUP.tab='${k}';SUP.sel=new Set();route(1)">${l} (${k === 'all' ? L.length : n(k)})</button>`).join('');
  const body = rows.map(t => `<div class="sup-row ${t.status === 'open' ? 'new' : ''}"><input type="checkbox" ${SUP.sel.has(t.id) ? 'checked' : ''} onchange="supSel(${t.id},this.checked)"><a href="${_supB()}/support/${t.id}" class="min-w-0 flex-1"><b>${esc(t.subject)}</b><small>${esc(t.name)} · ${esc(t.mobile || 'no mobile')} · ${esc(t.category)} · ${t.user_id ? 'Student' : 'Visitor'}</small></a><div class="text-right shrink-0">${supPill(t.status)}<small class="block text-ov mt-1">${supTime(t.updated_at)}</small></div></div>`).join('');
  return bar('Help & Support', `<button class="btn bs" onclick="SUP.list=null;route(1)">↻ Refresh</button>`) + `<div class="adm-wrap">${SUP.err ? `<div class="card p-4 text-sm bg-red-50 mb-4">${esc(SUP.err)}</div>` : ''}
   <div class="exa-tabs">${tabs}</div>
   <div class="flex flex-wrap gap-2 items-center mb-3"><input placeholder="🔍 Search name, mobile or subject" value="${esc(SUP.q)}" oninput="SUP.q=this.value;clearTimeout(SUP.tm);SUP.tm=setTimeout(()=>{route(1);const i=document.querySelector('#sup-q');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},300)" id="sup-q" class="${IN} font-normal" style="max-width:340px">
    <button class="btn bs" onclick="supSelAll(${rows.length ? 1 : 0})">Select all shown</button><button class="btn bs text-red-700" onclick="supDelSel()">🗑 Delete selected (${SUP.sel.size})</button><button class="btn bs text-red-700" onclick="supDelOld()">🧹 Delete closed older than 30 days</button></div>
   <div class="card overflow-hidden">${body || '<div class="p-10 text-center text-ov">Nothing here. 🎉</div>'}</div>
   <p class="text-xs text-ov mt-3">Tip: close a query once it is solved, then delete old closed queries now and then to keep your database small.</p></div>`;
}
function supSel(id, on) { on ? SUP.sel.add(id) : SUP.sel.delete(id); }
function supSelAll() { const q = SUP.q.trim().toLowerCase(); SUP.list.filter(t => (SUP.tab === 'all' || t.status === SUP.tab) && (!q || (t.name + ' ' + t.mobile + ' ' + t.subject + ' ' + t.email).toLowerCase().includes(q))).forEach(t => SUP.sel.add(t.id)); route(1); }
async function supDelSel() {
  const ids = [...SUP.sel]; if (!ids.length) return toast('Select the queries to delete first.', 'err'); if (!confirm('Delete ' + ids.length + ' query(s) and all their messages? This cannot be undone.')) return;
  const { error } = await sb.from('gci_tickets').delete().in('id', ids); if (error) return toast(supErr(error), 'err');
  toast(ids.length + ' deleted.'); SUP.sel = new Set(); SUP.list = null; route(1);
}
async function supDelOld() {
  const cut = new Date(Date.now() - 30 * 864e5).toISOString(), n = SUP.list.filter(t => t.status === 'closed' && t.updated_at < cut).length;
  if (!n) return toast('No closed queries older than 30 days.'); if (!confirm('Delete ' + n + ' closed query(s) older than 30 days?')) return;
  const { error } = await sb.from('gci_tickets').delete().eq('status', 'closed').lt('updated_at', cut); if (error) return toast(supErr(error), 'err');
  toast(n + ' old queries deleted.'); SUP.list = null; route(1);
}
function supAdminDetail(id) {
  if (!SUP.list) { if (!SUP.busy) supAdminLoad(); return bar('Query') + spinner(); }
  const t = SUP.list.find(r => r.id === id); if (!t) return msgV('Query not found', 'It may have been deleted.', _supB() + '/support', 'Back to Help & Support');
  if (!SUP.msgs[id]) { supLoadMsgs(id); return bar(t.subject) + spinner(); }
  const wa = t.mobile ? `https://wa.me/91${esc(t.mobile)}?text=${encodeURIComponent('Hello ' + t.name + ', this is GCI India regarding your query: ' + t.subject)}` : '';
  return bar(t.subject, `<a class="btn bs" href="${_supB()}/support">← All queries</a>`) + `<div class="adm-wrap"><div class="grid lg:grid-cols-3 gap-5">
   <div class="lg:col-span-2 card p-5"><div class="sup-thread" style="margin-top:0">${supThread(id, true)}</div>
    ${t.status === 'closed' ? '<p class="text-sm text-ov mt-4">This query is closed. Reopen it to reply.</p>' : `<form class="mt-4 flex flex-col gap-2" onsubmit="supAdmReply(event,${id})"><textarea name="body" required maxlength="3000" rows="3" class="${IN} font-normal" placeholder="Type your reply to the student…"></textarea><div class="flex flex-wrap gap-2"><button class="btn bp" style="background:#ff6f61">Send reply</button><button type="button" class="btn bs" onclick="supSetStatus(${id},'closed')">Mark as solved &amp; close</button></div></form>`}</div>
   <div class="card p-5 h-fit text-sm"><div class="flex justify-between items-center"><b>Details</b>${supPill(t.status)}</div>
    <p class="mt-3"><b>${esc(t.name)}</b> <span class="text-xs text-ov">(${t.user_id ? 'registered student' : 'visitor'})</span></p>
    <p class="mt-1">📱 ${esc(t.mobile || '–')}</p>${t.email ? `<p class="mt-1">✉️ ${esc(t.email)}</p>` : ''}<p class="mt-1">🏷 ${esc(t.category)} · via ${t.source === 'contact' ? 'Contact Us page' : 'Help & Support'}</p><p class="mt-1 text-xs text-ov">Sent ${supTime(t.created_at)}</p>
    ${t.user_id ? '' : '<p class="mt-3 text-xs" style="color:#92400e">A visitor cannot read replies on the website. Please call or WhatsApp them.</p>'}
    <div class="flex flex-col gap-2 mt-4">${wa ? `<a class="btn bs" target="_blank" rel="noopener" href="${wa}">💬 Message on WhatsApp</a>` : ''}${t.status === 'closed' ? `<button class="btn bs" onclick="supSetStatus(${id},'open')">Reopen query</button>` : ''}<button class="btn bs text-red-700" onclick="supDelOne(${id})">🗑 Delete this query</button></div></div></div></div>`;
}
async function supAdmReply(ev, id) {
  ev.preventDefault(); const f = ev.target, b = f.querySelector('button.bp'); b.disabled = true; const body = f.body.value.trim(); if (!body) { b.disabled = false; return; }
  let r = await sb.from('gci_ticket_msgs').insert({ ticket_id: id, sender: 'admin', body });
  if (!r.error) r = await sb.from('gci_tickets').update({ status: 'answered', last_sender: 'admin', updated_at: new Date().toISOString() }).eq('id', id);
  b.disabled = false; if (r.error) return toast(supErr(r.error), 'err'); toast('Reply sent ✔'); delete SUP.msgs[id]; SUP.list = null; route(1);
}
async function supSetStatus(id, st) {
  const { error } = await sb.from('gci_tickets').update({ status: st, updated_at: new Date().toISOString() }).eq('id', id); if (error) return toast(supErr(error), 'err');
  toast(st === 'closed' ? 'Query closed ✔' : 'Query reopened.'); SUP.list = null; if (st === 'closed') go(_supB() + '/support'); else route(1);
}
async function supDelOne(id) {
  if (!confirm('Delete this query and all its messages? This cannot be undone.')) return;
  const { error } = await sb.from('gci_tickets').delete().eq('id', id); if (error) return toast(supErr(error), 'err');
  toast('Deleted.'); delete SUP.msgs[id]; SUP.list = null; go(_supB() + '/support');
}
