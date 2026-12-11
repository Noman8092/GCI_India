/* Account views: auth forms, dashboard, profile, course player, certificate, verify */
const IN = 'w-full bg-cl px-4 py-3 rounded-lg outline-none focus:ring-2 focus:ring-pc text-sm';
const STATES = ['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Delhi NCR','Jammu & Kashmir','Ladakh','Chandigarh','Puducherry','Other'];
const ACC = ['admin', 'center', 'center-register', 'login', 'signup', 'forgot', 'reset', 'complete', 'dashboard', 'profile', 'learn', 'certificate', 'verify-certificate', 'admission', 'my-admission', 'mock-tests', 'mock-test', 'my-awards', 'support', 'my-batch', 'my-courses', 'my-certificates', 'my-fees', 'my-downloads', 'my-internship'];
const profileIncomplete = () => !/^[6-9]\d{9}$/.test((S.profile && S.profile.mobile) || '');
const pct = id => { const t = S.lids[id]; if (!t || !t.size) return 0; let n = 0; (S.prog[id] || new Set()).forEach(x => { if (t.has(x)) n++; }); return Math.round(n / t.size * 100); };
function videoEmbed(u) {
  u = (u || '').trim(); if (!u) return null; let m;
  if ((m = u.match(/^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/)) || (m = u.match(/^([\w-]{11})$/)))
    return `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0&modestbranding=1&playsinline=1`;
  if ((m = u.match(/^(?:https?:\/\/)?(?:www\.)?(?:player\.)?vimeo\.com\/(?:video\/)?(\d+)(?:\/([a-f0-9]+)|\?(?:.*&)?h=([a-f0-9]+))?/i))) {
    const h = m[2] || m[3]; return `https://player.vimeo.com/video/${m[1]}?${h ? 'h=' + h + '&' : ''}dnt=1`;
  }
  return null;
}
async function loadLessons(id) {
  const { data, error } = await sb.from('lessons').select('id,lesson_no,title,video_url,duration').eq('course_id', id).order('lesson_no').order('id');
  if (error) toast(friendly(error), 'err');
  S.lessons[id] = data || []; route();
}
async function loadOutline(id) {
  const box = $('#outline-body'); if (!box || !BACKEND) return;
  const { data, error } = await sb.rpc('course_outline', { p_course: id });
  if (error || !box.isConnected) return;
  if (!data.length) { box.innerHTML = '<p class="text-sm text-ov">Detailed curriculum will be published soon.</p>'; return; }
  $('#outline-count').textContent = `· ${data.length} lessons`;
  box.innerHTML = data.map(l => `<div class="flex justify-between gap-3 p-3 bg-cl rounded-lg text-sm"><span><b class="text-p mr-2">${l.lesson_no}.</b>${esc(l.title)}</span><span class="text-xs text-ov shrink-0">${esc(l.duration || '')}</span></div>`).join('');
}
const fmtDate = d => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
const spinner = () => `<div class="py-32 text-center text-ov"><span class="ms animate-spin" style="font-size:40px">progress_activity</span><p class="text-sm mt-2">Loading…</p></div>`;
const shell = inner => `<section class="max-w-md mx-auto px-4 py-12"><div class="card p-7">${inner}</div></section>`;
const msgBox = `<div id="msg" role="alert" aria-live="polite" hidden></div>`;
const field = (label, name, type, extra = '', val = '') => `<label class="text-sm font-semibold block">${label}<input name="${name}" type="${type}" ${extra} value="${esc(val)}" class="${IN} mt-1 font-normal" required></label>`;
const msgV = (title, text, href, label) => `<section class="max-w-lg mx-auto px-4 py-20 text-center"><div class="card p-8"><h1 class="text-2xl font-bold">${title}</h1><p class="text-ov mt-2">${text}</p><a href="${toPath(href)}" class="btn bp mt-5">${label}</a></div></section>`;

const STU_SHELL = ['dashboard', 'profile', 'mock-tests', 'mock-test', 'my-awards', 'my-admission', 'support', 'my-batch', 'my-courses', 'my-certificates', 'my-fees', 'my-downloads', 'my-internship'];
function accountView(a, b, x) {
  const v = accountViewInner(a, b, x);
  if (!STU_SHELL.includes(a) || !S.ready || !S.user) return v;
  if (a === 'mock-test' && typeof EXS !== 'undefined' && EXS.phase === 'run') return v;
  return stuShell(v, a);
}
function accountViewInner(a, b, x) {
  if (!S.ready) return spinner();
  if (!BACKEND) return msgV('Backend not configured', 'Add your Supabase URL and anon key in <code>js/config.js</code> (see README) to enable accounts.', '#/home', 'Back to Home');
  if (['admin', 'center', 'dashboard', 'profile', 'learn', 'certificate', 'mock-tests', 'mock-test', 'my-awards', 'support', 'my-batch', 'my-courses', 'my-certificates', 'my-fees', 'my-downloads', 'my-internship'].includes(a) && !S.user) {
    sessionStorage.setItem('gci_next', curHash()); setTimeout(() => go('#/login'), 0); return spinner();
  }
  if (['login', 'signup', 'forgot'].includes(a) && S.user) { setTimeout(() => go('#/dashboard'), 0); return spinner(); }
  if (a === 'complete' && !S.user) { setTimeout(() => go('#/login'), 0); return spinner(); }
  if (a === 'complete' && !profileIncomplete()) { setTimeout(() => go(sessionStorage.getItem('gci_next') || '#/dashboard'), 0); sessionStorage.removeItem('gci_next'); return spinner(); }
  if (['dashboard', 'learn', 'certificate'].includes(a) && profileIncomplete()) {
    if (!sessionStorage.getItem('gci_next')) sessionStorage.setItem('gci_next', curHash());
    setTimeout(() => go('#/complete'), 0); return spinner();
  }
  if (a === 'admission' || a === 'my-admission') { if (!withAdm()) return spinner(); return a === 'admission' ? admissionV() : myAdmissionV(); }
  if (a === 'my-downloads') { if (!withDownloads()) return spinner(); return downloadStudentView(); }
  if (a === 'my-internship') { if (!withIntern()) return spinner(); return internshipStudentView(); }
  if (a === 'my-fees') { if (!withFees()) return spinner(); return feeStudentView(); }
  if (a === 'my-batch') { if (!withBatch()) return spinner(); return batchStudentView(); }
  if (a === 'my-courses') return myCoursesV();
  if (a === 'my-certificates') return myCertsV();
  if (a === 'support') { if (!withSupport()) return spinner(); return supStudentV(); }
  if (['mock-tests', 'mock-test', 'my-awards'].includes(a)) { if (!withExam()) return spinner(); return examStudentView(a, b, x); }
  if (a === 'center') {
    if (!withCenter()) return spinner();
    return centerView(b, x);
  }
  if (a === 'center-register') {
    if (!withCenter()) return spinner();
    return centerRegisterView();
  }
  if (a === 'admin') {
    if (!window.adminView) { if (!accountView.loading) { accountView.loading = 1; const s = document.createElement('script'); s.src = '/js/admin.js?v=20261211.2'; s.onload = () => route(1); document.head.appendChild(s); } return spinner(); }
    return adminView(b, x);
  }
  return ({ login: authV, signup: authV, forgot: authV, reset: resetV, complete: completeV, dashboard: dashV, profile: profileV, learn: learnV, certificate: certV, 'verify-certificate': verifyV })[a](a, b, x);
}

/* admissions.js (+ qr.js, docs.css) are loaded only when needed */
function withCenter() {
  if (window.GCI_CTR) return true;
  if (!withCenter.loading) { withCenter.loading = 1; const s = document.createElement('script'); s.src = '/js/center.js?v=20261210.9'; s.onload = () => route(1); document.head.appendChild(s); }
  return false;
}
function withDownloads() {
  if (window.GCI_DL) return true;
  if (!withDownloads.loading) { withDownloads.loading = 1; const s = document.createElement('script'); s.src = '/js/downloads.js?v=20261209.8'; s.onload = () => route(1); document.head.appendChild(s); }
  return false;
}
function withIntern() {
  if (window.GCI_INT) return true;
  if (!withIntern.loading) { withIntern.loading = 1; const s = document.createElement('script'); s.src = '/js/internship.js?v=20261209.8'; s.onload = () => route(1); document.head.appendChild(s); }
  return false;
}
function withFees() {
  if (window.GCI_FEE) return true;
  if (!withFees.loading) { withFees.loading = 1; const s = document.createElement('script'); s.src = '/js/fees.js?v=20261209.8'; s.onload = () => route(1); document.head.appendChild(s); }
  return false;
}
function withBatch() {
  if (window.GCI_BAT) return true;
  if (!window.GCI_EXAM) { withExam(); return false; }
  if (!withBatch.loading) { withBatch.loading = 1; const s = document.createElement('script'); s.src = '/js/batches.js?v=20261209.8'; s.onload = () => route(1); document.head.appendChild(s); }
  return false;
}
function withSupport() {
  if (window.GCI_SUP) return true;
  if (!withSupport.loading) { withSupport.loading = 1; const s = document.createElement('script'); s.src = '/js/support.js?v=20261209.8'; s.onload = () => route(1); document.head.appendChild(s); }
  return false;
}
function contactRoute() { return withSupport() ? contactV() : spinner(); }
function withExam() {
  if (window.GCI_EXAM) return true;
  if (!withExam.loading) { withExam.loading = 1; const s = document.createElement('script'); s.src = '/js/exams.js?v=20261209.8'; s.onload = () => route(1); document.head.appendChild(s); }
  return false;
}
function withAdm() {
  if (window.GCI_ADM) return true;
  if (!withAdm.loading) {
    withAdm.loading = 1;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/css/docs.css?v=20261209.8'; document.head.appendChild(l);
    const s = document.createElement('script'); s.src = '/js/qr.js?v=20261209.8';
    s.onload = () => { const t = document.createElement('script'); t.src = '/js/admissions.js?v=20261210.8'; t.onload = () => route(1); document.head.appendChild(t); };
    document.head.appendChild(s);
  }
  return false;
}
function gciTogglePw(btn) {
  const inp = btn && btn.previousElementSibling;
  if (!inp) return;
  const show = inp.type === 'password';
  inp.type = show ? 'text' : 'password';
  const ic = btn.querySelector('.ms');
  if (ic) ic.textContent = show ? 'visibility_off' : 'visibility';
}
function pwField(label, name, extra) {
  return `<label class="text-sm font-semibold block">${label}<div class="gci-pw-wrap mt-1"><input name="${name}" type="password" required ${extra || ''} class="${IN} font-normal"><button type="button" class="gci-pw-eye" onclick="gciTogglePw(this)" aria-label="Toggle password"><span class="ms" style="font-size:20px">visibility</span></button></div></label>`;
}
function authSplit(kind, formHtml) {
  const isLogin = kind === 'login';
  const isForgot = kind === 'forgot';
  const next = sessionStorage.getItem('gci_next') || '';
  const isCenterFlow = next.indexOf('/center') === 0;
  const perks = isCenterFlow ? [
    ['store', '<b>Dedicated Branch Panel</b> — Manage admissions, batches, attendance, fees &amp; exams privately.'],
    ['badge', '<b>University-Style Branded Docs</b> — Your Branch Name on ID Cards, Certificates &amp; Admission Forms.'],
    ['payments', '<b>Direct UPI &amp; Razorpay</b> — Collect course fees directly into your branch bank account.'],
    ['verified', '<b>HQ Affiliated Network</b> — Official Center Code &amp; lifetime online QR verification.']
  ] : [
    ['translate', '<b>Hindi &amp; English Practical Classes</b> — Learn CCC, O Level, Excel, Web Dev &amp; E-Commerce easily.'],
    ['workspace_premium', '<b>QR-Verified Certificates</b> — Instant digital Student ID Card &amp; verifiable completion certificate.'],
    ['live_tv', '<b>Free Live Doubt Sessions</b> — Interactive mentor classes, mock tests &amp; PDF study notes.'],
    ['groups', '<b>15,000+ Learners Across India</b> — Trusted skill-training platform by Global Computer Institute.']
  ];
  const tabs = !isForgot ? `<div class="gci-auth-tabs"><a href="/login" class="gci-auth-tab ${isLogin ? 'is-on' : ''}">Log in</a><a href="/signup" class="gci-auth-tab ${!isLogin ? 'is-on' : ''}">Create Account</a></div>` : '';
  return `<section class="gci-auth-wrap"><div class="gci-auth-card">
    <div class="gci-auth-left">
      <div>
        <span class="gci-auth-badge"><span class="ms" style="font-size:15px">${isCenterFlow ? 'store' : 'school'}</span> ${isCenterFlow ? 'GCI India Branch Partner Portal' : 'Global Computer Institute · GCI India'}</span>
        <h2 class="text-2xl sm:text-3xl font-extrabold mt-4 leading-tight">${isCenterFlow ? 'Grow Your Computer Institute with GCI India' : (isLogin ? 'Welcome Back to Your Learning Hub' : 'Start Building Job-Ready Skills Today')}</h2>
        <p class="text-sm mt-2.5" style="color:#cbd5e1">${isCenterFlow ? 'Sign in to access your Center Admin Panel or create an account to apply for an official GCI India Branch.' : 'One account for all your courses, admission documents, mock tests, live classes &amp; verified certificates.'}</p>
        <div class="gci-auth-perks">${perks.map(p => `<div class="gci-auth-perk"><span class="ms">${p[0]}</span><div>${p[1]}</div></div>`).join('')}</div>
      </div>
      <div class="mt-7 pt-4" style="border-top:1px solid rgba(255,255,255,.15);font-size:12.5px;color:#cbd5e1">
        ${isCenterFlow
          ? 'Looking for Student Login? <a href="/login" onclick="sessionStorage.removeItem(\'gci_next\')" style="color:#fff;font-weight:700;text-decoration:underline">Switch to Student Portal →</a>'
          : 'Own a Computer Institute? <a href="/center-register" style="color:#fff;font-weight:700;text-decoration:underline">Center Login / Apply as Branch →</a>'}
      </div>
    </div>
    <div class="gci-auth-right">${tabs}${formHtml}</div>
  </div></section>`;
}
function authV(kind) {
  const gIcon = `<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.7-.4-3.9z"/></svg>`;
  const google = `<button type="button" onclick="googleLogin()" class="gci-gbtn">${gIcon}<span>Continue with Google</span></button><div class="flex items-center gap-3 my-4 text-xs text-ov"><span class="flex-1 h-px bg-slate-200"></span><span>or continue with email</span><span class="flex-1 h-px bg-slate-200"></span></div>`;
  if (kind === 'login') return authSplit('login', `<h1 class="text-2xl font-extrabold">Log in to GCI India</h1><p class="text-sm text-ov mt-1 mb-5">Enter your email and password to continue.</p>${google}
    <form onsubmit="doLogin(event)" class="flex flex-col gap-3.5">${field('Email address', 'email', 'email', 'autocomplete="email" placeholder="you@example.com"')}${pwField('Password', 'pw', 'autocomplete="current-password" placeholder="Enter your password"')}${msgBox}<button type="submit" class="btn bp py-3.5 text-sm font-bold">Log in →</button></form>
    <div class="flex justify-between items-center text-sm mt-4"><a class="text-p font-semibold hover:underline" href="/forgot">Forgot password?</a><a class="text-p font-semibold hover:underline" href="/signup">New here? Create account</a></div>`);
  if (kind === 'signup') {
    const qCtr = (new URLSearchParams(location.search).get('center') || '').trim().toUpperCase();
    if (qCtr) { try { sessionStorage.setItem('gci_ref_center', qCtr); } catch (_) {} }
    const refCtr = qCtr || (sessionStorage.getItem('gci_ref_center') || '');
    return authSplit('signup', `<h1 class="text-2xl font-extrabold">Create your free account</h1><p class="text-sm text-ov mt-1 mb-4">Your full name will be printed on your certificate.</p>${refCtr ? `<div class="mb-4 p-3 rounded-xl bg-teal-50 text-xs text-t font-bold border border-teal-200">Joining under Branch Code: <span class="font-mono">${esc(refCtr)}</span></div>` : ''}${google}
    <form onsubmit="doSignup(event)" class="flex flex-col gap-3">${field('Full name', 'fullname', 'text', 'autocomplete="name" maxlength="100" placeholder="e.g. Mohd Asad"')}<div class="grid sm:grid-cols-2 gap-3">${field('Email address', 'email', 'email', 'autocomplete="email" placeholder="you@example.com"')}${field('Mobile number', 'mobile', 'tel', 'autocomplete="tel" inputmode="numeric" maxlength="14" placeholder="10-digit number"')}</div>
    <label class="text-sm font-semibold block">Branch / Center Code <span class="text-xs font-normal text-ov">(optional)</span><input name="center_code" type="text" maxlength="30" placeholder="e.g. GCI-BR-001" value="${esc(refCtr)}" style="text-transform:uppercase" class="${IN} mt-1 font-normal"></label>
    <div class="grid sm:grid-cols-2 gap-3">${pwField('Password (min 8 chars)', 'pw', 'autocomplete="new-password" minlength="8" placeholder="Min 8 characters"')}${pwField('Confirm password', 'pw2', 'autocomplete="new-password" placeholder="Re-enter password"')}</div>${msgBox}<button type="submit" class="btn bp py-3.5 text-sm font-bold mt-1">Create Free Account →</button></form>
    <p class="text-xs text-ov mt-4 text-center">By signing up, you agree to our <a class="underline font-semibold" href="/terms-and-conditions/">Terms</a> &amp; <a class="underline font-semibold" href="/privacy-policy/">Privacy Policy</a>. Already have an account? <a class="text-p font-bold underline" href="/login">Log in</a></p>`);
  }
  return authSplit('forgot', `<h1 class="text-2xl font-extrabold">Reset your password</h1><p class="text-sm text-ov mt-1 mb-5">Enter your registered email and we will send you a password reset link.</p>
    <form onsubmit="doForgot(event)" class="flex flex-col gap-3.5">${field('Email address', 'email', 'email', 'autocomplete="email" placeholder="you@example.com"')}${msgBox}<button type="submit" class="btn bp py-3.5 text-sm font-bold">Send reset link</button></form>
    <p class="text-sm mt-5 text-center"><a class="text-p font-semibold underline" href="/login">← Back to Log in</a></p>`);
}

function resetV() {
  if (!S.user) return msgV('Link expired', 'This password reset link is invalid or has expired.', '#/forgot', 'Request a new link');
  return shell(`<h1 class="text-2xl font-extrabold mb-4">Set a new password</h1><form onsubmit="doReset(event)" class="flex flex-col gap-3">${field('New password', 'pw', 'password', 'autocomplete="new-password" minlength="8"')}${field('Confirm password', 'pw2', 'password', 'autocomplete="new-password"')}${msgBox}<button type="submit" class="btn bp py-3">Update password</button></form>`);
}

function completeV() {
  const p = S.profile || {};
  return shell(`<h1 class="text-2xl font-extrabold">Complete your profile</h1><p class="text-sm text-ov mt-1 mb-4">Just one more step. Please add your mobile number so our team can contact you about your courses and certificates.</p>
  <form data-complete="1" onsubmit="saveProfile(event)" class="flex flex-col gap-3">${field('Full name (printed on certificate)', 'fullname', 'text', 'maxlength="100" autocomplete="name"', p.full_name || '')}
  ${field('Mobile number', 'mobile', 'tel', 'inputmode="numeric" maxlength="14" autocomplete="tel" placeholder="10-digit number"', p.mobile || '')}
  <label class="text-sm font-semibold block">State<select name="state" class="${IN} mt-1 font-normal"><option value="">Select state</option>${STATES.map(s => `<option ${p.state === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
  ${msgBox}<button type="submit" class="btn bp py-3">Save & continue</button></form>
  <p class="text-xs text-ov mt-4 text-center">Your number is used only to contact you about your learning. <button onclick="logout()" class="text-p font-semibold">Logout</button></p>`);
}

function courseRow(id) {
  const c = C.find(x => x.id === id), p = pct(id), cert = S.certs.find(k => k.course_id === id), nl = (S.lids[id] && S.lids[id].size) || 0;
  if (!c) return `<div class="cc"><div class="rounded-lg border border-slate-200 bg-c flex items-center justify-center text-ov" style="height:110px"><span class="ms" style="font-size:40px">menu_book</span></div><h3 class="font-bold leading-snug mt-2">Course #${id}</h3><p class="text-xs text-ov mt-1">Details are still loading or this course is not published.</p><div class="h-1.5 bg-ch rounded-full overflow-hidden mt-2"><div class="h-full bg-t" style="width:${p}%"></div></div><a href="/learn/${id}" class="btn bd w-full mt-3">${p ? 'Continue learning' : 'Open course'}</a></div>`;
  const act = cert ? `<a href="/certificate/${cert.id}" class="btn bs w-full mt-3">🏅 View certificate</a>` : p === 100 ? `<button onclick="claimCert(${id})" class="btn bp w-full mt-3">Get certificate</button>` : `<a href="/learn/${id}" class="btn bd w-full mt-3">${p ? 'Continue learning' : 'Start course'}</a>`;
  return `<div class="cc">${thumb(c, 'rounded-lg border border-slate-200')}<h3 class="font-bold leading-snug mt-2 line-clamp-2">${c.t}</h3><p class="text-xs text-ov mt-1">${nl ? nl + ' lessons' : 'Lessons coming soon'}</p><div class="h-1.5 bg-ch rounded-full overflow-hidden mt-2"><div class="h-full bg-t" style="width:${p}%"></div></div><p class="text-xs font-bold mt-1">${p}% complete</p>${act}</div>`;
}
/* Admission pipeline tracker: Application ID -> Payment -> Verification -> Approved -> Course unlocked */
function admTracker(a, enrolled) {
  const pay = a.payment_status, ok = a.status === 'approved', rej = a.status === 'rejected';
  const steps = [
    ['Application ID', 'done', a.application_no],
    ['Payment', pay === 'unpaid' ? 'now' : pay === 'rejected' ? 'bad' : 'done', pay === 'unpaid' ? 'Pay now' : pay === 'rejected' ? 'Not received' : 'Submitted'],
    ['Verification', pay === 'verified' ? 'done' : pay === 'submitted' ? 'now' : pay === 'rejected' ? 'bad' : 'wait', pay === 'verified' ? 'Verified' : pay === 'submitted' ? 'In progress' : pay === 'rejected' ? 'Pay again' : 'Waiting'],
    ['Admission', rej ? 'bad' : ok ? 'done' : 'wait', rej ? 'Rejected' : ok ? 'Approved' : 'Pending'],
    ['Course', enrolled ? 'done' : 'wait', enrolled ? 'Unlocked' : 'Locked']
  ];
  const col = { done: 'background:#d1fae5;color:#065f46', now: 'background:#fef3c7;color:#92400e', bad: 'background:#fee2e2;color:#991b1b', wait: 'background:#f1f5f9;color:#64748b' };
  const ic = { done: '✔', now: '●', bad: '✖', wait: '○' };
  return `<div class="flex flex-wrap gap-2 mt-3">${steps.map((s, i) => `<div style="${col[s[1]]};border-radius:10px;padding:6px 10px;min-width:104px"><div style="font-size:11px;font-weight:700">${i + 1}. ${s[0]}</div><div style="font-size:12px;font-weight:600">${ic[s[1]]} ${esc(s[2])}</div></div>`).join('')}</div>`;
}
function admPayNow(cid) {
  if (!cid) return go('/courses/');
  if (!cart.includes(cid)) cart.push(cid); upd();
  checkoutOpen = false; go('/cart'); setTimeout(() => pay(), 60);
}
function dashAdmissions() {
  const L = (S.adms || []); if (!L.length) return '';
  return `<div><h2 class="text-2xl font-bold mb-4">My Admissions</h2><div class="flex flex-col gap-3">${L.map(a => {
    const enrolled = a.course_id ? S.enr.has(+a.course_id) : a.status === 'approved', needPay = a.status !== 'rejected' && (a.payment_status === 'unpaid' || a.payment_status === 'rejected');
    return `<div class="card p-4"><div class="flex flex-wrap items-start justify-between gap-3"><div class="min-w-0"><b>${esc(a.course_title)}</b><div class="text-xs text-ov mt-0.5">Student / Application ID: <b class="font-mono">${esc(a.application_no)}</b></div></div>
     <div class="flex flex-wrap gap-2">${needPay && a.course_id ? `<button class="btn bp" onclick="admPayNow(${+a.course_id})">${a.payment_status === 'rejected' ? 'Pay again' : 'Pay now'}</button>` : ''}<a class="btn bs" href="/my-admission?no=${encodeURIComponent(a.application_no)}">${a.status === 'approved' ? 'ID card & documents' : 'Application form'}</a></div></div>${admTracker(a, enrolled)}</div>`;
  }).join('')}</div></div>`;
}
function dashV() {
  const first = esc(((S.profile && S.profile.full_name) || S.user.email).split(' ')[0]), ids = [...S.enr], lessons = Object.values(S.prog).reduce((n, s) => n + s.size, 0);
  const stat = (i, n, l) => `<div class="card p-4 flex items-center gap-3"><span class="ms text-p text-3xl">${i}</span><div><b class="text-2xl block leading-none">${n}</b><span class="text-xs text-ov">${l}</span></div></div>`;
  const free = C.filter(c => !c.p && !S.enr.has(c.id));
  return `<section class="bg-[#1c1d1f] text-white py-10"><div class="${sec}"><h1 class="text-3xl font-extrabold">My learning</h1><p class="text-slate-300 mt-1">Welcome back, ${first} 👋</p></div></section>
  <section class="${sec} py-8 flex flex-col gap-8"><div class="grid sm:grid-cols-3 gap-4">${stat('menu_book', ids.length, 'Courses enrolled')}${stat('task_alt', lessons, 'Lessons completed')}${stat('workspace_premium', S.certs.length, 'Certificates earned')}</div>
  ${dashAdmissions()}
  <div class="grid sm:grid-cols-2 gap-4"><a href="/mock-tests" class="card p-5 flex items-center gap-4"><span class="ms text-p" style="font-size:40px">quiz</span><div><b class="text-lg block">My mock tests</b><span class="text-sm text-ov">Practice tests sent by your teacher</span></div></a><a href="/my-awards" class="card p-5 flex items-center gap-4"><span class="ms" style="font-size:40px;color:#f59e0b">military_tech</span><div><b class="text-lg block">My awards</b><span class="text-sm text-ov">Recognition you have earned</span></div></a></div>
  <div><h2 class="text-2xl font-bold mb-4">My Courses</h2>${ids.length ? `<div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">${ids.map(courseRow).join('')}</div>` : `<div class="card p-8 text-center text-ov">You haven’t enrolled in any course yet.<br><a href="/courses/" class="btn bp mt-4">Browse courses</a></div>`}
  <p class="text-xs text-ov mt-3">Bought a paid course? Access is activated by our team after payment confirmation. <a class="text-p font-semibold" target="_blank" href="https://wa.me/919932295992">Message us on WhatsApp</a> if it doesn’t show up.</p></div>
  ${(S.orders || []).filter(o => o.status !== 'paid').length ? `<div><h2 class="text-2xl font-bold mb-4">My Course Orders</h2><div class="flex flex-col gap-3">${(S.orders || []).filter(o => o.status !== 'paid').map(o => {
    const isPend = o.status === 'pending';
    const wa = `https://wa.me/919932295992?text=${encodeURIComponent(`Hello GCI India, I paid ${m(o.amount)} for ${o.course_titles}. UTR: ${o.utr}.`)}`;
    return `<div class="card p-4 flex flex-wrap items-start justify-between gap-3" style="background:${isPend ? '#fffbeb' : '#fef2f2'}"><div class="min-w-0"><b>${esc(o.course_titles || 'Course order')}</b><div class="text-sm mt-1">Amount: <b>${m(o.amount)}</b>${o.coupon_code ? ` <span class="text-xs text-t font-bold">(Coupon ${esc(o.coupon_code)} −${m(o.discount)})</span>` : ''} · UTR: <b>${esc(o.utr)}</b></div>${o.admin_note ? `<p class="text-xs text-red-700 mt-1">Note: ${esc(o.admin_note)}</p>` : ''}<p class="text-xs text-ov mt-1">${isPend ? 'Payment is being verified. Courses will unlock automatically once approved.' : 'Payment could not be verified. Please contact us on WhatsApp or try again.'}</p></div><div class="flex flex-wrap items-center gap-2"><span class="text-xs font-bold px-3 py-1 rounded-full" style="${isPend ? 'background:#fef3c7;color:#92400e' : 'background:#fee2e2;color:#991b1b'}">${o.status.toUpperCase()}</span><a href="${wa}" data-wa-direct target="_blank" rel="noopener" class="btn bs text-xs">WhatsApp</a>${isPend ? `<button onclick="cancelCourseOrder(${o.id})" class="btn bs text-xs text-red-700">Cancel</button>` : ''}</div></div>`;
  }).join('')}</div></div>` : ''}
  ${free.length ? `<div><h2 class="text-2xl font-bold mb-4">Start learning free</h2><div class="grid md:grid-cols-2 lg:grid-cols-3 gap-5">${free.map(cardH).join('')}</div></div>` : ''}
  ${S.certs.length ? `<div><h2 class="text-2xl font-bold mb-4">My Certificates</h2><div class="grid sm:grid-cols-2 gap-3">${S.certs.map(k => `<a href="/certificate/${k.id}" class="card p-4 hover:shadow-lg flex gap-3 items-center"><span class="ms text-amber-500 text-4xl">workspace_premium</span><div><b class="block">${esc((C.find(c => c.id === k.course_id) || {}).t || 'Course')}</b><span class="text-xs text-ov">${esc(k.roll_no)} · ${fmtDate(k.issued_at)}</span></div></a>`).join('')}</div></div>` : ''}</section>`;
}

function profileV() {
  const p = S.profile || {};
  return `<section class="max-w-xl mx-auto px-4 py-10"><h1 class="text-3xl font-extrabold mb-5">My Profile</h1><div class="card p-6"><form onsubmit="saveProfile(event)" class="flex flex-col gap-4">
  ${field('Full name (printed on certificate)', 'fullname', 'text', 'maxlength="100"', p.full_name || '')}
  <label class="text-sm font-semibold block">Email<input value="${esc(S.user.email)}" disabled class="${IN} mt-1 font-normal opacity-60"></label>
  ${field('Mobile number', 'mobile', 'tel', 'inputmode="numeric" maxlength="14"', p.mobile || '')}
  <label class="text-sm font-semibold block">State<select name="state" class="${IN} mt-1 font-normal"><option value="">Select state</option>${STATES.map(s => `<option ${p.state === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
  ${msgBox}<button type="submit" class="btn bp py-3">Save changes</button></form></div>
  <div class="card p-6 mt-5 flex items-center justify-between gap-3 flex-wrap"><div><b>Password</b><p class="text-xs text-ov">We’ll email you a secure link to change it.</p></div><button onclick="sendResetLink()" class="btn bs">Send reset link</button></div></section>`;
}

function learnV(a, idStr, lidStr) {
  const id = +idStr, c = C.find(x => x.id === id);
  if (!c) return msgV('Course not found', 'This course does not exist.', '#/courses', 'Browse courses');
  if (!S.enr.has(id)) return msgV('You are not enrolled yet', c.p ? 'This is a paid course. After your payment is confirmed, our team will unlock it for you.' : 'Enroll for free to start learning.', '/course/' + c.slug + '/', 'View course');
  if (!S.lessons[id]) { if (!S.ll[id]) { S.ll[id] = 1; loadLessons(id); } return spinner(); }
  const L = S.lessons[id];
  if (!L.length) return msgV('Lessons coming soon', 'Our team is uploading the lessons for this course. Please check back shortly.', '#/dashboard', 'Back to Dashboard');
  const done = S.prog[id] || new Set(), cur = L.find(l => l.id === +lidStr) || L.find(l => !done.has(l.id)) || L[0];
  const i = L.indexOf(cur), isDone = done.has(cur.id), all = L.every(l => done.has(l.id)), cert = S.certs.find(k => k.course_id === id), nxt = L[i + 1], emb = videoEmbed(cur.video_url);
  const video = emb ? `<iframe class="w-full aspect-video rounded-xl bg-black" src="${emb}" title="${esc(cur.title)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
    : `<div class="w-full aspect-video rounded-xl bg-gradient-to-br from-p to-tc text-white flex flex-col items-center justify-center"><span class="ms" style="font-size:64px">play_circle</span><p class="mt-2 text-sm opacity-90">Video for this lesson will be available soon</p></div>`;
  return `<div class="bg-[#1c1d1f] text-white"><div class="${sec} py-4 flex items-center justify-between gap-4"><div class="min-w-0"><a href="/dashboard" class="text-xs text-violet-300 font-bold">← My learning</a><h1 class="text-lg font-bold truncate">${c.t}</h1></div><span class="text-sm font-bold shrink-0">${pct(id)}% complete</span></div></div><section class="${sec} py-6">
  <div class="grid lg:grid-cols-12 gap-6 mt-5 items-start"><div class="lg:col-span-8 flex flex-col gap-4">${video}
  <div class="card p-5"><span class="text-xs font-bold text-t uppercase">Lesson ${i + 1} of ${L.length}${cur.duration ? ' · ' + esc(cur.duration) : ''}</span><h2 class="text-xl font-bold mt-1">${esc(cur.title)}</h2><p class="text-sm text-ov mt-2">Watch the lecture, practise along, then mark the lesson complete to track your progress.</p>
  <div class="flex flex-wrap gap-3 mt-4"><button onclick="toggleLesson(${id},${cur.id},${nxt ? nxt.id : 0})" class="btn ${isDone ? 'bs' : 'bp'}">${isDone ? '✔ Completed (click to undo)' : 'Mark as complete'}</button>
  ${i > 0 ? `<a href="/learn/${id}/${L[i - 1].id}" class="btn bs">← Previous</a>` : ''}${nxt ? `<a href="/learn/${id}/${nxt.id}" class="btn bs">Next →</a>` : ''}</div></div>
  ${all ? `<div class="card p-5 bg-teal-50 flex flex-wrap gap-3 items-center justify-between"><div><b class="text-t">🎉 Course completed!</b><p class="text-sm text-ov">${cert ? 'Your certificate is ready.' : 'Claim your verified certificate.'}</p></div>${cert ? `<a href="/certificate/${cert.id}" class="btn bp">View certificate</a>` : `<button onclick="claimCert(${id})" class="btn bp">Get my certificate</button>`}</div>` : ''}</div>
  <aside class="lg:col-span-4 card p-4"><div class="flex justify-between text-sm font-bold mb-2"><span>Course progress</span><span>${pct(id)}%</span></div><div class="h-2 bg-ch rounded-full overflow-hidden mb-4"><div class="h-full bg-t" style="width:${pct(id)}%"></div></div>
  <div class="flex flex-col gap-1 max-h-[65vh] overflow-y-auto">${L.map((l, k) => `<a href="/learn/${id}/${l.id}" class="flex gap-3 items-center p-3 rounded-lg text-sm ${l.id === cur.id ? 'on font-semibold' : 'hover:bg-c'}"><span class="ms ${done.has(l.id) ? 'text-t' : 'text-slate-300'}">${done.has(l.id) ? 'check_circle' : 'radio_button_unchecked'}</span><span class="flex-1">${k + 1}. ${esc(l.title)}</span>${l.duration ? `<span class="text-xs text-ov">${esc(l.duration)}</span>` : ''}</a>`).join('')}</div>${notesBlock(id)}</aside></div></section>`;
}

function certV(a, id) {
  const k = S.certs.find(x => x.id === id);
  if (!k) return msgV('Certificate not found', 'We couldn’t find this certificate in your account.', '#/dashboard', 'Go to Dashboard');
  const c = C.find(x => x.id === k.course_id);
  return `<section class="max-w-3xl mx-auto px-4 py-8"><div class="flex justify-between items-center mb-4 noprint"><a href="/dashboard" class="text-p text-sm font-semibold">← Dashboard</a><button onclick="window.print()" class="btn bp">🖨 Print / Save as PDF</button></div>
  <div class="bg-white p-3 shadow-xl" style="border:6px double #2457d6"><div class="p-8 md:p-12 text-center" style="border:2px solid #c9a227">
  <div class="font-extrabold text-p text-2xl tracking-wide">GCI INDIA</div><div class="text-xs tracking-[.3em] text-ov mt-1">GLOBAL COMPUTER INSTITUTE</div>
  <h1 class="text-3xl md:text-4xl font-extrabold mt-8" style="font-family:Georgia,serif">Certificate of Completion</h1><p class="mt-6 text-ov">This is to certify that</p>
  <p class="text-3xl md:text-4xl font-bold text-p mt-3 break-words" style="font-family:Georgia,serif">${esc(k.student_name)}</p><p class="mt-5 text-ov">has successfully completed the course</p><p class="text-xl md:text-2xl font-bold mt-2">${c ? c.t : ''}</p>
  <div class="flex flex-wrap justify-between gap-4 mt-10 text-sm text-left"><div><span class="text-ov text-xs block">Roll / Certificate No.</span><b>${esc(k.roll_no)}</b></div><div class="sm:text-right"><span class="text-ov text-xs block">Date of issue</span><b>${fmtDate(k.issued_at)}</b></div></div>
  <p class="text-xs text-ov mt-8">Verify this certificate at ${esc(base())}verify-certificate/</p></div></div></section>`;
}

function verifyV() {
  const qid = new URLSearchParams(location.search).get('id'); if (qid) setTimeout(() => { const f = $('#vr2'); if (f) verifyCert(qid, '#vr2'); }, 0);
  return `<section class="max-w-lg mx-auto px-4 py-14"><div class="card p-7"><h1 class="text-2xl font-extrabold">Verify a Certificate</h1><p class="text-sm text-ov mt-1 mb-4">Enter the roll / certificate number printed on the certificate.</p>
  <form onsubmit="event.preventDefault();verifyCert(this.elements.roll.value,'#vr2')" class="flex gap-2"><input name="roll" class="${IN}" placeholder="Student ID or Certificate ID" value="${esc(qid || '')}" required><button class="btn bp">Verify</button></form><div id="vr2" role="status" hidden class="mt-4"></div></div></section>`;
}

boot();

async function cancelCourseOrder(id) {
  if (!confirm('Cancel this pending order? You can submit a new UTR from Cart.')) return;
  const { error } = await sb.from('gci_course_orders').delete().eq('id', id);
  if (error) return toast(friendly(error), 'err');
  S.orders = (S.orders || []).filter(o => o.id !== id);
  toast('Order cancelled.'); route(1);
}

/* ---------- Student shell: same sidebar layout as the admin panel ---------- */
const STU_MENU = [
  { sec: 'Main' },
  ['Dashboard', 'dashboard', '/dashboard', /^\/dashboard/],
  ['Browse courses', 'travel_explore', '/courses/', null],
  { sec: 'Learning' },
  ['My courses', 'menu_book', '/my-courses', /^\/my-courses/],
  ['My certificates', 'workspace_premium', '/my-certificates', /^\/my-certificates/],
  ['My batch & attendance', 'event_available', '/my-batch', /^\/my-batch/],
  ['My fees', 'payments', '/my-fees', /^\/my-fees/],
  ['Downloads', 'download', '/my-downloads', /^\/my-downloads/],
  ['Internship', 'work', '/my-internship', /^\/my-internship/],
  ['My mock tests', 'quiz', '/mock-tests', /^\/mock-tests?(\/|$)/],
  ['My awards', 'military_tech', '/my-awards', /^\/my-awards/],
  ['My admission', 'assignment_ind', '/my-admission', /^\/my-admission/],
  { sec: 'Account' },
  ['My profile', 'person', '/profile', /^\/profile/]
];
function stuShell(inner, a) {
  window.__shell = 1; document.body.classList.add('adm-on');
  const p = pathOf(), name = (S.profile && S.profile.full_name) || (S.user && S.user.email) || 'Student';
  const ini = name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'S';
  const items = STU_MENU.map(it => it.sec ? `<div class="adm-lab">${it.sec}</div>` : `<a class="adm-it ${it[3] && it[3].test(p) ? 'on' : ''}" href="${it[2]}"><span class="ms">${it[1]}</span><span class="adm-t">${it[0]}</span></a>`).join('');
  return `<div class="adm-top"><button class="adm-burger" aria-label="Menu" onclick="document.body.classList.toggle('adm-menu')"><span class="ms">menu</span></button>
    <a href="/dashboard" class="adm-brand"><span class="ms">school</span>GCI India <small>STUDENT</small></a><span class="adm-sp"></span>
    <a class="adm-tl" href="/" ><span class="ms">home</span><span class="t">Home</span></a></div>
    <aside class="adm-side" id="adm-side"><div class="adm-prof"><div class="adm-av">${esc(ini)}</div><div><b>${esc(name)}</b><small>Student</small></div></div>${items}
    <div class="adm-lab">Help</div><a class="adm-it ${/^\/support/.test(p) ? 'on' : ''}" href="/support"><span class="ms">support_agent</span><span class="adm-t">Help & Support</span></a>
    <div class="adm-it" onclick="logout()"><span class="ms">logout</span><span class="adm-t">Logout</span></div></aside>
    <div class="adm-ov" onclick="document.body.classList.remove('adm-menu')"></div>
    <main class="adm-main" onclick="document.body.classList.remove('adm-menu')"><div class="adm-body">${inner}</div></main>`;
}

/* ---------- Student: My courses and My certificates pages ---------- */
function myCoursesV() {
  const ids = [...S.enr];
  return `<section class="exs-hero"><div class="${sec}"><h1>My courses</h1><p>Continue where you stopped.</p></div></section><section class="${sec} py-8">${ids.length ? `<div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">${ids.map(courseRow).join('')}</div>` : `<div class="card p-8 text-center text-ov">You haven’t enrolled in any course yet.<br><a href="/courses/" class="btn bp mt-4">Browse courses</a></div>`}
  <p class="text-xs text-ov mt-4">Bought a paid course? Access is activated after payment is verified. If it does not show up, ask in <a class="text-p font-semibold" href="/support">Help &amp; Support</a>.</p></section>`;
}
function myCertsV() {
  const title = id => { const c = C.find(x => x.id === id); return c ? c.t : 'Course #' + id; };
  const ready = [...S.enr].filter(id => pct(id) === 100 && !S.certs.find(k => k.course_id === id));
  const done = S.certs.map(k => `<div class="card p-5 flex items-center gap-4"><span class="ms" style="font-size:44px;color:#f59e0b">workspace_premium</span><div class="min-w-0 flex-1"><b>${esc(title(k.course_id))}</b><div class="text-xs text-ov mt-1">Certificate of completion</div></div><a href="/certificate/${k.id}" class="btn bp">View</a></div>`).join('');
  const rd = ready.map(id => `<div class="card p-5 flex items-center gap-4" style="background:#ecfdf5"><span class="ms" style="font-size:44px;color:#10b981">emoji_events</span><div class="min-w-0 flex-1"><b>${esc(title(id))}</b><div class="text-xs text-ov mt-1">You completed 100%. Your certificate is ready to claim.</div></div><button class="btn bp" onclick="claimCert(${id})">Get certificate</button></div>`).join('');
  return `<section class="exs-hero"><div class="${sec}"><h1>My certificates</h1><p>Your completion certificates, verifiable online.</p></div></section><section class="${sec} py-8 flex flex-col gap-4">${rd}${done || (rd ? '' : '<div class="card p-8 text-center text-ov">No certificate yet. Finish 100% of a course to earn one. 🎓<br><a href="/my-courses" class="btn bp mt-4">Go to my courses</a></div>')}</section>`;
}
