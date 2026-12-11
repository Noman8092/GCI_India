/* PDF & Study Files Store (public): /pdfs/ list, /pdf/<slug>/ detail, online viewer, optional download (admin ON/OFF), and paid purchase flow.
   FREE (price 0): anyone can view online (and download if admin turned Download ON), no login needed.
   PAID (price > 0): buyer logs in, pays by UPI, sends UTR; admin marks the order "paid" in /admin/pdf-orders.
   Only then does the private storage bucket let that user open/download the file. Storage RLS is authoritative.
   Supports ALL file formats (PDF, Excel .xlsx/.xls/.csv, PowerPoint .pptx/.ppt, Word .docx/.doc, TXT, ZIP, Images, etc.). */
const PD_WA = (typeof WA_NUM !== 'undefined' && WA_NUM) || '919932295992';
const PD = { list: (window.GCI_PDFS || []).slice(), loaded: false, busy: false, f: 'all', cat: 'all', q: '', orders: null, ordBusy: false, ouid: null };
const pdWa = t => `https://wa.me/${PD_WA}?text=${encodeURIComponent(t)}`;
const pdSlug = t => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const pdSize = b => !b ? '' : b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';

function pdFileInfo(nameOrPath) {
  const raw = String(nameOrPath || '').split('?')[0].trim();
  const m = /\.([a-z0-9]{1,8})$/i.exec(raw);
  const ext = m ? m[1].toLowerCase() : 'pdf';
  if (ext === 'pdf') return { ext: 'pdf', badge: 'PDF', label: 'PDF Document', icon: 'picture_as_pdf', color: '#dc2626', bg: '#fef2f2', gradPaid: '#7f1d1d,#dc2626', gradFree: '#065f46,#10b981', mode: 'pdf' };
  if (['xlsx', 'xls', 'ods'].includes(ext)) return { ext, badge: ext.toUpperCase(), label: 'Excel Sheet', icon: 'table_view', color: '#15803d', bg: '#f0fdf4', gradPaid: '#14532d,#16a34a', gradFree: '#065f46,#10b981', mode: ext === 'ods' ? 'other' : 'office' };
  if (ext === 'csv') return { ext, badge: 'CSV', label: 'CSV Spreadsheet', icon: 'table_view', color: '#15803d', bg: '#f0fdf4', gradPaid: '#14532d,#16a34a', gradFree: '#065f46,#10b981', mode: 'text' };
  if (['pptx', 'ppt', 'odp'].includes(ext)) return { ext, badge: ext.toUpperCase(), label: 'PowerPoint', icon: 'slideshow', color: '#ea580c', bg: '#fff7ed', gradPaid: '#9a3412,#ea580c', gradFree: '#9a3412,#f97316', mode: ext === 'odp' ? 'other' : 'office' };
  if (['docx', 'doc', 'rtf', 'odt'].includes(ext)) return { ext, badge: ext.toUpperCase(), label: 'Word Document', icon: 'description', color: '#1d4ed8', bg: '#eff6ff', gradPaid: '#1e3a8a,#2563eb', gradFree: '#1d4ed8,#3b82f6', mode: (ext === 'docx' || ext === 'doc') ? 'office' : 'other' };
  if (['txt', 'md', 'json', 'xml', 'html', 'htm', 'css', 'js', 'ts', 'py', 'sql', 'log'].includes(ext)) return { ext, badge: ext.toUpperCase(), label: ext === 'txt' ? 'Text File' : ext.toUpperCase() + ' File', icon: 'article', color: '#475569', bg: '#f8fafc', gradPaid: '#1e293b,#475569', gradFree: '#334155,#64748b', mode: 'text' };
  if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'bmp'].includes(ext)) return { ext, badge: ext.toUpperCase(), label: 'Image File', icon: 'image', color: '#0891b2', bg: '#ecfeff', gradPaid: '#164e63,#0891b2', gradFree: '#0e7490,#06b6d4', mode: 'image' };
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return { ext, badge: ext.toUpperCase(), label: 'ZIP Archive', icon: 'folder_zip', color: '#7c3aed', bg: '#f5f3ff', gradPaid: '#4c1d95,#7c3aed', gradFree: '#5b21b6,#8b5cf6', mode: 'other' };
  return { ext, badge: ext.toUpperCase() || 'FILE', label: (ext ? ext.toUpperCase() + ' ' : '') + 'File', icon: 'insert_drive_file', color: '#334155', bg: '#f1f5f9', gradPaid: '#1e293b,#475569', gradFree: '#0f766e,#14b8a6', mode: 'other' };
}

const pdFromRow = r => ({ id: r.id, slug: r.slug || pdSlug(r.title), t: r.title, cat: r.category || '', desc: r.description || '', long: r.long_description || '', hl: r.highlights || [], p: +r.price || 0, mrp: +r.mrp || 0, pg: +r.pages || 0, lang: r.language || '', thumb: r.thumbnail_url || '', path: r.file_path || '', fname: r.file_name || '', size: +r.file_size || 0, tag: r.tag || '', seoTitle: r.seo_title || '', seoDesc: r.seo_desc || '', feat: !!r.featured, dl: !!r.allow_download });

async function pdLoad() {
  if (PD.busy || PD.loaded || typeof BACKEND === 'undefined' || !BACKEND) { PD.loaded = true; return; }
  PD.busy = true;
  try {
    const { data, error } = await sb.from('gci_pdfs').select('*').eq('published', true).order('sort_order').order('id');
    if (!error && Array.isArray(data)) PD.list = data.map(pdFromRow);
  } catch (e) { /* keep the built-in list */ }
  PD.busy = false; PD.loaded = true;
  if (S.ready && (/^\/(pdfs|pdf\/[^/]+)$/.test(pathOf()) || pathOf() === '/')) route(1);
}
async function pdOrdersLoad() {
  const uid = S.user ? S.user.id : null;
  if (PD.ordBusy || (PD.orders !== null && PD.ouid === uid)) return;
  PD.ouid = uid; if (!uid || typeof BACKEND === 'undefined' || !BACKEND) { PD.orders = []; return; }
  PD.ordBusy = true;
  try { const { data } = await sb.from('gci_pdf_orders').select('*').eq('user_id', uid).order('created_at', { ascending: false }); PD.orders = data || []; } catch (e) { PD.orders = []; }
  PD.ordBusy = false; if (S.ready && /^\/(pdfs|pdf\/[^/]+)$/.test(pathOf())) route(1);
}
function pdMeta(p) { const m = /^\/pdf\/([^/]+)\/$/.exec(p), s = m && PD.list.find(x => x.slug === m[1]); return s ? { t: s.seoTitle || `${s.t} | GCI India`, d: s.seoDesc || s.desc } : null; }

/* what may this visitor do with this file?  free | login | buy | pending | rejected | paid */
function pdState(p) {
  if (!p.p) return 'free';
  if (!S.user) return 'login';
  if (S.profile && S.profile.is_admin) return 'paid';
  if (PD.orders === null || PD.ouid !== S.user.id) { pdOrdersLoad(); return 'loading'; }
  const o = PD.orders.filter(x => x.pdf_id === p.id);
  return o.some(x => x.status === 'paid') ? 'paid' : o.some(x => x.status === 'pending') ? 'pending' : o.length ? 'rejected' : 'buy';
}

/* ---------- pieces ---------- */
const pdPrice = (p, big) => p.p ? `<span class="${big ? 'text-3xl' : 'text-lg'} font-extrabold">${m(p.p)}</span>${p.mrp > p.p ? ` <s class="text-ov ${big ? 'text-base' : 'text-sm'} font-normal">${m(p.mrp)}</s>` : ''}` : `<span class="${big ? 'text-3xl' : 'text-lg'} font-extrabold" style="color:#0f766e">FREE</span>`;
function pdThumb(p) {
  const fi = pdFileInfo(p.fname || p.path);
  const grad = p.p ? fi.gradPaid : fi.gradFree;
  return `<div class="sv-thumb" style="background:linear-gradient(135deg,${grad})"><span class="ms sv-ico">${fi.icon}</span>${p.thumb ? `<img src="${esc(p.thumb)}" alt="" loading="lazy" onerror="this.remove()">` : ''}<span class="sv-plat">${esc(p.cat ? `${fi.badge} · ${p.cat}` : fi.badge)}</span><span class="sv-tag" style="${p.p ? '' : 'background:#d1fae5;color:#065f46'}">${p.p ? esc(p.tag || 'Premium') : 'FREE'}</span></div>`;
}
const pdMeta2 = p => {
  const fi = pdFileInfo(p.fname || p.path);
  return [fi.badge, p.pg ? p.pg + ' pages' : '', p.lang, pdSize(p.size)].filter(Boolean).join(' · ');
};
const pdCard = p => `<a href="/pdf/${esc(p.slug)}/" class="sv-card">${pdThumb(p)}<div class="sv-body"><h3 class="font-bold leading-snug">${esc(p.t)}</h3><p class="text-sm text-ov mt-1 line-clamp-2">${esc(p.desc)}</p>${pdMeta2(p) ? `<p class="text-xs text-ov mt-2">${esc(pdMeta2(p))}</p>` : ''}<div class="sv-foot"><span>${pdPrice(p)}</span><span class="sv-go">${p.p ? 'Details' : 'Get free'} <span class="ms" style="font-size:16px">arrow_forward</span></span></div></div></a>`;

/* ---------- secure download (ONLY when Admin turned allow_download ON) ---------- */
async function pdDownload(slug, btn) {
  const p = PD.list.find(x => x.slug === slug); if (!p) return;
  if (!p.dl) return toast('Download is disabled for this file.', 'err');
  const state = pdState(p);
  if (state !== 'free' && state !== 'paid') {
    return toast(state === 'login' ? 'Please log in and complete payment to download this file.' : state === 'pending' ? 'Your payment is still being verified.' : 'This file is locked. Please complete payment first.', 'err');
  }
  if (!p.path) return toast('File is not configured. Please contact GCI India.', 'err');
  const fi = pdFileInfo(p.fname || p.path);
  const dlName = (p.fname || (p.slug + '.' + fi.ext)).replace(/[\\/:*?"<>|]+/g, '_');
  if (btn) busy(btn, true);
  try {
    const { data, error } = await sb.storage.from('gci-pdfs').createSignedUrl(p.path, 120, { download: dlName });
    if (error || !data?.signedUrl) throw error || new Error('Unable to create download link');
    const a = document.createElement('a');
    a.href = data.signedUrl;
    a.download = dlName;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => a.remove(), 400);
    toast('Download started ✔');
  } catch (e) {
    toast('Download failed. Please verify access or try again.', 'err');
  } finally {
    if (btn) busy(btn, false);
  }
}

/* ---------- secure online viewer (PDF, Excel, PPT, Word, Text, Images, etc.) ----------
   The private Supabase bucket is the authority: createSignedUrl succeeds only when
   Storage RLS allows the current visitor (free file, paid order, or admin). */
async function pdOpen(slug) {
  const p = PD.list.find(x => x.slug === slug); if (!p) return;
  const reader = document.getElementById('pd-reader');
  if (!reader) { location.href = '/pdf/' + encodeURIComponent(slug) + '/#read'; return; }
  const state = pdState(p);
  if (state !== 'free' && state !== 'paid') {
    return toast(state === 'login' ? 'Please log in and complete payment to view this file.' : state === 'pending' ? 'Your payment is still being verified.' : 'This file is locked. Please complete payment first.', 'err');
  }
  if (!p.path) return toast('File is not configured. Please contact GCI India.', 'err');
  const fi = pdFileInfo(p.fname || p.path);
  reader.innerHTML = `<div class="card p-6 text-center"><span class="ms text-3xl">hourglass_top</span><p class="mt-2">Opening ${esc(p.t)}…</p></div>`;
  reader.scrollIntoView({ behavior: 'smooth', block: 'start' });
  try {
    const { data, error } = await sb.storage.from('gci-pdfs').createSignedUrl(p.path, 600);
    if (error || !data?.signedUrl) throw error || new Error('Unable to create secure file link');
    const dlBarBtn = p.dl ? `<button type="button" class="btn bp" onclick="pdDownload('${esc(p.slug)}',this)"><span class="ms">download</span> <span class="pd-fslabel">Download</span></button>` : '';
    const fsBtn = `<button type="button" id="pd-fsbtn" class="btn bo pd-fsbtn" onclick="pdFsToggle()" aria-label="Full screen"><span class="ms">fullscreen</span> <span class="pd-fslabel">Full screen</span></button>`;
    const barHtml = `<div class="pd-rbar"><div class="min-w-0"><h2 class="text-lg font-extrabold truncate">${esc(p.t)}</h2><p class="text-xs text-ov">${esc(fi.label)} · Online preview${p.dl ? ' · Download enabled' : ''}</p></div><div class="flex items-center gap-2 shrink-0">${dlBarBtn}${fsBtn}</div></div>`;
    let bodyHtml = '';
    if (fi.mode === 'pdf') {
      const src = data.signedUrl + '#toolbar=0&navpanes=0&scrollbar=1&zoom=page-width&view=FitH';
      bodyHtml = `<iframe title="${esc(p.t)} reader" src="${src}" class="pd-reader-frame" loading="eager" allow="fullscreen" allowfullscreen referrerpolicy="no-referrer"></iframe>`;
    } else if (fi.mode === 'office') {
      const officeSrc = 'https://view.officeapps.live.com/op/embed.aspx?src=' + encodeURIComponent(data.signedUrl);
      bodyHtml = `<iframe title="${esc(p.t)} preview" src="${officeSrc}" class="pd-reader-frame" loading="eager" allow="fullscreen" allowfullscreen referrerpolicy="no-referrer"></iframe>`;
    } else if (fi.mode === 'image') {
      bodyHtml = `<div class="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center overflow-auto" style="max-height:78vh"><img src="${esc(data.signedUrl)}" alt="${esc(p.t)}" class="max-w-full mx-auto rounded-lg shadow"></div>`;
    } else if (fi.mode === 'text') {
      const resp = await fetch(data.signedUrl);
      const txt = await resp.text();
      bodyHtml = `<pre class="p-4 bg-slate-900 text-slate-100 rounded-xl text-xs sm:text-sm overflow-auto whitespace-pre-wrap break-words" style="max-height:72vh;font-family:ui-monospace,SFMono-Regular,Menlo,monospace">${esc(txt.slice(0, 250000))}${txt.length > 250000 ? '\n\n… (preview truncated)' : ''}</pre>`;
    } else {
      bodyHtml = `<div class="card p-8 text-center"><span class="ms text-5xl" style="color:${fi.color}">${fi.icon}</span><h3 class="text-lg font-extrabold mt-3">${esc(p.fname || p.t)}</h3><p class="text-sm text-ov mt-1">${esc(fi.label)}${p.size ? ' · ' + pdSize(p.size) : ''}</p><p class="text-sm text-ov mt-3">${p.dl ? 'Online preview is not available for this format. Click below to download the file.' : 'Online preview is not available for this file format, and download is currently turned off by admin.'}</p>${p.dl ? `<button type="button" onclick="pdDownload('${esc(p.slug)}',this)" class="btn bp mt-4"><span class="ms">download</span> Download ${esc(fi.badge)}</button>` : ''}</div>`;
    }
    reader.innerHTML = `<div id="pd-rbox" class="pd-rbox">${barHtml}${bodyHtml}</div>`;
    const lay = reader.closest('.pd-detail-layout'); if (lay) lay.classList.add('pd-reading');
  } catch (e) {
    reader.innerHTML = `<div class="card p-5 text-center"><p class="font-bold">This file is locked or could not be opened.</p><p class="text-sm text-ov mt-1">Please check your payment status or contact GCI India.</p></div>`;
    toast('Access denied or preview unavailable.', 'err');
  }
}

/* ---------- full screen ---------- */
const pdFsOn = () => { const b = document.getElementById('pd-rbox'); return !!(b && (document.fullscreenElement === b || document.webkitFullscreenElement === b || b.classList.contains('pd-fs'))); };
function pdFsSync() {
  const on = pdFsOn(), btn = document.getElementById('pd-fsbtn'); if (!btn) return;
  btn.querySelector('.ms').textContent = on ? 'fullscreen_exit' : 'fullscreen';
  btn.querySelector('.pd-fslabel').textContent = on ? 'Exit full screen' : 'Full screen';
  btn.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen');
}
async function pdFsToggle() {
  const b = document.getElementById('pd-rbox'); if (!b) return;
  if (pdFsOn()) {
    b.classList.remove('pd-fs'); document.documentElement.classList.remove('pd-fs-lock');
    const ex = document.exitFullscreen || document.webkitExitFullscreen;
    if (document.fullscreenElement || document.webkitFullscreenElement) { try { await ex.call(document); } catch (e) { } }
    return pdFsSync();
  }
  const rq = b.requestFullscreen || b.webkitRequestFullscreen;
  if (rq) { try { await rq.call(b); return pdFsSync(); } catch (e) { } }
  b.classList.add('pd-fs'); document.documentElement.classList.add('pd-fs-lock'); pdFsSync();
}
['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, pdFsSync));
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const b = document.getElementById('pd-rbox'); if (b && b.classList.contains('pd-fs')) pdFsToggle(); } });

const pdReadBtn = (p, label) => {
  const fi = pdFileInfo(p.fname || p.path);
  const viewLbl = label || (fi.mode === 'pdf' ? 'Read Online' : 'View Online');
  const dlBtn = p.dl ? `<button type="button" onclick="pdDownload('${esc(p.slug)}',this)" class="btn bs w-full" style="border:1.5px solid #0f766e;color:#0f766e;background:#f0fdfa"><span class="ms">download</span> Download ${esc(fi.badge)}</button>` : '';
  return `<div class="flex flex-col gap-2"><button type="button" onclick="pdOpen('${esc(p.slug)}')" class="btn bp w-full"><span class="ms">visibility</span> ${viewLbl}</button>${dlBtn}</div>`;
};

/* ---------- home-page block ---------- */
function pdHome() {
  const L = PD.list; if (!L.length) return '';
  const pick = (L.filter(s => s.feat).length ? L.filter(s => s.feat) : L).slice(0, 4);
  return `<section class="py-10 my-6"><div class="${sec}" data-reveal><div class="flex flex-wrap items-end justify-between gap-3"><div><span class="text-xs font-bold uppercase text-t">Study Library</span><h2 class="text-2xl font-extrabold mt-1">Free &amp; premium PDFs &amp; files</h2><p class="text-ov mt-1">Notes, Excel sheets, PPTs, guides and study material. View free files online instantly.</p></div><a href="/pdfs/" class="btn bd">View all files</a></div><div class="sv-grid mt-6">${pick.map(pdCard).join('')}</div></div></section>`;
}

/* ---------- /pdfs/ ---------- */
function pdFiltered() {
  const q = PD.q.trim().toLowerCase();
  return PD.list.filter(s => (PD.f === 'all' || (PD.f === 'free' ? !s.p : s.p > 0)) && (PD.cat === 'all' || s.cat === PD.cat) && (!q || (s.t + ' ' + s.desc + ' ' + s.cat + ' ' + s.fname).toLowerCase().includes(q)));
}
function pdfsV() {
  if (!PD.loaded && !PD.list.length) { pdLoad(); return heroBand('PDF & Study Files Library', 'Free and premium PDFs, Excel sheets, PPTs and study material.') + spinner(); }
  pdLoad();
  const L = PD.list, a = pdFiltered(), cats = [...new Set(L.map(s => s.cat).filter(Boolean))];
  const chip = (on, label, click) => `<button type="button" onclick="${click}" class="sv-chip ${on ? 'on' : ''}">${label}</button>`;
  let mine = '';
  if (S.user && L.some(x => x.p)) { pdOrdersLoad(); const paid = L.filter(x => x.p && pdState(x) === 'paid'), pend = L.filter(x => x.p && pdState(x) === 'pending');
    if (!(S.profile && S.profile.is_admin) && (paid.length || pend.length)) mine = `<section class="${sec} pt-8"><div class="card p-5"><h2 class="text-lg font-extrabold">Your purchased files</h2><div class="flex flex-col gap-3 mt-3">${paid.map(x => `<div class="flex flex-wrap items-center gap-2 justify-between"><a class="font-semibold hover:text-p" href="/pdf/${esc(x.slug)}/">${esc(x.t)}</a><div class="flex items-center gap-2"><a class="btn bp" href="/pdf/${esc(x.slug)}/">Open</a>${x.dl ? `<button type="button" class="btn bs" onclick="pdDownload('${esc(x.slug)}',this)"><span class="ms" style="font-size:16px">download</span> Download</button>` : ''}</div></div>`).join('')}${pend.map(x => `<div class="text-sm"><a class="font-semibold hover:text-p" href="/pdf/${esc(x.slug)}/">${esc(x.t)}</a> <span class="text-ov">· payment is being verified</span></div>`).join('')}</div></div></section>`; }
  return heroBand('PDF & Study Files Library', 'PDFs, Excel sheets, PowerPoint PPTs, notes and study material from GCI India. Free files open instantly; premium files unlock after payment verification.') + mine +
  `<section class="${sec} py-8"><div class="flex flex-wrap gap-3 items-center justify-between"><input id="sq" value="${esc(PD.q)}" oninput="PD.q=this.value;route('q')" placeholder="Search PDFs, Excel, PPT, notes…" class="border border-slate-400 rounded px-4 py-2.5 text-sm w-full sm:w-80 outline-none focus:border-black"><p class="text-sm text-ov">${a.length} file${a.length === 1 ? '' : 's'}</p></div>
  <div class="sv-chips mt-4">${chip(PD.f === 'all', 'All', "PD.f='all';route(1)")}${chip(PD.f === 'free', 'Free', "PD.f='free';route(1)")}${chip(PD.f === 'paid', 'Premium', "PD.f='paid';route(1)")}</div>
  ${cats.length > 1 ? `<div class="sv-chips mt-2">${chip(PD.cat === 'all', 'All categories', "PD.cat='all';route(1)")}${cats.map(c => chip(PD.cat === c, esc(c), `PD.cat=${esc(JSON.stringify(c))};route(1)`)).join('')}</div>` : ''}
  <div class="sv-grid mt-6">${a.map(pdCard).join('') || `<div class="card p-8 text-center text-ov">${L.length ? 'No file matches your filters.' : 'Study files will be added here soon.'}</div>`}</div></section>`;
}

/* ---------- /pdf/<slug>/ ---------- */
function pdfV(slug) {
  const p = PD.list.find(x => x.slug === slug);
  if (!p) { if (!PD.loaded) { pdLoad(); return spinner(); } return msgV('File not found', 'This file is not available right now. Please see all study files.', '/pdfs/', 'View all files'); }
  const st = pdState(p), fi = pdFileInfo(p.fname || p.path), rel = PD.list.filter(x => x.id !== p.id && (x.cat === p.cat || !!x.p === !!p.p)).slice(0, 3);
  const paras = (p.long || p.desc).split(/\n{2,}/).map(t => `<p class="text-sm leading-relaxed mt-2">${esc(t)}</p>`).join('');
  return `<section class="bg-[#1c1d1f] text-white pd-detail-hero"><div class="${sec} py-8 sv-hero"><div class="lg:w-[64%]"><nav class="text-xs text-violet-300 font-bold mb-3"><a href="/pdfs/">PDF Store</a>${p.cat ? ` › <a href="/pdfs/">${esc(p.cat)}</a>` : ''}</nav>
   <div class="lg:hidden mb-5 rounded-xl overflow-hidden shadow-xl">${pdThumb(p)}</div>
   <h1 class="text-3xl font-extrabold leading-tight">${esc(p.t)}</h1><p class="text-lg mt-3 text-slate-200">${esc(p.desc)}</p>
   <div class="flex flex-wrap items-center gap-x-4 gap-y-1 mt-4 text-sm text-slate-200"><span><span class="ms text-base">${fi.icon}</span> ${esc(fi.label)}</span>${p.pg ? `<span><span class="ms text-base">menu_book</span> ${p.pg} pages</span>` : ''}${p.lang ? `<span><span class="ms text-base">translate</span> ${esc(p.lang)}</span>` : ''}${p.size ? `<span><span class="ms text-base">sd_storage</span> ${pdSize(p.size)}</span>` : ''}</div></div></div></section>
  <section class="${sec} py-7 grid lg:grid-cols-12 gap-6 items-start sv-main pd-detail-layout"><div class="lg:col-span-8 flex flex-col gap-6 min-w-0">
   <div id="pd-reader" class="w-full scroll-mt-28" aria-live="polite"></div>
   <div data-reveal><h2 class="text-xl font-extrabold">About this file</h2>${paras}</div>
   ${(p.hl || []).length ? `<div class="border border-slate-300 p-5" data-reveal><h2 class="text-xl font-extrabold mb-3">What is inside</h2>${svList(p.hl, 'check_circle')}</div>` : ''}
   ${p.p ? `<div data-reveal><h2 class="text-xl font-extrabold mb-3">How buying works</h2><ol class="sv-steps"><li><span class="sv-n">1</span><div><b>Log in</b><p class="text-sm text-ov mt-1">Create a free account or log in.</p></div></li><li><span class="sv-n">2</span><div><b>Pay by UPI</b><p class="text-sm text-ov mt-1">Pay the amount and note your UPI reference (UTR) number.</p></div></li><li><span class="sv-n">3</span><div><b>Send the reference</b><p class="text-sm text-ov mt-1">Enter it here. We check that the payment arrived.</p></div></li><li><span class="sv-n">4</span><div><b>File unlocks</b><p class="text-sm text-ov mt-1">After we verify it, you can open it from your account.</p></div></li></ol></div>` : ''}</div>
   <aside id="pd-buy-card" class="lg:col-span-4 sv-aside pd-buy-aside scroll-mt-28"><div class="card shadow-lg bg-white text-[#1c1d1f] overflow-hidden pd-buy-card"><div class="hidden lg:block">${pdThumb(p)}</div><div class="p-4 md:p-5 flex flex-col gap-3"><div>${pdPrice(p, true)}</div><div id="pd-box">${pdBox(p, st)}</div></div></div></aside></section>
  ${rel.length ? `<section class="${sec} pt-8 pb-24 lg:pb-8 border-t border-slate-200 pd-more"><h2 class="text-xl font-extrabold mb-4">More study files</h2><div class="sv-grid">${rel.map(pdCard).join('')}</div></section>` : '<div class="h-16 lg:hidden"></div>'}
  <div class="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-300 p-3 flex items-center gap-2"><div class="flex-1">${pdPrice(p)}</div>${st === 'free' || st === 'paid' ? `<button type="button" onclick="pdOpen('${esc(p.slug)}')" class="btn bp">${fi.mode === 'pdf' ? 'Read Online' : 'View'}</button>${p.dl ? `<button type="button" onclick="pdDownload('${esc(p.slug)}',this)" class="btn bs" style="border:1.5px solid #0f766e;color:#0f766e" aria-label="Download"><span class="ms">download</span></button>` : ''}` : `<button type="button" onclick="pdJumpBuy()" class="btn bp">${p.p ? 'Buy Now' : 'Open File'}</button>`}</div>`;
}
function pdBox(p, st) {
  const wa = pdWa(`Hello GCI India, I want to buy: ${p.t}.`);
  if (st === 'free') return `<p class="text-sm text-ov">Free for everyone. No login needed.</p>${pdReadBtn(p)}`;
  if (st === 'loading') return spinner();
  if (st === 'login') return `<p class="text-sm text-ov">Log in to buy this file. It unlocks after your payment is verified.</p><button onclick="pdLogin('${esc(p.slug)}')" class="btn bp w-full py-3">Log in to buy</button><a href="${wa}" target="_blank" rel="noopener" class="btn w-full" style="background:#25D366;color:#fff"><span class="ms">chat</span> Ask on WhatsApp</a>`;
  if (st === 'paid') return `<div class="sv-done" style="padding:12px"><b>Unlocked ✔</b><p class="text-sm mt-1">Payment verified. You can now access this file${p.dl ? ' online or download it' : ' online'}.</p></div>${pdReadBtn(p)}`;
  const o = (PD.orders || []).filter(x => x.pdf_id === p.id);
  if (st === 'pending') { const x = o.find(y => y.status === 'pending'); return `<div class="card p-4 text-sm" style="background:#fffbeb"><b>Payment is being verified</b><p class="mt-1">Reference: <b>${esc(x.utr)}</b>. We will unlock this file as soon as we confirm your payment of ${m(x.amount)}.</p></div><a data-wa-direct href="${pdWa(`Hello GCI India, I paid ${m(x.amount)} for "${p.t}". UTR: ${x.utr}.`)}" target="_blank" rel="noopener" class="btn w-full" style="background:#25D366;color:#fff"><span class="ms">chat</span> Message us on WhatsApp</a><button onclick="pdCancel(${x.id})" class="text-xs underline text-ov">Entered a wrong reference number? Cancel and send again</button>`; }
  const cfg = window.GCI_CONFIG || {}, stg = window.GCI_SETTINGS || {}, upi = (stg.upi_id || cfg.UPI_ID || '').trim(), upiName = (stg.upi_name || cfg.UPI_NAME || 'GCI India').trim(), upiQr = (stg.upi_qr_url || cfg.UPI_QR || '').trim(), am = p.p;
  const link = upi ? `upi://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent(upiName)}&am=${am}&cu=INR&tn=${encodeURIComponent('File: ' + p.t.slice(0, 40))}` : '';
  const prof = S.profile || {};
  return `${st === 'rejected' ? `<div class="card p-3 text-sm" style="background:#fef2f2"><b>Last payment could not be verified.</b>${(o[0] && o[0].admin_note) ? `<p class="mt-1">${esc(o[0].admin_note)}</p>` : ''}<p class="mt-1">Please check the reference number and send it again, or message us.</p></div>` : ''}
  <div class="text-sm"><b>Step 1: Pay ${m(am)}</b>${upi ? `<div class="mt-2 p-3 rounded-lg bg-cl">UPI ID: <b id="pd-upi">${esc(upi)}</b> <button type="button" onclick="navigator.clipboard&&navigator.clipboard.writeText(document.getElementById('pd-upi').textContent);toast('UPI ID copied')" class="text-p underline text-xs ml-1">Copy</button></div><a href="${link}" class="btn bd w-full mt-2">Pay with UPI app</a>${upiQr ? `<img src="${esc(upiQr)}" alt="UPI QR code" class="w-40 h-40 mx-auto mt-2 border border-slate-300 rounded-lg object-contain bg-white p-1">` : ''}` : `<p class="text-ov mt-1">Message us on WhatsApp and we will share the payment details.</p><a href="${wa}" target="_blank" rel="noopener" class="btn w-full mt-2" style="background:#25D366;color:#fff"><span class="ms">chat</span> Get payment details</a>`}</div>
  <form onsubmit="pdOrder(event,'${esc(p.slug)}')" class="flex flex-col gap-3" novalidate><b class="text-sm">Step 2: Send your payment reference</b>
   <label class="text-xs font-semibold">Your name *<input name="name" required maxlength="100" value="${esc(prof.full_name || '')}" class="${IN} mt-1 font-normal"></label>
   <label class="text-xs font-semibold">Mobile number *<input name="mobile" required inputmode="numeric" maxlength="10" value="${esc(/^[6-9]\d{9}$/.test(prof.mobile || '') ? prof.mobile : '')}" class="${IN} mt-1 font-normal"></label>
   <label class="text-xs font-semibold">UPI reference / UTR number *<input name="utr" required maxlength="40" placeholder="e.g. 412345678901" class="${IN} mt-1 font-normal"></label>
   <div id="msg" role="alert" aria-live="polite" hidden></div><button type="submit" class="btn bp py-3">I have paid, unlock my file</button><p class="text-xs text-ov">The file unlocks after we verify your payment. Please pay only the exact amount shown.</p></form>`;
}
function pdLogin(slug) { sessionStorage.setItem('gci_next', '#/pdf/' + slug); toast('Please log in or sign up to buy.'); go('#/login'); }
async function pdOrder(ev, slug) {
  ev.preventDefault(); const f = ev.target, e = f.elements, b = f.querySelector('[type=submit]'), p = PD.list.find(x => x.slug === slug); if (!p || !S.user) return;
  const name = e.name.value.trim(), mobile = e.mobile.value.replace(/\D/g, '').slice(-10), utr = e.utr.value.trim().replace(/\s+/g, '');
  if (name.length < 2) return say('#msg', 'Please enter your name.');
  if (!/^[6-9]\d{9}$/.test(mobile)) return say('#msg', 'Please enter a valid 10-digit mobile number.');
  if (!/^[A-Za-z0-9\-]{6,40}$/.test(utr)) return say('#msg', 'Please enter the UPI reference (UTR) number from your payment app.');
  busy(b, true);
  const { error } = await sb.from('gci_pdf_orders').insert({ pdf_id: p.id, name, mobile, email: S.user.email || '', amount: p.p, utr });
  busy(b, false);
  if (error) return say('#msg', error.code === '23505' ? 'You already sent a payment for this file.' : /row-level security|violates/i.test(error.message || '') ? 'The price of this file has changed. Please reload the page and try again.' : friendly(error));
  PD.orders = null; toast('Thank you! We will verify your payment.'); route(1);
}
async function pdCancel(id) {
  if (!confirm('Cancel this payment entry? You can send the correct reference number again.')) return;
  const { error } = await sb.from('gci_pdf_orders').delete().eq('id', id); if (error) return toast(friendly(error), 'err');
  PD.orders = null; route(1);
}
pdLoad();

function pdJumpBuy() {
  const el = document.getElementById('pd-buy-card');
  if (!el) return;
  if (el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  else {
    const hdr = document.querySelector('header');
    const offset = (hdr ? hdr.getBoundingClientRect().height : 72) + 20;
    window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset), behavior: 'smooth' });
  }
}
