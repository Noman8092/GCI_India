/* GCI India: Fee tracking (admin + student).  Lazy-loaded. Admin screens also need exams.js (student picker). Needs supabase/018_fees.sql. */
window.GCI_FEE = true;
const _feeB = () => (typeof admBase === 'function' ? admBase() : '/admin');
const _feeCid = () => (typeof admCenterId === 'function' ? admCenterId() : null);
const FEE = { list: null, busy: false, pays: {}, tab: 'pending', q: '', err: '', stu: null, sel: new Set() };
const feeErr = e => /relation|does not exist|schema cache|gci_fee/i.test((e && e.message) || '') ? 'Fee tables are missing. Run supabase/018_fees.sql in Supabase → SQL Editor.' : friendly(e);
const feeToday = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);
const feeDate = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '–';
const feeMode = { cash: 'Cash', upi: 'UPI', bank: 'Bank transfer', online: 'Online', cheque: 'Cheque', other: 'Other' };
const feeSt = { paid: ['Paid ✔', 'background:#d1fae5;color:#065f46'], partial: ['Part paid', 'background:#dbeafe;color:#1e40af'], unpaid: ['Unpaid', 'background:#fef3c7;color:#92400e'], overdue: ['Overdue', 'background:#fee2e2;color:#991b1b'] };
const feePill = s => `<span class="adm-pill" style="${feeSt[s][1]}">${feeSt[s][0]}</span>`;
function feeCalc(f, P) {
  const net = f.total_amount - f.discount, ps = (P || FEE.pays)[f.id] || [], paid = ps.reduce((n, p) => n + p.amount, 0), bal = net - paid;
  const st = bal <= 0 ? 'paid' : (f.due_date && f.due_date < feeToday()) ? 'overdue' : paid > 0 ? 'partial' : 'unpaid';
  return { net, paid, bal, st, ps };
}
function feeWords(n) {
  n = Math.floor(n); if (!n) return 'Zero'; const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'], b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = x => x < 20 ? a[x] : b[Math.floor(x / 10)] + (x % 10 ? ' ' + a[x % 10] : ''), three = x => (x >= 100 ? a[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' : '') : '') + (x % 100 ? two(x % 100) : '');
  let s = ''; const cr = Math.floor(n / 1e7); n %= 1e7; const lk = Math.floor(n / 1e5); n %= 1e5; const th = Math.floor(n / 1e3); n %= 1e3;
  if (cr) s += two(cr) + ' Crore '; if (lk) s += two(lk) + ' Lakh '; if (th) s += two(th) + ' Thousand '; if (n) s += three(n); return s.trim();
}
function feeReceipt(feeId, payId, who, mine) {
  const L = mine ? FEES.list : FEE.list, P = mine ? FEES.pays : FEE.pays;
  const f = (L || []).find(r => r.id === feeId), p = f && (P[feeId] || []).find(r => r.id === payId); if (!f || !p) return;
  const c = feeCalc(f, P), o = (typeof GCI_ORG !== 'undefined' && GCI_ORG) || {}, nm = who || (S.profile && S.profile.full_name) || '';
  const after = f.total_amount - f.discount - (P[feeId] || []).filter(x => x.paid_on < p.paid_on || (x.paid_on === p.paid_on && x.id <= p.id)).reduce((n, x) => n + x.amount, 0);
  const w = window.open('', '_blank'); if (!w) return toast('Please allow pop-ups to print the receipt.', 'err');
  w.document.write(`<!doctype html><meta charset="utf-8"><title>Receipt ${esc(p.receipt_no)}</title><style>body{font-family:Arial,sans-serif;margin:0;padding:30px;color:#1c1d1f}.r{max-width:720px;margin:auto;border:2px solid #2f3142;border-radius:10px;padding:28px}h1{margin:0;font-size:22px;text-align:center;letter-spacing:1px}.s{text-align:center;color:#666;font-size:13px;margin:4px 0 18px}.row{display:flex;justify-content:space-between;margin:6px 0;font-size:14px}table{width:100%;border-collapse:collapse;margin:16px 0}td{border:1px solid #ccd;padding:9px;font-size:14px}.big{font-size:22px;font-weight:bold}.sg{margin-top:50px;display:flex;justify-content:space-between;font-size:13px}@media print{button{display:none}}</style>
  <div class="r"><h1>${esc(o.name || 'GLOBAL COMPUTER INSTITUTE')}</h1><div class="s">FEE RECEIPT</div><div class="row"><span>Receipt No: <b>${esc(p.receipt_no)}</b></span><span>Date: <b>${feeDate(p.paid_on)}</b></span></div>
  <table><tr><td>Received from</td><td><b>${esc(nm)}</b></td></tr><tr><td>Towards</td><td>${esc(f.title)}</td></tr><tr><td>Amount received</td><td><span class="big">₹ ${p.amount.toLocaleString('en-IN')}</span><br><small>Rupees ${feeWords(p.amount)} only</small></td></tr><tr><td>Payment mode</td><td>${esc(feeMode[p.mode] || p.mode)}${p.reference ? ' · Ref: ' + esc(p.reference) : ''}</td></tr><tr><td>Course fee (after discount)</td><td>₹ ${c.net.toLocaleString('en-IN')}</td></tr><tr><td>Balance after this payment</td><td><b>₹ ${Math.max(0, after).toLocaleString('en-IN')}</b></td></tr></table>
  <div class="sg"><span>Student signature</span><span>Authorised signatory</span></div></div><p style="text-align:center"><button onclick="print()">Print</button></p><script>setTimeout(function(){print()},400)<\/script>`); w.document.close();
}

/* ============================================================ ADMIN */
function feeAdminView(b, x) { if (b === 'fee') return feeNew(); if (b === 'fee-view') return feeView(+x); return feeList(); }
async function feeLoad() {
  FEE.busy = true; FEE.err = '';
  const [f, p] = await Promise.all([sb.from('gci_fees').select('*').order('created_at', { ascending: false }).limit(5000), sb.from('gci_fee_payments').select('*').order('paid_on').order('id').limit(30000)]);
  if (f.error || p.error) { FEE.err = feeErr(f.error || p.error); toast(FEE.err, 'err'); }
  FEE.pays = {}; (p.data || []).forEach(r => (FEE.pays[r.fee_id] = FEE.pays[r.fee_id] || []).push(r)); FEE.list = f.data || []; FEE.busy = false; route(1);
}
const feeNm = u => (EXA.stu || []).find(s => s.id === u) || {};
function feeReady(title) { if (!EXA.stu) { if (!EXA.stuBusy) exaStudentsLoad(); return bar(title) + spinner(); } if (!FEE.list) { if (!FEE.busy) feeLoad(); return bar(title) + spinner(); } return ''; }
function feeWa(f, s, bal) {
  if (!s.mobile) return ''; const t = `Hello ${s.full_name || ''}, this is a reminder from GCI India. Your pending fee for "${f.title}" is Rs. ${bal}${f.due_date ? ' (due ' + feeDate(f.due_date) + ')' : ''}. Please pay at the earliest. Thank you.`;
  return `https://wa.me/91${s.mobile}?text=${encodeURIComponent(t)}`;
}
function feeList() {
  const w = feeReady('Fees'); if (w) return w;
  const rows = FEE.list.map(f => ({ f, s: feeNm(f.user_id), c: feeCalc(f) }));
  const tot = rows.reduce((o, r) => { o.net += r.c.net; o.paid += r.c.paid; o.pend += Math.max(0, r.c.bal); if (r.c.st === 'overdue') { o.od++; o.odAmt += r.c.bal; } return o; }, { net: 0, paid: 0, pend: 0, od: 0, odAmt: 0 });
  const q = FEE.q.trim().toLowerCase(), tabs = { pending: r => r.c.bal > 0, overdue: r => r.c.st === 'overdue', paid: r => r.c.st === 'paid', all: () => true };
  const shown = rows.filter(r => tabs[FEE.tab](r) && (!q || ((r.s.full_name || '') + ' ' + (r.s.mobile || '') + ' ' + r.f.title).toLowerCase().includes(q)));
  const tb = [['pending', 'Pending'], ['overdue', 'Overdue'], ['paid', 'Fully paid'], ['all', 'All']].map(([k, l]) => `<button class="${FEE.tab === k ? 'on' : ''}" onclick="FEE.tab='${k}';route(1)">${l} (${rows.filter(tabs[k]).length})</button>`).join('');
  const tr = shown.map(({ f, s, c }) => { const wa = c.bal > 0 ? feeWa(f, s, c.bal) : '';
    return `<tr class="border-t border-slate-200"><td class="p-3 w-8"><input type="checkbox" class="accent-black w-4 h-4" ${FEE.sel.has(f.id) ? 'checked' : ''} onchange="this.checked?FEE.sel.add(${f.id}):FEE.sel.delete(${f.id});document.getElementById('fee-sel').textContent=FEE.sel.size"></td><td class="p-3"><b>${esc(s.full_name || '(unknown)')}</b><div class="text-xs text-ov">${esc(s.mobile || '')}</div></td><td class="p-3">${esc(f.title)}</td><td class="p-3 text-right">${m(c.net)}</td><td class="p-3 text-right" style="color:#047857">${m(c.paid)}</td><td class="p-3 text-right"><b>${m(Math.max(0, c.bal))}</b></td><td class="p-3 whitespace-nowrap">${feeDate(f.due_date)}</td><td class="p-3">${feePill(c.st)}</td><td class="p-3 text-right whitespace-nowrap"><a class="btn bp" href="${_feeB()}/fee-view/${f.id}">${c.bal > 0 ? 'Receive' : 'View'}</a>${wa ? ` <a class="btn bs" target="_blank" rel="noopener" href="${wa}" title="Send reminder on WhatsApp">🔔</a>` : ''}</td></tr>`; }).join('');
  FEE.csv = [['Student', 'Mobile', 'Fee', 'Net amount', 'Paid', 'Balance', 'Due date', 'Status'], ...shown.map(({ f, s, c }) => [s.full_name || '', s.mobile || '', f.title, c.net, c.paid, Math.max(0, c.bal), f.due_date || '', feeSt[c.st][0]])];
  const st = (i, col, n, l) => `<div class="adm-stat"><div class="adm-ic" style="background:${col}"><span class="ms">${i}</span></div><div><b>${n}</b><span class="l">${l}</span></div></div>`;
  return bar('Fees', `<button class="btn bs" onclick="exaDownload('fees.csv',exaCsv(FEE.csv))">⬇ Download Excel (CSV)</button><a href="${_feeB()}/fee/new" class="btn bg-white text-black">+ Add fee</a>`) + `<div class="adm-wrap">${FEE.err ? `<div class="card p-4 text-sm bg-red-50 mb-4">${esc(FEE.err)}</div>` : ''}
   <div class="adm-stats" style="margin-top:0">${st('request_quote', '#4a74e6', m(tot.net), 'Total fees')}${st('payments', '#10b981', m(tot.paid), 'Collected')}${st('hourglass_top', '#f59e0b', m(tot.pend), 'Pending')}${st('warning', '#ef4444', tot.od + ' · ' + m(tot.odAmt), 'Overdue (students · amount)')}</div>
   <div class="exa-tabs" style="margin-top:18px">${tb}</div><input placeholder="🔍 Search name, mobile or fee" value="${esc(FEE.q)}" id="fee-q" class="${IN} font-normal mb-3" style="max-width:340px" oninput="FEE.q=this.value;clearTimeout(FEE.tm);FEE.tm=setTimeout(()=>{route(1);const i=document.querySelector('#fee-q');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},300)">
   <div class="flex flex-wrap gap-2 mb-3"><button class="btn bs" onclick="feeSelShown()">Select all shown</button><button class="btn bs text-red-700" onclick="feeDelMany([...FEE.sel])">🗑 Delete selected (<span id="fee-sel">${FEE.sel.size}</span>)</button><button class="btn bs text-red-700" onclick="feeDelOld()">🧹 Delete fully-paid fees older than 6 months</button></div>
   <div class="card overflow-x-auto"><table class="w-full text-sm"><thead><tr class="text-left text-xs uppercase text-ov"><th class="p-3"></th><th class="p-3">Student</th><th class="p-3">Fee</th><th class="p-3 text-right">Amount</th><th class="p-3 text-right">Paid</th><th class="p-3 text-right">Balance</th><th class="p-3">Due</th><th class="p-3">Status</th><th class="p-3"></th></tr></thead><tbody>${tr || '<tr><td class="p-10 text-center text-ov" colspan="9">Nothing here.</td></tr>'}</tbody></table></div>
   <p class="text-xs text-ov mt-3">Tip: download the Excel (CSV) first, then delete old paid fees to keep the database light. Deleting a fee also deletes its payment records. 🔔 opens WhatsApp with a ready reminder message for that student. Amount = fee after discount.</p></div>`;
}
/* ---- give a fee to one or many students ---- */
function feeNew() {
  if (!EXA.stu) { if (!EXA.stuBusy) exaStudentsLoad(); return bar('Add fee') + spinner(); }
  exaSelFor('fee');
  const co = '<option value="">— Not linked to a course —</option>' + (A.courses || []).map(c => `<option value="${c.id}">${esc(c.title)}</option>`).join('');
  return bar('Add fee', `<a class="btn bs" href="${_feeB()}/fees">All fees</a>`) + `<div class="adm-wrap"><div class="card p-5 flex flex-col gap-4 mb-5" style="max-width:760px"><h3 class="font-extrabold">1. Fee details</h3>
   <label class="text-sm font-semibold">Fee name<input id="fee-t" maxlength="120" placeholder="e.g. CCC Course Fee" class="${IN} mt-1 font-normal"></label>
   <label class="text-sm font-semibold">Course (optional)<select id="fee-c" class="${IN} mt-1 font-normal" onchange="const o=this.selectedOptions[0];if(this.value&&!document.getElementById('fee-t').value)document.getElementById('fee-t').value=o.text+' Fee'">${co}</select></label>
   <div class="grid sm:grid-cols-3 gap-4"><label class="text-sm font-semibold">Total amount (₹)<input id="fee-a" type="number" min="0" class="${IN} mt-1 font-normal"></label><label class="text-sm font-semibold">Discount (₹)<input id="fee-d" type="number" min="0" value="0" class="${IN} mt-1 font-normal"></label><label class="text-sm font-semibold">Last date to pay<input id="fee-due" type="date" class="${IN} mt-1 font-normal"></label></div>
   <label class="text-sm font-semibold">Note (optional)<input id="fee-n" maxlength="300" class="${IN} mt-1 font-normal"></label></div>
   <h3 class="font-extrabold mb-2">2. Choose students (the same fee is given to each one)</h3>${exaPicker(new Set(), 'Selected before')}
   <div class="exa-foot"><button class="btn bp py-3 px-8" style="background:#ff6f61" onclick="feeCreate()">💰 Create fee for selected students</button></div></div>`;
}
async function feeCreate() {
  const v = id => document.getElementById(id).value, title = v('fee-t').trim(), amt = parseInt(v('fee-a')), dis = parseInt(v('fee-d')) || 0, ids = [...EXA.sel];
  if (title.length < 2) return toast('Enter the fee name.', 'err'); if (!(amt >= 0) || isNaN(amt)) return toast('Enter the total amount.', 'err'); if (dis < 0 || dis > amt) return toast('Discount cannot be more than the amount.', 'err'); if (!ids.length) return toast('Select at least one student.', 'err');
  if (!confirm('Create "' + title + '" (' + m(amt - dis) + ') for ' + ids.length + ' student(s)?')) return;
  const cid = _feeCid();
  const rows = ids.map(u => Object.assign({ user_id: u, course_id: v('fee-c') ? +v('fee-c') : null, title, total_amount: amt, discount: dis, due_date: v('fee-due') || null, note: v('fee-n').trim() }, cid ? { center_id: cid } : {}));
  for (let i = 0; i < rows.length; i += 300) { const { error } = await sb.from('gci_fees').insert(rows.slice(i, i + 300)); if (error) return toast(feeErr(error), 'err'); }
  toast('Fee created for ' + ids.length + ' student(s) ✔'); EXA.sel = new Set(); FEE.list = null; go(_feeB() + '/fees');
}
/* ---- one fee: payments, edit, delete ---- */
function feeView(id) {
  const w = feeReady('Fee'); if (w) return w;
  const f = FEE.list.find(r => r.id === id); if (!f) return msgV('Fee not found', '', _feeB() + '/fees', 'Back to fees');
  const s = feeNm(f.user_id), c = feeCalc(f), wa = c.bal > 0 ? feeWa(f, s, c.bal) : '';
  const hist = c.ps.map(p => `<div class="adm-row"><div><b>${m(p.amount)}</b> · ${esc(feeMode[p.mode] || p.mode)}${p.reference ? ' · ' + esc(p.reference) : ''}<small>${feeDate(p.paid_on)} · Receipt ${esc(p.receipt_no)}${p.note ? ' · ' + esc(p.note) : ''}</small></div><div class="flex gap-2"><button class="btn bs" onclick="feeReceipt(${f.id},${p.id},'${esc(s.full_name || '').replace(/'/g, '')}')">🖨 Receipt</button><button class="btn bs text-red-700" onclick="feeDelPay(${p.id})">Delete</button></div></div>`).join('');
  return bar('Fee: ' + (s.full_name || ''), `<a class="btn bs" href="${_feeB()}/fees">← All fees</a>`) + `<div class="adm-wrap"><div class="grid lg:grid-cols-3 gap-5"><div class="lg:col-span-2 flex flex-col gap-5">
    <div class="card p-5"><div class="flex flex-wrap justify-between gap-2"><div><b class="text-lg">${esc(f.title)}</b><div class="text-sm text-ov mt-1">${esc(s.full_name || '')} · ${esc(s.mobile || 'no mobile')}</div></div>${feePill(c.st)}</div>
     <div class="exs-score"><div><small>Fee (after discount)</small><b>${m(c.net)}</b></div><div><small>Paid</small><b style="color:#047857">${m(c.paid)}</b></div><div><small>Balance</small><b style="color:${c.bal > 0 ? '#b91c1c' : '#047857'}">${m(Math.max(0, c.bal))}</b></div></div>
     <p class="text-xs text-ov mt-3">Total ${m(f.total_amount)}${f.discount ? ' − discount ' + m(f.discount) : ''} · Last date: ${feeDate(f.due_date)}${f.note ? ' · ' + esc(f.note) : ''}</p>${wa ? `<a class="btn bs mt-3" target="_blank" rel="noopener" href="${wa}">🔔 Send reminder on WhatsApp</a>` : ''}</div>
    <div class="card p-5"><h3 class="font-extrabold mb-1">Payments received (${c.ps.length})</h3>${hist || '<p class="text-sm text-ov py-3">No payment yet.</p>'}</div></div>
   <div class="flex flex-col gap-5"><form class="card p-5 flex flex-col gap-3 h-fit" onsubmit="feeAddPay(event,${f.id})"><h3 class="font-extrabold">Receive a payment</h3>
     <label class="text-sm font-semibold">Amount (₹)<input name="amount" type="number" min="1" required value="${c.bal > 0 ? c.bal : ''}" class="${IN} mt-1 font-normal"></label>
     <label class="text-sm font-semibold">Date<input name="paid_on" type="date" required value="${feeToday()}" max="${feeToday()}" class="${IN} mt-1 font-normal"></label>
     <label class="text-sm font-semibold">Mode<select name="mode" class="${IN} mt-1 font-normal">${Object.keys(feeMode).map(k => `<option value="${k}">${feeMode[k]}</option>`).join('')}</select></label>
     <label class="text-sm font-semibold">Reference / UTR (optional)<input name="reference" maxlength="80" class="${IN} mt-1 font-normal"></label>
     <button class="btn bp py-3" style="background:#ff6f61">Save payment</button></form>
    <form class="card p-5 flex flex-col gap-3 h-fit" onsubmit="feeEdit(event,${f.id})"><h3 class="font-extrabold">Edit fee</h3>
     <label class="text-sm font-semibold">Fee name<input name="title" required maxlength="120" value="${esc(f.title)}" class="${IN} mt-1 font-normal"></label>
     <div class="grid grid-cols-2 gap-3"><label class="text-sm font-semibold">Total (₹)<input name="total" type="number" min="0" required value="${f.total_amount}" class="${IN} mt-1 font-normal"></label><label class="text-sm font-semibold">Discount<input name="discount" type="number" min="0" value="${f.discount}" class="${IN} mt-1 font-normal"></label></div>
     <label class="text-sm font-semibold">Last date<input name="due" type="date" value="${f.due_date || ''}" class="${IN} mt-1 font-normal"></label>
     <div class="flex gap-2"><button class="btn bp">Update</button><button type="button" class="btn bs text-red-700" onclick="feeDelete(${f.id})">Delete fee</button></div></form></div></div></div>`;
}
async function feeAddPay(ev, id) {
  ev.preventDefault(); const f = ev.target, fee = FEE.list.find(r => r.id === id), c = feeCalc(fee), amt = parseInt(f.amount.value);
  if (!(amt > 0)) return toast('Enter the amount.', 'err'); if (amt > c.bal && !confirm('This is more than the balance (' + m(Math.max(0, c.bal)) + '). Save anyway?')) return;
  const b = f.querySelector('button'); b.disabled = true; const { error } = await sb.from('gci_fee_payments').insert({ fee_id: id, amount: amt, paid_on: f.paid_on.value, mode: f.mode.value, reference: f.reference.value.trim() });
  b.disabled = false; if (error) return toast(feeErr(error), 'err'); toast('Payment saved ✔ You can print the receipt below.'); FEE.list = null; route(1);
}
async function feeEdit(ev, id) {
  ev.preventDefault(); const f = ev.target, total = parseInt(f.total.value), dis = parseInt(f.discount.value) || 0; if (dis > total) return toast('Discount cannot be more than the amount.', 'err');
  const { error } = await sb.from('gci_fees').update({ title: f.title.value.trim(), total_amount: total, discount: dis, due_date: f.due.value || null }).eq('id', id); if (error) return toast(feeErr(error), 'err'); toast('Updated ✔'); FEE.list = null; route(1);
}
async function feeDelPay(id) { if (!confirm('Delete this payment entry? Use this only to correct a mistake.')) return; const { error } = await sb.from('gci_fee_payments').delete().eq('id', id); if (error) return toast(feeErr(error), 'err'); toast('Payment deleted.'); FEE.list = null; route(1); }
async function feeDelete(id) { if (!confirm('Delete this fee with all its payment records? This cannot be undone.')) return; const { error } = await sb.from('gci_fees').delete().eq('id', id); if (error) return toast(feeErr(error), 'err'); toast('Fee deleted.'); FEE.list = null; go(_feeB() + '/fees'); }

/* ============================================================ STUDENT: /my-fees */
const FEES = { list: null, pays: {}, busy: false, err: '' };
async function feeStuLoad() {
  FEES.busy = true; const [f, p] = await Promise.all([sb.from('gci_fees').select('*').order('created_at', { ascending: false }), sb.from('gci_fee_payments').select('*').order('paid_on').order('id')]);
  if (f.error || p.error) { FEES.err = feeErr(f.error || p.error); toast(FEES.err, 'err'); } FEES.pays = {}; (p.data || []).forEach(r => (FEES.pays[r.fee_id] = FEES.pays[r.fee_id] || []).push(r)); FEES.list = f.data || []; FEES.busy = false; route(1);
}
function feeStudentView() {
  const head = (t, s) => `<section class="exs-hero"><div class="${sec}"><h1>${t}</h1>${s ? `<p>${s}</p>` : ''}</div></section>`;
  if (!FEES.list) { if (!FEES.busy) feeStuLoad(); return head('My fees') + spinner(); }
  const rows = FEES.list.map(f => ({ f, c: feeCalc(f, FEES.pays) })), due = rows.reduce((n, r) => n + Math.max(0, r.c.bal), 0);
  const cards = rows.map(({ f, c }) => `<div class="card p-5"><div class="flex flex-wrap justify-between gap-2"><div><b class="text-lg">${esc(f.title)}</b><div class="text-xs text-ov mt-1">Last date: ${feeDate(f.due_date)}</div></div>${feePill(c.st)}</div>
    <div class="exs-score"><div><small>Fee</small><b>${m(c.net)}</b></div><div><small>Paid</small><b style="color:#047857">${m(c.paid)}</b></div><div><small>Balance</small><b style="color:${c.bal > 0 ? '#b91c1c' : '#047857'}">${m(Math.max(0, c.bal))}</b></div></div>
    ${c.ps.length ? `<div class="mt-3 text-sm"><b>Payments</b>${c.ps.map(p => `<div class="adm-row"><div>${m(p.amount)} · ${esc(feeMode[p.mode] || p.mode)}<small>${feeDate(p.paid_on)} · ${esc(p.receipt_no)}</small></div><button class="btn bs" onclick="feeReceipt(${f.id},${p.id},'',1)">🖨 Receipt</button></div>`).join('')}</div>` : ''}</div>`).join('');
  return head('My fees', due > 0 ? 'Pending amount: ' + m(due) : 'No pending fees 🎉') + `<section class="${sec} py-8">${FEES.err ? `<div class="card p-4 text-sm bg-red-50 mb-4">${esc(FEES.err)}</div>` : ''}<div class="flex flex-col gap-4" style="max-width:820px">${cards || '<div class="card p-8 text-center text-ov">No fee has been added for you yet.</div>'}</div>
   <p class="text-xs text-ov mt-4">Paid but not showing? Your payment is entered by our team after it is received. Ask in <a class="text-p font-semibold" href="/support">Help &amp; Support</a>.</p></section>`;
}

/* ---- bulk delete (keeps the database light) ---- */
function feeSelShown() { const q = FEE.q.trim().toLowerCase(), tabs = { pending: c => c.bal > 0, overdue: c => c.st === 'overdue', paid: c => c.st === 'paid', all: () => true }; FEE.list.forEach(f => { const s = feeNm(f.user_id), c = feeCalc(f); if (tabs[FEE.tab](c) && (!q || ((s.full_name || '') + ' ' + (s.mobile || '') + ' ' + f.title).toLowerCase().includes(q))) FEE.sel.add(f.id); }); route(1); }
async function feeDelMany(ids) {
  if (!ids.length) return toast('Select the fees to delete first.', 'err'); if (!confirm('Delete ' + ids.length + ' fee record(s) and ALL their payments? This cannot be undone.\n\nTip: download the Excel (CSV) first.')) return;
  for (let i = 0; i < ids.length; i += 200) { const { error } = await sb.from('gci_fees').delete().in('id', ids.slice(i, i + 200)); if (error) return toast(feeErr(error), 'err'); }
  toast(ids.length + ' fee record(s) deleted ✔'); FEE.sel = new Set(); FEE.list = null; route(1);
}
function feeDelOld() {
  const cut = new Date(Date.now() - 183 * 864e5).toISOString().slice(0, 10), ids = FEE.list.filter(f => { const c = feeCalc(f); if (c.st !== 'paid') return false; const last = c.ps.length ? c.ps[c.ps.length - 1].paid_on : f.created_at.slice(0, 10); return last < cut; }).map(f => f.id);
  if (!ids.length) return toast('No fully-paid fee older than 6 months.'); feeDelMany(ids);
}
