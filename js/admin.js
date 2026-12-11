/* Admin panel (lazy-loaded from /admin). Only works for profiles.is_admin = true. Uses helpers from app.js / auth.js / account.js */
const A = { courses: null, counts: {}, lessons: {}, busy: false, coupons: null, couponsBusy: false, cord: null, cordBusy: false, cordFilter: 'pending', newCord: 0, settings: null, settingsBusy: false, live: null, liveBusy: false, links: {}, regCount: {}, regs: {}, notes: null, notesBusy: false, svc: null, svcBusy: false, pdfs: null, pdfBusy: false, pord: null, pordBusy: false, pordFilter: 'pending', newOrd: 0, reqs: null, reqBusy: false, reqFilter: 'open' };
const ADM_CATS = [
    ['computer', 'Computer Courses'],
    ['web', 'Web Development'],
    ['marketing', 'Digital Marketing'],
    ['ecommerce', 'E-commerce']
];
const cordLabel = () => { const n = A.cord ? A.cord.filter(r => r.status === 'pending').length : (A.newCord || 0); return 'Course orders' + (n ? ' (' + n + ' pending)' : ''); };
const pordLabel = () => { const n = A.pord ? A.pord.filter(r => r.status === 'pending').length : (A.newOrd || 0); return 'PDF orders' + (n ? ' (' + n + ' pending)' : ''); };
const admLabel = () => { const n = (typeof AD !== 'undefined' && AD.list) ? AD.list.filter(r => r.status === 'pending').length : (A.newAdm || 0); return 'Admissions' + (n ? ' (' + n + ' pending)' : ''); };
const reqLabel = () => { const n = A.reqs ? A.reqs.filter(r => r.status === 'new').length : (A.newReq || 0); return 'Requests' + (n ? ' (' + n + ' new)' : ''); };
const slugify = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const lbl = (t, inner, hint) => `<label class="block text-sm font-semibold">${t}${inner}${hint ? `<span class="block text-xs font-normal text-ov mt-1">${hint}</span>` : ''}</label>`;
const inp = (name, val, extra = '') => `<input name="${name}" value="${esc(val ?? '')}" ${extra} class="${IN} mt-1 font-normal">`;
const area = (name, val, rows = 3, extra = '') => `<textarea name="${name}" rows="${rows}" ${extra} class="${IN} mt-1 font-normal">${esc(val ?? '')}</textarea>`;

async function adminLoad() {
  A.busy = true;
  const [c, l, nr, po, co, ad, ctr, wr] = await Promise.all([sb.from('courses').select('*').order('sort_order').order('id'), sb.from('lessons').select('course_id'), sb.from('gci_service_requests').select('id', { count: 'exact', head: true }).eq('status', 'new'), sb.from('gci_pdf_orders').select('id', { count: 'exact', head: true }).eq('status', 'pending'), sb.from('gci_course_orders').select('id', { count: 'exact', head: true }).eq('status', 'pending').is('center_id', null), sb.from('gci_admissions').select('id', { count: 'exact', head: true }).eq('status', 'pending'), sb.from('gci_centers').select('id', { count: 'exact', head: true }).eq('status', 'pending'), sb.from('gci_wallet_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending')]);
  A.newCtr = ctr.error ? 0 : (ctr.count || 0);
  A.newWreq = wr.error ? 0 : (wr.count || 0);
  A.newAdm = ad.error ? 0 : (ad.count || 0);
  A.newReq = nr.error ? 0 : (nr.count || 0); A.newOrd = po.error ? 0 : (po.count || 0); A.newCord = co.error ? 0 : (co.count || 0);
  if (c.error) toast(friendly(c.error), 'err');
  A.courses = c.data || []; A.counts = {}; (l.data || []).forEach(r => A.counts[r.course_id] = (A.counts[r.course_id] || 0) + 1);
  A.busy = false; route(1);
}
function admViewInner(b, x) {
  if (!S.profile?.is_admin) return msgV('No admin access', 'This area is only for GCI India administrators.', '/dashboard', 'Back to my learning');
  if (!A.courses) { if (!A.busy) adminLoad(); return spinner(); }
  if (/^admission/.test(b)) { if (!window.GCI_ADM) { if (typeof withAdm === 'function') withAdm(); return spinner(); } return admAdminView(b, x); }
  if (!b) return admDash();
  if (b === 'health') return healthView();
  if (/^center/.test(b)) { if (typeof withCenter === 'function' && !withCenter()) return spinner(); return centerAdminView(b, x); }
  if (b === 'wallet-requests') { if (typeof withCenter === 'function' && !withCenter()) return spinner(); return hqWalletAdminView(); }
  if (/^download/.test(b)) { if (typeof withExam === 'function' && !withExam()) return spinner(); if (typeof withDownloads === 'function' && !withDownloads()) return spinner(); return downloadAdminView(b, x); }
  if (/^internship/.test(b)) { if (typeof withExam === 'function' && !withExam()) return spinner(); if (typeof withIntern === 'function' && !withIntern()) return spinner(); return internshipAdminView(b, x); }
  if (/^fee/.test(b)) { if (typeof withExam === 'function' && !withExam()) return spinner(); if (typeof withFees === 'function' && !withFees()) return spinner(); return feeAdminView(b, x); }
  if (/^(batch|attendance)/.test(b)) { if (typeof withBatch === 'function' && !withBatch()) return spinner(); return batchAdminView(b, x); }
  if (b === 'support') { if (typeof withSupport === 'function' && !withSupport()) return spinner(); return supAdminView(x); }
  if (/^(exam|award)/.test(b)) { if (typeof withExam === 'function' && !withExam()) return spinner(); return examAdminView(b, x); }
  if (b === 'courses') return courseList();
  if (b === 'course') return courseForm(x);
  if (b === 'lessons') return lessonsV(+x);
  if (b === 'live') return liveAdminList();
  if (b === 'liveform') return liveForm(x);
  if (b === 'livestudents') return liveStudents(+x);
  if (b === 'notes') return notesAdmin();
  if (b === 'services') return svcAdminList();
  if (b === 'service') return svcForm(x);
  if (b === 'requests') return reqAdmin();
  if (b === 'pdfs') return pdfAdminList();
  if (b === 'pdf') return pdfForm(x);
  if (b === 'pdf-orders') return pordAdmin();
  if (b === 'coupons') return couponAdminList();
  if (b === 'coupon') return couponForm(x);
  if (b === 'course-orders') return cordAdmin();
  if (b === 'certificate-issue') return certIssueView();
  if (b === 'settings') return settingsAdmin();
  return courseList();
}
const bar = (title, right = '') => `<div class="adm-head"><div><div class="adm-crumb"><a href="${typeof admBase === 'function' ? admBase() : '/admin'}">Dashboard</a><span>›</span><span>${title}</span></div><h1>${title}</h1></div><div class="adm-act">${String(right).replace(/bg-white text-black/g, 'bp')}</div></div>`;

function certIssueView() {
  const options = A.courses.map(c => `<option value="${c.id}">${esc(c.title)} (ID ${c.id})</option>`).join('');
  return bar('Issue course certificate') + `<section class="max-w-2xl mx-auto px-4 py-8">
    <div class="card p-5"><h2 class="font-bold text-lg">Issue a certificate for a student</h2>
    <p class="text-sm text-ov mt-1 mb-4">Paste the student's Supabase Authentication User ID (UUID), choose the course, then issue. The student must be enrolled and have completed every published lesson.</p>
    <form onsubmit="adminIssueCertificate(event)" class="flex flex-col gap-4">
      ${lbl('Supabase Auth User ID', inp('user_id', '', 'required placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"'))}
      ${lbl('Course', `<select name="course_id" class="${IN} mt-1">${options}</select>`)}
      <div id="cert-issue-msg" role="alert" aria-live="polite" hidden></div>
      <button type="submit" class="btn bp py-3">Issue certificate</button>
    </form></div></section>`;
}
async function adminIssueCertificate(ev) {
  ev.preventDefault();
  const f = ev.target, b = f.querySelector('[type=submit]');
  const uid = f.elements.user_id.value.trim();
  const courseId = Number(f.elements.course_id.value);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(uid)) {
    return say('#cert-issue-msg', 'Please paste a valid Supabase Auth User ID (UUID).');
  }
  busy(b, true);
  const { data, error } = await sb.rpc('gci_admin_issue_course_certificate', { p_user_id: uid, p_course_id: courseId });
  busy(b, false);
  if (error) return say('#cert-issue-msg', /gci_admin_issue_course_certificate|does not exist|schema cache/i.test(error.message || '') ? 'Certificate issue setup is missing. Run supabase/012_admin_lesson_and_certificate_fix.sql in Supabase SQL Editor.' : friendly(error));
  const cert = Array.isArray(data) ? data[0] : data;
  say('#cert-issue-msg', `Certificate issued successfully: ${cert.roll_no}`, true);
}
function courseList() {
  const rows = A.courses.map(c => `<tr class="border-b border-slate-200 ${c.published ? '' : 'opacity-60'}"><td class="p-3 w-20"><div class="w-16">${thumb({ id: c.id, i: c.icon, thumb: c.thumbnail_url }, 'rounded')}</div></td>
   <td class="p-3"><b>${esc(c.title)}</b><div class="text-xs text-ov">id ${c.id} · ${esc((ADM_CATS.find(k => k[0] === c.category) || [])[1] || c.category)} · ${esc(c.duration)}</div></td>
   <td class="p-3 whitespace-nowrap">${c.price ? m(c.price) : '<b class="text-t">Free</b>'}${c.center_fee ? `<div class="text-xs text-ov">Branch fee: <b>${m(c.center_fee)}</b></div>` : ''}</td><td class="p-3 text-center"><a class="text-p font-bold underline" href="/admin/lessons/${c.id}">${A.counts[c.id] || 0}</a></td>
   <td class="p-3 text-center"><input type="checkbox" class="accent-black w-4 h-4" ${c.published ? 'checked' : ''} onchange="adminToggle(${c.id},this.checked)" aria-label="Published"></td>
   <td class="p-3 whitespace-nowrap text-right"><a href="/admin/course/${c.id}" class="btn bs">Edit</a> <a href="/admin/lessons/${c.id}" class="btn bs">Lessons</a>${c.slug && c.published ? ` <a href="/course/${esc(c.slug)}/" class="btn bs" target="_blank">View</a>` : ''}</td></tr>`).join('');
  return bar('Courses', '<a href="/admin/course/new" class="btn bg-white text-black">+ Add new course</a>') +
   `<section class="${sec} py-6"><div class="card p-4 text-sm bg-teal-50 mb-5">Published course changes appear on the public website within a few seconds. Lessons and videos go live instantly.</div>
   <div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr class="text-left text-xs uppercase text-ov border-b border-slate-300"><th class="p-3"></th><th class="p-3">Course</th><th class="p-3">Price</th><th class="p-3 text-center">Lessons</th><th class="p-3 text-center">Published</th><th class="p-3"></th></tr></thead><tbody>${rows || '<tr><td class="p-6 text-ov" colspan="6">No courses yet.</td></tr>'}</tbody></table></div></section>`;
}
async function adminToggle(id, v) {
  const { error } = await sb.from('courses').update({ published: v }).eq('id', id);
  if (error) { toast(friendly(error), 'err'); A.courses = null; return route(1); }
  const c = A.courses.find(r => r.id === id); if (c) c.published = v;
  toast(v ? 'Published. Visible on the public website within a few seconds.' : 'Hidden from the public website (draft).'); route(1);
}

function courseForm(x) {
  const isNew = x === 'new', c = isNew ? { published: true, category: 'computer', price: 0, mrp: 0, center_fee: 0, instructor: 'GCI India Faculty', icon: 'school', learn: [], faq: [], sort_order: 100, rating: 0, rating_count: 0 } : A.courses.find(r => r.id == x);
  if (!c) return msgV('Course not found', 'This course does not exist.', '/admin/courses', 'Back to courses');
  return bar(isNew ? 'Add a new course' : 'Edit course') + `<section class="max-w-3xl mx-auto px-4 py-8"><form id="courseForm" onsubmit="adminSave(event,${isNew ? 'null' : c.id})" class="flex flex-col gap-5">
  <div class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold text-lg">Basic details</h2>
   ${lbl('Course title *', inp('title', c.title, 'required maxlength="120"'))}
   <div class="grid sm:grid-cols-2 gap-4">${lbl('Category *', `<select name="category" class="${IN} mt-1 font-normal">${ADM_CATS.map(k => `<option value="${k[0]}" ${c.category === k[0] ? 'selected' : ''}>${k[1]}</option>`).join('')}</select>`)}
   ${lbl('Duration *', inp('duration', c.duration, 'required placeholder="e.g. 3 Months"'), '3 Months, 6 Weeks, 10 Days')}</div>
   <div class="grid sm:grid-cols-3 gap-4">${lbl('Student Price in ₹ *', inp('price', c.price, 'type="number" min="0" required'), '0 = free course')}${lbl('Original MRP (₹)', inp('mrp', c.mrp, 'type="number" min="0"'), 'Leave 0 to auto-set')}${lbl('Branch Franchise Fee (₹)', inp('center_fee', c.center_fee || 0, 'type="number" min="0"'), 'Auto-deducted from branch wallet per admission')}</div>
   ${lbl('Short description *', area('description', c.description, 2, 'required maxlength="300"'), 'One or two lines, shown on course cards')}</div>
  <div class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold text-lg">Thumbnail</h2>
   <div class="flex gap-4 items-center"><div class="w-40 shrink-0" id="thumbprev">${thumb({ id: c.id || 1, i: c.icon, thumb: c.thumbnail_url }, 'rounded')}</div><div class="flex-1">${lbl('Upload image (JPG/PNG/WebP, max 2 MB, 16:9 like 750×422)', `<input type="file" accept="image/jpeg,image/png,image/webp" onchange="adminUpload(this)" class="block mt-1 text-sm font-normal">`)}<div id="upmsg" class="text-xs mt-1"></div></div></div>
   ${lbl('…or paste an image link', inp('thumbnail_url', c.thumbnail_url, 'type="url" placeholder="https://..."'))}</div>
  <div class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold text-lg">Content (this is what Google reads)</h2>
   ${lbl('About this course (2–4 sentences)', area('long_description', c.long_description, 5), 'Unique text for every course ranks better. Blank = auto-written from the short description.')}
   ${lbl('What students will learn', area('learn', (c.learn || []).join('\n'), 5), 'One point per line (at least 3)')}
   ${lbl('Questions & answers', area('faq', (c.faq || []).map(q => q.join(' | ')).join('\n'), 4), 'One per line:  Question | Answer')}
   ${lbl('Instructor name', inp('instructor', c.instructor))}</div>
  <details class="card p-5"><summary class="font-extrabold text-lg">Advanced (optional)</summary><div class="flex flex-col gap-4 mt-4">
   ${lbl('Page link name (slug)', inp('slug', c.slug, 'pattern="[a-z0-9\\-]+" placeholder="auto from title"'), 'Lower-case letters, numbers and dashes. Do not change it after the course is live.')}
   ${lbl('Google title (max ~60 characters)', inp('seo_title', c.seo_title, 'maxlength="70"'))}${lbl('Google description (max ~155 characters)', area('seo_desc', c.seo_desc, 2, 'maxlength="180"'))}
   <div class="grid sm:grid-cols-3 gap-4">${lbl('Badge text', inp('tag', c.tag, 'placeholder="Bestseller"'))}${lbl('Icon name', inp('icon', c.icon), 'fonts.google.com/icons')}${lbl('Order on site', inp('sort_order', c.sort_order, 'type="number"'), 'Smaller = earlier')}</div>
   <div class="grid sm:grid-cols-3 gap-4">${lbl('Rating (0–5)', inp('rating', c.rating, 'type="number" step="0.1" min="0" max="5"'), 'Keep 0 until you have genuine reviews')}${lbl('Number of ratings', inp('rating_count', c.rating_count, 'type="number" min="0"'))}
   <label class="flex items-center gap-2 text-sm font-semibold mt-6"><input type="checkbox" name="real_rating" class="accent-black w-4 h-4" ${c.real_rating ? 'checked' : ''}> Ratings are genuine (show in Google)</label></div></div></details>
  <label class="flex items-center gap-2 font-semibold"><input type="checkbox" name="published" class="accent-black w-5 h-5" ${c.published ? 'checked' : ''}> Published (visible on the website)</label>
  <div id="msg" role="alert" aria-live="polite" hidden></div>
  <p id="draftStatus" class="text-xs text-gray-500"></p>
  <div class="flex gap-3"><button type="submit" class="btn bp py-3 px-8">Save course</button><a href="/admin/courses" class="btn bs py-3">Cancel</a></div></form></section>`;
}
//Auto Save In Draft When You Add a New Course , so you can browse another tab , still your new course title jo bhi aap phle input krnge wo baqi rhega 


/* GCI India - Course Draft Auto Save */

function adminCourseDraftKey(form) {
  const path = location.pathname.replace(/\/+$/, "");
  return "gci_course_draft:" + path;
}

function adminDraftSave(form) {
  if (!form || form.id !== "courseForm") return;

  const data = {};

  form.querySelectorAll("input, textarea, select").forEach(field => {
    if (!field.name) return;
    if (field.type === "file" || field.type === "password") return;

    if (field.type === "checkbox") {
      data[field.name] = field.checked;
    } else if (field.type === "radio") {
      if (field.checked) data[field.name] = field.value;
    } else {
      data[field.name] = field.value;
    }
  });

  try {
    localStorage.setItem(
      adminCourseDraftKey(form),
      JSON.stringify(data)
    );

    const msg = form.querySelector("#draftStatus");
    if (msg) msg.textContent = "Draft saved automatically";
  } catch (error) {
    console.warn("[GCI Draft] Could not save draft", error);
  }
}

function adminDraftRestore(form) {
  if (!form || form.id !== "courseForm") return;
  if (form.dataset.draftRestored === "true") return;

  form.dataset.draftRestored = "true";

  try {
    const saved = localStorage.getItem(adminCourseDraftKey(form));
    if (!saved) return;

    const data = JSON.parse(saved);

    Object.entries(data).forEach(([name, value]) => {
      const fields = form.querySelectorAll(
        `[name="${CSS.escape(name)}"]`
      );

      fields.forEach(field => {
        if (field.type === "file") return;

        if (field.type === "checkbox") {
          field.checked = Boolean(value);
        } else if (field.type === "radio") {
          field.checked = field.value === value;
        } else {
          field.value = value ?? "";
        }
      });
    });

    console.log("[GCI Draft] Draft restored");
  } catch (error) {
    console.warn("[GCI Draft] Could not restore draft", error);
  }
}

function adminDraftClear(form) {
  if (!form || form.id !== "courseForm") return;

  try {
    localStorage.removeItem(adminCourseDraftKey(form));
  } catch (error) {
    console.warn("[GCI Draft] Could not clear draft", error);
  }
}

/* Save draft when user types or changes a field */
document.addEventListener("input", event => {
  const form = event.target.closest("#courseForm");
  if (!form) return;

  clearTimeout(window.gciDraftTimer);

  window.gciDraftTimer = setTimeout(() => {
    adminDraftSave(form);
  }, 400);
});

document.addEventListener("change", event => {
  const form = event.target.closest("#courseForm");
  if (!form) return;

  adminDraftSave(form);
});

/* Restore draft when the dynamic admin form appears */
const gciDraftObserver = new MutationObserver(() => {
  const form = document.querySelector("#courseForm");
  if (form) adminDraftRestore(form);
});

gciDraftObserver.observe(document.documentElement, {
  childList: true,
  subtree: true
});


async function adminUpload(input) {
  const f = input.files[0], msg = $('#upmsg'); if (!f) return;
  if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { msg.textContent = 'Please choose a JPG, PNG or WebP image.'; msg.className = 'text-xs mt-1 text-red-700'; return; }
  if (f.size > 2 * 1024 * 1024) { msg.textContent = 'Image is larger than 2 MB. Please compress it.'; msg.className = 'text-xs mt-1 text-red-700'; return; }
  msg.textContent = 'Uploading…'; msg.className = 'text-xs mt-1 text-ov';
  const path = Date.now() + '-' + f.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-');
  const { error } = await sb.storage.from('thumbnails').upload(path, f, { contentType: f.type, cacheControl: '31536000' });
  if (error) { msg.textContent = 'Upload failed: ' + error.message; msg.className = 'text-xs mt-1 text-red-700'; return; }
  const url = sb.storage.from('thumbnails').getPublicUrl(path).data.publicUrl;
  document.querySelector('input[name=thumbnail_url]').value = url;
  adminDraftSave(input.form);
  $('#thumbprev').innerHTML = `<img src="${esc(url)}" alt="" class="w-full aspect-video object-cover rounded">`;
  msg.textContent = 'Uploaded ✔ (click Save to keep it)'; msg.className = 'text-xs mt-1 text-t font-bold';
}


async function adminSave(ev, id) {
  ev.preventDefault(); const f = ev.target, e = f.elements, b = f.querySelector('[type=submit]');
  const title = e.title.value.trim(), price = parseInt(e.price.value || '0', 10), mrp = parseInt(e.mrp.value || '0', 10), center_fee = Math.max(0, parseInt(e.center_fee ? e.center_fee.value : '0', 10) || 0);
  const learn = e.learn.value.split('\n').map(s => s.trim()).filter(Boolean);
  const faq = e.faq.value.split('\n').map(s => s.split('|').map(x => x.trim())).filter(p => p[0] && p[1]).map(p => [p[0], p.slice(1).join(' | ')]);
  const slug = (e.slug.value.trim() || slugify(title));
  if (title.length < 3) return say('#msg', 'Please enter the course title.');
  if (!(price >= 0)) return say('#msg', 'Price must be 0 or more.');
  if (price && mrp && mrp < price) return say('#msg', 'Original price cannot be lower than the price.');
  if (e.learn.value.trim() && learn.length < 3) return say('#msg', 'Please give at least 3 "what you will learn" points (one per line).');
  if (!/^[a-z0-9-]+$/.test(slug)) return say('#msg', 'Link name can only have lower-case letters, numbers and dashes.');
  const row = { title, slug, category: e.category.value, price, mrp: price ? (mrp || price * 2) : 0, center_fee, duration: e.duration.value.trim(), description: e.description.value.trim(), long_description: e.long_description.value.trim(), instructor: e.instructor.value.trim() || 'GCI India Faculty',
    tag: e.tag.value.trim(), icon: e.icon.value.trim() || 'school', thumbnail_url: e.thumbnail_url.value.trim() || null, seo_title: e.seo_title.value.trim(), seo_desc: e.seo_desc.value.trim(), learn, faq,
    rating: parseFloat(e.rating.value || '0') || 0, rating_count: parseInt(e.rating_count.value || '0', 10) || 0, real_rating: e.real_rating.checked, published: e.published.checked, sort_order: parseInt(e.sort_order.value || '100', 10) || 100 };
  busy(b, true);
  const { data, error } = id ? await sb.from('courses').update(row).eq('id', id).select().single() : await sb.from('courses').insert(row).select().single();
  busy(b, false);
  if (error) return say('#msg', error.code === '23505' ? 'This link name (slug) is already used by another course.' : friendly(error));
  adminDraftClear(f); A.courses = null; toast('Saved ✔ Visible on the public website within a few seconds.');
  if (!id && data) go('/admin/lessons/' + data.id); else go('/admin/courses');
}

/* ---- lessons: one line per lesson  "Title | video link | duration" ---- */
function lessonsV(cid) {
  const c = A.courses.find(r => r.id === cid); if (!c) return msgV('Course not found', '', '/admin/courses', 'Back');
  if (!A.lessons[cid]) { sb.from('lessons').select('*').eq('course_id', cid).order('lesson_no').order('id').then(({ data, error }) => { if (error) toast(friendly(error), 'err'); A.lessons[cid] = data || []; route(1); }); return spinner(); }
  const text = A.lessons[cid].map(l => [l.title, l.video_url || '', l.duration || ''].join(' | ')).join('\n');
  return bar('Lessons', `<a href="/admin/course/${cid}" class="btn bg-white text-black">Edit course</a>`) + `<section class="max-w-3xl mx-auto px-4 py-8"><h2 class="font-bold text-lg">${esc(c.title)}</h2>
  <p class="text-sm text-ov mt-1 mb-4">Write <b>one lesson per line</b> in this format: <code class="bg-cl px-1">Lesson title | video link | duration</code>. The video link can be YouTube (unlisted) or Vimeo; leave it empty if the video is not ready. The first line is lesson 1, the second is lesson 2, and so on.</p>
  <form onsubmit="adminSaveLessons(event,${cid})" class="flex flex-col gap-4"><textarea name="lines" rows="14" spellcheck="false" placeholder="Introduction | https://youtu.be/xxxxxxxxxxx | 12:30&#10;Installing the tools | https://youtu.be/yyyyyyyyyyy | 18:05" class="${IN} font-mono text-xs">${esc(text)}</textarea>
  <div id="msg" role="alert" aria-live="polite" hidden></div><div class="flex gap-3 items-center"><button type="submit" class="btn bp py-3 px-8">Save lessons</button><span class="text-sm text-ov">${A.lessons[cid].length} lessons now</span></div></form>
  <p class="text-xs text-ov mt-4">Tip: to add more lessons, add new lines at the bottom. Reordering or removing lines changes which lesson each student's progress belongs to, so avoid removing lessons after students have started.</p></section>`;
}
async function adminSaveLessons(ev, cid) {
  ev.preventDefault(); const b = ev.target.querySelector('[type=submit]'), ex = A.lessons[cid] || [];
  const lines = ev.target.elements.lines.value.split('\n').map(s => s.trim()).filter(Boolean).map(s => { const p = s.split('|').map(x => x.trim()); return { title: p[0], video_url: p[1] || null, duration: p[2] || null }; });
  if (lines.some(l => !l.title)) return say('#msg', 'Every line needs a lesson title before the first |');
  if (lines.some(l => l.title.length > 200)) return say('#msg', 'A lesson title is too long (max 200 characters).');
  const del = ex.slice(lines.length);
  if (del.length && !confirm(`${del.length} lesson(s) will be deleted, and students' progress on them will be lost. Continue?`)) return;
  busy(b, true); let err = null;
  for (let i = 0; i < Math.min(lines.length, ex.length) && !err; i++) {
    const o = ex[i], n = lines[i];
    if (o.title !== n.title || (o.video_url || null) !== n.video_url || (o.duration || null) !== n.duration || o.lesson_no !== i + 1) err = (await sb.from('lessons').update({ ...n, lesson_no: i + 1 }).eq('id', o.id)).error;
  }
  if (!err && lines.length > ex.length) err = (await sb.from('lessons').insert(lines.slice(ex.length).map((n, k) => ({ ...n, course_id: cid, lesson_no: ex.length + k + 1 })))).error;
  if (!err && del.length) err = (await sb.from('lessons').delete().in('id', del.map(d => d.id))).error;
  busy(b, false);
  if (err) return say('#msg', /permission|row-level security|not allowed/i.test(err.message || '') ? 'Lesson changes were blocked by Supabase permissions. Run supabase/012_admin_lesson_and_certificate_fix.sql in Supabase SQL Editor, then sign in again.' : friendly(err));
  delete A.lessons[cid]; A.courses = null; toast('Lessons saved ✔ (live immediately)'); go('/admin/courses');
}

/* ================= LIVE CLASSES (admin) ================= */
const ADM_PLAT = ['Google Meet', 'Zoom', 'YouTube Live', 'Other'];
const toIst = iso => new Date(iso).toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }).replace(' ', 'T').slice(0, 16);
async function liveAdminLoad() {
  A.liveBusy = true;
  const [c, r] = await Promise.all([sb.from('live_classes').select('*').order('starts_at'), sb.from('live_registrations').select('class_id')]);
  if (c.error) toast(friendly(c.error), 'err');
  A.live = (c.data || []).slice().sort((x, y) => new Date(y.starts_at) - new Date(x.starts_at)); A.regCount = {}; (r.data || []).forEach(x => A.regCount[x.class_id] = (A.regCount[x.class_id] || 0) + 1);
  A.liveBusy = false; route(1);
}
function liveAdminList() {
  if (!A.live) { if (!A.liveBusy) liveAdminLoad(); return bar('Live classes') + spinner(); }
  const rows = A.live.map(c => `<tr class="border-b border-slate-200 ${c.published ? '' : 'opacity-60'}"><td class="p-3 whitespace-nowrap text-sm">${esc(istFmt(c.starts_at))}</td><td class="p-3"><b>${esc(c.title)}</b><div class="text-xs text-ov">${esc(c.platform)} · ${c.duration_min} min${c.host ? ' · ' + esc(c.host) : ''}</div></td>
   <td class="p-3 text-center"><a class="text-p font-bold underline" href="/admin/livestudents/${c.id}">${A.regCount[c.id] || 0}</a></td><td class="p-3 text-center"><input type="checkbox" class="accent-black w-4 h-4" ${c.published ? 'checked' : ''} onchange="liveToggle(${c.id},this.checked)" aria-label="Published"></td>
   <td class="p-3 text-right whitespace-nowrap"><a href="/admin/liveform/${c.id}" class="btn bs">Edit</a> <a href="/admin/livestudents/${c.id}" class="btn bs">Students</a> <button onclick="liveDelete(${c.id})" class="btn bs text-red-700">Delete</button></td></tr>`).join('');
  return bar('Live classes', '<a href="/admin/liveform/new" class="btn bg-white text-black">+ Schedule a class</a>') + `<section class="${sec} py-6"><div class="card p-4 text-sm bg-teal-50 mb-5">Students register on the <b>Live classes</b> page. The meeting link is shown to registered students only, from 15 minutes before the start time. Times are entered in IST.</div>
   <div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr class="text-left text-xs uppercase text-ov border-b border-slate-300"><th class="p-3">When (IST)</th><th class="p-3">Class</th><th class="p-3 text-center">Registered</th><th class="p-3 text-center">Published</th><th class="p-3"></th></tr></thead><tbody>${rows || '<tr><td class="p-6 text-ov" colspan="5">No classes yet. Click “Schedule a class”.</td></tr>'}</tbody></table></div></section>`;
}
async function liveToggle(id, v) { const { error } = await sb.from('live_classes').update({ published: v }).eq('id', id); if (error) toast(friendly(error), 'err'); A.live = null; route(1); }
async function liveDelete(id) {
  if (!confirm('Delete this class and all its registrations?')) return;
  const { error } = await sb.from('live_classes').delete().eq('id', id); if (error) return toast(friendly(error), 'err');
  A.live = null; toast('Class deleted.'); route(1);
}
function liveForm(x) {
  const isNew = x === 'new';
  if (!isNew && !A.live) { if (!A.liveBusy) liveAdminLoad(); return bar('Live class') + spinner(); }
  const c = isNew ? { title: '', description: '', host: '', platform: 'Google Meet', duration_min: 60, published: true, course_id: null } : A.live.find(r => r.id == x);
  if (!c) return msgV('Class not found', '', '/admin/live', 'Back');
  if (!isNew && !A.links[c.id]) { sb.from('live_links').select('*').eq('class_id', c.id).maybeSingle().then(({ data }) => { A.links[c.id] = data || { join_url: '', recording_url: '' }; route(1); }); return bar('Live class') + spinner(); }
  const l = isNew ? { join_url: '', recording_url: '' } : A.links[c.id];
  return bar(isNew ? 'Schedule a live class' : 'Edit live class') + `<section class="max-w-3xl mx-auto px-4 py-8"><form onsubmit="liveSave(event,${isNew ? 'null' : c.id})" class="flex flex-col gap-5">
  <div class="card p-5 flex flex-col gap-4">${lbl('Class title *', inp('title', c.title, 'required maxlength="200"'))}${lbl('What will be covered', area('description', c.description, 3, 'maxlength="500"'))}
   <div class="grid sm:grid-cols-2 gap-4">${lbl('Date & time (IST) *', inp('starts_at', c.starts_at ? toIst(c.starts_at) : '', 'type="datetime-local" required'), 'Indian time')}${lbl('Duration (minutes) *', inp('duration_min', c.duration_min, 'type="number" min="5" max="600" required'))}</div>
   <div class="grid sm:grid-cols-2 gap-4">${lbl('Platform', `<select name="platform" class="${IN} mt-1 font-normal">${ADM_PLAT.map(p => `<option ${c.platform === p ? 'selected' : ''}>${p}</option>`).join('')}</select>`)}${lbl('Mentor name', inp('host', c.host))}</div>
   ${lbl('Related course (optional)', `<select name="course_id" class="${IN} mt-1 font-normal"><option value="">— none —</option>${A.courses.map(k => `<option value="${k.id}" ${c.course_id == k.id ? 'selected' : ''}>${esc(k.title)}</option>`).join('')}</select>`)}</div>
  <div class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold">Links (shown only to registered students)</h2>
   ${lbl('Meeting / live link', inp('join_url', l.join_url, 'type="url" placeholder="https://meet.google.com/..."'), 'Google Meet, Zoom or YouTube Live link. It opens 15 minutes before the start.')}
   ${lbl('Recording link (add after the class)', inp('recording_url', l.recording_url, 'type="url" placeholder="https://youtu.be/..."'), 'Registered students see “Watch recording” once the class is over.')}</div>
  <label class="flex items-center gap-2 font-semibold"><input type="checkbox" name="published" class="accent-black w-5 h-5" ${c.published ? 'checked' : ''}> Published (visible on the website)</label>
  <div id="msg" role="alert" aria-live="polite" hidden></div><div class="flex gap-3"><button type="submit" class="btn bp py-3 px-8">Save class</button><a href="/admin/live" class="btn bs py-3">Cancel</a></div></form></section>`;
}
async function liveSave(ev, id) {
  ev.preventDefault(); const f = ev.target, e = f.elements, b = f.querySelector('[type=submit]');
  const start = new Date(e.starts_at.value + ':00+05:30'), join = e.join_url.value.trim(), rec = e.recording_url.value.trim();
  if (e.title.value.trim().length < 3) return say('#msg', 'Please enter the class title.');
  if (isNaN(start)) return say('#msg', 'Please choose the date and time.');
  if ((join && !/^https:\/\//i.test(join)) || (rec && !/^https:\/\//i.test(rec))) return say('#msg', 'Links must start with https://');
  const row = { title: e.title.value.trim(), description: e.description.value.trim(), course_id: e.course_id.value ? +e.course_id.value : null, starts_at: start.toISOString(), duration_min: parseInt(e.duration_min.value, 10) || 60, platform: e.platform.value, host: e.host.value.trim(), published: e.published.checked };
  busy(b, true);
  const { data, error } = id ? await sb.from('live_classes').update(row).eq('id', id).select().single() : await sb.from('live_classes').insert(row).select().single();
  if (error) { busy(b, false); return say('#msg', friendly(error)); }
  const r2 = await sb.from('live_links').upsert({ class_id: data.id, join_url: join, recording_url: rec }, { onConflict: 'class_id' });
  busy(b, false); if (r2.error) return say('#msg', friendly(r2.error));
  A.live = null; delete A.links[data.id]; toast('Class saved ✔'); go('/admin/live');
}
async function loadRegs(id) {
  const r = await sb.from('live_registrations').select('*').eq('class_id', id), ids = (r.data || []).map(x => x.user_id);
  const p = ids.length ? await sb.from('profiles').select('id,full_name,mobile').in('id', ids) : { data: [] };
  A.regs[id] = (r.data || []).map(x => ({ ...x, ...((p.data || []).find(q => q.id === x.user_id) || {}) })); route(1);
}
function liveStudents(id) {
  if (!A.live) { if (!A.liveBusy) liveAdminLoad(); return bar('Registered students') + spinner(); }
  const c = A.live.find(r => r.id === id); if (!c) return msgV('Class not found', '', '/admin/live', 'Back');
  if (!A.regs[id]) { loadRegs(id); return bar('Registered students') + spinner(); }
  const L = A.regs[id], nums = L.map(s => s.mobile).filter(Boolean);
  return bar('Registered students', `<button onclick="navigator.clipboard.writeText(${esc(JSON.stringify(nums.join(', ')))}).then(()=>toast('Mobile numbers copied'))" class="btn bg-white text-black">Copy all mobile numbers</button>`) + `<section class="${sec} py-6"><h2 class="font-bold text-lg">${esc(c.title)}</h2><p class="text-sm text-ov mb-4">${esc(istFmt(c.starts_at))} · ${L.length} registered</p>
   <div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr class="text-left text-xs uppercase text-ov border-b border-slate-300"><th class="p-3">Name</th><th class="p-3">Mobile</th><th class="p-3">Registered</th></tr></thead><tbody>${L.map(s => `<tr class="border-b border-slate-200"><td class="p-3">${esc(s.full_name || '—')}</td><td class="p-3">${s.mobile ? `<a class="text-p underline" target="_blank" rel="noopener" href="https://wa.me/91${esc(s.mobile.slice(-10))}">${esc(s.mobile)}</a>` : '—'}</td><td class="p-3 text-ov">${esc(istFmt(s.created_at))}</td></tr>`).join('') || '<tr><td class="p-6 text-ov" colspan="3">Nobody has registered yet.</td></tr>'}</tbody></table></div></section>`;
}

/* ================= NOTES & PDFs (admin) ================= */
async function notesAdminLoad() { A.notesBusy = true; const r = await sb.from('notes').select('*').order('id'); if (r.error) toast(friendly(r.error), 'err'); A.notes = (r.data || []).slice().reverse(); A.notesBusy = false; route(1); }
function notesAdmin() {
  if (!A.notes) { if (!A.notesBusy) notesAdminLoad(); return bar('Notes & PDFs') + spinner(); }
  const rows = A.notes.map(n => { const c = A.courses.find(k => k.id === n.course_id); return `<tr class="border-b border-slate-200"><td class="p-3"><b>${esc(n.title)}</b><div class="text-xs text-ov">${esc(n.file_name)} · ${fmtSize(n.file_size)}</div></td><td class="p-3 text-sm">${n.is_free ? '<b class="text-t">Free for everyone</b>' : esc(c ? c.title : 'Course')}</td><td class="p-3 text-right whitespace-nowrap"><button onclick="adminOpenNote(${n.id})" class="btn bs">Open</button> <button onclick="adminDeleteNote(${n.id})" class="btn bs text-red-700">Delete</button></td></tr>`; }).join('');
  return bar('Notes & PDFs') + `<section class="max-w-4xl mx-auto px-4 py-6"><form onsubmit="adminAddNote(event)" class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold text-lg">Upload a new PDF</h2>
   ${lbl('Title *', inp('title', '', 'required maxlength="200" placeholder="e.g. CCC Chapter 1 – Computer Basics"'))}${lbl('Short description', area('description', '', 2, 'maxlength="300"'))}
   ${lbl('Who can read it? *', `<select name="audience" class="${IN} mt-1 font-normal"><option value="free">Free for everyone (public, also helps Google)</option>${A.courses.map(k => `<option value="${k.id}">Only students enrolled in: ${esc(k.title)}</option>`).join('')}</select>`)}
   ${lbl('PDF file * (max 20 MB)', '<input name="file" type="file" accept="application/pdf" required class="block mt-1 text-sm font-normal">')}
   <div id="msg" role="alert" aria-live="polite" hidden></div><div><button type="submit" class="btn bp py-3 px-8">Upload PDF</button></div></form>
   <h2 class="font-extrabold text-lg mt-8 mb-2">All notes (${A.notes.length})</h2><div class="overflow-x-auto"><table class="w-full text-sm"><tbody>${rows || '<tr><td class="p-6 text-ov">No notes uploaded yet.</td></tr>'}</tbody></table></div>
   <p class="text-xs text-ov mt-3">To replace a file, delete it and upload the new one.</p></section>`;
}
async function adminAddNote(ev) {
  ev.preventDefault(); const f = ev.target, e = f.elements, b = f.querySelector('[type=submit]'), file = e.file.files[0];
  if (!file) return say('#msg', 'Please choose a PDF file.');
  if (file.type !== 'application/pdf') return say('#msg', 'Only PDF files are allowed.');
  if (file.size > 20 * 1024 * 1024) return say('#msg', 'File is larger than 20 MB. Please compress it.');
  const free = e.audience.value === 'free', cid = free ? null : +e.audience.value, bucket = free ? 'free-notes' : 'course-notes';
  const path = (free ? '' : 'c' + cid + '/') + Date.now() + '-' + file.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-');
  busy(b, true);
  const up = await sb.storage.from(bucket).upload(path, file, { contentType: 'application/pdf', cacheControl: '3600' });
  if (up.error) { busy(b, false); return say('#msg', 'Upload failed: ' + up.error.message); }
  const { error } = await sb.from('notes').insert({ course_id: cid, title: e.title.value.trim(), description: e.description.value.trim(), file_path: path, file_name: file.name, file_size: file.size, is_free: free });
  busy(b, false);
  if (error) { await sb.storage.from(bucket).remove([path]); return say('#msg', friendly(error)); }
  A.notes = null; NT.free = null; NT.mine = null; toast('PDF uploaded ✔'); route(1);
}
async function adminDeleteNote(id) {
  const n = A.notes.find(x => x.id === id); if (!n || !confirm('Delete "' + n.title + '"? Students will no longer be able to open it.')) return;
  await sb.storage.from(n.is_free ? 'free-notes' : 'course-notes').remove([n.file_path]);
  const { error } = await sb.from('notes').delete().eq('id', id); if (error) return toast(friendly(error), 'err');
  A.notes = null; NT.free = null; NT.mine = null; toast('Deleted.'); route(1);
}
async function adminOpenNote(id) {
  const n = A.notes.find(x => x.id === id), w = window.open('', '_blank');
  const url = n.is_free ? sb.storage.from('free-notes').getPublicUrl(n.file_path).data.publicUrl : (await sb.storage.from('course-notes').createSignedUrl(n.file_path, 300)).data?.signedUrl;
  if (url && w) { w.opener = null; w.location.href = url; } else if (w) w.close();
}

/* ================= SERVICES (admin) ================= */
const ADM_SVC_CATS = [['account-setup', 'Account Setup'], ['listing', 'Product Listing'], ['images', 'Image & Design'], ['gst', 'GST & Registration'], ['other', 'Other Services']];
const ADM_SVC_PLATS = ['Flipkart', 'Amazon', 'Meesho', 'GST & Registration', 'All marketplaces'];
const REQ_ST = [['new', 'New'], ['contacted', 'Contacted'], ['in_progress', 'In progress'], ['done', 'Done'], ['cancelled', 'Cancelled']];
const svcPrice = c => c.price ? (c.price_note ? esc(c.price_note) + ' ' : '') + m(c.price) : '<span class="text-ov">Get a quote</span>';
async function svcAdminLoad() {
  A.svcBusy = true;
  const r = await sb.from('gci_services').select('*').order('sort_order').order('id');
  if (r.error) toast(/relation|does not exist|schema cache/i.test(r.error.message || '') ? 'Services table is missing. Run supabase/007_services.sql in Supabase → SQL Editor.' : friendly(r.error), 'err');
  A.svc = r.data || []; A.svcBusy = false; route(1);
}
function svcAdminList() {
  if (!A.svc) { if (!A.svcBusy) svcAdminLoad(); return bar('Services') + spinner(); }
  const rows = A.svc.map(c => `<tr class="border-b border-slate-200 ${c.published ? '' : 'opacity-60'}"><td class="p-3 w-24"><div class="w-20">${svThumb(svFromRow(c))}</div></td>
   <td class="p-3"><b>${esc(c.title)}</b><div class="text-xs text-ov">id ${c.id} · ${esc(c.platform || '—')} · ${esc((ADM_SVC_CATS.find(k => k[0] === c.category) || [])[1] || c.category)}${c.delivery ? ' · ' + esc(c.delivery) : ''}</div></td>
   <td class="p-3 whitespace-nowrap">${svcPrice(c)}</td>
   <td class="p-3 text-center"><input type="checkbox" class="accent-black w-4 h-4" ${c.featured ? 'checked' : ''} onchange="svcToggle(${c.id},'featured',this.checked)" aria-label="Show on home page"></td>
   <td class="p-3 text-center"><input type="checkbox" class="accent-black w-4 h-4" ${c.published ? 'checked' : ''} onchange="svcToggle(${c.id},'published',this.checked)" aria-label="Published"></td>
   <td class="p-3 whitespace-nowrap text-right"><a href="/admin/service/${c.id}" class="btn bs">Edit</a>${c.slug && c.published ? ` <a href="/service/${esc(c.slug)}/" class="btn bs" target="_blank">View</a>` : ''} <button onclick="svcDelete(${c.id})" class="btn bs text-red-700">Delete</button></td></tr>`).join('');
  return bar('Services', '<a href="/admin/service/new" class="btn bg-white text-black">+ Add new service</a>') +
   `<section class="${sec} py-6"><div class="card p-4 text-sm bg-teal-50 mb-5">Changes show on the public <b>Services</b> page within a few seconds. Tick <b>Home</b> to show a service on the home page. Prices left at 0 show “Get a quote”. Customer requests arrive in the <b>Requests</b> tab.</div>
   <div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr class="text-left text-xs uppercase text-ov border-b border-slate-300"><th class="p-3"></th><th class="p-3">Service</th><th class="p-3">Price</th><th class="p-3 text-center">Home</th><th class="p-3 text-center">Published</th><th class="p-3"></th></tr></thead><tbody>${rows || '<tr><td class="p-6 text-ov" colspan="6">No services yet. Click “Add new service”.</td></tr>'}</tbody></table></div></section>`;
}
async function svcToggle(id, field, v) {
  const { error } = await sb.from('gci_services').update({ [field]: v }).eq('id', id);
  if (error) { toast(friendly(error), 'err'); A.svc = null; return route(1); }
  const c = A.svc.find(r => r.id === id); if (c) c[field] = v; SV.loaded = false;
  toast(field === 'published' ? (v ? 'Published. Visible on the website within a few seconds.' : 'Hidden from the website (draft).') : (v ? 'Will show on the home page.' : 'Removed from the home page.')); route(1);
}
async function svcDelete(id) {
  const c = A.svc.find(r => r.id === id); if (!c || !confirm('Delete "' + c.title + '"? It will disappear from the website. Requests already received for it are kept.')) return;
  const { error } = await sb.from('gci_services').delete().eq('id', id); if (error) return toast(friendly(error), 'err');
  A.svc = null; A.reqs = null; SV.loaded = false; toast('Service deleted.'); route(1);
}
function svcForm(x) {
  if (!A.svc) { if (!A.svcBusy) svcAdminLoad(); return bar('Service') + spinner(); }
  const isNew = x === 'new', c = isNew ? { published: true, featured: false, category: 'account-setup', platform: '', price: 0, price_note: '', icon: 'handyman', includes: [], needs: [], faq: [], sort_order: 100 } : A.svc.find(r => r.id == x);
  if (!c) return msgV('Service not found', 'This service does not exist.', '/admin/services', 'Back to services');
  return bar(isNew ? 'Add a new service' : 'Edit service') + `<section class="max-w-3xl mx-auto px-4 py-8"><form id="courseForm" onsubmit="svcSave(event,${isNew ? 'null' : c.id})" class="flex flex-col gap-5">
  <div class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold text-lg">Basic details</h2>
   ${lbl('Service title *', inp('title', c.title, 'required maxlength="160" placeholder="e.g. Flipkart Seller Account Setup"'))}
   <div class="grid sm:grid-cols-2 gap-4">${lbl('Type of service *', `<select name="category" class="${IN} mt-1 font-normal">${ADM_SVC_CATS.map(k => `<option value="${k[0]}" ${c.category === k[0] ? 'selected' : ''}>${k[1]}</option>`).join('')}</select>`)}
   ${lbl('Platform', inp('platform', c.platform, 'list="svplats" maxlength="60" placeholder="Flipkart, Amazon, Meesho…"') + `<datalist id="svplats">${ADM_SVC_PLATS.map(p => `<option value="${esc(p)}">`).join('')}</datalist>`, 'Used for the filter and the colour of the card. You can type a new one.')}</div>
   <div class="grid sm:grid-cols-3 gap-4">${lbl('Price in ₹', inp('price', c.price, 'type="number" min="0"'), '0 = “Get a quote”')}${lbl('Price label', inp('price_note', c.price_note, 'list="svnotes" maxlength="40" placeholder="Starting from"') + '<datalist id="svnotes"><option value="Starting from"><option value="per product"><option value="per account"></datalist>', 'Shown before the price')}${lbl('Delivery time', inp('delivery', c.delivery, 'maxlength="60" placeholder="2-3 working days"'))}</div>
   ${lbl('Short description *', area('description', c.description, 2, 'required maxlength="300"'), 'One or two lines, shown on the cards')}</div>
  <div class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold text-lg">Thumbnail</h2>
   <div class="flex gap-4 items-center"><div class="w-40 shrink-0" id="thumbprev">${svThumb(svFromRow({ ...c, title: c.title || 'Service' }))}</div><div class="flex-1">${lbl('Upload image (JPG/PNG/WebP, max 2 MB, 16:9)', `<input type="file" accept="image/jpeg,image/png,image/webp" onchange="adminUpload(this)" class="block mt-1 text-sm font-normal">`, 'Optional. Without an image the card shows the icon and platform colour.')}<div id="upmsg" class="text-xs mt-1"></div></div></div>
   ${lbl('…or paste an image link', inp('thumbnail_url', c.thumbnail_url, 'type="url" placeholder="https://..."'))}</div>
  <div class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold text-lg">Details (this is what customers and Google read)</h2>
   ${lbl('About this service', area('long_description', c.long_description, 5), 'A few sentences. Leave an empty line between paragraphs.')}
   ${lbl('What is included', area('includes', (c.includes || []).join('\n'), 5), 'One point per line')}
   ${lbl('What we need from the customer', area('needs', (c.needs || []).join('\n'), 4), 'One per line, e.g. PAN card, GST number, bank details')}
   ${lbl('Questions & answers', area('faq', (c.faq || []).map(q => q.join(' | ')).join('\n'), 4), 'One per line:  Question | Answer')}</div>
  <details class="card p-5"><summary class="font-extrabold text-lg">Advanced (optional)</summary><div class="flex flex-col gap-4 mt-4">
   ${lbl('Page link name (slug)', inp('slug', c.slug, 'pattern="[a-z0-9\\-]+" placeholder="auto from title"'), 'Lower-case letters, numbers and dashes. Do not change it after the service is live.')}
   ${lbl('Google title (max ~60 characters)', inp('seo_title', c.seo_title, 'maxlength="70"'))}${lbl('Google description (max ~155 characters)', area('seo_desc', c.seo_desc, 2, 'maxlength="180"'))}
   <div class="grid sm:grid-cols-3 gap-4">${lbl('Badge text', inp('tag', c.tag, 'placeholder="Popular"'))}${lbl('Icon name', inp('icon', c.icon), 'fonts.google.com/icons')}${lbl('Order on site', inp('sort_order', c.sort_order, 'type="number"'), 'Smaller = earlier')}</div></div></details>
  <label class="flex items-center gap-2 font-semibold"><input type="checkbox" name="featured" class="accent-black w-5 h-5" ${c.featured ? 'checked' : ''}> Show on the home page</label>
  <label class="flex items-center gap-2 font-semibold"><input type="checkbox" name="published" class="accent-black w-5 h-5" ${c.published ? 'checked' : ''}> Published (visible on the website)</label>
  <div id="msg" role="alert" aria-live="polite" hidden></div>
  <p id="draftStatus" class="text-xs text-gray-500"></p>
  <div class="flex gap-3"><button type="submit" class="btn bp py-3 px-8">Save service</button><a href="/admin/services" class="btn bs py-3">Cancel</a></div></form></section>`;
}
async function svcSave(ev, id) {
  ev.preventDefault(); const f = ev.target, e = f.elements, b = f.querySelector('[type=submit]');
  const title = e.title.value.trim(), price = parseInt(e.price.value || '0', 10), slug = e.slug.value.trim() || slugify(title);
  const lines = t => t.split('\n').map(x => x.trim()).filter(Boolean);
  const faq = lines(e.faq.value).map(x => x.split('|').map(y => y.trim())).filter(q => q[0] && q[1]).map(q => [q[0], q.slice(1).join(' | ')]);
  if (title.length < 3) return say('#msg', 'Please enter the service title.');
  if (e.description.value.trim().length < 5) return say('#msg', 'Please write a short description.');
  if (!(price >= 0)) return say('#msg', 'Price must be 0 or more.');
  if (!/^[a-z0-9-]+$/.test(slug)) return say('#msg', 'Link name can only have lower-case letters, numbers and dashes.');
  if (e.thumbnail_url.value.trim() && !/^https:\/\//i.test(e.thumbnail_url.value.trim())) return say('#msg', 'The image link must start with https://');
  const row = { title, slug, category: e.category.value, platform: e.platform.value.trim(), price, price_note: e.price_note.value.trim(), delivery: e.delivery.value.trim(), description: e.description.value.trim(), long_description: e.long_description.value.trim(),
    icon: e.icon.value.trim() || 'handyman', thumbnail_url: e.thumbnail_url.value.trim() || null, tag: e.tag.value.trim(), includes: lines(e.includes.value), needs: lines(e.needs.value), faq, seo_title: e.seo_title.value.trim(), seo_desc: e.seo_desc.value.trim(),
    featured: e.featured.checked, published: e.published.checked, sort_order: parseInt(e.sort_order.value || '100', 10) || 100 };
  busy(b, true);
  const { error } = id ? await sb.from('gci_services').update(row).eq('id', id) : await sb.from('gci_services').insert(row);
  busy(b, false);
  if (error) return say('#msg', error.code === '23505' ? 'This link name (slug) is already used by another service.' : friendly(error));
  adminDraftClear(f); A.svc = null; SV.loaded = false; toast('Saved ✔ Visible on the website within a few seconds.'); go('/admin/services');
}

/* ================= SERVICE REQUESTS (admin) ================= */
async function reqAdminLoad() {
  A.reqBusy = true;
  const r = await sb.from('gci_service_requests').select('*').order('created_at', { ascending: false }).limit(500);
  if (r.error) toast(/relation|does not exist|schema cache/i.test(r.error.message || '') ? 'Requests table is missing. Run supabase/007_services.sql in Supabase → SQL Editor.' : friendly(r.error), 'err');
  A.reqs = r.data || []; A.reqBusy = false; route(1);
}
function reqAdmin() {
  if (!A.reqs) { if (!A.reqBusy) reqAdminLoad(); return bar('Service requests') + spinner(); }
  const F = A.reqFilter, openSt = ['new', 'contacted', 'in_progress'], cnt = k => k === 'all' ? A.reqs.length : k === 'open' ? A.reqs.filter(r => openSt.includes(r.status)).length : A.reqs.filter(r => r.status === k).length;
  const list = A.reqs.filter(r => F === 'all' || (F === 'open' ? openSt.includes(r.status) : r.status === F));
  const tabs = [['open', 'Open'], ['new', 'New'], ['done', 'Done'], ['cancelled', 'Cancelled'], ['all', 'All']].map(t => `<button onclick="A.reqFilter='${t[0]}';route(1)" class="px-3 py-1.5 rounded-full text-sm font-semibold ${F === t[0] ? 'bg-[#1c1d1f] text-white' : 'bg-cl hover:bg-c'}">${t[1]} (${cnt(t[0])})</button>`).join('');
  const card = r => { const sv = A.svc && A.svc.find(x => x.id === r.service_id), wa = `https://wa.me/91${esc(r.mobile)}?text=${encodeURIComponent(`Hello ${r.name}, this is GCI India. You asked about: ${r.service_title || 'our services'}.`)}`;
    return `<div class="card p-4" ${r.status === 'new' ? 'style="border-left:4px solid #2457d6"' : ''}><div class="flex flex-wrap items-start justify-between gap-3"><div class="min-w-0"><b class="text-base">${esc(r.name)}</b> <span class="text-xs text-ov">· ${esc(istFmt(r.created_at))}</span>
     <div class="text-sm mt-1"><b>${esc(r.service_title || 'General enquiry')}</b>${sv && sv.slug ? ` · <a class="text-p underline" target="_blank" href="/service/${esc(sv.slug)}/">view</a>` : ''}</div></div>
     <label class="text-xs font-semibold">Status <select onchange="reqSet(${r.id},'status',this.value)" class="${IN} font-normal py-2 w-auto">${REQ_ST.map(k => `<option value="${k[0]}" ${r.status === k[0] ? 'selected' : ''}>${k[1]}</option>`).join('')}</select></label></div>
     <div class="flex flex-wrap gap-x-5 gap-y-1 text-sm mt-3"><a class="text-p underline" target="_blank" rel="noopener" href="${wa}">WhatsApp ${esc(r.mobile)}</a><a class="text-p underline" href="tel:+91${esc(r.mobile)}">Call</a>${r.email ? `<a class="text-p underline" href="mailto:${esc(r.email)}">${esc(r.email)}</a>` : ''}${r.city ? `<span class="text-ov">${esc(r.city)}</span>` : ''}</div>
     ${r.message ? `<p class="text-sm mt-3 p-3 bg-cl rounded-lg whitespace-pre-line">${esc(r.message)}</p>` : ''}
     <div class="flex flex-wrap gap-3 items-center mt-3"><input value="${esc(r.admin_note)}" maxlength="500" onchange="reqSet(${r.id},'admin_note',this.value.trim())" placeholder="Private note (price quoted, documents received…)" class="${IN} flex-1 min-w-[220px] font-normal py-2"><button onclick="reqDelete(${r.id})" class="btn bs text-red-700">Delete</button></div></div>`; };
  return bar('Service requests') + `<section class="max-w-4xl mx-auto px-4 py-6"><div class="flex flex-wrap gap-2 mb-5">${tabs}</div><div class="flex flex-col gap-3">${list.map(card).join('') || '<div class="card p-8 text-center text-ov">No requests here yet. When someone fills the form on a service page, it appears here.</div>'}</div>
   <p class="text-xs text-ov mt-4">Showing the latest 500 requests. Customers also message you directly on WhatsApp, which does not appear here.</p></section>`;
}
async function reqSet(id, field, v) {
  const { error } = await sb.from('gci_service_requests').update({ [field]: v }).eq('id', id);
  if (error) { toast(friendly(error), 'err'); A.reqs = null; return route(1); }
  const r = A.reqs.find(x => x.id === id); if (r) r[field] = v; toast('Saved ✔'); if (field === 'status') route(1);
}
async function reqDelete(id) {
  const r = A.reqs.find(x => x.id === id); if (!r || !confirm('Delete the request from ' + r.name + '? This cannot be undone.')) return;
  const { error } = await sb.from('gci_service_requests').delete().eq('id', id); if (error) return toast(friendly(error), 'err');
  A.reqs = A.reqs.filter(x => x.id !== id); toast('Request deleted.'); route(1);
}


/* ================= PDF STORE (admin) ================= */
async function pdfAdminLoad() {
  A.pdfBusy = true;
  const r = await sb.from('gci_pdfs').select('*').order('sort_order').order('id');
  if (r.error) toast(/relation|does not exist|schema cache/i.test(r.error.message || '') ? 'PDF tables are missing. Run supabase/008_pdf_store.sql in Supabase → SQL Editor.' : friendly(r.error), 'err');
  A.pdfs = r.data || []; A.pdfBusy = false; route(1);
}
const pdfPriceTxt = c => c.price ? m(c.price) + (c.mrp > c.price ? ' <s class="text-ov">' + m(c.mrp) + '</s>' : '') : '<b class="text-t">FREE</b>';
function pdfAdminList() {
  if (!A.pdfs) { if (!A.pdfBusy) pdfAdminLoad(); return bar('PDF & Files Store') + spinner(); }
  const rows = A.pdfs.map(c => {
    const fi = typeof pdFileInfo === 'function' ? pdFileInfo(c.file_name || c.file_path) : { badge: 'PDF', color: '#dc2626', bg: '#fef2f2' };
    const dlOn = !!c.allow_download;
    return `<tr class="border-b border-slate-200 ${c.published ? '' : 'opacity-60'}"><td class="p-3 w-24"><div class="w-20">${pdThumb(pdFromRow(c))}</div></td>
   <td class="p-3"><b>${esc(c.title)}</b> <span class="gci-file-pill" style="background:${fi.bg};color:${fi.color}">${esc(fi.badge)}</span><div class="text-xs text-ov mt-0.5">id ${c.id}${c.category ? ' · ' + esc(c.category) : ''} · ${esc(c.file_name || 'File')} · ${pdSize(c.file_size)}</div></td>
   <td class="p-3 whitespace-nowrap">${pdfPriceTxt(c)}</td>
   <td class="p-3 text-center"><button type="button" onclick="pdfToggle(${c.id},'allow_download',${!dlOn})" class="gci-dl-btn ${dlOn ? 'on' : 'off'}" title="${dlOn ? 'Click to turn Download OFF' : 'Click to turn Download ON'}" aria-pressed="${dlOn}"><span class="gci-dl-dot"></span><span>${dlOn ? 'ON' : 'OFF'}</span></button></td>
   <td class="p-3 text-center"><input type="checkbox" class="accent-black w-4 h-4" ${c.featured ? 'checked' : ''} onchange="pdfToggle(${c.id},'featured',this.checked)" aria-label="Show on home page"></td>
   <td class="p-3 text-center"><input type="checkbox" class="accent-black w-4 h-4" ${c.published ? 'checked' : ''} onchange="pdfToggle(${c.id},'published',this.checked)" aria-label="Published"></td>
   <td class="p-3 whitespace-nowrap text-right"><button onclick="pdfAdminOpen(${c.id})" class="btn bs">Open file</button> <a href="/admin/pdf/${c.id}" class="btn bs">Edit</a>${c.slug && c.published ? ` <a href="/pdf/${esc(c.slug)}/" class="btn bs" target="_blank">View</a>` : ''} <button onclick="pdfDelete(${c.id})" class="btn bs text-red-700">Delete</button></td></tr>`;
  }).join('');
  return bar('PDF & Files Store', '<a href="/admin/pdf/new" class="btn bg-white text-black">+ Add new file</a>') +
   `<section class="${sec} py-6"><div class="card p-4 text-sm bg-teal-50 mb-5"><b>All File Formats Supported:</b> Upload PDF, Excel (.xlsx/.xls/.csv), PowerPoint (.pptx/.ppt), Word (.docx), TXT, ZIP, Images &amp; more (up to 50 MB).<br><b>Download ON / OFF:</b> Turn <b>Download ON</b> to show the Download button to users for that file, or keep it <b>OFF</b> to hide the Download button (online view only).</div>
   <div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr class="text-left text-xs uppercase text-ov border-b border-slate-300"><th class="p-3"></th><th class="p-3">File / Title</th><th class="p-3">Price</th><th class="p-3 text-center">Download</th><th class="p-3 text-center">Home</th><th class="p-3 text-center">Published</th><th class="p-3"></th></tr></thead><tbody>${rows || '<tr><td class="p-6 text-ov" colspan="7">No files yet. Click “+ Add new file”.</td></tr>'}</tbody></table></div></section>`;
}
async function pdfToggle(id, field, v) {
  const { error } = await sb.from('gci_pdfs').update({ [field]: v }).eq('id', id);
  if (error) {
    const msg = /allow_download|column|schema cache/i.test(error.message || '')
      ? 'Run supabase/029_pdf_store_all_files_and_download_toggle.sql in Supabase → SQL Editor first.'
      : friendly(error);
    toast(msg, 'err'); A.pdfs = null; return route(1);
  }
  const c = A.pdfs.find(r => r.id === id); if (c) c[field] = v; PD.loaded = false;
  const okMsg = field === 'allow_download'
    ? (v ? 'Download ON ✔ Users can now download this file.' : 'Download OFF. Download button is now hidden from users.')
    : field === 'published'
      ? (v ? 'Published.' : 'Hidden from the website (draft).')
      : (v ? 'Will show on the home page.' : 'Removed from the home page.');
  toast(okMsg); route(1);
}
async function pdfAdminOpen(id) {
  const c = A.pdfs.find(x => x.id === id), w = window.open('', '_blank');
  const r = await sb.storage.from('gci-pdfs').createSignedUrl(c.file_path, 300);
  if (r.data && w) { w.opener = null; w.location.href = r.data.signedUrl; } else { if (w) w.close(); toast('Could not open the file.', 'err'); }
}
async function pdfDelete(id) {
  const c = A.pdfs.find(r => r.id === id); if (!c || !confirm('Delete "' + c.title + '" and its file?\n\nBuyers who paid for it will lose access and their order records for it are deleted too. (To just hide it, untick Published instead.)')) return;
  await sb.storage.from('gci-pdfs').remove([c.file_path]);
  const { error } = await sb.from('gci_pdfs').delete().eq('id', id); if (error) return toast(friendly(error), 'err');
  A.pdfs = null; A.pord = null; PD.loaded = false; toast('PDF deleted.'); route(1);
}
function pdfForm(x) {
  if (!A.pdfs) { if (!A.pdfBusy) pdfAdminLoad(); return bar('PDF & Files Store') + spinner(); }
  const isNew = x === 'new', c = isNew ? { published: true, featured: false, allow_download: false, price: 0, mrp: 0, pages: 0, highlights: [], sort_order: 100, category: '', language: 'Hindi + English' } : A.pdfs.find(r => r.id == x);
  if (!c) return msgV('File not found', 'This file does not exist.', '/admin/pdfs', 'Back to PDF Store');
  const cats = [...new Set(A.pdfs.map(r => r.category).filter(Boolean))];
  return bar(isNew ? 'Add a new file' : 'Edit file') + `<section class="max-w-3xl mx-auto px-4 py-8"><form id="courseForm" onsubmit="pdfSave(event,${isNew ? 'null' : c.id})" class="flex flex-col gap-5">
  <div class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold text-lg">Study File (PDF, Excel, PPT, Word, TXT, ZIP, etc.)</h2>
   ${lbl(isNew ? 'Upload file * (any format — PDF, .xlsx, .xls, .csv, .pptx, .ppt, .docx, .txt, .zip, images · max 50 MB)' : 'Replace file (leave empty to keep the current one · max 50 MB)', '<input name="file" type="file" ' + (isNew ? 'required ' : '') + 'class="block mt-1 text-sm font-normal">', isNew ? 'All common document, spreadsheet, presentation, text, image and archive formats are supported.' : 'Current file: ' + esc(c.file_name || '') + ' · ' + pdSize(c.file_size))}</div>
  <div class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold text-lg">Details</h2>
   ${lbl('Title *', inp('title', c.title, 'required maxlength="200" placeholder="e.g. CCC Exam Notes (Hindi)"'))}
   <div class="grid sm:grid-cols-3 gap-4">${lbl('Price in ₹ *', inp('price', c.price, 'type="number" min="0" required'), '0 = FREE for everyone')}${lbl('Old price (optional)', inp('mrp', c.mrp || 0, 'type="number" min="0"'), 'Shown cut off. 0 = none')}${lbl('Category', inp('category', c.category, 'list="pdcats" maxlength="60" placeholder="e.g. CCC, Excel"') + `<datalist id="pdcats">${cats.map(k => `<option value="${esc(k)}">`).join('')}</datalist>`)}</div>
   <div class="grid sm:grid-cols-2 gap-4">${lbl('Number of pages', inp('pages', c.pages || 0, 'type="number" min="0"'))}${lbl('Language', inp('language', c.language, 'maxlength="40"'))}</div>
   ${lbl('Short description *', area('description', c.description, 2, 'required maxlength="300"'), 'One or two lines, shown on the cards')}
   ${lbl('Full description', area('long_description', c.long_description, 5), 'Leave an empty line between paragraphs')}
   ${lbl('What is inside', area('highlights', (c.highlights || []).join('\n'), 5), 'One point per line')}</div>
  <div class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold text-lg">Cover image</h2>
   <div class="flex gap-4 items-center"><div class="w-40 shrink-0" id="thumbprev">${pdThumb(pdFromRow({ ...c, title: c.title || 'PDF' }))}</div><div class="flex-1">${lbl('Upload cover (JPG/PNG/WebP, max 2 MB, 16:9)', `<input type="file" accept="image/jpeg,image/png,image/webp" onchange="adminUpload(this)" class="block mt-1 text-sm font-normal">`, 'Optional')}<div id="upmsg" class="text-xs mt-1"></div></div></div>
   ${lbl('…or paste an image link', inp('thumbnail_url', c.thumbnail_url, 'type="url" placeholder="https://..."'))}</div>
  <details class="card p-5"><summary class="font-extrabold text-lg">Advanced (optional)</summary><div class="flex flex-col gap-4 mt-4">
   ${lbl('Page link name (slug)', inp('slug', c.slug, 'pattern="[a-z0-9\\-]+" placeholder="auto from title"'), 'Do not change it after the PDF is live.')}
   ${lbl('Google title', inp('seo_title', c.seo_title, 'maxlength="70"'))}${lbl('Google description', area('seo_desc', c.seo_desc, 2, 'maxlength="180"'))}
   <div class="grid sm:grid-cols-2 gap-4">${lbl('Badge text (paid PDFs)', inp('tag', c.tag, 'placeholder="Bestseller"'))}${lbl('Order on site', inp('sort_order', c.sort_order, 'type="number"'), 'Smaller = earlier')}</div></div></details>
  <label class="gci-sw-card"><div><div class="font-extrabold text-sm">Allow User Download (ON / OFF)</div><div class="text-xs text-ov mt-0.5">ON = Users see the Download button and can save this file (PDF, Excel, PPT, TXT, etc.). OFF = Download button stays hidden.</div></div><input type="checkbox" name="allow_download" ${c.allow_download ? 'checked' : ''}><span class="gci-sw-track" aria-hidden="true"></span></label>
  <label class="flex items-center gap-2 font-semibold"><input type="checkbox" name="featured" class="accent-black w-5 h-5" ${c.featured ? 'checked' : ''}> Show on the home page</label>
  <label class="flex items-center gap-2 font-semibold"><input type="checkbox" name="published" class="accent-black w-5 h-5" ${c.published ? 'checked' : ''}> Published (visible on the website)</label>
  <div id="msg" role="alert" aria-live="polite" hidden></div><p id="draftStatus" class="text-xs text-gray-500"></p>
  <div class="flex gap-3"><button type="submit" class="btn bp py-3 px-8">Save File</button><a href="/admin/pdfs" class="btn bs py-3">Cancel</a></div></form></section>`;
}
async function pdfSave(ev, id) {
  ev.preventDefault(); const f = ev.target, e = f.elements, b = f.querySelector('[type=submit]'), file = e.file.files[0], old = id ? A.pdfs.find(r => r.id === id) : null;
  const title = e.title.value.trim(), price = parseInt(e.price.value || '0', 10), mrp = parseInt(e.mrp.value || '0', 10) || 0, slug = e.slug.value.trim() || slugify(title);
  if (title.length < 3) return say('#msg', 'Please enter the title.');
  if (e.description.value.trim().length < 5) return say('#msg', 'Please write a short description.');
  if (!(price >= 0)) return say('#msg', 'Price must be 0 or more (0 = free).');
  if (!/^[a-z0-9-]+$/.test(slug)) return say('#msg', 'Link name can only have lower-case letters, numbers and dashes.');
  if (e.thumbnail_url.value.trim() && !/^https:\/\//i.test(e.thumbnail_url.value.trim())) return say('#msg', 'The image link must start with https://');
  if (!id && !file) return say('#msg', 'Please choose a file to upload.');
  if (file && file.size > 50 * 1024 * 1024) return say('#msg', 'File is larger than 50 MB. Please compress it.');
  const lines = t => t.split('\n').map(x => x.trim()).filter(Boolean);
  const row = { title, slug, category: e.category.value.trim(), description: e.description.value.trim(), long_description: e.long_description.value.trim(), highlights: lines(e.highlights.value), price, mrp, pages: parseInt(e.pages.value || '0', 10) || 0, language: e.language.value.trim(),
    thumbnail_url: e.thumbnail_url.value.trim() || null, tag: e.tag.value.trim(), seo_title: e.seo_title.value.trim(), seo_desc: e.seo_desc.value.trim(), allow_download: !!(e.allow_download && e.allow_download.checked), featured: e.featured.checked, published: e.published.checked, sort_order: parseInt(e.sort_order.value || '100', 10) || 100 };
  busy(b, true); let path = null;
  if (file) {
    path = Date.now() + '-' + file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
    const up = await sb.storage.from('gci-pdfs').upload(path, file, { contentType: file.type || 'application/octet-stream', cacheControl: '3600' });
    if (up.error) { busy(b, false); const m = /mime type/i.test(up.error.message || '') ? 'Upload failed: Run supabase/029_pdf_store_all_files_and_download_toggle.sql in Supabase → SQL Editor to enable Excel, PPT, Word, TXT & all file types.' : 'Upload failed: ' + up.error.message; return say('#msg', m); }
    Object.assign(row, { file_path: path, file_name: file.name, file_size: file.size });
  }
  const { error } = id ? await sb.from('gci_pdfs').update(row).eq('id', id) : await sb.from('gci_pdfs').insert(row);
  busy(b, false);
  if (error) { if (path) await sb.storage.from('gci-pdfs').remove([path]); const m = error.code === '23505' ? 'This link name (slug) is already used by another file.' : /allow_download|column|schema cache/i.test(error.message || '') ? 'Run supabase/029_pdf_store_all_files_and_download_toggle.sql in Supabase → SQL Editor first.' : friendly(error); return say('#msg', m); }
  if (path && old && old.file_path) await sb.storage.from('gci-pdfs').remove([old.file_path]);
  adminDraftClear(f); A.pdfs = null; PD.loaded = false; toast('Saved ✔'); go('/admin/pdfs');
}

/* ================= PDF ORDERS (admin) ================= */
async function pordLoad() {
  A.pordBusy = true;
  const [o, p] = await Promise.all([sb.from('gci_pdf_orders').select('*').order('created_at', { ascending: false }).limit(500), A.pdfs ? Promise.resolve({ data: A.pdfs }) : sb.from('gci_pdfs').select('*').order('id')]);
  if (o.error) toast(/relation|does not exist|schema cache/i.test(o.error.message || '') ? 'PDF tables are missing. Run supabase/008_pdf_store.sql in Supabase → SQL Editor.' : friendly(o.error), 'err');
  if (!A.pdfs) A.pdfs = p.data || [];
  A.pord = o.data || []; A.pordBusy = false; route(1);
}
function pordAdmin() {
  if (!A.pord || !A.pdfs) { if (!A.pordBusy) pordLoad(); return bar('PDF orders') + spinner(); }
  const F = A.pordFilter, cnt = k => k === 'all' ? A.pord.length : A.pord.filter(r => r.status === k).length;
  const list = A.pord.filter(r => F === 'all' || r.status === F);
  const tabs = [['pending', 'Pending'], ['paid', 'Paid'], ['rejected', 'Rejected'], ['all', 'All']].map(t => `<button onclick="A.pordFilter='${t[0]}';route(1)" class="px-3 py-1.5 rounded-full text-sm font-semibold ${F === t[0] ? 'bg-[#1c1d1f] text-white' : 'bg-cl hover:bg-c'}">${t[1]} (${cnt(t[0])})</button>`).join('');
  const stl = { pending: 'background:#fef3c7;color:#92400e', paid: 'background:#d1fae5;color:#065f46', rejected: 'background:#fee2e2;color:#991b1b' };
  const card = r => { const p = A.pdfs.find(x => x.id === r.pdf_id), wa = `https://wa.me/91${esc(r.mobile)}?text=${encodeURIComponent(`Hello ${r.name}, this is GCI India about your PDF order: ${p ? p.title : ''}.`)}`;
    return `<div class="card p-4"><div class="flex flex-wrap items-start justify-between gap-3"><div class="min-w-0"><b class="text-base">${esc(r.name || '(no name)')}</b> <span class="text-xs text-ov">· ${esc(istFmt(r.created_at))}</span><div class="text-sm mt-1"><b>${esc(p ? p.title : 'Deleted PDF')}</b> · ${m(r.amount)}${p && p.price !== r.amount ? ` <span class="text-xs text-red-700">(price is now ${m(p.price)})</span>` : ''}</div></div><span class="text-xs font-bold px-3 py-1 rounded-full" style="${stl[r.status]}">${r.status.toUpperCase()}</span></div>
     <div class="flex flex-wrap gap-x-5 gap-y-1 text-sm mt-3"><span>UTR / reference: <b>${esc(r.utr)}</b></span>${r.mobile ? `<a class="text-p underline" target="_blank" rel="noopener" href="${wa}">WhatsApp ${esc(r.mobile)}</a>` : ''}${r.email ? `<span class="text-ov">${esc(r.email)}</span>` : ''}</div>
     ${r.admin_note ? `<p class="text-xs text-ov mt-2">Note: ${esc(r.admin_note)}</p>` : ''}
     <div class="flex flex-wrap gap-2 mt-3">${r.status !== 'paid' ? `<button onclick="pordSet(${r.id},'paid')" class="btn bp">Payment received: unlock PDF</button>` : `<button onclick="pordSet(${r.id},'rejected')" class="btn bs">Lock again (revoke)</button>`}${r.status === 'pending' ? `<button onclick="pordSet(${r.id},'rejected')" class="btn bs">Reject</button>` : ''}<button onclick="pordDelete(${r.id})" class="btn bs text-red-700">Delete</button></div></div>`; };
  const grant = `<form onsubmit="pordGrant(event)" class="card p-4 mb-5 flex flex-col sm:flex-row gap-3 sm:items-end"><div class="flex-1"><label class="text-xs font-semibold">Unlock a PDF by email (e.g. someone who paid you on WhatsApp)<input name="email" type="email" required placeholder="student@email.com" class="${IN} mt-1 font-normal"></label></div><div class="flex-1"><label class="text-xs font-semibold">PDF<select name="pdf" class="${IN} mt-1 font-normal">${A.pdfs.filter(x => x.price > 0).map(x => `<option value="${x.id}">${esc(x.title)} (${m(x.price)})</option>`).join('')}</select></label></div><button type="submit" class="btn bp py-3">Unlock</button></form>`;
  return bar('PDF orders') + `<section class="max-w-4xl mx-auto px-4 py-6"><div class="card p-4 text-sm bg-teal-50 mb-5"><b>How to verify:</b> open your bank/UPI app, find the payment (match the UTR number and amount), then press <b>Payment received: unlock PDF</b>. The buyer can then read the PDF online from their account. Never approve an order until the money is in your account.</div>${grant}
   <div class="flex flex-wrap gap-2 mb-5">${tabs}</div><div class="flex flex-col gap-3">${list.map(card).join('') || '<div class="card p-8 text-center text-ov">No orders here yet.</div>'}</div></section>`;
}
async function pordSet(id, status) {
  const r = A.pord.find(x => x.id === id); if (!r) return;
  let note = r.admin_note || '';
  if (status === 'rejected') { const n = prompt(r.status === 'paid' ? 'Why is access being revoked? (the buyer will see this)' : 'Reason for rejecting (the buyer will see this), e.g. "Payment not received, please check the UTR number":', note); if (n === null) return; note = n.trim().slice(0, 480); }
  else if (!confirm('Confirm that the payment of ' + m(r.amount) + ' from ' + (r.name || 'this buyer') + ' has reached your account? The PDF will unlock for them.')) return;
  const patch = status === 'paid' ? { status, approved_at: new Date().toISOString(), admin_note: '' } : { status, approved_at: null, admin_note: note };
  const { error } = await sb.from('gci_pdf_orders').update(patch).eq('id', id);
  if (error) return toast(error.code === '23505' ? 'This buyer already has an active order for this PDF.' : friendly(error), 'err');
  Object.assign(r, patch); toast(status === 'paid' ? 'Unlocked ✔ The buyer can now open the PDF.' : 'Updated.'); route(1);
}
async function pordDelete(id) {
  const r = A.pord.find(x => x.id === id); if (!r || !confirm('Delete this order record? If it was paid, the buyer loses access.')) return;
  const { error } = await sb.from('gci_pdf_orders').delete().eq('id', id); if (error) return toast(friendly(error), 'err');
  A.pord = A.pord.filter(x => x.id !== id); toast('Order deleted.'); route(1);
}
async function pordGrant(ev) {
  ev.preventDefault(); const f = ev.target, b = f.querySelector('[type=submit]'); if (!f.elements.pdf.value) return toast('Add a paid PDF first.', 'err');
  busy(b, true); const { data, error } = await sb.rpc('gci_grant_pdf', { p_email: f.elements.email.value.trim(), p_pdf: +f.elements.pdf.value }); busy(b, false);
  if (error) return toast(friendly(error), 'err');
  toast(data || 'Done'); if (data === 'Unlocked') { A.pord = null; route(1); }
}

/* ================= COUPONS (admin) ================= */
async function couponLoad() {
  A.couponsBusy = true;
  const { data, error } = await sb.from('gci_coupons').select('*').order('created_at', { ascending: false });
  if (error) toast(/relation|does not exist|schema cache/i.test(error.message || '') ? 'Coupons table is missing. Run supabase/009_coupons.sql in Supabase → SQL Editor.' : friendly(error), 'err');
  A.coupons = data || []; A.couponsBusy = false; route(1);
}
function couponAdminList() {
  if (!A.coupons) { if (!A.couponsBusy) couponLoad(); return bar('Coupons') + spinner(); }
  const rows = A.coupons.map(c => {
    const courseName = c.course_id ? ((A.courses.find(x => x.id === c.course_id) || {}).title || ('Course #' + c.course_id)) : 'All courses';
    const disc = c.discount_type === 'percent' ? `<b>${c.discount_value}% OFF</b>${c.max_discount ? `<div class="text-xs text-ov">Max ${m(c.max_discount)}</div>` : ''}` : `<b>${m(c.discount_value)} OFF</b>`;
    const exp = c.expires_at ? new Date(c.expires_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'No expiry';
    const isExp = c.expires_at && new Date(c.expires_at) <= new Date();
    return `<tr class="border-b border-slate-200 ${c.active && !isExp ? '' : 'opacity-60'}">
      <td class="p-3"><b class="px-2 py-1 rounded bg-[#1c1d1f] text-white text-xs">${esc(c.code)}</b>${c.title ? `<div class="text-xs text-ov mt-1">${esc(c.title)}</div>` : ''}</td>
      <td class="p-3 whitespace-nowrap">${disc}</td>
      <td class="p-3 text-xs"><div>${esc(courseName)}</div><div class="text-ov">${c.min_amount ? 'Min cart ' + m(c.min_amount) : 'No min cart'} · ${isExp ? '<span class="text-red-700 font-bold">Expired</span>' : exp}</div></td>
      <td class="p-3 text-center whitespace-nowrap text-xs"><b>${c.used_count || 0}</b> / ${c.max_uses ? c.max_uses : '∞'}</td>
      <td class="p-3 text-center text-xs">${c.show_in_cart ? '<span class="text-t font-bold">Yes</span>' : '<span class="text-ov">Hidden</span>'}</td>
      <td class="p-3 text-center"><input type="checkbox" class="accent-black w-4 h-4" ${c.active ? 'checked' : ''} onchange="couponToggle(${c.id},this.checked)" aria-label="Active"></td>
      <td class="p-3 whitespace-nowrap text-right"><a href="/admin/coupon/${c.id}" class="btn bs">Edit</a> <button onclick="couponDelete(${c.id})" class="btn bs text-red-700">Delete</button></td></tr>`;
  }).join('');
  return bar('Coupons', '<a href="/admin/coupon/new" class="btn bg-white text-black">+ Add new coupon</a>') +
    `<section class="${sec} py-6"><div class="card p-4 text-sm bg-teal-50 mb-5">Create percentage (e.g. <b>10%</b>, <b>20%</b>) or flat (e.g. <b>₹100</b>) discount coupons here. Coupons with <b>Show in cart</b> enabled appear as one-click offers in the Shopping Cart so students can apply them with a single tap.</div>
    <div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr class="text-left text-xs uppercase text-ov border-b border-slate-300"><th class="p-3">Code</th><th class="p-3">Discount</th><th class="p-3">Rules</th><th class="p-3 text-center">Used</th><th class="p-3 text-center">In Cart</th><th class="p-3 text-center">Active</th><th class="p-3"></th></tr></thead><tbody>${rows || '<tr><td class="p-6 text-ov" colspan="7">No coupons yet. Click <b>+ Add new coupon</b> to create your first offer.</td></tr>'}</tbody></table></div></section>`;
}
async function couponToggle(id, active) {
  const { error } = await sb.from('gci_coupons').update({ active }).eq('id', id);
  if (error) { toast(friendly(error), 'err'); A.coupons = null; return route(1); }
  const c = A.coupons.find(r => r.id === id); if (c) c.active = active;
  if (typeof availCoupons !== 'undefined') availCoupons = null;
  toast(active ? 'Coupon activated ✔' : 'Coupon disabled.'); route(1);
}
function couponForm(x) {
  if (!A.coupons) { if (!A.couponsBusy) couponLoad(); return bar('Coupon') + spinner(); }
  const isNew = x === 'new', c = isNew ? { code: '', title: '', discount_type: 'percent', discount_value: 10, max_discount: 0, min_amount: 0, course_id: '', max_uses: 0, expires_at: '', show_in_cart: true, active: true } : A.coupons.find(r => r.id == x);
  if (!c) return msgV('Coupon not found', 'This coupon does not exist.', '/admin/coupons', 'Back to coupons');
  const expVal = c.expires_at ? String(c.expires_at).slice(0, 10) : '';
  const courseOpts = `<option value="">All paid courses</option>` + (A.courses || []).filter(k => k.price > 0).map(k => `<option value="${k.id}" ${c.course_id == k.id ? 'selected' : ''}>${esc(k.title)} (${m(k.price)})</option>`).join('');
  return bar(isNew ? 'Add a new coupon' : 'Edit coupon') + `<section class="max-w-2xl mx-auto px-4 py-8"><form onsubmit="couponSave(event,${isNew ? 'null' : c.id})" class="flex flex-col gap-5">
    <div class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold text-lg">Coupon details</h2>
      <div class="grid sm:grid-cols-2 gap-4">
        ${lbl('Coupon code *', inp('code', c.code, 'required maxlength="32" placeholder="e.g. GCI20 or DIWALI10" style="text-transform:uppercase"'), 'Letters and numbers only (auto-uppercased)')}
        ${lbl('Offer label (optional)', inp('title', c.title, 'maxlength="120" placeholder="e.g. Festive 20% Off"'), 'Shown to students in cart')}
      </div>
      <div class="grid sm:grid-cols-2 gap-4">
        ${lbl('Discount type *', `<select name="discount_type" class="${IN} mt-1 font-normal"><option value="percent" ${c.discount_type === 'percent' ? 'selected' : ''}>Percentage (%)</option><option value="flat" ${c.discount_type === 'flat' ? 'selected' : ''}>Flat amount (₹)</option></select>`)}
        ${lbl('Discount value *', inp('discount_value', c.discount_value, 'type="number" min="1" required placeholder="e.g. 10 or 20"'), 'For %, enter 1–100 (e.g. 10 for 10% off)')}
      </div>
      <div class="grid sm:grid-cols-2 gap-4">
        ${lbl('Max discount in ₹ (optional)', inp('max_discount', c.max_discount, 'type="number" min="0"'), 'Only for % coupons. 0 = no cap')}
        ${lbl('Minimum cart amount in ₹', inp('min_amount', c.min_amount, 'type="number" min="0"'), '0 = works on any cart value')}
      </div>
    </div>
    <div class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold text-lg">Validity &amp; limits (optional)</h2>
      ${lbl('Applicable course', `<select name="course_id" class="${IN} mt-1 font-normal">${courseOpts}</select>`)}
      <div class="grid sm:grid-cols-2 gap-4">
        ${lbl('Maximum total uses', inp('max_uses', c.max_uses, 'type="number" min="0"'), '0 = unlimited uses')}
        ${lbl('Expiry date', inp('expires_at', expVal, 'type="date"'), 'Leave empty for no expiry')}
      </div>
      <label class="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="show_in_cart" class="accent-black w-5 h-5" ${c.show_in_cart ? 'checked' : ''}> Show as clickable offer in Shopping Cart</label>
      <label class="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="active" class="accent-black w-5 h-5" ${c.active ? 'checked' : ''}> Active (students can apply this coupon)</label>
    </div>
    <div id="msg" role="alert" aria-live="polite" hidden></div>
    <div class="flex gap-3"><button type="submit" class="btn bp py-3 px-8">Save coupon</button><a href="/admin/coupons" class="btn bs py-3">Cancel</a></div></form></section>`;
}
async function couponSave(ev, id) {
  ev.preventDefault(); const f = ev.target, e = f.elements, b = f.querySelector('[type=submit]');
  const code = e.code.value.trim().toUpperCase().replace(/\s+/g, '');
  const discount_type = e.discount_type.value;
  const discount_value = parseInt(e.discount_value.value || '0', 10);
  const max_discount = parseInt(e.max_discount.value || '0', 10) || 0;
  const min_amount = parseInt(e.min_amount.value || '0', 10) || 0;
  const max_uses = parseInt(e.max_uses.value || '0', 10) || 0;
  const course_id = e.course_id.value ? parseInt(e.course_id.value, 10) : null;
  const expDate = e.expires_at.value ? (e.expires_at.value + 'T23:59:59+05:30') : null;
  if (!/^[A-Z0-9_-]{2,32}$/.test(code)) return say('#msg', 'Coupon code must be 2–32 letters or numbers (no spaces).');
  if (!(discount_value > 0)) return say('#msg', 'Discount value must be greater than 0.');
  if (discount_type === 'percent' && discount_value > 100) return say('#msg', 'Percentage discount cannot exceed 100%.');
  const row = { code, title: e.title.value.trim(), discount_type, discount_value, max_discount, min_amount, course_id, max_uses, expires_at: expDate, show_in_cart: e.show_in_cart.checked, active: e.active.checked };
  busy(b, true);
  const { error } = id ? await sb.from('gci_coupons').update(row).eq('id', id) : await sb.from('gci_coupons').insert(row);
  busy(b, false);
  if (error) return say('#msg', error.code === '23505' ? 'This coupon code already exists.' : friendly(error));
  A.coupons = null; if (typeof availCoupons !== 'undefined') availCoupons = null;
  toast('Coupon saved ✔'); go('/admin/coupons');
}
async function couponDelete(id) {
  const c = A.coupons.find(r => r.id === id);
  if (!c || !confirm('Delete coupon ' + c.code + '?')) return;
  const { error } = await sb.from('gci_coupons').delete().eq('id', id);
  if (error) return toast(friendly(error), 'err');
  A.coupons = A.coupons.filter(r => r.id !== id);
  if (typeof availCoupons !== 'undefined') availCoupons = null;
  toast('Coupon deleted.'); route(1);
}

/* ================= COURSE ORDERS (admin) ================= */
async function cordLoad() {
  A.cordBusy = true;
  const { data, error } = await sb.from('gci_course_orders').select('*').order('created_at', { ascending: false }).limit(500);
  if (error) toast(/relation|does not exist|schema cache/i.test(error.message || '') ? 'Course orders table is missing. Run supabase/010_course_orders_and_announcement.sql in Supabase → SQL Editor.' : friendly(error), 'err');
  A.cord = data || []; A.cordBusy = false; route(1);
}
function cordAdmin() {
  if (!A.cord) { if (!A.cordBusy) cordLoad(); return bar('Course orders') + spinner(); }
  const scope = A.cordScope || 'hq', pool = scope === 'all' ? A.cord : A.cord.filter(r => !r.center_id);
  const F = A.cordFilter, cnt = k => k === 'all' ? pool.length : pool.filter(r => r.status === k).length;
  const list = pool.filter(r => F === 'all' || r.status === F);
  const tabs = [['pending', 'Pending'], ['paid', 'Paid'], ['rejected', 'Rejected'], ['all', 'All']].map(t => `<button onclick="A.cordFilter='${t[0]}';route(1)" class="px-3 py-1.5 rounded-full text-sm font-semibold ${F === t[0] ? 'bg-[#1c1d1f] text-white' : 'bg-cl hover:bg-c'}">${t[1]} (${cnt(t[0])})</button>`).join('');
  const stl = { pending: 'background:#fef3c7;color:#92400e', paid: 'background:#d1fae5;color:#065f46', rejected: 'background:#fee2e2;color:#991b1b' };
  const card = r => {
    const wa = `https://wa.me/91${esc(r.mobile)}?text=${encodeURIComponent(`Hello ${r.name}, this is GCI India about your course order: ${r.course_titles || ''}.`)}`;
    return `<div class="card p-4"><div class="flex flex-wrap items-start justify-between gap-3"><div class="min-w-0"><b class="text-base">${esc(r.name || '(no name)')}</b> <span class="text-xs text-ov">· ${esc(istFmt(r.created_at))}</span><div class="text-sm mt-1"><b>${esc(r.course_titles || 'Course order')}</b></div>${r.application_no ? `<div class="text-xs mt-1">Application ID: <b class="font-mono">${esc(r.application_no)}</b>${r.admission_id ? ` · <a class="text-p underline" href="/admin/admission-docs/${r.admission_id}">View application form</a>` : ''}</div>` : '<div class="text-xs mt-1 text-ov">No Application ID (old order)</div>'}<div class="text-sm mt-1">Paid: <b class="text-p">${m(r.amount)}</b>${r.coupon_code ? ` <span class="text-xs text-t font-bold">(Subtotal ${m(r.subtotal)} · Coupon ${esc(r.coupon_code)} −${m(r.discount)})</span>` : ''}</div></div><span class="text-xs font-bold px-3 py-1 rounded-full" style="${stl[r.status]}">${r.status.toUpperCase()}</span></div>
      <div class="flex flex-wrap gap-x-5 gap-y-1 text-sm mt-3"><span>UTR / reference: <b>${esc(r.utr)}</b></span>${r.mobile ? `<a class="text-p underline" target="_blank" rel="noopener" href="${wa}">WhatsApp ${esc(r.mobile)}</a>` : ''}${r.email ? `<span class="text-ov">${esc(r.email)}</span>` : ''}</div>
      ${r.admin_note ? `<p class="text-xs text-ov mt-2">Note: ${esc(r.admin_note)}</p>` : ''}
      <div class="flex flex-wrap gap-2 mt-3">${r.status !== 'paid' ? `<button onclick="cordSet(${r.id},'paid')" class="btn bp">${r.application_no ? 'Verify payment: approve admission & unlock course' : 'Payment received: unlock courses'}</button>` : `<button onclick="cordSet(${r.id},'rejected')" class="btn bs">Lock again (revoke)</button>`}${r.status === 'pending' ? `<button onclick="cordSet(${r.id},'rejected')" class="btn bs">Reject</button>` : ''}<button onclick="cordDelete(${r.id})" class="btn bs text-red-700">Delete</button></div></div>`;
  };
  const paidCourses = (A.courses || []).filter(x => x.price > 0);
  const grant = `<form onsubmit="cordGrant(event)" class="card p-4 mb-5 flex flex-col sm:flex-row gap-3 sm:items-end"><div class="flex-1"><label class="text-xs font-semibold">Unlock a course by email (e.g. student paid on WhatsApp)<input name="email" type="email" required placeholder="student@email.com" class="${IN} mt-1 font-normal"></label></div><div class="flex-1"><label class="text-xs font-semibold">Course<select name="course" class="${IN} mt-1 font-normal">${paidCourses.map(x => `<option value="${x.id}">${esc(x.title)} (${m(x.price)})</option>`).join('')}</select></label></div><button type="submit" class="btn bp py-3">Unlock</button></form>`;
  return bar('Course orders') + `<section class="max-w-4xl mx-auto px-4 py-6"><div class="card p-4 text-sm bg-teal-50 mb-5"><b>Flow:</b> Application ID → payment → <b>you verify here</b> → admission approved → course unlocked. Check your UPI / bank app for the exact amount and UTR, then click <b>Verify payment</b>. The admission is approved (ID card becomes available) and the student is enrolled automatically.</div>${grant}
    <div class="flex flex-wrap items-center justify-between gap-2 mb-5"><div class="flex flex-wrap gap-2">${tabs}</div><div class="flex gap-1.5 text-xs"><button onclick="A.cordScope='hq';route(1)" class="px-3 py-1.5 rounded-full font-semibold ${scope==='hq'?'bg-p text-white':'bg-cl'}">HQ Direct Only</button><button onclick="A.cordScope='all';route(1)" class="px-3 py-1.5 rounded-full font-semibold ${scope==='all'?'bg-p text-white':'bg-cl'}">All (incl. Branches)</button></div></div><div class="flex flex-col gap-3">${list.map(card).join('') || '<div class="card p-8 text-center text-ov">No course orders yet.</div>'}</div></section>`;
}
async function cordSet(id, status) {
  const r = A.cord.find(x => x.id === id); if (!r) return;
  let note = r.admin_note || '';
  if (status === 'rejected') { const n = prompt(r.status === 'paid' ? 'Reason for revoking access (student will see this):' : 'Reason for rejecting (student will see this), e.g. "Payment not received, please check UTR":', note); if (n === null) return; note = n.trim().slice(0, 480); }
  else if (!confirm('Confirm that you received ' + m(r.amount) + ' from ' + (r.name || 'this student') + '? Their courses will unlock immediately.')) return;
  const { data, error } = await sb.rpc('gci_set_course_order_status', { p_order_id: id, p_status: status, p_note: note });
  if (error) return toast(friendly(error), 'err');
  Object.assign(r, { status, approved_at: status === 'paid' ? new Date().toISOString() : null, admin_note: status === 'paid' ? '' : note });
  if (typeof AD !== 'undefined') { AD.list = null; AD.cur = {}; } A.newAdm = 0;
  toast(data === 'Unlocked' ? (r.application_no ? 'Payment verified ✔ Admission approved & course unlocked!' : 'Unlocked ✔ Student is now enrolled!') : 'Order updated.'); route(1);
}
async function cordDelete(id) {
  const r = A.cord.find(x => x.id === id); if (!r || !confirm('Delete this course order record?')) return;
  const { error } = await sb.from('gci_course_orders').delete().eq('id', id);
  if (error) return toast(friendly(error), 'err');
  A.cord = A.cord.filter(x => x.id !== id); toast('Order deleted.'); route(1);
}
async function cordGrant(ev) {
  ev.preventDefault(); const f = ev.target, b = f.querySelector('[type=submit]'); if (!f.elements.course.value) return toast('Add a paid course first.', 'err');
  busy(b, true); const { data, error } = await sb.rpc('gci_grant_course', { p_email: f.elements.email.value.trim(), p_course_id: +f.elements.course.value }); busy(b, false);
  if (error) return toast(friendly(error), 'err');
  toast(data || 'Done'); if (data === 'Unlocked') { A.cord = null; route(1); }
}

/* ================= OFFER BAR & UPI SETTINGS (admin) ================= */
const ANN_COLORS = [
  ['#1e3a8a', 'Royal Blue'],
  ['#1c1d1f', 'Dark Charcoal'],
  ['#0f766e', 'Emerald Teal'],
  ['#c2410c', 'Festive Orange'],
  ['#6d28d9', 'Deep Purple']
];
async function settingsLoad() {
  A.settingsBusy = true;
  const { data, error } = await sb.from('gci_site_settings').select('*').eq('id', 1).maybeSingle();
  if (error) toast(/relation|does not exist|schema cache/i.test(error.message || '') ? 'Settings table is missing. Run supabase/010_course_orders_and_announcement.sql in Supabase → SQL Editor.' : friendly(error), 'err');
  const stRes = await sb.from('gci_student_testimonials').select('*').order('created_at', { ascending: false }).limit(50); A.stuTes = (!stRes.error && Array.isArray(stRes.data)) ? stRes.data : [];
  A.settings = data || { ann_enabled: true, ann_text: '🎉 Special Offer: Use code GCI10 for 10% OFF or GCI20 for 20% OFF on courses!', ann_cta: 'Browse Courses', ann_href: '/courses/', ann_bg: '#1e3a8a', upi_id: '', upi_name: 'GCI India', upi_qr_url: '' };
  A.settingsBusy = false; route(1);
}
function settingsAdmin() {
  if (!A.settings) { if (!A.settingsBusy) settingsLoad(); return bar('Offer & UPI Settings') + spinner(); }
  const s = A.settings;
  return bar('Offer & UPI Settings') + `<section class="max-w-3xl mx-auto px-4 py-8"><form onsubmit="settingsSave(event)" class="flex flex-col gap-5">
    <div class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold text-lg">Top Offer Announcement Bar</h2>
      <p class="text-xs text-ov">Shown at the very top of every page on your website. Great for highlighting your latest coupon code or sale!</p>
      <div id="ann-preview" class="rounded-lg p-3 text-center text-white text-sm font-semibold" style="background:${esc(s.ann_bg || '#1e3a8a')}">${esc(s.ann_text || 'Your offer message will appear here')} ${s.ann_cta ? `<span style="background:#fff;color:#1c1d1f;padding:2px 10px;border-radius:999px;font-size:12px;margin-left:8px">${esc(s.ann_cta)}</span>` : ''}</div>
      <label class="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="ann_enabled" class="accent-black w-5 h-5" ${s.ann_enabled ? 'checked' : ''}> Show Top Offer Bar on website</label>
      ${lbl('Offer message *', inp('ann_text', s.ann_text, 'maxlength="220" placeholder="e.g. 🎉 Festive Sale: Use code GCI20 for 20% OFF!"'))}
      <div class="grid sm:grid-cols-3 gap-4">
        ${lbl('Button text (optional)', inp('ann_cta', s.ann_cta, 'maxlength="40" placeholder="e.g. Browse Courses"'))}
        ${lbl('Button link', inp('ann_href', s.ann_href, 'maxlength="200" placeholder="/courses/"'))}
        ${lbl('Bar colour', `<select name="ann_bg" class="${IN} mt-1 font-normal">${ANN_COLORS.map(c => `<option value="${c[0]}" ${s.ann_bg === c[0] ? 'selected' : ''}>${c[1]}</option>`).join('')}</select>`)}
      </div>
    </div>
    <div class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold text-lg">UPI Payment &amp; QR Settings</h2>
      <p class="text-xs text-ov">Used automatically for both <b>Course Cart Checkout</b> and <b>PDF Store Checkout</b>.</p>
      <div class="grid sm:grid-cols-2 gap-4">
        ${lbl('Your UPI ID', inp('upi_id', s.upi_id, 'maxlength="100" placeholder="e.g. gciindia@okhdfcbank"'), 'Students see a Copy button + Pay with UPI app button')}
        ${lbl('Payee / Business name', inp('upi_name', s.upi_name, 'maxlength="100" placeholder="GCI India"'))}
      </div>
      <div class="flex gap-4 items-center flex-wrap">
        <div id="qrprev" class="w-28 h-28 rounded-lg border border-slate-300 bg-cl flex items-center justify-center overflow-hidden shrink-0">${s.upi_qr_url ? `<img src="${esc(s.upi_qr_url)}" alt="UPI QR" class="w-full h-full object-contain bg-white p-1">` : '<span class="text-xs text-ov">No QR</span>'}</div>
        <div class="flex-1 min-w-0">${lbl('Upload UPI QR image (JPG/PNG/WebP, max 2 MB)', `<input type="file" accept="image/jpeg,image/png,image/webp" onchange="settingsUploadQr(this)" class="block mt-1 text-sm font-normal">`)}<div id="qrmsg" class="text-xs mt-1"></div></div>
      </div>
      ${lbl('…or paste QR image URL', inp('upi_qr_url', s.upi_qr_url, 'type="url" maxlength="500" placeholder="https://..."'))}
    </div>
    <div class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold text-lg">HQ Razorpay Payment Link &amp; Checkout</h2>
      <p class="text-xs text-ov">Shown to direct HQ students on Course Checkout (Branches configure their own Razorpay link inside their Center Panel).</p>
      <label class="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="razorpay_enabled" class="accent-black w-5 h-5" ${s.razorpay_enabled ? 'checked' : ''}> Enable Razorpay for HQ direct students</label>
      ${lbl('HQ Razorpay Payment Link (Razorpay.me / rzp.io / Payment Page)', inp('razorpay_link', s.razorpay_link || '', 'type="url" maxlength="500" placeholder="https://razorpay.me/@gciindia or https://rzp.io/l/..."'))}
      ${lbl('HQ Razorpay Key ID (Optional — for In-Page Popup Checkout)', inp('razorpay_key_id', s.razorpay_key_id || '', 'maxlength="100" placeholder="rzp_live_xxxxxxxxxxxxxx"'), 'Only enter your public Key ID — never paste Key Secret here.')}
    </div>
    ${settingsCmsCardsHtml(s)}
    <div id="msg" role="alert" aria-live="polite" hidden></div>
    <div class="flex gap-3"><button type="submit" class="btn bp py-3 px-8">Save settings</button><a href="/admin" class="btn bs py-3">Back to dashboard</a></div>
  </form></section>`;
}

const DEFAULT_HOME_STATS = [
  { num: 15000, suffix: '+', label: 'Students enrolled' },
  { num: 8, suffix: '', label: 'Career courses' },
  { num: 4, suffix: '.8★', label: 'Average rating' },
  { num: 100, suffix: '%', label: 'Practical learning' }
];
const DEFAULT_HOME_TESTIMONIALS = [
  { name: 'Rahul Sharma', meta: 'Lucknow · CCC certified', quote: 'I needed CCC urgently for a clerk exam. The bilingual lectures and practice tests helped me clear it on my first attempt.' },
  { name: 'Priya Verma', meta: 'Jaipur · Online seller', quote: 'The seller course changed my handicraft business. My monthly sales crossed ₹85,000 within 2 months.' },
  { name: 'Amit Patel', meta: 'Noida · MIS executive', quote: 'The Advanced Excel course taught me automation I would have taken years to learn. I got promoted right after.' }
];
function settingsCmsCardsHtml(s) {
  const stats = (Array.isArray(s.home_stats) && s.home_stats.length) ? s.home_stats : DEFAULT_HOME_STATS;
  const tes = (Array.isArray(s.home_testimonials) && s.home_testimonials.length) ? s.home_testimonials : DEFAULT_HOME_TESTIMONIALS;
  const statRows = [0, 1, 2, 3].map(i => {
    const x = stats[i] || DEFAULT_HOME_STATS[i];
    return `<div class="grid grid-cols-12 gap-2 items-center">
      <div class="col-span-3"><input name="st_num_${i}" type="number" value="${esc(x.num)}" class="${IN}" placeholder="15000"></div>
      <div class="col-span-3"><input name="st_suf_${i}" maxlength="12" value="${esc(x.suffix || '')}" class="${IN}" placeholder="+ or %"></div>
      <div class="col-span-6"><input name="st_lbl_${i}" maxlength="40" value="${esc(x.label || '')}" class="${IN}" placeholder="Label"></div>
    </div>`;
  }).join('');
  const tesRows = tes.map((t, i) => settingsTesRowHtml(t, i)).join('');
  return `<div class="card p-5 flex flex-col gap-3"><h2 class="font-extrabold text-lg">Homepage Stats Bar (4 Live Numbers)</h2>
    <p class="text-xs text-ov">Update the 4 dark-bar counters shown right below your homepage banner. Columns: <b>Number</b> · <b>Suffix (+, %, .8★)</b> · <b>Label</b>.</p>
    <div class="flex flex-col gap-2">${statRows}</div>
  </div>
  <div class="card p-5 flex flex-col gap-4">
    <div class="flex items-center justify-between gap-2 flex-wrap">
      <div><h2 class="font-extrabold text-lg">Student Testimonials &amp; Video Stories</h2><p class="text-xs text-ov">Upload student videos (max 15 MB MP4/WebM) or paste YouTube/Shorts links — shown in a horizontal carousel on the homepage.</p></div>
      <button type="button" onclick="settingsAddTes()" class="btn bs text-xs py-2 px-3">+ Add Review</button>
    </div>

    <div class="p-4 rounded-xl flex flex-wrap items-center justify-between gap-3" style="background:${s.student_testimonials_open ? '#f0fdf4' : '#fef2f2'};border:1.5px solid ${s.student_testimonials_open ? '#86efac' : '#fecaca'}">
      <label class="flex items-center gap-3 cursor-pointer flex-1 min-w-[220px]">
        <input type="checkbox" name="student_testimonials_open" class="w-5 h-5 accent-black shrink-0" ${s.student_testimonials_open ? 'checked' : ''} onchange="settingsToggleStuTes(this.checked)">
        <div>
          <div class="font-extrabold text-sm">${s.student_testimonials_open ? '✔ Student Video Submissions: ON (Open)' : '🔒 Student Video Submissions: OFF (Locked)'}</div>
          <div class="text-xs text-ov mt-0.5">${s.student_testimonials_open ? 'Logged-in students can upload a 15 MB video or paste a link &amp; submit their review for your approval.' : 'Disabled — students cannot see the submit button, upload videos or paste links.'}</div>
        </div>
      </label>
      <span class="text-xs font-bold px-3 py-1 rounded-full" style="background:${s.student_testimonials_open ? '#dcfce7;color:#166534' : '#fee2e2;color:#991b1b'}">${s.student_testimonials_open ? 'LIVE' : 'OFF'}</span>
    </div>

    <div id="tes-list" class="flex flex-col gap-3">${tesRows}</div>

    ${(A.stuTes && A.stuTes.length) ? `<div class="border-t border-slate-200 pt-4 mt-1 flex flex-col gap-2.5">
      <h3 class="font-extrabold text-sm">Student-Submitted Testimonials (${A.stuTes.length})</h3>
      ${A.stuTes.map(st => {
        const pill = st.status === 'approved' ? '<span class="text-xs font-bold px-2 py-0.5 rounded-full" style="background:#dcfce7;color:#166534">Approved · Live</span>'
          : st.status === 'rejected' ? '<span class="text-xs font-bold px-2 py-0.5 rounded-full" style="background:#fee2e2;color:#991b1b">Rejected</span>'
          : '<span class="text-xs font-bold px-2 py-0.5 rounded-full" style="background:#fef3c7;color:#92400e">Pending Approval</span>';
        return `<div class="p-3.5 rounded-lg border border-slate-200 bg-white flex flex-col gap-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div><b class="text-sm">${esc(st.student_name)}</b> ${st.student_meta ? `<span class="text-xs text-ov">· ${esc(st.student_meta)}</span>` : ''}</div>
            ${pill}
          </div>
          ${st.quote ? `<p class="text-xs text-slate-700">${esc(st.quote)}</p>` : ''}
          ${st.video_url ? `<div class="text-xs"><a href="${esc(st.video_url)}" target="_blank" rel="noopener" class="text-p font-bold underline">Watch Submitted Video ↗</a></div>` : ''}
          <div class="flex flex-wrap gap-2 pt-1">
            ${st.status !== 'approved' ? `<button type="button" onclick="settingsModStuTes(${st.id},'approved')" class="btn bp text-xs py-1.5 px-3">Approve &amp; Publish</button>` : ''}
            ${st.status !== 'rejected' ? `<button type="button" onclick="settingsModStuTes(${st.id},'rejected')" class="btn bs text-xs py-1.5 px-3">Reject</button>` : ''}
            <button type="button" onclick="settingsDelStuTes(${st.id})" class="btn bs text-xs py-1.5 px-3 text-red-700">Delete</button>
          </div>
        </div>`;
      }).join('')}
    </div>` : ''}
  </div>`;
}
function settingsTesRowHtml(t, idx) {
  const v = (t.video || '').trim();
  const isMp4 = v && !/(youtube\.com|youtu\.be)/i.test(v);
  return `<div class="tes-row p-3.5 rounded-lg border border-slate-200 bg-slate-50 flex flex-col gap-2.5">
    <div class="grid sm:grid-cols-2 gap-2">
      <input name="tes_name" maxlength="60" value="${esc(t.name || '')}" class="${IN} bg-white" placeholder="Student Name * (e.g. Mohd Irfan)">
      <div class="flex gap-2">
        <input name="tes_meta" maxlength="80" value="${esc(t.meta || '')}" class="${IN} bg-white flex-1" placeholder="City · Course (e.g. Bareilly · CCC)">
        <button type="button" onclick="this.closest('.tes-row').remove()" class="btn bs text-xs px-2.5 text-red-700 shrink-0" title="Remove">✕</button>
      </div>
    </div>
    <textarea name="tes_quote" rows="2" maxlength="320" class="${IN} bg-white" placeholder="Student review / experience text (optional if video is added)...">${esc(t.quote || '')}</textarea>
    <div class="p-2.5 rounded-lg bg-white border border-slate-200 flex flex-col gap-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-bold text-slate-700">Student Video (Upload MP4/WebM max 15 MB OR paste YouTube / Shorts link)</span>
        <label class="btn bs text-xs py-1 px-3 cursor-pointer">Upload Video <input type="file" accept="video/mp4,video/webm,video/quicktime" onchange="settingsUploadTesVideo(this)" class="hidden"></label>
      </div>
      <input name="tes_video" type="url" maxlength="500" value="${esc(v)}" class="${IN}" placeholder="https://youtube.com/shorts/... or uploaded video URL">
      <div class="tes-vmsg text-xs text-ov">${v ? (isMp4 ? `<video src="${esc(v)}" controls class="w-48 rounded mt-1 border border-slate-200"></video>` : '<span class="text-t font-bold">✔ YouTube video linked</span>') : ''}</div>
    </div>
  </div>`;
}
async function settingsUploadTesVideo(input) {
  const f = input.files && input.files[0];
  if (!f) return;
  const row = input.closest('.tes-row');
  const msg = row.querySelector('.tes-vmsg');
  const urlInp = row.querySelector('[name=tes_video]');
  if (!/^video\/(mp4|webm|quicktime)$/.test(f.type)) {
    msg.innerHTML = '<span class="text-red-700 font-semibold">Please choose an MP4, WebM or MOV video file.</span>';
    return;
  }
  if (f.size > 15 * 1024 * 1024) {
    msg.innerHTML = '<span class="text-red-700 font-semibold">Video is larger than 15 MB. For longer videos, upload to YouTube/Shorts and paste the link below.</span>';
    return;
  }
  msg.innerHTML = '<span class="text-ov font-semibold">Uploading student video… please wait…</span>';
  const safe = f.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-');
  const path = 'tes-' + Date.now() + '-' + safe;
  const { error } = await sb.storage.from('testimonial-videos').upload(path, f, { contentType: f.type, cacheControl: '31536000' });
  if (error) {
    msg.innerHTML = '<span class="text-red-700 font-semibold">Upload failed: ' + esc(error.message) + ' (Make sure supabase/025_editable_stats_testimonials.sql has been run)</span>';
    return;
  }
  const url = sb.storage.from('testimonial-videos').getPublicUrl(path).data.publicUrl;
  urlInp.value = url;
  msg.innerHTML = `<span class="text-t font-bold block mb-1">Video uploaded ✔ (Click Save settings below to publish)</span><video src="${esc(url)}" controls class="w-48 rounded border border-slate-200"></video>`;
  toast('Student video uploaded ✔ Click Save settings to publish.');
}
function settingsAddTes() {
  const box = document.getElementById('tes-list');
  if (!box) return;
  const d = document.createElement('div');
  d.innerHTML = settingsTesRowHtml({ name: '', meta: '', quote: '', video: '' }, box.children.length);
  box.appendChild(d.firstElementChild);
}

async function settingsToggleStuTes(on) {
  const { error } = await sb.from('gci_site_settings').update({ student_testimonials_open: !!on, updated_at: new Date().toISOString() }).eq('id', 1);
  if (error) return toast('Failed to update toggle: ' + friendly(error), 'err');
  if (A.settings) A.settings.student_testimonials_open = !!on;
  if (window.GCI_SETTINGS) window.GCI_SETTINGS.student_testimonials_open = !!on;
  toast(on ? 'Student Video Submissions turned ON ✔' : 'Student Video Submissions turned OFF 🔒');
  route(1);
}
async function settingsModStuTes(id, status) {
  const { error } = await sb.from('gci_student_testimonials').update({ status }).eq('id', id);
  if (error) return toast(friendly(error), 'err');
  const item = (A.stuTes || []).find(x => x.id === id);
  if (item) item.status = status;
  toast(status === 'approved' ? 'Student review published on homepage ✔' : 'Student review rejected');
  route(1);
}
async function settingsDelStuTes(id) {
  if (!confirm('Delete this student testimonial?')) return;
  const { error } = await sb.from('gci_student_testimonials').delete().eq('id', id);
  if (error) return toast(friendly(error), 'err');
  A.stuTes = (A.stuTes || []).filter(x => x.id !== id);
  toast('Deleted ✔');
  route(1);
}


async function settingsUploadQr(input) {
  const f = input.files[0], msg = $('#qrmsg'); if (!f) return;
  if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { msg.textContent = 'Please choose a JPG, PNG or WebP image.'; msg.className = 'text-xs mt-1 text-red-700'; return; }
  if (f.size > 2 * 1024 * 1024) { msg.textContent = 'Image is larger than 2 MB.'; msg.className = 'text-xs mt-1 text-red-700'; return; }
  msg.textContent = 'Uploading QR…'; msg.className = 'text-xs mt-1 text-ov';
  const path = 'upi-qr-' + Date.now() + '-' + f.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-');
  const { error } = await sb.storage.from('thumbnails').upload(path, f, { contentType: f.type, cacheControl: '31536000' });
  if (error) { msg.textContent = 'Upload failed: ' + error.message; msg.className = 'text-xs mt-1 text-red-700'; return; }
  const url = sb.storage.from('thumbnails').getPublicUrl(path).data.publicUrl;
  document.querySelector('input[name=upi_qr_url]').value = url;
  $('#qrprev').innerHTML = `<img src="${esc(url)}" alt="UPI QR" class="w-full h-full object-contain bg-white p-1">`;
  msg.textContent = 'QR uploaded ✔ (click Save settings to apply)'; msg.className = 'text-xs mt-1 text-t font-bold';
}
async function settingsSave(ev) {
  ev.preventDefault(); const f = ev.target, e = f.elements, b = f.querySelector('[type=submit]');
  const row = {
    id: 1,
    ann_enabled: e.ann_enabled.checked,
    ann_text: e.ann_text.value.trim(),
    ann_cta: e.ann_cta.value.trim(),
    ann_href: e.ann_href.value.trim() || '/courses/',
    ann_bg: e.ann_bg.value || '#1e3a8a',
    upi_id: e.upi_id.value.trim(),
    upi_name: e.upi_name.value.trim() || 'GCI India',
    upi_qr_url: e.upi_qr_url.value.trim(),
    razorpay_enabled: !!(e.razorpay_enabled && e.razorpay_enabled.checked),
    razorpay_link: e.razorpay_link ? e.razorpay_link.value.trim() : '',
    razorpay_key_id: e.razorpay_key_id ? e.razorpay_key_id.value.trim() : '',
    student_testimonials_open: !!(e.student_testimonials_open && e.student_testimonials_open.checked),
    home_stats: [0, 1, 2, 3].map(i => ({
      num: Number((e['st_num_' + i] && e['st_num_' + i].value) || 0),
      suffix: (e['st_suf_' + i] && e['st_suf_' + i].value.trim()) || '',
      label: (e['st_lbl_' + i] && e['st_lbl_' + i].value.trim()) || ''
    })).filter(x => x.label),
    home_testimonials: Array.from(f.querySelectorAll('.tes-row')).map(row => ({
      name: (row.querySelector('[name=tes_name]').value || '').trim(),
      meta: (row.querySelector('[name=tes_meta]').value || '').trim(),
      quote: (row.querySelector('[name=tes_quote]').value || '').trim(),
      video: (row.querySelector('[name=tes_video]').value || '').trim()
    })).filter(x => x.name && (x.quote || x.video)),
    updated_at: new Date().toISOString()
  };
  busy(b, true);
  const { error } = await sb.from('gci_site_settings').upsert(row, { onConflict: 'id' });
  busy(b, false);
  if (error) return say('#msg', friendly(error));
  A.settings = row; window.GCI_SETTINGS = row;
  try { sessionStorage.removeItem('gci_ann_closed'); } catch (_) {}
  if (typeof renderAnnouncementBar === 'function') renderAnnouncementBar();
  toast('Settings saved ✔ Live on your website now!'); route(1);
}

/* ======================================================================================
   ADMIN SHELL: coral top bar + dark sidebar (grouped menu) + Dashboard.
   All existing admin screens render inside .adm-main, so nothing else had to change.
   ====================================================================================== */
const ADX = { sc: 0, dash: null, dashBusy: false };
const admCnt = { adm: () => (typeof AD !== 'undefined' && AD.list) ? AD.list.filter(r => r.status === 'pending').length : (A.newAdm || 0),
  cord: () => A.cord ? A.cord.filter(r => !r.center_id && r.status === 'pending').length : (A.newCord || 0),
  pord: () => A.pord ? A.pord.filter(r => r.status === 'pending').length : (A.newOrd || 0),
  req: () => A.reqs ? A.reqs.filter(r => r.status === 'new').length : (A.newReq || 0),
  sup: () => A.newSup || 0,
  ctr: () => (typeof CTR !== 'undefined' && CTR.list) ? CTR.list.filter(r => r.status === 'pending').length : (A.newCtr || 0),
  wreq: () => (typeof CTR !== 'undefined' && CTR.wreqs) ? CTR.wreqs.filter(r => r.status === 'pending').length : (A.newWreq || 0) };
const admWa = 'https://wa.me/' + ((typeof GCI_ORG !== 'undefined' && GCI_ORG.whatsapp) || '919932295992');
/* [label, icon, href, active-regex, badge-fn] ; items with .g are collapsible groups */
const ADMENU = () => [
  { sec: 'Main' },
  { t: 'Dashboard', i: 'dashboard', h: '/admin', re: /^\/admin$/ },
  { sec: 'Branches' },
  { t: 'Centers & Branches', i: 'store', g: [
    ['All centers', '/admin/centers', /^\/admin\/(centers|center-view|center\/\d)/, 'ctr'],
    ['Add new center', '/admin/center/new', /^\/admin\/center\/new/],
    ['Wallet recharges', '/admin/wallet-requests', /^\/admin\/wallet-requests/, 'wreq']] },
  { sec: 'Learning' },
  { t: 'Courses', i: 'school', g: [
    ['All courses', '/admin/courses', /^\/admin\/(courses|lessons|course\/(?!new))/],
    ['Add new course', '/admin/course/new', /^\/admin\/course\/new/],
    ['Coupons', '/admin/coupons', /^\/admin\/coupons?(\/|$)/]] },
  { t: 'Exams & questions', i: 'quiz', g: [
    ['All exams', '/admin/exams', /^\/admin\/(exams|exam\/(?!new)|exam-)/],
    ['Create exam', '/admin/exam/new', /^\/admin\/exam\/new/]] },
  { t: 'Awards', i: 'military_tech', h: '/admin/awards', re: /^\/admin\/award/ },
  { t: 'Downloads', i: 'download', g: [
    ['All files', '/admin/downloads', /^\/admin\/(downloads|download\/(?!new)|download-send)/],
    ['Add file', '/admin/download/new', /^\/admin\/download\/new/]] },
  { t: 'Internship', i: 'work', g: [
    ['All internships', '/admin/internships', /^\/admin\/(internships|internship\/(?!new)|internship-apps)/],
    ['Add internship', '/admin/internship/new', /^\/admin\/internship\/new/]] },
  { t: 'Fees', i: 'payments', g: [
    ['All fees & dues', '/admin/fees', /^\/admin\/(fees|fee-view)/],
    ['Add fee', '/admin/fee/new', /^\/admin\/fee\/new/]] },
  { t: 'Batch & attendance', i: 'event_available', g: [
    ['All batches', '/admin/batches', /^\/admin\/(batches|batch\/(?!new)|batch-students)/],
    ['Add batch', '/admin/batch/new', /^\/admin\/batch\/new/],
    ['Take attendance', '/admin/attendance', /^\/admin\/attendance(\/|$)/],
    ['Monthly report', '/admin/attendance-report', /^\/admin\/attendance-report/]] },
  { t: 'Live classes', i: 'videocam', h: '/admin/live', re: /^\/admin\/live/ },
  { t: 'Notes & PDFs', i: 'picture_as_pdf', g: [
    ['Course notes', '/admin/notes', /^\/admin\/notes/],
    ['PDF Store (free + paid)', '/admin/pdfs', /^\/admin\/pdfs?(\/|$)/]] },
  { sec: 'Students' },
  { t: 'Students', i: 'groups', g: [
    ['Admission forms', '/admin/admissions', /^\/admin\/(admissions|admission-docs|admission\/\d)/, 'adm'],
    ['New admission', '/admin/admission', /^\/admin\/admission\/?$/]] },
  { t: 'Certificates', i: 'workspace_premium', g: [
    ['Issue certificate', '/admin/certificate-issue', /^\/admin\/certificate-issue/],
    ['Verify certificate', '/verify-certificate/', null, null, 1]] },
  { sec: 'Money' },
  { t: 'Orders & payments', i: 'receipt_long', g: [
    ['Course orders', '/admin/course-orders', /^\/admin\/course-orders/, 'cord'],
    ['PDF orders', '/admin/pdf-orders', /^\/admin\/pdf-orders/, 'pord']] },
  { t: 'UPI, Razorpay & Reviews', i: 'account_balance_wallet', h: '/admin/settings', re: /^\/admin\/settings/ },
  { sec: 'Business' },
  { t: 'Help & Support', i: 'support_agent', h: '/admin/support', re: /^\/admin\/support/, b: 'sup' },
  { t: 'Services', i: 'storefront', g: [
    ['All services', '/admin/services', /^\/admin\/services?(\/|$)/],
    ['Customer requests', '/admin/requests', /^\/admin\/requests?(\/|$)/, 'req']] }
];
function admNavBadge(k) { const n = k && admCnt[k] ? admCnt[k]() : 0; return n ? `<span class="adm-badge">${n}</span>` : ''; }
function admSide() {
  const p = pathOf(), name = (S.profile && S.profile.full_name) || (S.user && S.user.email) || 'Admin';
  const ini = name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'A';
  const html = ADMENU().map(it => {
    if (it.sec) return `<div class="adm-lab">${it.sec}</div>`;
    if (!it.g) { const on = it.re.test(p); return `<a class="adm-it ${on ? 'on' : ''}" href="${it.h}"><span class="ms">${it.i}</span><span class="adm-t">${it.t}</span>${admNavBadge(it.b)}</a>`; }
    let act = -1; it.g.forEach((c, k) => { if (act < 0 && c[2] && c[2].test(p)) act = k; });
    const gn = it.g.reduce((a, c) => a + (c[3] && admCnt[c[3]] ? admCnt[c[3]]() : 0), 0);
    const kids = it.g.map((c, k) => `<a class="adm-it ${k === act ? 'on' : ''}" href="${c[1]}" ${c[4] ? 'target="_blank" rel="noopener"' : ''}><span class="adm-t">${c[0]}</span>${admNavBadge(c[3])}</a>`).join('');
    return `<div class="adm-grp ${act >= 0 ? 'open' : ''}"><div class="adm-it ${act >= 0 ? 'on' : ''}" onclick="this.parentNode.classList.toggle('open')"><span class="ms">${it.i}</span><span class="adm-t">${it.t}</span>${act < 0 && gn ? `<span class="adm-badge">${gn}</span>` : ''}<span class="ms adm-chev">chevron_right</span></div><div class="adm-sub">${kids}</div></div>`;
  }).join('');
  return `<aside class="adm-side" id="adm-side" onscroll="ADX.sc=this.scrollTop"><div class="adm-prof"><div class="adm-av">${esc(ini)}</div><div><b>${esc(name)}</b><small>Administrator</small></div></div>${html}
  <div class="adm-lab">Help</div><a class="adm-it ${/^\/admin\/health/.test(p) ? 'on' : ''}" href="/admin/health"><span class="ms">health_and_safety</span><span class="adm-t">System check</span></a><a class="adm-it" href="/" target="_blank" rel="noopener"><span class="ms">public</span><span class="adm-t">View website</span></a>
  <a class="adm-it" href="${admWa}" target="_blank" rel="noopener"><span class="ms">support_agent</span><span class="adm-t">Help & Support</span></a>
  <div class="adm-it" onclick="logout()"><span class="ms">logout</span><span class="adm-t">Logout</span></div></aside>`;
}
function adminView(b, x) {
  window.__admMode = 'admin';
  document.body.classList.remove('ctr-on');
  const inner = admViewInner(b, x);
  if (!(S.profile && S.profile.is_admin)) return inner;
  document.body.classList.add('adm-on'); window.__shell = 1;
  const tot = admCnt.ctr() + admCnt.wreq() + admCnt.adm() + admCnt.cord() + admCnt.pord() + admCnt.req() + admCnt.sup();
  setTimeout(() => { const s = document.getElementById('adm-side'); if (s) s.scrollTop = ADX.sc || 0; const g = s && s.querySelector('.adm-it.on'); if (g && ADX.sc === 0 && g.offsetTop > 420) s.scrollTop = g.offsetTop - 200; }, 0);
  return `<div class="adm-top"><button class="adm-burger" aria-label="Menu" onclick="document.body.classList.toggle('adm-menu')"><span class="ms">menu</span></button>
    <a href="/admin" class="adm-brand"><span class="ms">school</span>GCI India <small>ADMIN</small></a><span class="adm-sp"></span>
    <a class="adm-tl" href="/" target="_blank" rel="noopener"><span class="ms">open_in_new</span><span class="t">View website</span></a>
    <a class="adm-bell" href="${admCnt.sup() ? '/admin/support' : admCnt.adm() ? '/admin/admissions' : admCnt.cord() ? '/admin/course-orders' : admCnt.pord() ? '/admin/pdf-orders' : '/admin/requests'}" title="Pending work"><span class="ms">notifications</span>${tot ? `<b>${tot}</b>` : ''}</a></div>
    ${admSide()}<div class="adm-ov" onclick="document.body.classList.remove('adm-menu')"></div>
    <main class="adm-main" onclick="document.body.classList.remove('adm-menu')"><div class="adm-body">${inner}</div></main>`;
}

/* ---------------- Dashboard ---------------- */
async function admDashLoad() {
  ADX.dashBusy = true;
  const c = q => q.then(r => r.error ? null : r.count, () => null);
  const head = (t, f) => { let q = sb.from(t).select('id', { count: 'exact', head: true }); return f ? f(q) : q; };
  const now = new Date().toISOString();
  const [stu, adm, admP, cordP, pordP, reqN, live, pdfs, svcs, supN, ctr, ctrP, wreqP, rA, rO] = await Promise.all([
    c(head('profiles')), c(head('gci_admissions')), c(head('gci_admissions', q => q.eq('status', 'pending'))),
    c(head('gci_course_orders', q => q.eq('status', 'pending').is('center_id', null))), c(head('gci_pdf_orders', q => q.eq('status', 'pending'))),
    c(head('gci_service_requests', q => q.eq('status', 'new'))), c(head('live_classes', q => q.gte('starts_at', now))),
    c(head('gci_pdfs')), c(head('gci_services')), c(head('gci_tickets', q => q.eq('status', 'open'))),
    c(head('gci_centers')), c(head('gci_centers', q => q.eq('status', 'pending'))), c(head('gci_wallet_requests', q => q.eq('status', 'pending'))),
    sb.from('gci_admissions').select('id,application_no,full_name,course_title,status,created_at').order('created_at', { ascending: false }).limit(5).then(r => r.data || [], () => []),
    sb.from('gci_course_orders').select('id,name,course_titles,amount,status,created_at').is('center_id', null).order('created_at', { ascending: false }).limit(5).then(r => r.data || [], () => [])
  ]);
  ADX.dash = { stu, adm, admP, cordP, pordP, reqN, live, pdfs, svcs, supN, ctr, ctrP, wreqP, rA, rO };
  if (admP !== null) A.newAdm = admP; if (cordP !== null) A.newCord = cordP; if (pordP !== null) A.newOrd = pordP; if (reqN !== null) A.newReq = reqN; if (supN !== null) A.newSup = supN; if (ctrP !== null) A.newCtr = ctrP; if (wreqP !== null) A.newWreq = wreqP;
  ADX.dashBusy = false; route(1);
}
function admDash() {
  if (!ADX.dash) { if (!ADX.dashBusy) admDashLoad(); return bar('Dashboard') + spinner(); }
  const D = ADX.dash, v = n => n === null || n === undefined ? '–' : n;
  const nm = ((S.profile && S.profile.full_name) || 'Admin').split(' ')[0];
  const hr = new Date().getHours(), gr = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const pend = [[D.wreqP, 'branch wallet recharge(s) to approve', '/admin/wallet-requests'], [D.ctrP, 'center application(s) to approve', '/admin/centers'], [D.admP, 'admission(s) to approve', '/admin/admissions'], [D.cordP, 'course payment(s) to verify', '/admin/course-orders'], [D.pordP, 'PDF payment(s) to verify', '/admin/pdf-orders'], [D.reqN, 'new service request(s)', '/admin/requests'], [D.supN, 'help & support query(s) to answer', '/admin/support']].filter(r => r[0] > 0);
  const stat = (ic, col, n, l, h, note) => `<a class="adm-stat" href="${h}"><div class="adm-ic" style="background:${col}"><span class="ms">${ic}</span></div><div><b>${v(n)}</b><span class="l">${l}</span>${note ? `<br><em>${note}</em>` : ''}</div></a>`;
  const pub = A.courses ? A.courses.filter(c => c.published).length : null;
  const pill = s => { const t = { pending: 'background:#fef3c7;color:#92400e', approved: 'background:#d1fae5;color:#065f46', paid: 'background:#d1fae5;color:#065f46', done: 'background:#dbeafe;color:#1e40af', rejected: 'background:#fee2e2;color:#991b1b' }; return `<span class="adm-pill" style="${t[s] || 'background:#eef0f6;color:#475'}">${esc(s)}</span>`; };
  const rA = D.rA.map(r => `<div class="adm-row"><div><b>${esc(r.full_name || '—')}</b><small>${esc(r.course_title || '')} · ${esc(r.application_no || '')}</small></div>${pill(r.status)}</div>`).join('') || '<div class="adm-empty">No admissions yet.</div>';
  const rO = D.rO.map(r => `<div class="adm-row"><div><b>${esc(r.name || '—')}</b><small>${esc(r.course_titles || '')}</small></div><div style="text-align:right"><b>${m(r.amount)}</b><br>${pill(r.status)}</div></div>`).join('') || '<div class="adm-empty">No course orders yet.</div>';
  const qa = [['account_balance_wallet', 'Wallet recharges', '/admin/wallet-requests'], ['store', 'Add center', '/admin/center/new'], ['add_circle', 'Add course', '/admin/course/new'], ['person_add', 'New admission', '/admin/admission'], ['workspace_premium', 'Issue certificate', '/admin/certificate-issue'], ['videocam', 'Schedule live class', '/admin/liveform/new'], ['upload_file', 'Add PDF', '/admin/pdf/new'], ['storefront', 'Add service', '/admin/service/new'], ['quiz', 'Create exam', '/admin/exam/new'], ['event_available', 'Take attendance', '/admin/attendance'], ['payments', 'Collect fee', '/admin/fees'], ['upload_file', 'Add download', '/admin/download/new'], ['work', 'Add internship', '/admin/internship/new'], ['military_tech', 'Send an award', '/admin/awards'], ['support_agent', 'Help & Support', '/admin/support'], ['sell', 'New coupon', '/admin/coupon/new'], ['account_balance_wallet', 'UPI settings', '/admin/settings']].map(q => `<a href="${q[2]}"><span class="ms">${q[0]}</span>${q[1]}</a>`).join('');
  return `<div class="adm-head"><div><div class="adm-crumb"><span>Admin</span></div><h1>Dashboard</h1></div><div class="adm-act"><button class="btn bs" onclick="ADX.dash=null;route(1)"><span class="ms">refresh</span>Refresh</button></div></div>
  <div class="adm-wrap"><div class="adm-hello"><div><h2>${gr}, ${esc(nm)} 👋</h2><p>${pend.length ? 'Here is what needs your attention today:' : 'All caught up. Nothing is waiting for you right now.'}</p>${pend.length ? `<div class="adm-todo">${pend.map(r => `<a href="${r[2]}"><b>${r[0]}</b> ${r[1]} →</a>`).join('')}</div>` : ''}</div><div class="ms" style="font-size:64px;opacity:.25">school</div></div>
  <div class="adm-stats">
   ${stat('store', '#0f766e', D.ctr, 'Branch Centers', '/admin/centers', D.ctrP ? D.ctrP + ' pending' : '')}
   ${stat('school', '#4a74e6', A.courses ? A.courses.length : null, 'Courses', '/admin/courses', pub !== null ? pub + ' published' : '')}
   ${stat('groups', '#10b981', D.stu, 'Registered students', '/admin/admissions')}
   ${stat('assignment_ind', '#ff6f61', D.adm, 'Admission forms', '/admin/admissions', D.admP ? D.admP + ' pending' : '')}
   ${stat('receipt_long', '#f59e0b', D.cordP, 'Course payments pending', '/admin/course-orders')}
   ${stat('picture_as_pdf', '#8b5cf6', D.pdfs, 'PDFs in store', '/admin/pdfs', D.pordP ? D.pordP + ' order(s) pending' : '')}
   ${stat('storefront', '#06b6d4', D.svcs, 'Services', '/admin/services', D.reqN ? D.reqN + ' new request(s)' : '')}
   ${stat('videocam', '#ec4899', D.live, 'Upcoming live classes', '/admin/live')}
  </div>
  <div class="adm-h3">All Admin Modules &amp; Quick Access</div>
  <div class="adm-hub">
   ${[
     ['Branches &amp; Money', 'Manage centers, Franchise Certs/KYC, wallets, orders &amp; fees', 'store', '#0f766e', [
       ['All Centers &amp; KYC', 'store', '/admin/centers', D.ctrP],
       ['Add New Center', 'add_business', '/admin/center/new', 0],
       ['Wallet Recharges', 'account_balance_wallet', '/admin/wallet-requests', D.wreqP],
       ['Course Orders', 'receipt_long', '/admin/course-orders', D.cordP],
       ['PDF Orders', 'shopping_bag', '/admin/pdf-orders', D.pordP],
       ['All Fees &amp; Dues', 'payments', '/admin/fees', 0],
       ['Collect Fee', 'add_card', '/admin/fee/new', 0],
       ['Coupons', 'sell', '/admin/coupons', 0],
       ['Franchise Portal', 'storefront', '/center-register', 0]
     ]],
     ['Students &amp; Certificates', 'Admissions, ID cards, certificates, internships &amp; support', 'groups', '#e11d48', [
       ['Admission Forms', 'assignment_ind', '/admin/admissions', D.admP],
       ['New Admission', 'person_add', '/admin/admission', 0],
       ['Issue Certificate', 'workspace_premium', '/admin/certificate-issue', 0],
       ['Verify Certificate / Center', 'verified', '/verify-certificate/', 0],
       ['Awards &amp; Honours', 'military_tech', '/admin/awards', 0],
       ['All Internships', 'work', '/admin/internships', 0],
       ['Add Internship', 'add_box', '/admin/internship/new', 0],
       ['Help &amp; Support', 'support_agent', '/admin/support', D.supO]
     ]],
     ['Courses &amp; Academics', 'Courses, batches, exams, notes, PDFs &amp; live classes', 'school', '#2563eb', [
       ['All Courses', 'school', '/admin/courses', 0],
       ['Add Course', 'add_circle', '/admin/course/new', 0],
       ['All Batches', 'event_available', '/admin/batches', 0],
       ['Add Batch', 'playlist_add', '/admin/batch/new', 0],
       ['Take Attendance', 'fact_check', '/admin/attendance', 0],
       ['Monthly Report', 'bar_chart', '/admin/attendance-report', 0],
       ['Exams &amp; Questions', 'quiz', '/admin/exams', 0],
       ['Create Exam', 'post_add', '/admin/exam/new', 0],
       ['Live Classes', 'videocam', '/admin/live', 0],
       ['Course Notes', 'description', '/admin/notes', 0],
       ['PDF Store', 'picture_as_pdf', '/admin/pdfs', 0],
       ['Add New PDF', 'upload_file', '/admin/pdf/new', 0],
       ['Downloads', 'download', '/admin/downloads', 0],
       ['Add Download', 'cloud_upload', '/admin/download/new', 0]
     ]],
     ['Website, Services, Legal &amp; Settings', 'Razorpay, UPI, video reviews, services, legal pages &amp; health', 'tune', '#7c3aed', [
       ['UPI, Razorpay &amp; Reviews', 'settings', '/admin/settings', 0],
       ['All Services', 'storefront', '/admin/services', 0],
       ['Add Service', 'add_shopping_cart', '/admin/service/new', 0],
       ['Customer Requests', 'inbox', '/admin/requests', D.reqN],
       ['Privacy Policy', 'policy', '/privacy-policy/', 0],
       ['Terms &amp; Conditions', 'gavel', '/terms-and-conditions/', 0],
       ['Refund Policy', 'receipt', '/refund-policy/', 0],
       ['System Check', 'health_and_safety', '/admin/health', 0],
       ['View Live Website', 'open_in_new', '/', 0]
     ]]
   ].map(([title, sub, ic, col, tiles]) => `<div class="adm-hub-card" style="--hub-c:${col}">
     <div class="adm-hub-head"><span class="adm-hub-ic" style="background:${col}"><span class="ms" style="font-size:19px">${ic}</span></span><div><h4>${title}</h4><span class="sub">${sub}</span></div></div>
     <div class="adm-hub-grid">${tiles.map(([lbl, tic, href, cnt]) => { const ext = /^\/(verify-certificate\/|privacy-policy\/|terms-and-conditions\/|refund-policy\/)?$/.test(href) || href === '/'; return `<a class="adm-tile" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}><span class="ms">${tic}</span><span class="adm-tl">${lbl}</span>${cnt > 0 ? `<span class="adm-tb">${cnt}</span>` : ''}</a>`; }).join('')}</div>
   </div>`).join('')}
  </div>
  <div class="adm-h3">Recent activity</div><div class="adm-two">
   <div class="adm-box"><h4>Latest admissions <a href="/admin/admissions">View all →</a></h4>${rA}</div>
   <div class="adm-box"><h4>Latest course orders <a href="/admin/course-orders">View all →</a></h4>${rO}</div></div></div>`;
}

/* ---------------- System check (finds missing database setup) ---------------- */
const HX = { res: null, busy: false };
const HEALTH_T = [['Students (profiles)', 'profiles', 'id', 'schema.sql'], ['Courses', 'courses', 'id', 'schema.sql'], ['Enrollments', 'enrollments', 'user_id', 'schema.sql'], ['Lessons', 'lessons', 'id', '002_lessons_migration.sql'],
  ['Certificates', 'certificates', 'id', 'schema.sql'], ['Live classes', 'live_classes', 'id', '006_live_and_notes.sql'], ['Services', 'gci_services', 'id', '007_services.sql'], ['Service requests', 'gci_service_requests', 'id', '007_services.sql'],
  ['PDF store', 'gci_pdfs', 'id', '008_pdf_store.sql'], ['PDF orders', 'gci_pdf_orders', 'id', '008_pdf_store.sql'], ['Coupons', 'gci_coupons', 'id', '009_coupons.sql'], ['Course orders', 'gci_course_orders', 'id', '010_course_orders_and_announcement.sql'],
  ['Site settings', 'gci_site_settings', 'id', '010_course_orders_and_announcement.sql'], ['Admissions', 'gci_admissions', 'id', '011_admissions.sql'],
  ['Exams', 'gci_exams', 'id', '014_exams_and_awards.sql'], ['Exam questions', 'gci_questions', 'id', '014_exams_and_awards.sql'], ['Exam assignments', 'gci_exam_assign', 'id', '014_exams_and_awards.sql'], ['Exam attempts', 'gci_exam_attempts', 'id', '014_exams_and_awards.sql'],
  ['Awards', 'gci_awards', 'id', '014_exams_and_awards.sql'], ['Award grants', 'gci_award_grants', 'id', '014_exams_and_awards.sql'], ['Official test option', 'gci_exams', 'hide_result', '015_official_tests.sql'],
  ['Downloads', 'gci_downloads', 'id', '019_downloads_internship.sql'], ['Internships', 'gci_internships', 'id', '019_downloads_internship.sql'], ['Internship applications', 'gci_internship_apps', 'id', '019_downloads_internship.sql'], ['Fees', 'gci_fees', 'id', '018_fees.sql'], ['Fee payments', 'gci_fee_payments', 'id', '018_fees.sql'], ['Batches', 'gci_batches', 'id', '017_batches_attendance.sql'], ['Batch students', 'gci_batch_students', 'id', '017_batches_attendance.sql'], ['Attendance', 'gci_attendance', 'id', '017_batches_attendance.sql'], ['Support queries', 'gci_tickets', 'id', '016_support_tickets.sql'], ['Support messages', 'gci_ticket_msgs', 'id', '016_support_tickets.sql'], ['Branch centers', 'gci_centers', 'id', '020_centers_branches.sql'], ['Branch UPI & Commission', 'gci_centers', 'upi_id', '021_branch_upi_commission.sql'], ['Course franchise fee', 'courses', 'center_fee', '022_branch_wallet_prepaid.sql'], ['Wallet recharge requests', 'gci_wallet_requests', 'id', '022_branch_wallet_prepaid.sql'], ['Branch wallet passbook', 'gci_center_wallet_txns', 'id', '022_branch_wallet_prepaid.sql'], ['Branch Razorpay', 'gci_centers', 'razorpay_link', '024_branch_razorpay.sql'], ['Student Video Testimonials', 'gci_student_testimonials', 'id', '025_editable_stats_testimonials.sql'], ['Franchise KYC Documents', 'gci_centers', 'director_photo_path', '026_franchise_kyc_docs.sql'], ['PDF Store All Files & Download Toggle', 'gci_pdfs', 'allow_download', '029_pdf_store_all_files_and_download_toggle.sql']];
const HEALTH_F = [['Student exam list', 'gci_my_exams', {}, '014_exams_and_awards.sql'], ['Student awards list', 'gci_my_awards', {}, '014_exams_and_awards.sql'], ['Official test guard', 'gci_exam_hidden', { p_exam: 0 }, '015_official_tests.sql'], ['Center lookup', 'gci_my_center', {}, '020_centers_branches.sql'], ['Student Payment Config', 'gci_my_payment_config', {}, '021_branch_upi_commission.sql']];
async function healthRun() {
  HX.busy = true; const out = [];
  await Promise.all(HEALTH_T.map(async ([l, t, col, f]) => { const r = await sb.from(t).select(col, { count: 'exact', head: true }); out.push({ l, f, ok: !r.error, n: r.count, e: r.error && r.error.message }); }));
  await Promise.all(HEALTH_F.map(async ([l, fn, args, f]) => { const r = await sb.rpc(fn, args); const miss = r.error && /could not find|does not exist|schema cache/i.test(r.error.message); out.push({ l, f, ok: !miss, n: null, e: miss ? r.error.message : '' }); }));
  const ord = [...HEALTH_T.map(x => x[0]), ...HEALTH_F.map(x => x[0])]; out.sort((a, b) => ord.indexOf(a.l) - ord.indexOf(b.l)); HX.res = out; HX.busy = false; route(1);
}
function healthView() {
  if (!HX.res) { if (!HX.busy) healthRun(); return bar('System check') + spinner(); }
  const bad = HX.res.filter(r => !r.ok), files = [...new Set(bad.map(r => r.f))];
  const rows = HX.res.map(r => `<div class="adm-row"><div><b>${esc(r.l)}</b>${r.ok ? '' : `<small style="color:#b91c1c">Needs <code>supabase/${esc(r.f)}</code></small>`}</div>${r.ok ? `<span class="adm-pill" style="background:#d1fae5;color:#065f46">✔ OK${r.n !== null && r.n !== undefined ? ' · ' + r.n + ' rows' : ''}</span>` : '<span class="adm-pill" style="background:#fee2e2;color:#991b1b">✘ Missing</span>'}</div>`).join('');
  return bar('System check', `<button class="btn bs" onclick="HX.res=null;route(1)">↻ Check again</button>`) + `<div class="adm-wrap"><div class="card p-5 mb-4" style="${bad.length ? 'background:#fef2f2' : 'background:#ecfdf5'}"><b>${bad.length ? bad.length + ' thing(s) need setup' : '✔ Everything is set up correctly'}</b>
   ${bad.length ? `<p class="text-sm mt-2">Open Supabase → SQL Editor and run these files once, in this order:</p><ol class="list-decimal pl-6 text-sm mt-2">${files.map(f => `<li><code>supabase/${esc(f)}</code></li>`).join('')}</ol>` : '<p class="text-sm text-ov mt-1">All tables and functions used by the admin panel were found.</p>'}</div>
   <div class="card p-4">${rows}</div></div>`;
}
