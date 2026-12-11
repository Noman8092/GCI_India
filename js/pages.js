/* Public pages: About us, Live classes, Notes & PDFs. Loaded before account.js. */
const WA_NUM = ((window.GCI_ABOUT && window.GCI_ABOUT.whatsapp) || '919932295992');
const heroBand = (h1, sub, extra = '') => `<section class="bg-gradient-to-r from-[#1e3a8a] to-p text-white"><div class="${sec} py-12"><h1 class="text-3xl md:text-4xl font-extrabold max-w-3xl">${h1}</h1><p class="mt-3 max-w-2xl text-blue-100">${sub}</p>${extra}</div></section>`;

/* ---------------- ABOUT ---------------- */
function initAboutScrollReveal() {
  if (window.__abCleanup) { try { window.__abCleanup(); } catch (_) {} window.__abCleanup = null; }
  const targets = Array.from(document.querySelectorAll('[data-ab-reveal]:not(.ab-in)'));
  const revealEl = el => {
    el.classList.add('ab-in');
    el.querySelectorAll('[data-count]').forEach(counter => {
      const targetVal = Number(counter.dataset.count || 0);
      const suffix = counter.dataset.suffix || '';
      const isDec = String(counter.dataset.count || '').includes('.');
      const start = performance.now(), dur = 950;
      const tick = now => {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        const cur = targetVal * eased;
        counter.textContent = (isDec ? cur.toFixed(1) : Math.round(cur).toLocaleString('en-IN')) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  };
  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(es => {
      es.forEach(e => {
        if (e.isIntersecting) { revealEl(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -65px 0px' });
    targets.forEach(el => io.observe(el));
  } else {
    targets.forEach(revealEl);
  }
  const onScroll = () => {
    const bar = document.getElementById('ab-prog');
    if (!bar) return;
    const h = document.documentElement;
    const max = Math.max(1, h.scrollHeight - window.innerHeight);
    bar.style.width = Math.min(100, (window.scrollY / max) * 100).toFixed(1) + '%';
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  window.__abCleanup = () => {
    if (io) io.disconnect();
    window.removeEventListener('scroll', onScroll);
  };
}

function aboutV() {
  const a = window.GCI_ABOUT || {};
  const f = a.founder || { name: 'Prof. Raza', title: 'Founder & Director, Global Computer Institute (GCI India)', quote: '' };
  const metrics = (a.metrics || []).map((m2, i) => `<div data-ab-reveal="zoom" style="--d:${i * 0.09}s;--sc:${m2[4]};--sbg:${m2[5]}" class="gci-stat-card"><span class="gci-stat-ic"><span class="ms" style="font-size:24px">${esc(m2[3])}</span></span><div class="min-w-0"><div class="gci-stat-num"><span data-count="${esc(m2[0])}" data-suffix="${esc(m2[1])}">0</span></div><div class="gci-stat-lbl">${esc(m2[2])}</div></div></div>`).join('');
  const eco = (a.ecosystem || []).map((e, i) => `<div data-ab-reveal style="--d:${(i % 3) * 0.1}s;--ec:${e[1]};--ebg:${e[2]}" class="gci-ab-ecard"><span class="gci-ab-eic"><span class="ms" style="font-size:25px">${esc(e[0])}</span></span><h3 class="text-base font-extrabold text-slate-900">${esc(e[3])}</h3><p class="text-sm text-ov leading-relaxed flex-1">${esc(e[4])}</p><a href="${esc(e[5])}" class="text-sm font-bold inline-flex items-center gap-1 mt-1" style="color:${e[1]}">${esc(e[6])} <span class="ms" style="font-size:17px">arrow_forward</span></a></div>`).join('');
  const vals = (a.values || []).map((v, i) => `<div data-ab-reveal style="--d:${i * 0.1}s" class="card p-5"><div class="w-12 h-12 rounded-xl bg-c text-p flex items-center justify-center"><span class="ms" style="font-size:26px">${esc(v[0])}</span></div><h3 class="font-extrabold text-base mt-3 text-slate-900">${esc(v[1])}</h3><p class="text-sm text-ov mt-1.5 leading-relaxed">${esc(v[2])}</p></div>`).join('');
  const steps = (a.steps || []).map((s, i) => `<li data-ab-reveal="${i % 2 ? 'right' : 'left'}" style="--d:${i * 0.08}s" class="gci-ab-step"><span class="gci-ab-snum">0${i + 1}</span><div><b class="text-base text-slate-900">${esc(s[0])}</b><p class="text-sm text-ov mt-1 leading-relaxed">${esc(s[1])}</p></div></li>`).join('');
  setTimeout(initAboutScrollReveal, 40);

  return `<div id="ab-prog"></div>
  <section class="gci-ab-hero"><div class="${sec} relative z-10">
    <span class="gci-auth-badge"><span class="ms" style="font-size:15px">school</span> Global Computer Institute · GCI India · Bareilly HQ</span>
    <h1 class="text-3xl sm:text-5xl font-extrabold mt-4 leading-tight max-w-4xl">About Global Computer Institute (GCI India)</h1>
    <p class="mt-3 text-base sm:text-lg max-w-3xl" style="color:#cbd5e1">${esc(a.tagline || '')}</p>
    <div class="flex flex-wrap gap-3 mt-7">
      <a href="/courses/" class="gci-hero-btn1"><span class="ms" style="font-size:20px">school</span> Explore Courses →</a>
      <a href="/center-register" class="gci-hero-btn2"><span class="ms" style="font-size:20px">store</span> Open a GCI Franchise</a>
      <a href="/admission" class="gci-hero-btn2"><span class="ms" style="font-size:20px">how_to_reg</span> Online Admission</a>
    </div>
  </div></section>

  <section class="gci-stats-wrap"><div class="${sec}"><div class="gci-stats-grid">${metrics}</div></div></section>

  <section class="${sec} py-12">
    <div class="gci-ab-founder" data-ab-reveal="zoom">
      <div class="text-center">
        <div class="gci-ab-monogram">PR</div>
        <div class="mt-3 font-extrabold text-lg text-white">${esc(f.name)}</div>
        <div class="text-xs font-semibold mt-0.5" style="color:#fbbf24">Founder &amp; Director</div>
        <div class="text-[11px] mt-1" style="color:#94a3b8">GCI India · Bareilly, UP</div>
      </div>
      <div>
        <span class="text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full" style="background:rgba(251,191,36,.16);color:#fde68a">Founder's Message</span>
        <h2 class="text-2xl sm:text-3xl font-extrabold text-white mt-3 leading-snug">Building Practical Digital Careers Across Every Town in India</h2>
        <p class="mt-3 text-sm sm:text-base leading-relaxed" style="color:#e2e8f0">“${esc(f.quote)}”</p>
        <div class="mt-4 pt-3 text-xs font-bold" style="border-top:1px solid rgba(255,255,255,.14);color:#cbd5e1">— ${esc(f.name)}, ${esc(f.title)}</div>
      </div>
    </div>
  </section>

  <section class="bg-cl py-12"><div class="${sec}">
    <div class="max-w-3xl mb-8" data-ab-reveal>
      <span class="text-xs font-extrabold uppercase tracking-wider text-p">Our Story, Mission &amp; Vision</span>
      <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">Who We Are</h2>
      ${(a.intro || []).map(p => `<p class="mt-3 text-sm sm:text-base text-slate-700 leading-relaxed">${esc(p)}</p>`).join('')}
    </div>
    <div class="gci-ab-mv">
      <div data-ab-reveal="left" class="rounded-2xl p-7 text-white" style="background:linear-gradient(135deg,#1e3a8a 0%,#2563eb 100%);box-shadow:0 14px 30px rgba(37,99,235,.22)">
        <span class="ms" style="font-size:36px;color:#fde68a">flag</span>
        <h3 class="text-xl font-extrabold mt-2">Our Mission</h3>
        <p class="mt-2 text-sm sm:text-base leading-relaxed" style="color:#e0f2fe">${esc(a.mission || '')}</p>
      </div>
      <div data-ab-reveal="right" class="rounded-2xl p-7 text-white" style="background:linear-gradient(135deg,#0f766e 0%,#059669 100%);box-shadow:0 14px 30px rgba(15,118,110,.22)">
        <span class="ms" style="font-size:36px;color:#fde68a">visibility</span>
        <h3 class="text-xl font-extrabold mt-2">Our Vision</h3>
        <p class="mt-2 text-sm sm:text-base leading-relaxed" style="color:#d1fae5">${esc(a.vision || '')}</p>
      </div>
    </div>
  </div></section>

  <section class="${sec} py-14">
    <div class="text-center max-w-2xl mx-auto mb-9" data-ab-reveal>
      <span class="text-xs font-extrabold uppercase tracking-wider text-p">Complete EdTech &amp; Franchise Ecosystem</span>
      <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">Everything GCI India Offers</h2>
      <p class="text-sm text-ov mt-2">From beginner computer certifications to nationwide Authorized Branches — built on one transparent digital platform.</p>
    </div>
    <div class="gci-ab-eco">${eco}</div>
  </section>

  <section class="bg-cl py-14"><div class="${sec}">
    <div class="text-center max-w-2xl mx-auto mb-9" data-ab-reveal>
      <span class="text-xs font-extrabold uppercase tracking-wider text-p">Why Learners &amp; Partners Choose Us</span>
      <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">What Makes GCI India Different</h2>
    </div>
    <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">${vals}</div>
  </div></section>

  <section class="${sec} py-14">
    <div class="max-w-3xl mx-auto">
      <div class="text-center mb-9" data-ab-reveal>
        <span class="text-xs font-extrabold uppercase tracking-wider text-p">Step-by-Step Journey</span>
        <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">How Learning Works at GCI India</h2>
      </div>
      <ol class="flex flex-col gap-4">${steps}</ol>
    </div>
  </section>

  <section class="${sec} pb-14">
    <div class="gci-help-bar" data-ab-reveal="zoom" style="margin-top:0">
      <div>
        <div class="text-xs font-extrabold uppercase tracking-wider" style="color:#78350f">GCI India Head Office · Bareilly, Uttar Pradesh</div>
        <h2 class="text-xl sm:text-2xl font-extrabold mt-1" style="color:#0f172a">Ready to Learn or Partner with GCI India?</h2>
        <p class="text-xs sm:text-sm mt-1.5" style="color:#451a03"><b>Address:</b> ${esc(a.address || '')}</p>
        <p class="text-xs sm:text-sm mt-0.5" style="color:#451a03"><b>Hours:</b> ${esc(a.hours || '')} · <b>Email:</b> ${esc(a.email || '')} · <b>Helpline:</b> ${esc(a.phone || '+91 99322 95992')}</p>
      </div>
      <div class="flex flex-wrap gap-2.5">
        <a href="/contact-us/" class="gci-help-btn" style="background:#0f172a;color:#fff"><span class="ms" style="font-size:18px">mail</span> Contact Us</a>
        <a href="/center-register" class="gci-help-btn" style="background:#15803d;color:#fff"><span class="ms" style="font-size:18px">store</span> Apply for Franchise</a>
      </div>
    </div>
  </section>`;
}

/* ---------------- LIVE CLASSES ---------------- */
const LV = { list: null, regs: new Set(), busy: false };
const endOf = c => +new Date(c.starts_at) + c.duration_min * 60000;
const istFmt = iso => new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }) + ' IST';
const gcal = c => { const f = t => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, ''); return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(c.title)}&dates=${f(c.starts_at)}/${f(endOf(c))}&details=${encodeURIComponent('GCI India live class. Join from https://gciindia.com/live-classes/')}`; };
async function liveLoad() {
  LV.busy = true;
  const since = new Date(Date.now() - 7 * 864e5).toISOString();
  const [c, r] = await Promise.all([sb.from('live_classes').select('*').gte('starts_at', since).order('starts_at'), S.user ? sb.from('live_registrations').select('class_id') : Promise.resolve({ data: [] })]);
  if (c.error) toast(friendly(c.error), 'err');
  LV.list = c.data || []; LV.regs = new Set((r.data || []).map(x => x.class_id)); LV.busy = false; route(1);
}
function liveBtn(c) {
  const st = +new Date(c.starts_at), now = Date.now(), reg = LV.regs.has(c.id);
  if (endOf(c) < now) return reg ? `<button onclick="liveJoin(${c.id})" class="btn bs">▶ Watch recording</button>` : '<span class="text-sm text-ov">This class has ended</span>';
  if (!S.user) return `<button onclick="liveRegister(${c.id})" class="btn bd">Log in to register</button>`;
  if (!reg) return `<button onclick="liveRegister(${c.id})" class="btn bd">Register free</button>`;
  return `<div class="flex flex-wrap gap-2 items-center"><span class="text-sm font-bold text-t">✔ Registered</span>${now >= st - 15 * 60000 ? `<button onclick="liveJoin(${c.id})" class="btn bp">Join now</button>` : '<span class="text-xs text-ov">The Join button opens 15 minutes before the class</span>'}<a class="btn bs" target="_blank" rel="noopener" href="${gcal(c)}">Add to calendar</a><button onclick="liveCancel(${c.id})" class="text-xs text-ov underline">Cancel</button></div>`;
}
function liveCard(c) {
  const course = C.find(x => x.id === c.course_id), live = Date.now() >= +new Date(c.starts_at) && Date.now() <= endOf(c);
  return `<div class="card p-5 flex flex-col md:flex-row gap-4 md:items-center justify-between"><div class="flex gap-4"><div class="w-14 h-14 rounded-xl bg-gradient-to-br from-pc to-tc text-white flex items-center justify-center shrink-0"><span class="ms" style="font-size:30px">live_tv</span></div>
  <div class="min-w-0"><div class="text-xs font-bold text-t uppercase">${live ? '<span class="text-red-600">● LIVE NOW</span>' : esc(istFmt(c.starts_at))} · ${c.duration_min} min · ${esc(c.platform)}</div><h3 class="font-bold text-lg leading-snug">${esc(c.title)}</h3>
  ${c.description ? `<p class="text-sm text-ov mt-1">${esc(c.description)}</p>` : ''}<p class="text-xs text-ov mt-1">${c.host ? 'Mentor: ' + esc(c.host) : ''}${course ? (c.host ? ' · ' : '') + 'Course: <a class="text-p underline" href="/course/' + course.slug + '/">' + esc(course.t) + '</a>' : ''}</p></div></div><div class="shrink-0">${liveBtn(c)}</div></div>`;
}
function liveV() {
  const intro = heroBand('Free Live Classes', 'Join our mentors for doubt-clearing and revision sessions, ask your questions live and learn with other students.');
  if (!BACKEND) return intro + `<section class="${sec} py-10"><p class="text-ov">Live class schedule will appear here soon.</p></section>`;
  if (!LV.list) { if (!LV.busy) liveLoad(); return intro + spinner(); }
  const now = Date.now(), up = LV.list.filter(c => endOf(c) >= now), past = LV.list.filter(c => endOf(c) < now).reverse();
  return intro + `<section class="${sec} py-8 max-w-4xl"><h2 class="text-xl font-extrabold mb-4">Upcoming classes</h2><div class="flex flex-col gap-4">${up.map(liveCard).join('') || `<div class="card p-8 text-center text-ov">No class is scheduled right now. Message us on WhatsApp to get the next schedule.<br><a href="https://wa.me/${WA_NUM}" target="_blank" rel="noopener" class="btn bp mt-4">Chat on WhatsApp</a></div>`}</div>
  ${past.length ? `<h2 class="text-xl font-extrabold mt-10 mb-4">Recent classes</h2><div class="flex flex-col gap-4">${past.map(liveCard).join('')}</div>` : ''}
  <p class="text-xs text-ov mt-8">All times are in Indian Standard Time (IST). You need a free account to register. The meeting link is shown to registered students 15 minutes before the class starts.</p></section>`;
}
async function liveRegister(id) {
  if (!S.user) { sessionStorage.setItem('gci_next', '#/live-classes'); toast('Please log in or sign up to register.'); return go('/login'); }
  if (profileIncomplete()) { sessionStorage.setItem('gci_next', '#/live-classes'); toast('Please add your mobile number first.'); return go('/complete'); }
  const { error } = await sb.from('live_registrations').insert({ class_id: id });
  if (error && error.code !== '23505') return toast(friendly(error), 'err');
  LV.regs.add(id); toast('Registered ✔ We will see you in class!'); route(1);
}
async function liveCancel(id) {
  if (!confirm('Cancel your registration for this class?')) return;
  const { error } = await sb.from('live_registrations').delete().eq('class_id', id).eq('user_id', S.user.id);
  if (error) return toast(friendly(error), 'err');
  LV.regs.delete(id); route(1);
}
async function liveJoin(id) {
  const w = window.open('', '_blank');
  const { data, error } = await sb.rpc('live_access', { p_class: id });
  const r = (Array.isArray(data) ? data[0] : data) || {}, close = m => { if (w) w.close(); toast(m, 'err'); };
  if (error) return close(friendly(error));
  if (r.o_status === 'live') { if (!r.o_join) return close('The class link has not been added yet. Please check again in a minute.'); if (w) { w.opener = null; w.location.href = r.o_join; } return; }
  if (r.o_status === 'ended') { if (!r.o_rec) return close('The recording is not available yet.'); if (w) { w.opener = null; w.location.href = r.o_rec; } return; }
  if (r.o_status === 'early') return close('The class link opens 15 minutes before the start time.');
  if (r.o_status === 'register') return close('Please register for this class first.');
  close('Please log in to join.');
}

/* ---------------- NOTES & PDFs ---------------- */
const NT = { free: null, mine: null, busy: false };
const fmtSize = b => !b ? '' : b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
async function ntLoad() {
  NT.busy = true;
  const [f, m] = await Promise.all([sb.from('notes').select('*').eq('is_free', true).order('sort_order').order('id'), S.user ? sb.from('notes').select('*').eq('is_free', false).order('sort_order').order('id') : Promise.resolve({ data: [] })]);
  NT.free = f.data || []; NT.mine = m.data || []; NT.busy = false;
  if (pathOf() === '/notes-and-pdfs') route(1); else document.querySelectorAll('#notes-slot').forEach(s => s.innerHTML = notesInner(+s.dataset.c));
}
const noteRow = n => `<div class="card p-4 flex gap-3 items-center"><span class="ms text-red-600" style="font-size:34px">picture_as_pdf</span><div class="flex-1 min-w-0"><b class="block leading-snug">${esc(n.title)}</b>${n.description ? `<p class="text-sm text-ov line-clamp-2">${esc(n.description)}</p>` : ''}<span class="text-xs text-ov">PDF${n.file_size ? ' · ' + fmtSize(n.file_size) : ''}</span></div><div class="flex gap-2 shrink-0"><button onclick="openNote(${n.id})" class="btn bd">Read</button><button onclick="openNote(${n.id},true)" class="btn bs" aria-label="Download">⬇</button></div></div>`;
function notesInner(cid) {
  const l = (NT.mine || []).filter(n => n.course_id === cid);
  return l.length ? `<div class="mt-6"><b class="text-sm">Notes & PDFs for this course</b><div class="flex flex-col gap-2 mt-2">${l.map(n => `<button onclick="openNote(${n.id})" class="flex gap-2 items-center text-left text-sm p-2 rounded-lg hover:bg-c"><span class="ms text-red-600">picture_as_pdf</span><span class="flex-1">${esc(n.title)}</span><span class="text-xs text-ov">${fmtSize(n.file_size)}</span></button>`).join('')}</div></div>` : '';
}
function notesBlock(cid) { if (BACKEND && NT.mine === null && !NT.busy) ntLoad(); return `<div id="notes-slot" data-c="${cid}">${notesInner(cid)}</div>`; }
function notesV() {
  const intro = heroBand('Notes & PDFs', 'Free study material for everyone, and course notes for enrolled students. Read online or download.');
  if (!BACKEND) return intro + `<section class="${sec} py-10 text-ov">Notes will appear here soon.</section>`;
  if (NT.free === null) { if (!NT.busy) ntLoad(); return intro + spinner(); }
  const groups = {}; (NT.mine || []).forEach(n => (groups[n.course_id] ??= []).push(n));
  const mine = Object.keys(groups).map(cid => { const c = C.find(x => x.id == cid); return `<div class="mt-6"><h3 class="font-bold mb-2">${c ? `<a class="hover:text-p" href="/course/${c.slug}/">${esc(c.t)}</a>` : 'Course notes'}</h3><div class="grid md:grid-cols-2 gap-3">${groups[cid].map(noteRow).join('')}</div></div>`; }).join('');
  return intro + `<section class="${sec} py-8 max-w-5xl"><h2 class="text-xl font-extrabold">Free notes for everyone</h2><div class="grid md:grid-cols-2 gap-3 mt-4">${(NT.free || []).map(noteRow).join('') || '<p class="text-ov">Free notes will be added soon.</p>'}</div>
  <h2 class="text-xl font-extrabold mt-10">Your course notes</h2>${S.user ? (mine || '<p class="text-ov mt-3">Notes for the courses you enroll in will appear here. <a class="text-p underline" href="/courses/">Browse courses</a></p>') : '<div class="card p-6 mt-3 text-center"><p class="text-ov">Log in to see the notes of your courses.</p><a href="/login" class="btn bd mt-3">Log in</a></div>'}</section>`;
}
async function openNote(id, dl) {
  const n = [...(NT.free || []), ...(NT.mine || [])].find(x => x.id === id); if (!n) return;
  const w = dl ? null : window.open('', '_blank'); let url;
  if (n.is_free) url = sb.storage.from('free-notes').getPublicUrl(n.file_path, dl ? { download: n.file_name || true } : undefined).data.publicUrl;
  else {
    const { data, error } = await sb.storage.from('course-notes').createSignedUrl(n.file_path, 600, dl ? { download: n.file_name || true } : undefined);
    if (error || !data) { if (w) w.close(); return toast('Could not open this file. Please log in again.', 'err'); }
    url = data.signedUrl;
  }
  if (dl) { const a = document.createElement('a'); a.href = url; a.download = n.file_name || ''; document.body.appendChild(a); a.click(); a.remove(); } else if (w) { w.opener = null; w.location.href = url; } else window.location.href = url;
}

/* ---------------- LEGAL PAGES (Privacy, Terms, Refund) ---------------- */
function legalV(kind) {
  const k = kind === 'terms' ? 'terms' : kind === 'refund' ? 'refund' : 'privacy';
  const org = window.GCI_ORG || {};
  const ab = window.GCI_ABOUT || {};
  const orgName = org.name || 'Global Computer Institute';
  const brand = org.short || 'GCI India';
  const web = org.web || 'www.gciindia.com';
  const email = ab.email || 'gciindia@gmail.com';
  const addr = org.address || 'Izzatnagar, Road No 7, Nainital Road, Bareilly, Uttar Pradesh, 243122';
  const waNum = (org.whatsapp || WA_NUM || '919932295992').replace(/\D/g, '');
  const phonePretty = '+91 99322 95992';
  const director = org.signatory || 'Raza Sir';
  const updated = 'December 2026';

  const tabs = [
    ['privacy', '/privacy-policy/', 'Privacy Policy', 'privacy_tip'],
    ['terms', '/terms-and-conditions/', 'Terms & Conditions', 'gavel'],
    ['refund', '/refund-policy/', 'Refund Policy', 'receipt_long']
  ].map(([id, href, label, ic]) =>
    `<a href="${href}" class="gci-legal-tab ${k === id ? 'is-on' : ''}"><span class="ms" style="font-size:16px">${ic}</span>${label}</a>`
  ).join('');

  const META = {
    privacy: {
      h1: 'Privacy Policy',
      sub: `How ${orgName} (${brand}) collects, uses, protects and handles your personal data across our website, courses, admissions and authorized branch centers.`,
      badge: 'DPDP Act & Indian IT Rules Aligned'
    },
    terms: {
      h1: 'Terms & Conditions',
      sub: `The rules, rights and responsibilities governing your use of ${brand} online courses, live classes, PDF Store, seller services, student admissions and authorized franchise centers.`,
      badge: 'Legally Binding Platform Agreement'
    },
    refund: {
      h1: 'Refund & Cancellation Policy',
      sub: `Please read this policy carefully before purchasing any course, admission, PDF, digital service or branch wallet recharge on ${brand}.`,
      badge: 'Strictly Non-Refundable Policy'
    }
  }[k];

  const SECTIONS = {
    privacy: [
      ['scope', '1. Introduction & Scope', `
        <p>${esc(orgName)} (operating as <b>${esc(brand)}</b> at <b>${esc(web)}</b>) respects your privacy and is committed to protecting the personal data of our students, website visitors, service clients and authorized branch/franchise partners.</p>
        <p>This Privacy Policy is published in compliance with the <b>Information Technology Act, 2000</b>, the Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011, and the <b>Digital Personal Data Protection (DPDP) Act, 2023</b> of India. By accessing or using our platform, creating an account, applying for admission, or purchasing any course or service, you agree to the practices described in this Policy.</p>
      `],
      ['collect', '2. Information We Collect', `
        <p>We collect only the information necessary to deliver our educational courses, issue verifiable academic documents, process payments and support our learners:</p>
        <ul class="list-disc pl-5 space-y-1.5">
          <li><b>Account & Profile Data:</b> Full name, email address, mobile/WhatsApp number, state/city and login credentials (or Google Sign-In basic profile).</li>
          <li><b>Admission & KYC Records:</b> Father's/guardian's name, date of birth, gender, residential address, passport-size photograph, selected course, batch timing and digital signature — collected specifically to generate your Admission Application Form, Student ID Card and Course Completion Certificate.</li>
          <li><b>Learning & Assessment Activity:</b> Enrolled courses, lesson progress, mock test attempts, exam scores, attendance records, awards and downloaded study notes.</li>
          <li><b>Payment & Transaction References:</b> UPI transaction reference / UTR number, payment screenshot (if uploaded for manual UPI verification), order amount, coupon code and billing timestamp. <b>We never store your UPI PIN, debit/credit card number, CVV or net-banking password.</b></li>
          <li><b>Branch / Franchise Partner Data:</b> Center name, center code, owner details, branch address, branch UPI ID/QR code and prepaid wallet recharge history.</li>
          <li><b>Technical & Device Data:</b> IP address, browser type, device screen size, pages visited and basic session logs used for security and platform stability.</li>
        </ul>
      `],
      ['use', '3. How We Use Your Information', `
        <ul class="list-disc pl-5 space-y-1.5">
          <li>To create and manage your student or branch account and unlock purchased courses, live classes and PDF notes.</li>
          <li>To process admissions and issue official <b>Application Forms, Student ID Cards and QR-Verified Certificates</b>.</li>
          <li>To verify UPI or online payment gateway transactions and maintain statutory accounting records.</li>
          <li>To send important academic notices, exam alerts, live class schedules, support replies and fee reminders via email, WhatsApp or in-app notifications.</li>
          <li>To prevent fraud, unauthorized account sharing, content piracy and misuse of certificates.</li>
        </ul>
      `],
      ['branches', '4. Multi-Branch & Affiliated Center Data Sharing', `
        <p>If you enroll or submit an admission through an authorized <b>${esc(brand)} Affiliated Branch / Study Center</b>, your admission, attendance, exam, fee and course-order records are accessible to both that specific Branch Administrator and ${esc(brand)} Head Office.</p>
        <p>We enforce strict database-level isolation (Row Level Security) so that one Branch Center <b>cannot</b> view or access the student records, phone numbers or financial details of any other Branch Center or Head Office students.</p>
      `],
      ['verify', '5. Public Certificate & ID Verification', `
        <p>To help employers, colleges and government bodies verify the authenticity of ${esc(brand)} credentials, scanning the QR code on a Student ID Card or Certificate (or searching the Registration/Certificate ID on <b>/verify-certificate/</b>) displays limited verification details: Student Name, Course Name, Registration/Certificate Number, Completion Date, Status and Affiliated Branch Name. Sensitive details such as your home address, phone number or email are <b>never</b> exposed publicly on the verification portal.</p>
      `],
      ['cookies', '6. Cookies & Local Storage', `
        <p>We use essential browser cookies and local storage to keep you securely signed in, remember your shopping cart items, preserve course filters and improve page speed. You may clear or block cookies in your browser settings, though doing so may sign you out or limit checkout and learning features.</p>
      `],
      ['security', '7. Data Security & Retention', `
        <p>All data transmitted between your device and ${esc(brand)} is encrypted via HTTPS/TLS. Databases and storage buckets are hosted on secured cloud infrastructure with Row Level Security (RLS), role-based access control and time-limited signed URLs for paid study materials.</p>
        <p>We retain student admission and certificate records for as long as needed to support lifetime credential verification and legal/tax compliance in India.</p>
      `],
      ['rights', '8. Your Rights & Choices', `
        <p>Under applicable Indian data protection laws, you may request to:</p>
        <ul class="list-disc pl-5 space-y-1.5">
          <li>Access or download a summary of your personal profile and admission records.</li>
          <li>Correct inaccurate details (such as spelling of your name, mobile number or address) by contacting Support.</li>
          <li>Request deletion of your account data, subject to retention of issued certificate verification logs and statutory billing records.</li>
          <li>Opt out of promotional WhatsApp or email communications at any time.</li>
        </ul>
      `],
      ['children', '9. Learners Under 18 Years of Age', `
        <p>Computer and skill courses on ${esc(brand)} may be used by school or college students under 18 years of age only with the knowledge and consent of a parent, legal guardian or authorized school/branch representative. If you believe a minor has shared personal data without parental consent, please contact our Grievance Officer for prompt review.</p>
      `],
      ['thirdparty', '10. Third-Party Services & Payment Gateways', `
        <p>Our platform integrates with trusted third-party providers including Supabase (database & authentication), YouTube (embedded video lessons), WhatsApp (student helpdesk) and UPI / regulated Indian payment gateways (such as Razorpay or Cashfree when enabled). Your interactions with those external platforms are governed by their respective privacy policies.</p>
      `],
      ['grievance', '11. Policy Updates & Grievance Officer', `
        <p>We may update this Privacy Policy periodically to reflect legal or operational changes. The revised date at the top of this page indicates the latest version.</p>
        <p>For any privacy questions, data correction requests or grievances, please contact our designated Grievance Officer:</p>
        <div class="gci-legal-box">
          <div><b>Grievance Officer:</b> ${esc(director)} (Director, ${esc(brand)})</div>
          <div><b>Organization:</b> ${esc(orgName)} (${esc(brand)})</div>
          <div><b>Address:</b> ${esc(addr)}</div>
          <div><b>Email:</b> <a href="mailto:${esc(email)}" class="text-p font-semibold underline">${esc(email)}</a></div>
          <div><b>WhatsApp / Support:</b> <a href="https://wa.me/${esc(waNum)}" target="_blank" class="text-p font-semibold underline">${esc(phonePretty)}</a> (Mon–Sat, 9 AM – 7 PM IST)</div>
        </div>
      `]
    ],

    terms: [
      ['acceptance', '1. Acceptance of Terms & Eligibility', `
        <p>Welcome to <b>${esc(orgName)} (${esc(brand)})</b>. These Terms & Conditions ("Terms") constitute a legally binding agreement between you ("User", "Student", "Client" or "Branch Partner") and ${esc(orgName)} governing your access to <b>${esc(web)}</b>, all sub-pages, student portals, branch panels, courses, live classes, PDF Store and seller/digital services.</p>
        <p>By registering an account, submitting an admission form, or purchasing any product or service, you confirm that you are at least 18 years old (or using the platform with parent/guardian consent) and agree to abide by these Terms, our <a href="/privacy-policy/" class="text-p font-semibold underline">Privacy Policy</a> and our <a href="/refund-policy/" class="text-p font-semibold underline">Non-Refundable Policy</a>.</p>
      `],
      ['accounts', '2. User Accounts & Security', `
        <ul class="list-disc pl-5 space-y-1.5">
          <li>You must provide accurate, complete and up-to-date registration and admission information.</li>
          <li>Each account is strictly for <b>single-user personal learning</b>. Sharing login credentials, reselling course access, or allowing multiple people to use one paid account is strictly prohibited and may result in permanent suspension without refund.</li>
          <li>You are responsible for maintaining the confidentiality of your password and all activities under your account.</li>
        </ul>
      `],
      ['courses', '3. Courses, Live Classes, PDF Store & Digital Services', `
        <ul class="list-disc pl-5 space-y-1.5">
          <li><b>Recorded & Online Courses:</b> Access is granted to your registered account upon successful payment verification. ${esc(brand)} reserves the right to update, improve or reorganize curriculum lessons, instructors or schedules to keep content current.</li>
          <li><b>Live Classes & Mock Tests:</b> Live session timings may be rescheduled due to instructor availability or technical contingencies with prior notice.</li>
          <li><b>PDF Store & Study Notes:</b> Digital PDFs, cheat-sheets and worksheets are licensed for your personal study only.</li>
          <li><b>E-Commerce & Seller Services:</b> Services such as Amazon/Flipkart/Meesho seller setup, catalogue listing or GST assistance require timely submission of valid client documents. Timelines depend on third-party marketplace or government portal approvals, which are outside ${esc(brand)}'s control.</li>
        </ul>
      `],
      ['certs', '4. Admissions, ID Cards & Certificates', `
        <p>Students enrolled in eligible programs receive a digital Application Form, Student ID Card and, upon completing required coursework/assessments and administrative verification, a QR-verifiable <b>Certificate of Completion</b>.</p>
        <p>Certificates issued by ${esc(brand)} (or its affiliated Branch Centers) certify completion of skill-based training at ${esc(orgName)}. For statutory or third-party examinations (such as NIELIT CCC or O Level), ${esc(brand)} provides structured exam preparation and institutional training; official government exam registration and results remain governed by the respective examination body.</p>
        <p>${esc(brand)} reserves the right to revoke any ID Card or Certificate if obtained through forged details, unpaid dues, impersonation or academic dishonesty.</p>
      `],
      ['payments', '5. Pricing, Payments & Taxes', `
        <p>All fees are listed in Indian Rupees (INR ₹) unless stated otherwise. ${esc(brand)} may revise course fees, promotional discounts or coupon validity at any time without prior notice; changes do not affect already-confirmed orders.</p>
        <p>Payments may be made via authorized UPI / QR transfer or supported online payment gateways. For manual UPI payments, course unlock or admission activation occurs after transaction/UTR verification by Head Office or your assigned Branch Center.</p>
      `],
      ['norefund', '6. Strict Non-Refundable Policy', `
        <div class="gci-legal-alert-amber">
          <b>Important Notice:</b> All courses, admission fees, PDF Store purchases, seller/digital services and Branch Wallet recharges on ${esc(brand)} are <b>strictly Non-Refundable and Non-Transferable</b> once purchased. Please review our full <a href="/refund-policy/" class="font-bold underline text-amber-900">Refund & Cancellation Policy</a> before making any payment.
        </div>
      `],
      ['franchise', '7. Authorized Branch / Franchise Centers & Prepaid Wallet', `
        <p>Institutes approved as an <b>Authorized ${esc(brand)} Branch Center</b> agree to the following additional terms:</p>
        <ul class="list-disc pl-5 space-y-1.5">
          <li><b>Prepaid Wallet & Per-Course HQ Fee:</b> Every new student admission submitted by a Branch automatically deducts the predefined per-course HQ Franchise Fee from the Branch's Prepaid Wallet. Admissions cannot be submitted without sufficient wallet balance.</li>
          <li><b>Wallet Recharges:</b> Funds added to a Branch Wallet via HQ UPI/QR (and verified by Head Office) are strictly non-refundable, non-withdrawable and usable solely for student admissions on ${esc(brand)}.</li>
          <li><b>Brand Integrity:</b> Branches must display accurate "${esc(brand)} Affiliated" branding, maintain authentic student records, and never issue unauthorized or fake certificates. ${esc(brand)} HQ may suspend or terminate any Branch found engaging in fraud, misrepresentation or policy violations.</li>
        </ul>
      `],
      ['ip', '8. Intellectual Property & Anti-Piracy', `
        <p>All video lectures, PDFs, notes, mock tests, graphics, logos, website code and brand elements on ${esc(web)} are the exclusive intellectual property of ${esc(orgName)} or its licensors.</p>
        <p>You may <b>not</b> record, download (unless an explicit download button is provided), re-upload to YouTube/Telegram/WhatsApp, resell, mirror or commercially exploit any course content. Violators face immediate account termination and legal action under the Indian Copyright Act, 1957 and IT Act, 2000.</p>
      `],
      ['conduct', '9. Acceptable Use & Prohibited Conduct', `
        <p>You agree not to: (a) attempt to hack, scrape, reverse-engineer or bypass payment or RLS protections; (b) upload false payment screenshots or fake UTR numbers; (c) harass mentors, staff or fellow learners in live classes or support tickets; or (d) misuse the platform for unlawful activities.</p>
      `],
      ['liability', '10. Disclaimers & Limitation of Liability', `
        <p>Our courses and services are provided on an "as is" and "as available" basis for educational and skill-development purposes. While we strive for practical career readiness, ${esc(brand)} does <b>not</b> guarantee job placement, specific exam ranks or business revenue.</p>
        <p>To the maximum extent permitted by Indian law, ${esc(orgName)}'s total aggregate liability for any claim arising from your use of the platform shall not exceed the actual fee paid by you to ${esc(brand)} for the specific course or service in question.</p>
      `],
      ['law', '11. Governing Law & Jurisdiction', `
        <p>These Terms are governed by and construed in accordance with the laws of <b>India</b>. Any dispute arising out of or relating to ${esc(brand)} shall be subject to the exclusive jurisdiction of the competent courts located in <b>Bareilly, Uttar Pradesh, India</b>.</p>
      `],
      ['contact', '12. Contact Information', `
        <p>Questions about these Terms can be sent to <b>${esc(orgName)}</b> at <a href="mailto:${esc(email)}" class="text-p font-semibold underline">${esc(email)}</a> or WhatsApp <a href="https://wa.me/${esc(waNum)}" target="_blank" class="text-p font-semibold underline">${esc(phonePretty)}</a> (${esc(addr)}).</p>
      `]
    ],

    refund: [
      ['strict', '1. Strict Non-Refundable Policy (No Refunds)', `
        <div class="gci-legal-alert-red">
          <div class="flex items-start gap-3">
            <span class="ms text-red-600 shrink-0" style="font-size:26px">block</span>
            <div>
              <div class="font-extrabold text-base text-red-900">All Purchases Are 100% Non-Refundable</div>
              <p class="text-sm mt-1 text-red-900/90">Once a course, admission form, PDF/e-book, seller/digital service or Branch Wallet recharge is purchased or submitted on <b>${esc(brand)}</b>, <b>no refund, cancellation or fee reversal will be issued under any circumstances</b>.</p>
            </div>
          </div>
        </div>
        <p>This strict No-Refund Policy applies uniformly across all offerings on <b>${esc(web)}</b>, including:</p>
        <ul class="list-disc pl-5 space-y-1.5">
          <li>All Paid Online & Offline Courses (CCC, O Level, MS Excel, Web Development, Digital Marketing, E-Commerce, Python, etc.).</li>
          <li>Student Admission Registrations, ID Card and Certificate processing fees.</li>
          <li>PDF Store digital downloads, study notes and mock test packages.</li>
          <li>E-Commerce Seller Setup, Product Listing, GST Registration and Digital Services.</li>
          <li>Authorized Branch / Franchise Center Prepaid Wallet Recharges and auto-deducted per-course HQ Admission Fees.</li>
        </ul>
      `],
      ['why', '2. Why Fees Are Non-Refundable', `
        <p>Our programs deliver immediate digital value — including instant access to recorded lessons, downloadable study materials, automated admission document generation, dedicated mentor support and real-time seat/batch allocation. Because digital educational content and administrative processing cannot be "returned" once unlocked or initiated, all sales are final.</p>
      `],
      ['before', '3. Review Carefully Before Purchasing', `
        <p>We strongly encourage every learner and client to make an informed decision <b>before</b> paying:</p>
        <ul class="list-disc pl-5 space-y-1.5">
          <li>Try our <a href="/free-courses/" class="text-p font-semibold underline">Free Courses</a> to experience our Hindi-English teaching style first.</li>
          <li>Carefully read the full course curriculum, duration, mode (Online/Offline) and requirements on the course page.</li>
          <li>Message our support team on <a href="https://wa.me/${esc(waNum)}" target="_blank" class="text-p font-semibold underline">WhatsApp (${esc(phonePretty)})</a> if you have any doubt about course suitability before making payment.</li>
        </ul>
      `],
      ['transfer', '4. No Course Transfers or Cash Substitutions', `
        <p>Purchased courses and admissions are strictly <b>non-transferable</b> to another person, email ID or student account. Course fees cannot be exchanged for cash or adjusted against another product. Minor batch-timing adjustments (e.g., Morning to Evening) may be requested via Support and are granted solely at ${esc(brand)}'s discretion.</p>
      `],
      ['duplicate', '5. Technical Duplicate Payment / Failed Debit Exception', `
        <p>While completed purchases are strictly non-refundable, if a <b>bank, UPI or payment-gateway technical error</b> debits your account <b>twice for the exact same order</b> (or debits money without generating any order/access on our server):</p>
        <ul class="list-disc pl-5 space-y-1.5">
          <li>Notify us within <b>48 hours</b> of the transaction at <a href="mailto:${esc(email)}" class="text-p font-semibold underline">${esc(email)}</a> or WhatsApp <a href="https://wa.me/${esc(waNum)}" target="_blank" class="text-p font-semibold underline">${esc(phonePretty)}</a>.</li>
          <li>Provide your Registered Email/Mobile, Order details, Bank Statement/UPI Screenshot and both UTR / Transaction IDs.</li>
          <li>Upon verification with our bank / payment gateway that an actual duplicate or unfulfilled technical debit was received by ${esc(brand)}, only the verified <b>duplicate excess amount</b> will be reversed to the original payment source within <b>7 to 10 working days</b>.</li>
        </ul>
      `],
      ['wallet', '6. Branch / Franchise Center Prepaid Wallet Policy', `
        <p>Amounts deposited by an Authorized Branch Center into its ${esc(brand)} Prepaid Wallet are <b>strictly non-refundable and non-withdrawable</b>. Wallet balance remains available in the Branch's account solely for paying per-student HQ admission fees on the ${esc(brand)} platform. Once a student admission is submitted and the HQ fee is auto-deducted, that deduction is final and cannot be reversed.</p>
      `],
      ['chargeback', '7. Unauthorized Chargebacks & Disputes', `
        <p>Raising a false bank chargeback or UPI dispute after receiving course access, PDF downloads or admission documents constitutes a violation of our Terms & Conditions and will result in immediate revocation of course access, Student ID Card and Certificate, along with blacklisting from future enrollments.</p>
      `],
      ['support', '8. Billing & Payment Support', `
        <p>If your payment was successful and your course or wallet has not unlocked within our normal verification window, reach out to our Billing Desk — we are always happy to help resolve access issues promptly:</p>
        <div class="gci-legal-box">
          <div><b>Billing Support Email:</b> <a href="mailto:${esc(email)}" class="text-p font-semibold underline">${esc(email)}</a></div>
          <div><b>WhatsApp Helpdesk:</b> <a href="https://wa.me/${esc(waNum)}" target="_blank" class="text-p font-semibold underline">${esc(phonePretty)}</a> (Mon–Sat, 9 AM – 7 PM IST)</div>
          <div><b>Head Office:</b> ${esc(orgName)}, ${esc(addr)}</div>
        </div>
      `]
    ]
  }[k];

  const toc = SECTIONS.map(([id, title]) =>
    `<a href="#leg-${id}" onclick="event.preventDefault();const el=document.getElementById('leg-${id}');if(el)el.scrollIntoView({behavior:'smooth',block:'start'})" >${esc(title)}</a>`
  ).join('');

  const body = SECTIONS.map(([id, title, html]) =>
    `<article id="leg-${id}" class="gci-legal-art">
      <h2>${esc(title)}</h2>
      <div class="gci-legal-body">${html}</div>
    </article>`
  ).join('');

  return `${heroBand(
    META.h1,
    META.sub,
    `<div class="mt-5 flex flex-wrap items-center gap-2">${tabs}</div>
     <div class="mt-4 flex flex-wrap items-center gap-3 text-xs text-blue-100/90">
       <span class="gci-legal-badge"><span class="ms" style="font-size:15px">verified_user</span>${esc(META.badge)}</span>
       <span>Last Updated: <b>${esc(updated)}</b></span>
       <span>·</span>
       <span>Applies to <b>${esc(web)}</b></span>
     </div>`
  )}
  <section class="${sec} py-10">
    <div class="grid lg:grid-cols-12 gap-8 items-start">
      <aside class="lg:col-span-3 hidden lg:block">
        <div class="card p-4 gci-legal-toc">
          <div class="text-xs font-extrabold uppercase text-ov px-2.5 mb-2">On this page</div>
          <nav>${toc}</nav>
        </div>
      </aside>
      <div class="lg:col-span-9">
        <div class="card gci-legal-card">${body}</div>
      </div>
    </div>
  </section>`;
}
