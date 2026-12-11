/* GCI India: Multi-Branch / Franchise Center System.
   Handles:
   1. Public / Logged-in Center Application (/center-register)
   2. Center Admin Panel (/center, /center/*) with strict branch-only data isolation
   3. HQ Super Admin Center Management (/admin/centers, /admin/center/*, /admin/center-view/*)
   Needs supabase/020_centers_branches.sql. */
window.GCI_CTR = true;

/* Shared mode helpers used by admin.js, admissions.js, batches.js, fees.js, exams.js, downloads.js, support.js */
window.admBase = () => (window.__admMode === 'center' ? '/center' : '/admin');
window.admCenterId = () => (window.__admMode === 'center' && S.center && S.center.status === 'approved' ? S.center.id : null);

/* Ensure shared helpers exist even when Center Admin loads /center without loading admin.js */
if (typeof window.A === 'undefined') {
  window.A = { courses: null, counts: {}, lessons: {}, busy: false, newAdm: 0, newSup: 0, newCtr: 0 };
}
if (typeof window.lbl !== 'function') {
  window.lbl = (t, inner, hint) => `<label class="block text-sm font-semibold">${t}${inner}${hint ? `<span class="block text-xs font-normal text-ov mt-1">${hint}</span>` : ''}</label>`;
}
if (typeof window.inp !== 'function') {
  window.inp = (name, val, extra = '') => `<input name="${name}" value="${esc(val ?? '')}" ${extra} class="${IN} mt-1 font-normal">`;
}
if (typeof window.area !== 'function') {
  window.area = (name, val, rows = 3, extra = '') => `<textarea name="${name}" rows="${rows}" ${extra} class="${IN} mt-1 font-normal">${esc(val ?? '')}</textarea>`;
}
if (typeof window.bar !== 'function') {
  window.bar = (title, right = '') => `<div class="adm-head"><div><div class="adm-crumb"><a href="${admBase()}">Dashboard</a><span>›</span><span>${title}</span></div><h1>${title}</h1></div><div class="adm-act">${String(right).replace(/bg-white text-black/g, 'bp')}</div></div>`;
}

const CTR = {
  list: null, busy: false, tab: 'pending', q: '', err: '',
  view: {}, viewBusy: {},
  dash: null, dashBusy: false,
  stu: null, stuBusy: false, stuQ: '',
  cord: null, cordBusy: false, cordFilter: 'pending',
  wreqs: null, wreqsBusy: false, wreqTab: 'pending',
  wtxns: null, wtxnsBusy: false,
  sc: 0
};
const ctrErr = e => /relation|does not exist|schema cache|gci_center/i.test((e && e.message) || '')
  ? 'Center tables are missing. Run supabase/020_centers_branches.sql in Supabase → SQL Editor.'
  : friendly(e);

const CTR_ST = {
  pending: ['Pending Approval', 'background:#fef3c7;color:#92400e'],
  approved: ['Approved', 'background:#d1fae5;color:#065f46'],
  suspended: ['Suspended', 'background:#ffedd5;color:#9a3412'],
  rejected: ['Rejected', 'background:#fee2e2;color:#991b1b']
};
const ctrPill = s => `<span class="adm-pill" style="${(CTR_ST[s] || CTR_ST.pending)[1]}">${(CTR_ST[s] || CTR_ST.pending)[0]}</span>`;
const ctrDate = iso => iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '–';
const ctrCopy = (text, label) => {
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast((label || 'Link') + ' copied ✔'));
  else prompt('Copy ' + (label || 'link') + ':', text);
};

/* ============================================================================
   1. PUBLIC / LOGGED-IN: CENTER REGISTRATION (/center-register)
   ============================================================================ */
function gciKycPick(inp) {
  const box = inp.closest('.gci-kyc-box');
  const st = box && box.querySelector('.gci-kyc-st');
  const file = inp.files && inp.files[0];
  if (!file) {
    if (box) box.classList.remove('is-ok');
    if (st) st.textContent = 'Max 5 MB · JPG, PNG or PDF';
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    inp.value = '';
    if (box) box.classList.remove('is-ok');
    if (st) st.textContent = 'File too large (max 5 MB)';
    toast('File must be 5 MB or smaller.', 'err');
    return;
  }
  if (box) box.classList.add('is-ok');
  if (st) st.textContent = 'Selected: ' + file.name + ' (' + (file.size / 1024 / 1024).toFixed(2) + ' MB)';
}

function centerRegisterView() {
  const waNum = (window.GCI_ORG && GCI_ORG.whatsapp) || '919932295992';
  const waHq = 'https://wa.me/' + waNum;
  const hqPhone = (window.GCI_ORG && GCI_ORG.phone) || '+91 99322 95992';
  const hqEmail = (window.GCI_ORG && GCI_ORG.email) || 'gciindia@gmail.com';
  const hqAddr = (window.GCI_ORG && GCI_ORG.address) || 'Izzatnagar, Road No 7, Nainital Road, Bareilly, Uttar Pradesh, 243122';

  const hero = (t, s, showStats) => `<section class="gci-cr-hero"><div class="${sec}">
    <span class="gci-auth-badge"><span class="ms" style="font-size:15px">store</span> GCI India Franchise &amp; Authorized Branch Network</span>
    <h1 class="text-3xl sm:text-4xl font-extrabold mt-3 leading-tight max-w-3xl">${t}</h1>
    <p class="mt-2.5 text-sm sm:text-base max-w-2xl" style="color:#cbd5e1">${s}</p>
    ${showStats ? `<div class="gci-cr-stats">
      <div class="gci-cr-stat"><b>₹0 Renewal Fee</b><span>No annual franchise renewal</span></div>
      <div class="gci-cr-stat"><b>100% Isolated</b><span>Private branch student data</span></div>
      <div class="gci-cr-stat"><b>Branded Docs</b><span>Your institute on ID &amp; Certs</span></div>
      <div class="gci-cr-stat"><b>Direct Payouts</b><span>Own UPI, QR &amp; Razorpay</span></div>
    </div>` : ''}
  </div></section>`;

  const benefits = [
    ['Zero Annual Renewal Fee', 'No recurring yearly renewal charges — focus 100% on growing your institute.'],
    ['Keep 100% of Your Tuition Margin', 'Simple fixed per-course HQ admission fee via transparent Prepaid Wallet; set your own student fees.'],
    ['University-Style Branded Certificates', 'Your Franchise Name printed prominently with "Affiliated by Global Computer Institute (GCI India)".'],
    ['QR-Based Online Certificate Verification', 'Instant lifetime authenticity check via QR code on every student certificate.'],
    ['Branded Student ID Cards & Admission Forms', 'Auto-generated printable ID cards & official admission forms with your center name & code.'],
    ['Dedicated Private Branch Admin Panel', 'Manage admissions, batches, courses, fees, exams & notices from one modern dashboard.'],
    ['100% Isolated Branch Data Privacy', 'Database-level Row Level Security guarantees no other branch can ever access your students or revenue.'],
    ['Direct Branch UPI, QR & Razorpay Checkout', 'Add your own UPI ID, QR code & Razorpay link so online course fees go directly to your account.'],
    ['Online Attendance & Exam System', 'Digital daily attendance tracking, online MCQ exams & instant online result portal.'],
    ['Transparent Fee Management System', 'Track paid fees, pending dues & generate instant fee receipts for every student.'],
    ['Digital Student Dashboard & LMS Access', 'Every student gets their own login for recorded lessons, live classes, study notes & results.'],
    ['Ready-Made Course Catalog & Study Notes', 'Launch immediately with CCC, ADCA, Tally Prime, Web Dev, Digital Marketing & downloadable PDFs.'],
    ['Official Center Code & Shareable Links', 'Unique Center Code (e.g. GCI-UP-001) with direct branch signup & admission links.'],
    ['Online Center & Student Verification', 'Publicly verifiable GCI India affiliation builds instant trust with parents & local students.'],
    ['Zero Coding & Zero Server Maintenance', 'Cloud-hosted portal maintained end-to-end by GCI India HQ with free feature upgrades.'],
    ['Dedicated HQ Support Desk (Bareilly)', 'Direct WhatsApp & phone support from GCI India Head Office whenever your branch needs help.']
  ];

  const benefitsCard = `<div class="gci-ben-card">
    <div class="gci-ben-head">
      <span class="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full" style="background:rgba(255,255,255,.16);color:#e0f2fe">Authorized Partner Program</span>
      <h2 class="text-xl font-extrabold mt-2.5 leading-snug">Why Partner with GCI India?</h2>
      <p class="text-xs mt-1" style="color:#cbd5e1">Complete digital infrastructure &amp; brand affiliation for computer training institutes across India.</p>
    </div>
    <div class="gci-ben-list">
      ${benefits.map(b => `<div class="gci-ben-item"><span class="ms">verified</span><div><b>${b[0]}</b> — ${b[1]}</div></div>`).join('')}
    </div>
    <div class="gci-trust-strip">
      <div class="gci-trust-pill"><span class="ms" style="font-size:17px">schedule</span> 24–48 Hr Approval</div>
      <div class="gci-trust-pill"><span class="ms" style="font-size:17px">currency_rupee</span> Zero Renewal Fee</div>
      <div class="gci-trust-pill"><span class="ms" style="font-size:17px">shield</span> Encrypted KYC Vault</div>
      <div class="gci-trust-pill"><span class="ms" style="font-size:17px">support_agent</span> Bareilly HQ Desk</div>
    </div>
  </div>`;

  const stepsCard = `<div class="gci-fr-card" style="padding:18px 20px">
    <h3 class="font-extrabold text-sm text-slate-900 mb-3 flex items-center gap-2"><span class="ms text-p" style="font-size:18px">timeline</span> How Franchise Approval Works</h3>
    <div class="gci-cr-steps text-xs">
      <div class="p-3 rounded-xl" style="background:#f8fafc;border:1px solid #e2e8f0"><b class="text-p block mb-1">1. Create Account</b>Sign up or log in with your email &amp; mobile number.</div>
      <div class="p-3 rounded-xl" style="background:#f8fafc;border:1px solid #e2e8f0"><b class="text-p block mb-1">2. Submit KYC</b>Fill institute details &amp; upload Director documents.</div>
      <div class="p-3 rounded-xl" style="background:#f8fafc;border:1px solid #e2e8f0"><b class="text-p block mb-1">3. Go Live</b>Bareilly HQ approves within 24–48 hrs &amp; unlocks your panel.</div>
    </div>
  </div>`;

  const helpBar = `<div class="gci-help-bar">
    <div>
      <div class="text-xs font-extrabold uppercase tracking-wider" style="color:#78350f">GCI India Franchise Support Desk · Bareilly Head Office</div>
      <h3 class="text-xl sm:text-2xl font-extrabold mt-0.5" style="color:#0f172a">Need Assistance? Call or WhatsApp Our Helpline</h3>
      <p class="text-xs sm:text-sm mt-1" style="color:#451a03"><b>Head Office:</b> ${esc(hqAddr)} · <b>Email:</b> ${esc(hqEmail)}</p>
    </div>
    <div class="flex flex-wrap gap-2.5">
      <a href="tel:${esc(hqPhone.replace(/\s+/g, ''))}" class="gci-help-btn" style="background:#0f172a;color:#fff"><span class="ms" style="font-size:18px">call</span> ${esc(hqPhone)}</a>
      <a href="${waHq}?text=${encodeURIComponent('Hello GCI India HQ, I want to apply for a GCI India Franchise / Authorized Center.')}" target="_blank" rel="noopener" class="gci-help-btn" style="background:#15803d;color:#fff"><span class="ms" style="font-size:18px">chat</span> WhatsApp HQ</a>
    </div>
  </div>`;

  // BEFORE LOGIN: High-Attention Spotlight Center Partner Access (mobile-first!) + full Benefits, Trust Badges & Bareilly HQ
  if (!S.user) {
    const heroWithCtas = `<section class="gci-cr-hero"><div class="${sec}">
      <span class="gci-auth-badge"><span class="ms" style="font-size:15px">store</span> GCI India Franchise &amp; Authorized Branch Network</span>
      <h1 class="text-3xl sm:text-4xl font-extrabold mt-3 leading-tight max-w-3xl">Open Your Authorized GCI India Center / Branch</h1>
      <p class="mt-2.5 text-sm sm:text-base max-w-2xl" style="color:#cbd5e1">Run your entire computer training institute online &amp; offline with your own Center Admin Panel, branded certificates, and direct UPI/Razorpay payments.</p>
      <div class="gci-hero-ctas">
        <button type="button" class="gci-hero-btn1" onclick="sessionStorage.setItem('gci_next','/center-register');go('/signup')"><span class="ms" style="font-size:20px">add_business</span> Apply for New Franchise →</button>
        <button type="button" class="gci-hero-btn2" onclick="sessionStorage.setItem('gci_next','/center-register');go('/login')"><span class="ms" style="font-size:20px">login</span> Existing Branch Login</button>
      </div>
      <div class="gci-cr-stats">
        <div class="gci-cr-stat"><b>₹0 Renewal Fee</b><span>No annual franchise renewal</span></div>
        <div class="gci-cr-stat"><b>100% Isolated</b><span>Private branch student data</span></div>
        <div class="gci-cr-stat"><b>Branded Docs</b><span>Your institute on ID &amp; Certs</span></div>
        <div class="gci-cr-stat"><b>Direct Payouts</b><span>Own UPI, QR &amp; Razorpay</span></div>
      </div>
    </div></section>`;

    return heroWithCtas + `<section class="${sec} py-8 sm:py-10">
      <div class="gci-cr-main">
        <div class="flex flex-col gap-5 min-w-0">
          ${benefitsCard}
          ${stepsCard}
        </div>
        <aside class="gci-cr-aside gci-cr-aside-first min-w-0 flex flex-col gap-4">
          <div class="gci-cr-spotlight">
            <div class="gci-cr-spot-head">
              <div class="gci-cr-spot-live"><span class="gci-pulse-dot"></span> Franchise Portal Open · Zero Renewal Fee</div>
              <div class="flex items-center gap-3">
                <span class="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style="background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.28)"><span class="ms" style="font-size:24px;color:#fff">store</span></span>
                <div>
                  <h2 class="text-xl font-extrabold leading-tight text-white">Center Partner Access</h2>
                  <p class="text-xs mt-0.5" style="color:#cbd5e1">Choose an option below to enter or apply</p>
                </div>
              </div>
            </div>
            <div class="gci-cr-spot-body">
              <button type="button" class="gci-cta-btn gci-cta-blue" onclick="sessionStorage.setItem('gci_next','/center-register');go('/login')">
                <span class="gci-cta-ic"><span class="ms" style="font-size:22px">login</span></span>
                <span class="gci-cta-txt">
                  <b>Log in as Branch Center</b>
                  <small>Already approved? Open your /center panel</small>
                </span>
                <span class="gci-cta-arr"><span class="ms" style="font-size:18px">arrow_forward</span></span>
              </button>

              <div class="gci-spot-divider">or start a new branch</div>

              <button type="button" class="gci-cta-btn gci-cta-green" onclick="sessionStorage.setItem('gci_next','/center-register');go('/signup')">
                <span class="gci-cta-ic"><span class="ms" style="font-size:22px">add_business</span></span>
                <span class="gci-cta-txt">
                  <b>Create Account &amp; Apply <span class="gci-cta-tag">FREE</span></b>
                  <small>Register &amp; submit Franchise + Director KYC</small>
                </span>
                <span class="gci-cta-arr"><span class="ms" style="font-size:18px">arrow_forward</span></span>
              </button>

              <div class="gci-spot-chips">
                <span class="gci-spot-chip">✔ ₹0 Renewal Fee</span>
                <span class="gci-spot-chip">✔ 24–48 Hr Approval</span>
                <span class="gci-spot-chip">✔ Franchise Cert &amp; ID</span>
              </div>

              <div class="mt-4 pt-4 border-t border-slate-200 text-xs text-ov space-y-2">
                <div class="flex items-start gap-2"><span class="ms text-t" style="font-size:16px">check_circle</span> <span><b>Already approved?</b> Log in with your registered email to jump straight into <b>/center</b>.</span></div>
                <div class="flex items-start gap-2"><span class="ms text-p" style="font-size:16px">verified_user</span> <span><b>New Franchise?</b> Create your free account first, then submit Franchise Details &amp; Director KYC.</span></div>
                <div class="flex items-start gap-2"><span class="ms text-p" style="font-size:16px">location_on</span> <span><b>HQ Address:</b> ${esc(hqAddr)}</span></div>
              </div>
            </div>
          </div>
          <div class="gci-kyc-lock">
            <span class="ms" style="font-size:20px;flex-shrink:0">lock</span>
            <span><b>100% Secure Process:</b> After login, your Franchise &amp; Director KYC documents are uploaded directly into GCI India's encrypted HQ verification vault.</span>
          </div>
        </aside>
      </div>
      ${helpBar}
    </section>`;
  }

  if (S.profile && S.profile.is_admin) {
    return hero('Center / Branch Portal', 'You are currently signed in as HQ Super Administrator.', false) +
      `<section class="max-w-xl mx-auto px-4 py-10"><div class="gci-cr-panel text-center">
        <div class="w-16 h-16 mx-auto rounded-2xl flex items-center justify-center text-white mb-3" style="background:linear-gradient(135deg,#1e3a8a,#2563eb)"><span class="ms" style="font-size:34px">admin_panel_settings</span></div>
        <h2 class="text-xl font-extrabold">HQ Super Admin Account</h2>
        <p class="text-sm text-ov mt-2">Manage, approve, inspect KYC documents, recharge wallets, or view analytics for all branch centers from your HQ Admin Panel.</p>
        <div class="flex flex-wrap justify-center gap-3 mt-6">
          <a href="/admin/centers" class="btn bp px-6 py-3">Manage All Centers →</a>
          <a href="/admin" class="btn bs px-5 py-3">HQ Dashboard</a>
        </div>
      </div></section>`;
  }

  const c = S.center;

  if (c && c.status === 'approved') {
    return hero('Welcome Back, ' + esc(c.name) + ' ✔', `Center Code: ${esc(c.center_code)} · Your authorized GCI India Branch Panel is active and ready.`, false) +
      `<section class="max-w-2xl mx-auto px-4 py-10"><div class="gci-cr-panel" style="border-top:4px solid #10b981">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 rounded-xl flex items-center justify-center text-white shrink-0" style="background:linear-gradient(135deg,#0f766e,#10b981)"><span class="ms" style="font-size:26px">store</span></div>
            <div>
              <h2 class="text-xl font-extrabold leading-tight">${esc(c.name)}</h2>
              <p class="text-xs text-ov mt-0.5">Center Code: <b class="font-mono text-black">${esc(c.center_code)}</b>${c.city ? ' · ' + esc(c.city) : ''}${c.state ? ', ' + esc(c.state) : ''}</p>
            </div>
          </div>
          <div class="flex items-center gap-2">
            ${ctrPill('approved')}
            <span class="text-xs font-extrabold px-3 py-1 rounded-full" style="background:#eff6ff;color:#1e3a8a">Wallet: ${m(c.wallet_balance || 0)}</span>
          </div>
        </div>
        <div class="flex flex-wrap gap-3 mt-6">
          <a href="/center" class="btn bp flex-1 py-3.5 text-center font-bold">Open Center Admin Panel →</a>
          <a href="/dashboard" class="btn bs py-3.5 px-5">Student Dashboard</a>
        </div>
        <div class="gci-cr-qgrid">
          <a href="/center/admission" class="gci-cr-qtile"><span class="ms text-p" style="font-size:19px">person_add</span> New Admission</a>
          <a href="/center/wallet" class="gci-cr-qtile"><span class="ms text-t" style="font-size:19px">account_balance_wallet</span> Wallet &amp; Recharge</a>
          <a href="/center/upi" class="gci-cr-qtile"><span class="ms text-p" style="font-size:19px">qr_code_2</span> UPI &amp; Razorpay</a>
          <a href="/center/franchise-docs" class="gci-cr-qtile"><span class="ms text-p" style="font-size:19px">workspace_premium</span> Franchise Cert &amp; ID</a>
          <a href="/center/students" class="gci-cr-qtile"><span class="ms text-t" style="font-size:19px">groups</span> My Students</a>
        </div>
      </div></section>`;
  }

  if (c && c.status === 'pending') {
    const kycCount = [c.director_photo_path, c.director_cert_path, c.aadhaar_front_path, c.aadhaar_back_path].filter(Boolean).length;
    return hero('Franchise Application Under Review', 'GCI India HQ is verifying your branch details and KYC documents.', false) +
      `<section class="max-w-2xl mx-auto px-4 py-10"><div class="gci-cr-panel" style="border-top:4px solid #f59e0b">
        <div class="flex items-center justify-between gap-2 flex-wrap"><h2 class="text-xl font-extrabold">${esc(c.name)}</h2>${ctrPill('pending')}</div>
        <p class="text-sm text-ov mt-2">Application Code: <b class="font-mono text-black">${esc(c.center_code)}</b> · Applied on ${ctrDate(c.created_at)}</p>
        <div class="rounded-xl p-4 text-sm mt-4" style="background:#fffbeb;border:1px solid #fde68a;color:#92400e">Your Center Admin Panel will unlock automatically as soon as GCI India HQ completes verification (typically within 24–48 hours).</div>
        <div class="mt-4 text-sm space-y-1.5">
          <div><b>Director Name:</b> ${esc(c.owner_name)}</div>
          <div><b>Mobile:</b> ${esc(c.mobile)}${c.email ? ' · <b>Email:</b> ' + esc(c.email) : ''}</div>
          <div><b>Location:</b> ${esc([c.address, c.city, c.state, c.pincode].filter(Boolean).join(', ') || '—')}</div>
          ${c.lab_capacity ? `<div><b>Computer Lab Capacity:</b> ${esc(c.lab_capacity)}</div>` : ''}
          <div><b>KYC Documents Uploaded:</b> <span class="font-bold" style="color:#047857">${kycCount} / 4 encrypted files submitted ✔</span></div>
        </div>
        <div class="flex flex-wrap gap-3 mt-6">
          <a href="${waHq}?text=${encodeURIComponent('Hello GCI India HQ, I applied for a GCI India Franchise (' + c.name + ', Code: ' + c.center_code + '). Please review and approve my KYC application.')}" target="_blank" rel="noopener" class="btn bp">Message HQ on WhatsApp</a>
          <button class="btn bs" onclick="loadUser().then(()=>route(1))">↻ Check status</button>
        </div>
      </div>${helpBar}</section>`;
  }

  if (c && c.status === 'suspended') {
    return hero('Center Access Suspended', 'Your branch admin panel is currently paused by GCI India HQ.', false) +
      `<section class="max-w-xl mx-auto px-4 py-10"><div class="gci-cr-panel" style="border-top:4px solid #ea580c">
        <div class="flex items-center justify-between gap-2 flex-wrap"><h2 class="text-xl font-extrabold">${esc(c.name)}</h2>${ctrPill('suspended')}</div>
        <p class="text-sm text-ov mt-2">Center Code: <b class="font-mono text-black">${esc(c.center_code)}</b></p>
        ${c.admin_note ? `<div class="rounded-lg p-4 text-sm mt-4" style="background:#fef2f2;color:#991b1b"><b>HQ Note:</b> ${esc(c.admin_note)}</div>` : ''}
        <p class="text-sm text-ov mt-4">Your existing student records are safe. Please contact GCI India HQ to reactivate your center.</p>
        <div class="flex flex-wrap gap-3 mt-5"><a href="${waHq}" target="_blank" rel="noopener" class="btn bp">Contact HQ on WhatsApp</a><a href="/" class="btn bs">Home</a></div>
      </div></section>`;
  }

  // AFTER LOGIN: Full Franchise Application + KYC Document Upload Form + Side-by-Side Benefits & HQ Helpline
  const p = S.profile || {}, prev = c || {};
  const isReapply = !!(c && c.status === 'rejected');
  const kycTile = (id, label, accept, existingPath) => `<div class="gci-kyc-box${existingPath ? ' is-ok' : ''}">
    <div class="gci-kyc-lbl"><span>${label} <span style="color:#dc2626">*</span></span>${existingPath ? '<span class="text-[11px] font-bold" style="color:#047857">On file ✔</span>' : ''}</div>
    <input type="file" name="${id}" accept="${accept}" ${existingPath ? '' : 'required'} onchange="gciKycPick(this)">
    <span class="gci-kyc-hint gci-kyc-st">${existingPath ? 'Already uploaded (choose file to replace)' : 'Max 5 MB · JPG, PNG' + (accept.includes('pdf') ? ' or PDF' : '')}</span>
  </div>`;
  const labOpts = ['Setting up soon', '1–5 Computers', '6–15 Computers', '16–30 Computers', '30+ Computers'];

  return hero(
    'Apply for an Authorized GCI India Franchise / Center',
    'Complete your franchise details and Director KYC below. Once approved by GCI India HQ, your full Branch Admin Panel unlocks automatically.',
    true
  ) + `<section class="${sec} py-8">
    ${isReapply ? `<div class="rounded-xl p-4 mb-5 text-sm" style="background:#fef2f2;border:1px solid #fecaca;color:#991b1b"><b>Previous application was not approved.</b>${c.admin_note ? ' Reason: ' + esc(c.admin_note) : ''} Please update your details or KYC documents and re-submit below.</div>` : ''}

    <div class="gci-fr-layout">
      <div class="gci-fr-card">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-200">
          <div>
            <h2 class="text-xl font-extrabold text-slate-900">Franchise Application &amp; KYC Form</h2>
            <p class="text-xs text-ov mt-0.5">Signed in as <b class="text-slate-800">${esc(S.user.email || '')}</b> ✔</p>
          </div>
          <a href="/dashboard" class="btn bs py-2 px-3.5 text-xs font-bold">← Dashboard</a>
        </div>

        <form onsubmit="centerApplySubmit(event)" class="flex flex-col gap-4">
          <div class="gci-fr-sec"><span class="ms" style="font-size:16px">store</span> 1. Franchise / Institute Details</div>
          <div class="gci-cr-fgrid">
            ${lbl('Franchise / Center Name *', inp('name', prev.name || '', 'required maxlength="120" placeholder="Enter Franchise Name"'))}
            ${lbl('Franchise Address *', inp('address', prev.address || '', 'required maxlength="300" placeholder="Building / Market, Road, Landmark"'))}
          </div>
          <div class="gci-cr-fgrid">
            ${lbl('State *', `<select name="state" required class="${IN} mt-1 font-normal"><option value="">---- Select State ----</option>${STATES.map(s => `<option ${(prev.state || p.state) === s ? 'selected' : ''}>${s}</option>`).join('')}</select>`)}
            ${lbl('District / City *', inp('city', prev.city || '', 'required maxlength="80" placeholder="Enter District / City"'))}
          </div>
          <div class="gci-cr-fgrid">
            ${lbl('PIN Code *', inp('pincode', prev.pincode || '', 'required inputmode="numeric" maxlength="6" pattern="[1-9][0-9]{5}" placeholder="6-digit PIN code"'))}
            ${lbl('Computer Lab Capacity', `<select name="lab_capacity" class="${IN} mt-1 font-normal"><option value="">Select lab size (optional)</option>${labOpts.map(o => `<option ${prev.lab_capacity === o ? 'selected' : ''}>${o}</option>`).join('')}</select>`)}
          </div>

          <div class="gci-fr-sec"><span class="ms" style="font-size:16px">badge</span> 2. Director Contact Details</div>
          <div class="gci-cr-fgrid">
            ${lbl('Director Full Name *', inp('owner_name', prev.owner_name || p.full_name || '', 'required maxlength="100" placeholder="Enter Director Name"'))}
            ${lbl('Director / Franchise Email *', inp('email', prev.email || (S.user && S.user.email) || '', 'required type="email" maxlength="120" placeholder="Enter Director/Franchise Email"'))}
          </div>
          <div class="gci-cr-fgrid">
            ${lbl('Director / Franchise Mobile *', inp('mobile', prev.mobile || p.mobile || '', 'required type="tel" inputmode="numeric" maxlength="14" placeholder="10-digit WhatsApp / Mobile"'))}
            <div class="flex items-end"><div class="w-full rounded-lg px-3 py-2.5 text-xs font-semibold" style="background:#eff6ff;color:#1e3a8a;border:1px solid #bfdbfe">✔ Logged in — ready to upload KYC</div></div>
          </div>

          <div class="gci-fr-sec"><span class="ms" style="font-size:16px">verified_user</span> 3. Director KYC Verification Documents</div>
          <div class="gci-kyc-grid">
            ${kycTile('kyc_photo', 'Photo of Director', 'image/jpeg,image/png,image/webp', prev.director_photo_path)}
            ${kycTile('kyc_cert', 'Certificate / Marksheet of Director', 'image/jpeg,image/png,image/webp,application/pdf', prev.director_cert_path)}
            ${kycTile('kyc_aadhaar_front', 'Aadhaar Front', 'image/jpeg,image/png,image/webp,application/pdf', prev.aadhaar_front_path)}
            ${kycTile('kyc_aadhaar_back', 'Aadhaar Back', 'image/jpeg,image/png,image/webp,application/pdf', prev.aadhaar_back_path)}
          </div>

          <div class="gci-kyc-lock">
            <span class="ms" style="font-size:20px;flex-shrink:0">lock</span>
            <span><b>100% Private &amp; Encrypted KYC Vault:</b> Your Photo, Marksheet &amp; Aadhaar are stored securely in a private vault accessible strictly to GCI India HQ for branch authorization only.</span>
          </div>

          <label class="flex items-start gap-2.5 text-xs text-ov cursor-pointer select-none">
            <input type="checkbox" name="agree" required class="mt-0.5">
            <span>I confirm all franchise &amp; KYC documents are genuine and agree to GCI India's <a href="/terms-and-conditions/" target="_blank" class="text-p underline font-semibold">Terms &amp; Conditions</a> and <a href="/privacy-policy/" target="_blank" class="text-p underline font-semibold">Privacy Policy</a>.</span>
          </label>

          <div id="ctr-msg" role="alert" aria-live="polite" hidden></div>
          <button type="submit" class="btn bp w-full py-3.5 text-sm font-extrabold">
            ${isReapply ? 'Re-submit Franchise Application →' : 'Apply for Franchise →'}
          </button>
        </form>
      </div>

      <aside class="flex flex-col gap-5 min-w-0">
        ${benefitsCard}
        ${stepsCard}
      </aside>
    </div>

    ${helpBar}
  </section>`;
}

async function gciUploadKycFile(uid, slot, file) {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const path = `${uid}/${slot}_${Date.now()}.${ext}`;
  const { error } = await sb.storage.from('center-kyc').upload(path, file, { upsert: true, contentType: file.type || undefined });
  if (error) throw new Error('KYC upload failed (' + slot + '): ' + error.message);
  return path;
}

async function centerApplySubmit(ev) {
  ev.preventDefault();
  if (!S.user) return go('/login');
  const f = ev.target, e = f.elements, b = f.querySelector('[type=submit]');
  const name = e.name.value.trim();
  const address = e.address.value.trim();
  const state = e.state.value;
  const city = e.city.value.trim();
  const pincode = (e.pincode.value || '').replace(/\D/g, '').slice(0, 6);
  const lab_capacity = e.lab_capacity ? e.lab_capacity.value : '';
  const owner_name = e.owner_name.value.trim();
  const email = e.email.value.trim();
  const mob = e.mobile.value.replace(/\D/g, '').slice(-10);

  if (name.length < 2) return say('#ctr-msg', 'Please enter your Franchise / Center Name.');
  if (address.length < 4) return say('#ctr-msg', 'Please enter your complete Franchise Address.');
  if (!state) return say('#ctr-msg', 'Please select your State.');
  if (city.length < 2) return say('#ctr-msg', 'Please enter your District / City.');
  if (!/^[1-9]\d{5}$/.test(pincode)) return say('#ctr-msg', 'Please enter a valid 6-digit PIN code.');
  if (owner_name.length < 2) return say('#ctr-msg', 'Please enter the Director full name.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return say('#ctr-msg', 'Please enter a valid email address.');
  if (!/^[6-9]\d{9}$/.test(mob)) return say('#ctr-msg', 'Please enter a valid 10-digit mobile number.');

  const prev = S.center || {};
  const fPhoto = e.kyc_photo && e.kyc_photo.files && e.kyc_photo.files[0];
  const fCert = e.kyc_cert && e.kyc_cert.files && e.kyc_cert.files[0];
  const fAadF = e.kyc_aadhaar_front && e.kyc_aadhaar_front.files && e.kyc_aadhaar_front.files[0];
  const fAadB = e.kyc_aadhaar_back && e.kyc_aadhaar_back.files && e.kyc_aadhaar_back.files[0];

  if (!fPhoto && !prev.director_photo_path) return say('#ctr-msg', 'Please upload Photo of Director.');
  if (!fCert && !prev.director_cert_path) return say('#ctr-msg', 'Please upload Certificate / Marksheet of Director.');
  if (!fAadF && !prev.aadhaar_front_path) return say('#ctr-msg', 'Please upload Aadhaar Front.');
  if (!fAadB && !prev.aadhaar_back_path) return say('#ctr-msg', 'Please upload Aadhaar Back.');

  busy(b, true);
  try {
    const uid = S.user.id;
    const uploads = await Promise.all([
      fPhoto ? gciUploadKycFile(uid, 'director_photo', fPhoto) : Promise.resolve(prev.director_photo_path || ''),
      fCert ? gciUploadKycFile(uid, 'director_cert', fCert) : Promise.resolve(prev.director_cert_path || ''),
      fAadF ? gciUploadKycFile(uid, 'aadhaar_front', fAadF) : Promise.resolve(prev.aadhaar_front_path || ''),
      fAadB ? gciUploadKycFile(uid, 'aadhaar_back', fAadB) : Promise.resolve(prev.aadhaar_back_path || '')
    ]);

    const { data, error } = await sb.rpc('gci_apply_center_kyc', {
      p_name: name,
      p_owner_name: owner_name,
      p_mobile: mob,
      p_email: email,
      p_city: city,
      p_state: state,
      p_address: address,
      p_pincode: pincode,
      p_lab_capacity: lab_capacity,
      p_director_photo_path: uploads[0],
      p_director_cert_path: uploads[1],
      p_aadhaar_front_path: uploads[2],
      p_aadhaar_back_path: uploads[3]
    });
    busy(b, false);
    if (error) return say('#ctr-msg', ctrErr(error));
    S.center = data;
    toast('Franchise application & KYC submitted ✔ Waiting for HQ approval.');
    route(1);
  } catch (err) {
    busy(b, false);
    say('#ctr-msg', (err && err.message) || 'Could not submit application. Please try again.');
  }
}

/* ============================================================================
   2. CENTER ADMIN PANEL (/center, /center/*)
   ============================================================================ */
async function centerBootCourses() {
  if (A.courses || A.busy) return;
  A.busy = true;
  const r = await sb.from('courses').select('id,title,slug,category,price,mrp,center_fee,duration,published').order('sort_order').order('id');
  A.courses = r.data || [];
  A.busy = false;
  route(1);
}

const ctrCnt = {
  adm: () => (typeof AD !== 'undefined' && AD.list) ? AD.list.filter(r => r.status === 'pending').length : (A.newAdm || 0),
  cord: () => CTR.cord ? CTR.cord.filter(r => r.status === 'pending').length : (A.newCord || 0),
  sup: () => A.newSup || 0
};

const CTMENU = () => [
  { sec: 'Main' },
  { t: 'Dashboard', i: 'dashboard', h: '/center', re: /^\/center$/ },
  { t: 'My Students', i: 'school', h: '/center/students', re: /^\/center\/students/ },
  { t: 'Franchise Cert & ID', i: 'workspace_premium', h: '/center/franchise-docs', re: /^\/center\/franchise-docs/ },
  { sec: 'Admissions' },
  { t: 'Admissions', i: 'groups', g: [
    ['Admission forms', '/center/admissions', /^\/center\/(admissions|admission-docs|admission\/\d)/, 'adm'],
    ['New admission', '/center/admission', /^\/center\/admission\/?$/]] },
  { sec: 'Academics' },
  { t: 'Batch & attendance', i: 'event_available', g: [
    ['All batches', '/center/batches', /^\/center\/(batches|batch\/(?!new)|batch-students)/],
    ['Add batch', '/center/batch/new', /^\/center\/batch\/new/],
    ['Take attendance', '/center/attendance', /^\/center\/attendance(\/|$)/],
    ['Monthly report', '/center/attendance-report', /^\/center\/attendance-report/]] },
  { t: 'Exams & questions', i: 'quiz', g: [
    ['All exams', '/center/exams', /^\/center\/(exams|exam\/(?!new)|exam-)/],
    ['Create exam', '/center/exam/new', /^\/center\/exam\/new/]] },
  { t: 'Awards', i: 'military_tech', h: '/center/awards', re: /^\/center\/award/ },
  { t: 'Downloads', i: 'download', g: [
    ['All files', '/center/downloads', /^\/center\/(downloads|download\/(?!new)|download-send)/],
    ['Add file', '/center/download/new', /^\/center\/download\/new/]] },
  { sec: 'Finance & Support' },
  { t: 'Wallet & Recharge', i: 'account_balance', h: '/center/wallet', re: /^\/center\/wallet/ },
  { t: 'Course orders', i: 'receipt_long', h: '/center/course-orders', re: /^\/center\/course-orders/, b: 'cord' },
  { t: 'UPI & QR Settings', i: 'account_balance_wallet', h: '/center/upi', re: /^\/center\/upi/ },
  { t: 'Fees', i: 'payments', g: [
    ['All fees & dues', '/center/fees', /^\/center\/(fees|fee-view)/],
    ['Add fee', '/center/fee/new', /^\/center\/fee\/new/]] },
  { t: 'Help & Support', i: 'support_agent', h: '/center/support', re: /^\/center\/support/, b: 'sup' },
  { sec: 'Branch' },
  { t: 'Branch Profile & Links', i: 'store', h: '/center/profile', re: /^\/center\/profile/ }
];

function ctrNavBadge(k) { const n = k && ctrCnt[k] ? ctrCnt[k]() : 0; return n ? `<span class="adm-badge">${n}</span>` : ''; }

function centerSide() {
  const p = pathOf(), c = S.center || {};
  const ini = (c.name || 'BR').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'BR';
  const html = CTMENU().map(it => {
    if (it.sec) return `<div class="adm-lab">${it.sec}</div>`;
    if (!it.g) { const on = it.re.test(p); return `<a class="adm-it ${on ? 'on' : ''}" href="${it.h}"><span class="ms">${it.i}</span><span class="adm-t">${it.t}</span>${ctrNavBadge(it.b)}</a>`; }
    let act = -1; it.g.forEach((ch, k) => { if (act < 0 && ch[2] && ch[2].test(p)) act = k; });
    const gn = it.g.reduce((a, ch) => a + (ch[3] && ctrCnt[ch[3]] ? ctrCnt[ch[3]]() : 0), 0);
    const kids = it.g.map((ch, k) => `<a class="adm-it ${k === act ? 'on' : ''}" href="${ch[1]}"><span class="adm-t">${ch[0]}</span>${ctrNavBadge(ch[3])}</a>`).join('');
    return `<div class="adm-grp ${act >= 0 ? 'open' : ''}"><div class="adm-it ${act >= 0 ? 'on' : ''}" onclick="this.parentNode.classList.toggle('open')"><span class="ms">${it.i}</span><span class="adm-t">${it.t}</span>${act < 0 && gn ? `<span class="adm-badge">${gn}</span>` : ''}<span class="ms adm-chev">chevron_right</span></div><div class="adm-sub">${kids}</div></div>`;
  }).join('');
  return `<aside class="adm-side" id="adm-side" onscroll="CTR.sc=this.scrollTop"><div class="adm-prof"><div class="adm-av" style="background:linear-gradient(135deg,#0f766e,#2563eb)">${esc(ini)}</div><div class="min-w-0"><b class="truncate">${esc(c.name || 'Center')}</b><small>${esc(c.center_code || 'Branch Admin')}</small></div></div>${html}
    <div class="adm-lab">More</div>
    <a class="adm-it" href="/" target="_blank" rel="noopener"><span class="ms">public</span><span class="adm-t">View website</span></a>
    <a class="adm-it" href="/verify-certificate/" target="_blank" rel="noopener"><span class="ms">verified</span><span class="adm-t">Verify certificate</span></a>
    <div class="adm-it" onclick="logout()"><span class="ms">logout</span><span class="adm-t">Logout</span></div></aside>`;
}

function centerViewInner(b, x) {
  if (!S.center || S.center.status !== 'approved') {
    return centerRegisterView();
  }
  if (!A.courses) { centerBootCourses(); return spinner(); }
  if (!b) return centerDash();
  if (b === 'students') return centerStudentsView();
  if (b === 'profile') return centerProfileView();
  if (b === 'course-orders') return ctrCordAdmin();
  if (b === 'upi') return centerUpiView();
  if (b === 'wallet') return centerWalletView();
  if (b === 'franchise-docs') return centerFranchiseDocsView(S.center, false);
  if (/^admission/.test(b)) { if (!window.GCI_ADM) { if (typeof withAdm === 'function') withAdm(); return spinner(); } return admAdminView(b, x); }
  if (/^download/.test(b)) { if (typeof withExam === 'function' && !withExam()) return spinner(); if (typeof withDownloads === 'function' && !withDownloads()) return spinner(); return downloadAdminView(b, x); }
  if (/^fee/.test(b)) { if (typeof withExam === 'function' && !withExam()) return spinner(); if (typeof withFees === 'function' && !withFees()) return spinner(); return feeAdminView(b, x); }
  if (/^(batch|attendance)/.test(b)) { if (typeof withBatch === 'function' && !withBatch()) return spinner(); return batchAdminView(b, x); }
  if (b === 'support') { if (typeof withSupport === 'function' && !withSupport()) return spinner(); return supAdminView(x); }
  if (/^(exam|award)/.test(b)) { if (typeof withExam === 'function' && !withExam()) return spinner(); return examAdminView(b, x); }
  return centerDash();
}

function centerView(b, x) {
  window.__admMode = 'center';
  const inner = centerViewInner(b, x);
  if (!S.center || S.center.status !== 'approved') {
    window.__admMode = '';
    document.body.classList.remove('ctr-on');
    return inner;
  }
  document.body.classList.add('adm-on', 'ctr-on');
  window.__shell = 1;
  const tot = ctrCnt.adm() + ctrCnt.cord() + ctrCnt.sup();
  setTimeout(() => {
    const s = document.getElementById('adm-side');
    if (s) s.scrollTop = CTR.sc || 0;
  }, 0);
  return `<div class="adm-top" style="background:linear-gradient(90deg,#0f766e,#1d4ed8)">
      <button class="adm-burger" aria-label="Menu" onclick="document.body.classList.toggle('adm-menu')"><span class="ms">menu</span></button>
      <a href="/center" class="adm-brand"><span class="ms">store</span>GCI India <small>${esc(S.center.center_code)}</small></a>
      <span class="adm-sp"></span>
      <a class="adm-tl" href="/center/wallet" title="Branch Wallet Balance"><span class="ms">account_balance_wallet</span><span>${m((S.center && S.center.wallet_balance) || 0)}</span></a>
      <a class="adm-tl" href="/" target="_blank" rel="noopener"><span class="ms">open_in_new</span><span class="t">Website</span></a>
      <a class="adm-bell" href="${ctrCnt.cord() ? '/center/course-orders' : ctrCnt.adm() ? '/center/admissions' : '/center/support'}" title="Pending work"><span class="ms">notifications</span>${tot ? `<b>${tot}</b>` : ''}</a>
    </div>
    ${centerSide()}
    <div class="adm-ov" onclick="document.body.classList.remove('adm-menu')"></div>
    <main class="adm-main" onclick="document.body.classList.remove('adm-menu')"><div class="adm-body">${inner}</div></main>`;
}

async function centerDashLoad() {
  CTR.dashBusy = true;
  const c = q => q.then(r => r.error ? null : r.count, () => null);
  const head = (t, fn) => { let q = sb.from(t).select('id', { count: 'exact', head: true }); return fn ? fn(q) : q; };
  const mc = await sb.rpc('gci_my_center'); if (!mc.error && mc.data) S.center = mc.data;
  const [stu, adm, admP, cordP, bat, exa, supN, fees, pays, rA, rO] = await Promise.all([
    c(head('profiles', q => q.eq('center_id', S.center.id))),
    c(head('gci_admissions')),
    c(head('gci_admissions', q => q.eq('status', 'pending'))),
    c(head('gci_course_orders', q => q.eq('status', 'pending'))),
    c(head('gci_batches', q => q.eq('active', true))),
    c(head('gci_exams')),
    c(head('gci_tickets', q => q.eq('status', 'open'))),
    sb.from('gci_fees').select('id,total_amount,discount').limit(5000).then(r => r.data || [], () => []),
    sb.from('gci_fee_payments').select('fee_id,amount').limit(30000).then(r => r.data || [], () => []),
    sb.from('gci_admissions').select('id,application_no,full_name,course_title,status,created_at').order('created_at', { ascending: false }).limit(6).then(r => r.data || [], () => []),
    sb.from('gci_course_orders').select('id,name,course_titles,amount,status,created_at').order('created_at', { ascending: false }).limit(5).then(r => r.data || [], () => [])
  ]);
  const feeNet = fees.reduce((n, f) => n + Math.max(0, (f.total_amount || 0) - (f.discount || 0)), 0);
  const feePaid = pays.reduce((n, p) => n + (p.amount || 0), 0);
  CTR.dash = { stu, adm, admP, cordP, bat, exa, supN, feeNet, feePaid, feePend: Math.max(0, feeNet - feePaid), rA, rO };
  if (admP !== null) A.newAdm = admP;
  if (cordP !== null) A.newCord = cordP;
  if (supN !== null) A.newSup = supN;
  CTR.dashBusy = false;
  route(1);
}

function centerDash() {
  if (!CTR.dash) { if (!CTR.dashBusy) centerDashLoad(); return bar('Dashboard') + spinner(); }
  const D = CTR.dash, c = S.center, v = n => n === null || n === undefined ? '–' : n;
  const origin = location.origin;
  const signupUrl = `${origin}/signup?center=${encodeURIComponent(c.center_code)}`;
  const admUrl = `${origin}/admission?center=${encodeURIComponent(c.center_code)}`;
  const hr = new Date().getHours(), gr = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const pend = [[D.cordP, 'course payment(s) to verify', '/center/course-orders'], [D.admP, 'admission(s) to approve', '/center/admissions'], [D.supN, 'student support query(s)', '/center/support']].filter(r => r[0] > 0);
  const stat = (ic, col, n, l, h, note) => `<a class="adm-stat" href="${h}"><div class="adm-ic" style="background:${col}"><span class="ms">${ic}</span></div><div><b>${v(n)}</b><span class="l">${l}</span>${note ? `<br><em>${note}</em>` : ''}</div></a>`;
  const pill = s => { const t = { pending: 'background:#fef3c7;color:#92400e', approved: 'background:#d1fae5;color:#065f46', rejected: 'background:#fee2e2;color:#991b1b' }; return `<span class="adm-pill" style="${t[s] || 'background:#eef0f6;color:#475'}">${esc(s)}</span>`; };
  const rA = D.rA.map(r => `<a href="/center/admission-docs/${r.id}" class="adm-row"><div><b>${esc(r.full_name || '—')}</b><small>${esc(r.course_title || '')} · ${esc(r.application_no || '')}</small></div>${pill(r.status)}</a>`).join('') || '<div class="adm-empty">No admissions yet. Click "New admission" to add your first student.</div>';
  const qa = [
    ['account_balance', 'Recharge wallet', '/center/wallet'],
    ['person_add', 'New admission', '/center/admission'],
    ['groups', 'My students', '/center/students'],
    ['event_available', 'Take attendance', '/center/attendance'],
    ['receipt_long', 'Verify payments', '/center/course-orders'],
    ['payments', 'Collect fee', '/center/fees'],
    ['add_card', 'Add fee', '/center/fee/new'],
    ['quiz', 'Create exam', '/center/exam/new'],
    ['upload_file', 'Add download', '/center/download/new'],
    ['military_tech', 'Send award', '/center/awards'],
    ['support_agent', 'Student support', '/center/support'],
    ['account_balance_wallet', 'UPI & QR settings', '/center/upi'],
    ['store', 'Branch profile', '/center/profile']
  ].map(q => `<a href="${q[2]}"><span class="ms">${q[0]}</span>${q[1]}</a>`).join('');

  return `<div class="adm-head"><div><div class="adm-crumb"><span>Branch Panel</span><span>›</span><span>${esc(c.center_code)}</span></div><h1>${esc(c.name)}</h1></div><div class="adm-act"><button class="btn bs" onclick="CTR.dash=null;route(1)"><span class="ms">refresh</span>Refresh</button></div></div>
    <div class="adm-wrap">
      <div class="adm-hello" style="background:linear-gradient(120deg,#0f766e,#1e3a8a)">
        <div>
          <h2>${gr}, ${esc((c.owner_name || 'Partner').split(' ')[0])} 👋</h2>
          <p>${pend.length ? 'Here is what needs attention at your branch today:' : 'All caught up at your branch! Share your center links below to enroll students.'}</p>
          ${pend.length ? `<div class="adm-todo">${pend.map(r => `<a href="${r[2]}"><b>${r[0]}</b> ${r[1]} →</a>`).join('')}</div>` : ''}
        </div>
        <div class="ms" style="font-size:64px;opacity:.25">store</div>
      </div>

      <div class="card p-4 mt-4 flex flex-wrap items-center justify-between gap-3" style="background:#f0fdfa;border-color:#99f6e4">
        <div class="text-sm">
          <b>Your Branch Links (Code: <span class="font-mono text-t">${esc(c.center_code)}</span>)</b>
          <p class="text-xs text-ov mt-0.5">Students who register or apply via these links are automatically linked to your branch only.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button class="btn bp text-xs" onclick="ctrCopy('${esc(signupUrl)}','Student Signup Link')">📋 Copy Signup Link</button>
          <button class="btn bs text-xs" onclick="ctrCopy('${esc(admUrl)}','Admission Form Link')">📋 Copy Admission Link</button>
        </div>
      </div>

      <div class="adm-stats">
        ${stat('account_balance_wallet', '#059669', m(c.wallet_balance || 0), 'Wallet Balance', '/center/wallet', 'Click to add money')}
        ${stat('groups', '#0f766e', D.stu, 'My Students', '/center/students', c.max_students ? 'Limit: ' + c.max_students : 'Unlimited')}
        ${stat('assignment_ind', '#ff6f61', D.adm, 'Admissions', '/center/admissions', D.admP ? D.admP + ' pending' : '')}
        ${stat('receipt_long', '#f59e0b', D.cordP, 'Course Payments Pending', '/center/course-orders')}
        ${stat('payments', '#10b981', m(D.feePaid), 'Fees Collected', '/center/fees', D.feePend ? m(D.feePend) + ' pending' : 'No dues')}
        ${stat('event_available', '#4a74e6', D.bat, 'Active Batches', '/center/batches')}
        ${stat('quiz', '#8b5cf6', D.exa, 'Branch Exams', '/center/exams')}
        ${stat('support_agent', '#f59e0b', D.supN, 'Open Queries', '/center/support')}
      </div>

      <div class="adm-h3">Quick actions</div><div class="adm-qa">${qa}</div>
      <div class="adm-h3">Recent branch admissions</div>
      <div class="adm-box"><h4>Latest admissions <a href="/center/admissions">View all →</a></h4>${rA}</div>
    </div>`;
}


/* ---- Center: Course Orders & Payment Verification (/center/course-orders) ---- */
async function ctrCordLoad() {
  CTR.cordBusy = true;
  const { data, error } = await sb.from('gci_course_orders').select('*').order('created_at', { ascending: false }).limit(500);
  if (error) toast(ctrErr(error), 'err');
  CTR.cord = data || [];
  A.newCord = CTR.cord.filter(r => r.status === 'pending').length;
  CTR.cordBusy = false;
  route(1);
}
function ctrCordAdmin() {
  if (!CTR.cord) { if (!CTR.cordBusy) ctrCordLoad(); return bar('Course orders') + spinner(); }
  const F = CTR.cordFilter, cnt = k => k === 'all' ? CTR.cord.length : CTR.cord.filter(r => r.status === k).length;
  const list = CTR.cord.filter(r => F === 'all' || r.status === F);
  const tabs = [['pending', 'Pending'], ['paid', 'Paid'], ['rejected', 'Rejected'], ['all', 'All']].map(t => `<button onclick="CTR.cordFilter='${t[0]}';route(1)" class="px-3 py-1.5 rounded-full text-sm font-semibold ${F === t[0] ? 'bg-[#1c1d1f] text-white' : 'bg-cl hover:bg-c'}">${t[1]} (${cnt(t[0])})</button>`).join('');
  const stl = { pending: 'background:#fef3c7;color:#92400e', paid: 'background:#d1fae5;color:#065f46', rejected: 'background:#fee2e2;color:#991b1b' };
  const card = r => {
    const wa = `https://wa.me/91${esc(r.mobile)}?text=${encodeURIComponent(`Hello ${r.name}, this is ${S.center.name} (GCI India) about your course order: ${r.course_titles || ''}.`)}`;
    return `<div class="card p-4"><div class="flex flex-wrap items-start justify-between gap-3"><div class="min-w-0"><b class="text-base">${esc(r.name || '(no name)')}</b> <span class="text-xs text-ov">· ${ctrDate(r.created_at)}</span><div class="text-sm mt-1"><b>${esc(r.course_titles || 'Course order')}</b></div>${r.application_no ? `<div class="text-xs mt-1">Application ID: <b class="font-mono">${esc(r.application_no)}</b>${r.admission_id ? ` · <a class="text-p underline" href="/center/admission-docs/${r.admission_id}">View application form</a>` : ''}</div>` : ''}<div class="text-sm mt-1">Paid: <b class="text-p">${m(r.amount)}</b>${r.coupon_code ? ` <span class="text-xs text-t font-bold">(Subtotal ${m(r.subtotal)} · Coupon ${esc(r.coupon_code)} −${m(r.discount)})</span>` : ''}</div></div><span class="text-xs font-bold px-3 py-1 rounded-full" style="${stl[r.status]}">${r.status.toUpperCase()}</span></div>
      <div class="flex flex-wrap gap-x-5 gap-y-1 text-sm mt-3"><span>UTR / reference: <b>${esc(r.utr)}</b></span>${r.mobile ? `<a class="text-p underline" target="_blank" rel="noopener" href="${wa}">WhatsApp ${esc(r.mobile)}</a>` : ''}${r.email ? `<span class="text-ov">${esc(r.email)}</span>` : ''}</div>
      ${r.admin_note ? `<p class="text-xs text-ov mt-2">Note: ${esc(r.admin_note)}</p>` : ''}
      <div class="flex flex-wrap gap-2 mt-3">${r.status !== 'paid' ? `<button onclick="ctrCordSet(${r.id},'paid')" class="btn bp">${r.application_no ? 'Verify payment: approve admission & unlock course' : 'Payment received: unlock courses'}</button>` : `<button onclick="ctrCordSet(${r.id},'rejected')" class="btn bs">Lock again (revoke)</button>`}${r.status === 'pending' ? `<button onclick="ctrCordSet(${r.id},'rejected')" class="btn bs">Reject</button>` : ''}<button onclick="ctrCordDelete(${r.id})" class="btn bs text-red-700">Delete</button></div></div>`;
  };
  return bar('Course orders', `<button class="btn bs" onclick="CTR.cord=null;route(1)">↻ Refresh</button>`) + `<section class="max-w-4xl mx-auto px-4 py-6"><div class="card p-4 text-sm bg-teal-50 mb-5"><b>Branch Payment Verification:</b> Here you see only your own branch (${esc(S.center.center_code)}) students' course orders. Match the UTR number and amount, then press <b>Verify payment</b> to approve the admission and unlock the course automatically.</div>
    <div class="flex flex-wrap gap-2 mb-5">${tabs}</div><div class="flex flex-col gap-3">${list.map(card).join('') || '<div class="card p-8 text-center text-ov">No course orders for your branch yet.</div>'}</div></section>`;
}
async function ctrCordSet(id, status) {
  const r = CTR.cord.find(x => x.id === id); if (!r) return;
  let note = r.admin_note || '';
  if (status === 'rejected') { const n = prompt(r.status === 'paid' ? 'Reason for revoking access (student will see this):' : 'Reason for rejecting (student will see this):', note); if (n === null) return; note = n.trim().slice(0, 480); }
  else if (!confirm('Confirm that payment of ' + m(r.amount) + ' from ' + (r.name || 'this student') + ' is verified? Their admission will be approved and courses will unlock immediately.')) return;
  const { data, error } = await sb.rpc('gci_set_course_order_status', { p_order_id: id, p_status: status, p_note: note });
  if (error) return toast(ctrErr(error), 'err');
  Object.assign(r, { status, approved_at: status === 'paid' ? new Date().toISOString() : null, admin_note: status === 'paid' ? '' : note });
  A.newCord = CTR.cord.filter(x => x.status === 'pending').length;
  if (typeof AD !== 'undefined') { AD.list = null; AD.cur = {}; }
  CTR.dash = null;
  toast(data === 'Unlocked' ? 'Payment verified ✔ Admission approved & course unlocked!' : 'Order updated.');
  route(1);
}
async function ctrCordDelete(id) {
  const r = CTR.cord.find(x => x.id === id); if (!r || !confirm('Delete this course order record?')) return;
  const { error } = await sb.from('gci_course_orders').delete().eq('id', id);
  if (error) return toast(ctrErr(error), 'err');
  CTR.cord = CTR.cord.filter(x => x.id !== id);
  A.newCord = CTR.cord.filter(x => x.status === 'pending').length;
  toast('Order deleted.'); route(1);
}

/* ---- Center: My Students (/center/students) ---- */
async function centerStuLoad() {
  CTR.stuBusy = true;
  const [p, a] = await Promise.all([
    sb.from('profiles').select('id,full_name,mobile,state,created_at').eq('center_id', S.center.id).order('created_at', { ascending: false }).limit(3000),
    sb.from('gci_admissions').select('id,user_id,application_no,full_name,mobile,email,course_title,status,created_at').eq('center_id', S.center.id).order('created_at', { ascending: false }).limit(1000)
  ]);
  if (p.error) toast(ctrErr(p.error), 'err');
  CTR.stu = p.data || [];
  const linkedIds = new Set(CTR.stu.map(s => s.id));
  const linkedMobs = new Set(CTR.stu.map(s => s.mobile).filter(Boolean));
  CTR.stuAdmOnly = (a.data || []).filter(r => (!r.user_id || !linkedIds.has(r.user_id)) && !linkedMobs.has(r.mobile));
  CTR.stuBusy = false;
  route(1);
}

function centerStudentsView() {
  if (!CTR.stu) { if (!CTR.stuBusy) centerStuLoad(); return bar('My Students') + spinner(); }
  const c = S.center, q = CTR.stuQ.trim().toLowerCase();
  const shown = CTR.stu.filter(s => !q || ((s.full_name || '') + ' ' + (s.mobile || '') + ' ' + (s.state || '')).toLowerCase().includes(q));
  const admOnly = (CTR.stuAdmOnly || []).filter(a => !q || ((a.full_name || '') + ' ' + (a.mobile || '') + ' ' + (a.application_no || '') + ' ' + (a.course_title || '')).toLowerCase().includes(q));
  const signupUrl = `${location.origin}/signup?center=${encodeURIComponent(c.center_code)}`;
  const rows = shown.map(s => `<tr class="border-t border-slate-200">
    <td class="p-3"><b>${esc(s.full_name || '(No name)')}</b> <span class="adm-pill" style="background:#d1fae5;color:#065f46">Portal Active ✔</span><div class="text-xs text-ov">${esc(s.state || '—')}</div></td>
    <td class="p-3">${s.mobile ? `<a class="text-p underline" target="_blank" rel="noopener" href="https://wa.me/91${esc(s.mobile.slice(-10))}">${esc(s.mobile)}</a>` : '—'}</td>
    <td class="p-3 text-xs text-ov">${ctrDate(s.created_at)}</td>
    <td class="p-3 text-right whitespace-nowrap"><button class="btn bs text-xs text-red-700" onclick="centerUnlinkStu('${s.id}','${esc((s.full_name || 'this student').replace(/'/g, ''))}')">Remove</button></td>
  </tr>`).join('');

  const admRows = admOnly.map(a => {
    const waText = `Hello ${a.full_name}, welcome to ${c.name} (GCI India)! Please create your free Student Portal account using this link so you can access Batches, Attendance, Fees, Mock Tests and Notes: ${signupUrl}`;
    const wa = a.mobile ? `https://wa.me/91${esc(a.mobile.slice(-10))}?text=${encodeURIComponent(waText)}` : '';
    return `<tr class="border-t border-slate-200">
      <td class="p-3"><b>${esc(a.full_name)}</b> <span class="adm-pill" style="background:#fef3c7;color:#92400e">Signup Pending</span><div class="text-xs text-ov">${esc(a.application_no)} · ${esc(a.course_title)}</div></td>
      <td class="p-3">${esc(a.mobile || '—')}${a.email ? `<div class="text-xs text-ov">${esc(a.email)}</div>` : ''}</td>
      <td class="p-3 text-xs text-ov">${ctrDate(a.created_at)}</td>
      <td class="p-3 text-right whitespace-nowrap flex gap-2 justify-end">
        ${wa ? `<a class="btn bp text-xs" target="_blank" rel="noopener" href="${wa}">📲 Send Signup Link</a>` : ''}
        <a class="btn bs text-xs" href="/center/admission-docs/${a.id}">Form / ID</a>
      </td>
    </tr>`;
  }).join('');

  return bar('My Students (' + (CTR.stu.length + (CTR.stuAdmOnly || []).length) + (c.max_students ? ' / ' + c.max_students : '') + ')', `<button class="btn bp" onclick="ctrCopy('${esc(signupUrl)}','Student Signup Link')">📋 Copy Signup Link</button>`) +
    `<div class="adm-wrap">
      <form onsubmit="centerLinkStu(event)" class="card p-4 mb-5 flex flex-col sm:flex-row gap-3 sm:items-end">
        <div class="flex-1"><label class="text-xs font-semibold block">Link an existing registered student to your branch (by Student Email or 10-digit Mobile)<input name="query" required placeholder="student@email.com or 9876543210" class="${IN} mt-1 font-normal"></label></div>
        <button type="submit" class="btn bp py-3 px-6">➕ Add to Branch</button>
      </form>
      <input id="ctr-sq" value="${esc(CTR.stuQ)}" oninput="CTR.stuQ=this.value;clearTimeout(CTR.tm);CTR.tm=setTimeout(()=>{route(1);const i=document.querySelector('#ctr-sq');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},250)" placeholder="🔍 Search student name, mobile, ID or course…" class="${IN} font-normal mb-4" style="max-width:360px">
      <h3 class="font-extrabold text-sm mb-2">Portal-Active Students (${shown.length}) <span class="font-normal text-xs text-ov">— available in Batches, Attendance, Fees, Exams &amp; Awards</span></h3>
      <div class="card overflow-x-auto mb-6"><table class="w-full text-sm">
        <thead><tr class="text-left text-xs uppercase text-ov"><th class="p-3">Student</th><th class="p-3">Mobile / WhatsApp</th><th class="p-3">Joined</th><th class="p-3"></th></tr></thead>
        <tbody>${rows || '<tr><td colspan="4" class="p-8 text-center text-ov">No portal-active students yet. Ask your admitted students to sign up via your Branch Signup Link, or link a registered student above.</td></tr>'}</tbody>
      </table></div>
      ${admRows ? `<h3 class="font-extrabold text-sm mb-2">Admitted Students — Portal Signup Pending (${admOnly.length}) <span class="font-normal text-xs text-ov">— send them your signup link so they auto-link here</span></h3>
      <div class="card overflow-x-auto"><table class="w-full text-sm">
        <thead><tr class="text-left text-xs uppercase text-ov"><th class="p-3">Student</th><th class="p-3">Contact</th><th class="p-3">Admitted</th><th class="p-3"></th></tr></thead>
        <tbody>${admRows}</tbody>
      </table></div>` : ''}
      <p class="text-xs text-ov mt-3">Note: Admin or Center Head accounts cannot be linked as students. When a student signs up with your Branch Link (<code>${esc(c.center_code)}</code>) or with the same mobile/email used on their admission form, they automatically appear in <b>Portal-Active Students</b>.</p>
    </div>`;
}

async function centerLinkStu(ev) {
  ev.preventDefault();
  const f = ev.target, b = f.querySelector('[type=submit]'), q = f.elements.query.value.trim();
  if (!q) return;
  busy(b, true);
  const { data, error } = await sb.rpc('gci_center_link_student', { p_query: q });
  busy(b, false);
  if (error) return toast(ctrErr(error), 'err');
  f.reset();
  CTR.stu = null; CTR.dash = null;
  if (typeof EXA !== 'undefined') EXA.stu = null;
  toast(data && data.already ? (data.full_name || 'Student') + ' is already in your branch.' : (data.full_name || 'Student') + ' added to your branch ✔');
  route(1);
}

async function centerUnlinkStu(uid, name) {
  if (!confirm(`Remove "${name}" from your branch? Their account will remain active, but they will no longer appear in your branch panel.`)) return;
  const { error } = await sb.rpc('gci_center_unlink_student', { p_user_id: uid });
  if (error) return toast(ctrErr(error), 'err');
  CTR.stu = null; CTR.dash = null;
  if (typeof EXA !== 'undefined') EXA.stu = null;
  toast('Student removed from branch.');
  route(1);
}


/* ---- Center: UPI & QR Payment Settings (/center/upi) ---- */
function centerUpiView() {
  const c = S.center || {};
  const isDirect = (c.payment_mode || 'branch_upi') === 'branch_upi';
  return bar('UPI & Razorpay Payment Settings') + `<div class="adm-wrap" style="max-width:780px">
    <div class="card p-5 mb-5" style="background:${isDirect ? '#f0fdfa' : '#fffbeb'};border-color:${isDirect ? '#99f6e4' : '#fde68a'}">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <b class="text-base">${isDirect ? '✔ Direct Branch UPI Active' : 'ℹ HQ-Managed Payment Mode'}</b>
          <p class="text-xs text-ov mt-1">${isDirect ? 'Your branch students see YOUR UPI / QR and Razorpay link when buying courses in Cart.' : 'Currently HQ collects course payments via HQ UPI. Contact HQ to switch to Direct Branch UPI.'}</p>
        </div>
        <a href="/center/wallet" class="btn bs text-xs">Wallet Balance: ${m(c.wallet_balance || 0)}</a>
      </div>
    </div>

    <form onsubmit="centerSaveUpi(event)" class="card p-5 flex flex-col gap-4 mb-5">
      <h3 class="font-extrabold text-lg">Your Branch UPI ID &amp; QR Code</h3>
      <p class="text-xs text-ov">Students registered under your branch (<b>${esc(c.center_code)}</b>) will see this UPI ID and QR code on the Course Checkout page.</p>
      <div class="gci-cr-fgrid">
        ${lbl('Branch UPI ID', inp('upi_id', c.upi_id || '', 'maxlength="100" placeholder="e.g. mycenter@okaxis"'), 'Students get a Copy button + Pay with UPI App link')}
        ${lbl('Payee / Branch Business Name', inp('upi_name', c.upi_name || c.name || '', 'maxlength="100" placeholder="e.g. Arman Computer Institute"'))}
      </div>
      <div class="flex gap-4 items-center flex-wrap">
        <div id="ctr-qrprev" class="w-28 h-28 rounded-lg border border-slate-300 bg-cl flex items-center justify-center overflow-hidden shrink-0">${c.upi_qr_url ? `<img src="${esc(c.upi_qr_url)}" alt="Branch UPI QR" class="w-full h-full object-contain bg-white p-1">` : '<span class="text-xs text-ov">No QR</span>'}</div>
        <div class="flex-1 min-w-0">${lbl('Upload Branch UPI QR image (JPG/PNG/WebP, max 2 MB)', `<input type="file" accept="image/jpeg,image/png,image/webp" onchange="centerUploadQr(this)" class="block mt-1 text-sm font-normal">`)}<div id="ctr-qrmsg" class="text-xs mt-1"></div></div>
      </div>
      ${lbl('…or paste QR image URL (https://)', inp('upi_qr_url', c.upi_qr_url || '', 'type="url" maxlength="500" placeholder="https://..."'))}
      <div id="ctr-upimsg" role="alert" aria-live="polite" hidden></div>
      <div class="flex gap-3"><button type="submit" class="btn bp py-3 px-8">Save UPI &amp; QR</button><a href="/center/course-orders" class="btn bs py-3">View Course Orders</a></div>
    </form>

    <form onsubmit="centerSaveRazorpay(event)" class="card p-5 flex flex-col gap-4" style="border-color:${c.razorpay_enabled && (c.razorpay_link || c.razorpay_key_id) ? '#93c5fd' : '#e2e8f0'}">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2"><span class="ms text-p">credit_card</span><h3 class="font-extrabold text-lg">Razorpay Payment Link &amp; Checkout</h3></div>
        ${c.razorpay_enabled && (c.razorpay_link || c.razorpay_key_id)
          ? '<span class="text-xs font-bold px-2.5 py-1 rounded-full" style="background:#dbeafe;color:#1d4ed8">✔ Razorpay Active</span>'
          : '<span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-cl text-ov">Not Active</span>'}
      </div>
      <p class="text-xs text-ov">Collect student course fees directly in your own Razorpay account via <b>UPI, Debit/Credit Cards &amp; NetBanking</b>. Paste your <b>Razorpay Payment Link / Razorpay.me link</b> below (recommended — works instantly with zero coding).</p>
      <label class="flex items-center gap-2.5 text-sm font-bold cursor-pointer">
        <input type="checkbox" name="razorpay_enabled" class="w-4 h-4 accent-black" ${c.razorpay_enabled ? 'checked' : ''}>
        Enable Razorpay on Course Checkout for my branch students
      </label>
      ${lbl('Branch Razorpay Payment Link (Razorpay.me / Payment Page / Payment Link)',
        inp('razorpay_link', c.razorpay_link || '', 'type="url" maxlength="500" placeholder="https://razorpay.me/@yourbranch or https://rzp.io/l/..."'),
        'Accepted domains: https://razorpay.me/..., https://rzp.io/..., https://pages.razorpay.com/...')}
      ${lbl('Razorpay Key ID (Optional — for In-Page Popup Checkout)',
        inp('razorpay_key_id', c.razorpay_key_id || '', 'maxlength="100" placeholder="rzp_live_xxxxxxxxxxxxxx"'),
        'Optional: If entered, students get an embedded Razorpay popup right on the Cart page. NEVER paste your Key Secret here.')}
      <div id="ctr-rzpmsg" role="alert" aria-live="polite" hidden></div>
      <div class="flex flex-wrap items-center gap-3">
        <button type="submit" class="btn bp py-3 px-8">Save Razorpay Settings</button>
        ${c.razorpay_link ? `<a href="${esc(c.razorpay_link)}" target="_blank" rel="noopener" class="btn bs py-3 text-xs">Test My Razorpay Link ↗</a>` : ''}
      </div>
    </form>
  </div>`;
}

async function centerUploadQr(input) {
  const f = input.files[0], msg = $('#ctr-qrmsg'); if (!f) return;
  if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { msg.textContent = 'Please choose a JPG, PNG or WebP image.'; msg.className = 'text-xs mt-1 text-red-700'; return; }
  if (f.size > 2 * 1024 * 1024) { msg.textContent = 'Image is larger than 2 MB.'; msg.className = 'text-xs mt-1 text-red-700'; return; }
  msg.textContent = 'Uploading QR…'; msg.className = 'text-xs mt-1 text-ov';
  const path = 'center_qr_' + S.center.id + '/' + Date.now() + '-' + f.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-');
  const { error } = await sb.storage.from('thumbnails').upload(path, f, { contentType: f.type, cacheControl: '31536000' });
  if (error) { msg.textContent = 'Upload failed: ' + error.message; msg.className = 'text-xs mt-1 text-red-700'; return; }
  const url = sb.storage.from('thumbnails').getPublicUrl(path).data.publicUrl;
  document.querySelector('input[name=upi_qr_url]').value = url;
  $('#ctr-qrprev').innerHTML = `<img src="${esc(url)}" alt="Branch UPI QR" class="w-full h-full object-contain bg-white p-1">`;
  msg.textContent = 'QR uploaded ✔ (click Save UPI & QR to apply)'; msg.className = 'text-xs mt-1 text-t font-bold';
}

async function centerSaveUpi(ev) {
  ev.preventDefault();
  const f = ev.target, e = f.elements, b = f.querySelector('[type=submit]');
  busy(b, true);
  const { data, error } = await sb.rpc('gci_center_update_upi', {
    p_upi_id: e.upi_id.value.trim(),
    p_upi_name: e.upi_name.value.trim(),
    p_upi_qr_url: e.upi_qr_url.value.trim()
  });
  busy(b, false);
  if (error) return say('#ctr-upimsg', ctrErr(error));
  S.center = data;
  say('#ctr-upimsg', 'Branch UPI & QR saved ✔ Live for your students now!', true);
  toast('Branch UPI & QR saved ✔');
}

async function centerSaveRazorpay(ev) {
  ev.preventDefault();
  const f = ev.target, e = f.elements, b = f.querySelector('[type=submit]');
  const on = e.razorpay_enabled.checked;
  const link = e.razorpay_link.value.trim();
  const key = e.razorpay_key_id.value.trim();
  if (on && !link && !key) return say('#ctr-rzpmsg', 'Please paste your Razorpay Payment Link or Key ID before enabling Razorpay.');
  if (link && !/^https:\/\/([a-z0-9\-]+\.)?(rzp\.io|razorpay\.me|razorpay\.com)(\/.*)?$/i.test(link)) {
    return say('#ctr-rzpmsg', 'Please enter a valid Razorpay URL (https://razorpay.me/..., https://rzp.io/... or https://pages.razorpay.com/...).');
  }
  if (key && !/^rzp_(live|test)_[A-Za-z0-9]{8,40}$/.test(key)) {
    return say('#ctr-rzpmsg', 'Razorpay Key ID must start with rzp_live_ or rzp_test_ (never enter your Key Secret).');
  }
  busy(b, true);
  const { data, error } = await sb.rpc('gci_center_update_razorpay', {
    p_razorpay_enabled: on,
    p_razorpay_link: link,
    p_razorpay_key_id: key
  });
  busy(b, false);
  if (error) return say('#ctr-rzpmsg', ctrErr(error));
  S.center = data;
  say('#ctr-rzpmsg', on ? 'Branch Razorpay saved ✔ Live for your students now!' : 'Razorpay settings saved ✔', true);
  toast('Branch Razorpay settings saved ✔');
  route(1);
}


/* ---- Center: Branch Profile (/center/profile) ---- */
function centerProfileView() {
  const c = S.center || {};
  const signupUrl = `${location.origin}/signup?center=${encodeURIComponent(c.center_code)}`;
  const admUrl = `${location.origin}/admission?center=${encodeURIComponent(c.center_code)}`;
  return bar('Branch Profile & Links') + `<div class="adm-wrap" style="max-width:760px">
    <div class="card p-5 mb-5 flex flex-col gap-3">
      <div class="flex items-center justify-between gap-2 flex-wrap"><h3 class="font-extrabold">Official Branch Identity</h3>${ctrPill(c.status)}</div>
      <div class="grid sm:grid-cols-2 gap-3 text-sm">
        <div class="bg-cl rounded-lg p-3"><span class="text-xs text-ov block">Center Code</span><b class="font-mono text-base">${esc(c.center_code)}</b></div>
        <div class="bg-cl rounded-lg p-3"><span class="text-xs text-ov block">Student Limit</span><b>${c.max_students ? c.max_students + ' students' : 'Unlimited'}</b></div>
      </div>
      <div class="text-xs text-ov">Student Signup Link: <code class="bg-cl px-1.5 py-0.5 rounded text-black">${esc(signupUrl)}</code> <button type="button" class="text-p font-bold underline ml-1" onclick="ctrCopy('${esc(signupUrl)}','Signup Link')">Copy</button></div>
      <div class="text-xs text-ov">Online Admission Link: <code class="bg-cl px-1.5 py-0.5 rounded text-black">${esc(admUrl)}</code> <button type="button" class="text-p font-bold underline ml-1" onclick="ctrCopy('${esc(admUrl)}','Admission Link')">Copy</button></div>
    </div>
    <form onsubmit="centerSaveProfile(event)" class="card p-5 flex flex-col gap-4">
      <h3 class="font-extrabold">Update Branch Details</h3>
      ${lbl('Branch / Center Name *', inp('name', c.name, 'required maxlength="120"'))}
      <div class="gci-cr-fgrid">
        ${lbl('Center Head Name *', inp('owner_name', c.owner_name, 'required maxlength="100"'))}
        ${lbl('Mobile Number *', inp('mobile', c.mobile, 'required inputmode="numeric" maxlength="14"'))}
      </div>
      ${lbl('Contact Email', inp('email', c.email, 'type="email" maxlength="120"'))}
      <div class="gci-cr-fgrid">
        ${lbl('City', inp('city', c.city, 'maxlength="80"'))}
        ${lbl('State', `<select name="state" class="${IN} mt-1 font-normal"><option value="">Select state</option>${STATES.map(s => `<option ${c.state === s ? 'selected' : ''}>${s}</option>`).join('')}</select>`)}
      </div>
      ${lbl('Address', area('address', c.address, 2, 'maxlength="300"'))}
      <div id="ctr-pmsg" role="alert" aria-live="polite" hidden></div>
      <div><button type="submit" class="btn bp py-3 px-8">Save Changes</button></div>
    </form>
  </div>`;
}

async function centerSaveProfile(ev) {
  ev.preventDefault();
  const f = ev.target, e = f.elements, b = f.querySelector('[type=submit]');
  const mob = e.mobile.value.replace(/\D/g, '').slice(-10);
  if (!/^[6-9]\d{9}$/.test(mob)) return say('#ctr-pmsg', 'Enter a valid 10-digit mobile number.');
  busy(b, true);
  const { data, error } = await sb.rpc('gci_center_update_profile', {
    p_name: e.name.value.trim(), p_owner_name: e.owner_name.value.trim(), p_mobile: mob,
    p_email: e.email.value.trim(), p_city: e.city.value.trim(), p_state: e.state.value, p_address: e.address.value.trim()
  });
  busy(b, false);
  if (error) return say('#ctr-pmsg', ctrErr(error));
  S.center = data;
  say('#ctr-pmsg', 'Branch profile updated ✔', true);
  route(1);
}

/* ============================================================================
   3. HQ SUPER ADMIN: MANAGE CENTERS (/admin/centers, /admin/center/:id, /admin/center-view/:id)
   ============================================================================ */
function centerAdminView(b, x) {
  if (b === 'center') return hqCenterForm(x);
  if (b === 'center-view') return hqCenterDetail(+x);
  if (b === 'center-docs') return hqCenterDocsView(+x);
  return hqCenterList();
}

async function hqCentersLoad() {
  CTR.busy = true; CTR.err = '';
  const { data, error } = await sb.from('gci_centers').select('*').order('created_at', { ascending: false }).limit(1000);
  if (error) { CTR.err = ctrErr(error); toast(CTR.err, 'err'); }
  CTR.list = data || [];
  A.newCtr = CTR.list.filter(r => r.status === 'pending').length;
  CTR.busy = false;
  route(1);
}

function hqCenterList() {
  const add = '<a href="/admin/center/new" class="btn bg-white text-black">+ Add new center</a>';
  if (!CTR.list) { if (!CTR.busy) hqCentersLoad(); return bar('Centers & Branches', add) + spinner(); }
  const L = CTR.list, q = CTR.q.trim().toLowerCase();
  const cnt = k => k === 'all' ? L.length : L.filter(r => r.status === k).length;
  const shown = L.filter(r => (CTR.tab === 'all' || r.status === CTR.tab) && (!q || (r.name + ' ' + r.center_code + ' ' + r.owner_name + ' ' + r.mobile + ' ' + r.email + ' ' + r.city + ' ' + r.state).toLowerCase().includes(q)));
  const tabs = [['pending', 'Pending'], ['approved', 'Approved'], ['suspended', 'Suspended'], ['rejected', 'Rejected'], ['all', 'All']].map(([k, l]) =>
    `<button class="${CTR.tab === k ? 'on' : ''}" onclick="CTR.tab='${k}';route(1)">${l} (${cnt(k)})</button>`).join('');

  const card = r => {
    const wa = `https://wa.me/91${esc(r.mobile)}?text=${encodeURIComponent(`Hello ${r.owner_name}, this is GCI India HQ regarding your branch ${r.name} (${r.center_code}).`)}`;
    return `<div class="card p-4" ${r.status === 'pending' ? 'style="border-left:4px solid #f59e0b"' : ''}>
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="min-w-0">
          <b class="text-base">${esc(r.name)}</b> <span class="text-xs font-mono bg-cl px-2 py-0.5 rounded font-bold">${esc(r.center_code)}</span>
          <div class="text-sm mt-1">Head: <b>${esc(r.owner_name)}</b> · ${esc(r.city || '—')}${r.state ? ', ' + esc(r.state) : ''}</div>
          <div class="text-xs text-ov mt-1">📱 <a class="text-p underline" target="_blank" rel="noopener" href="${wa}">${esc(r.mobile)}</a>${r.email ? ' · ✉️ ' + esc(r.email) : ''} · Applied ${ctrDate(r.created_at)} · Quota: ${r.max_students ? r.max_students + ' students' : 'Unlimited'}</div>
          ${r.address ? `<div class="text-xs text-ov mt-0.5">📍 ${esc(r.address)}</div>` : ''}
          ${r.admin_note ? `<div class="text-xs text-red-700 mt-1">Note: ${esc(r.admin_note)}</div>` : ''}
        </div>
        ${ctrPill(r.status)}
      </div>
      <div class="flex flex-wrap gap-2 mt-3 items-center">
        <a href="/admin/center-view/${r.id}" class="btn bp">📊 View Data &amp; Students</a>
        <a href="/admin/center/${r.id}" class="btn bs">Edit</a>
        ${r.status !== 'approved' ? `<button class="btn bs text-teal-800" onclick="hqCenterStatus(${r.id},'approved')">✔ Approve</button>` : `<button class="btn bs text-amber-800" onclick="hqCenterStatus(${r.id},'suspended')">⏸ Suspend</button>`}
        ${r.status === 'pending' ? `<button class="btn bs text-red-700" onclick="hqCenterStatus(${r.id},'rejected')">✖ Reject</button>` : ''}
        <button class="btn bs text-red-700 ml-auto" onclick="hqCenterDelete(${r.id})">🗑 Delete</button>
      </div>
    </div>`;
  };

  return bar('Centers & Branches', add) + `<div class="adm-wrap">
    ${CTR.err ? `<div class="card p-4 text-sm bg-red-50 mb-4">${esc(CTR.err)}</div>` : ''}
    <div class="card p-4 text-sm bg-teal-50 mb-5"><b>Full HQ Control:</b> Approve, reject, suspend, inspect, or delete any branch center here. Approved centers log in at <b>/center</b> and see <b>only their own branch students &amp; data</b> — they can never see HQ data or other branches. Share <code>${esc(location.origin)}/center-register</code> with partners who want to apply.</div>
    <div class="exa-tabs">${tabs}</div>
    <input id="hq-ctr-q" value="${esc(CTR.q)}" oninput="CTR.q=this.value;clearTimeout(CTR.tm);CTR.tm=setTimeout(()=>{route(1);const i=document.querySelector('#hq-ctr-q');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},250)" placeholder="🔍 Search center name, code, city, owner, mobile…" class="${IN} font-normal mb-4" style="max-width:400px">
    <div class="flex flex-col gap-3">${shown.map(card).join('') || '<div class="card p-8 text-center text-ov">No centers in this tab. Click <b>+ Add new center</b> to create one directly.</div>'}</div>
  </div>`;
}

async function hqCenterStatus(id, status) {
  const c = (CTR.list || []).find(r => r.id === id); if (!c) return;
  let note = c.admin_note || '';
  if (status === 'rejected' || status === 'suspended') {
    const msg = status === 'rejected' ? 'Reason for rejecting this center (shown to applicant):' : 'Reason for suspending this center (shown to branch admin):';
    const n = prompt(msg, note);
    if (n === null) return;
    note = n.trim().slice(0, 500);
  } else if (!confirm(`Approve "${c.name}" (${c.center_code})? The center administrator will immediately get access to their /center panel.`)) return;
  const { data, error } = await sb.rpc('gci_admin_set_center_status', { p_id: id, p_status: status, p_note: note });
  if (error) return toast(ctrErr(error), 'err');
  Object.assign(c, data);
  A.newCtr = (CTR.list || []).filter(r => r.status === 'pending').length;
  delete CTR.view[id];
  toast(status === 'approved' ? 'Center approved ✔' : status === 'suspended' ? 'Center suspended.' : 'Center rejected.');
  route(1);
}

async function hqCenterDelete(id) {
  const c = (CTR.list || []).find(r => r.id === id);
  if (!c || !confirm(`Delete center "${c.name}" (${c.center_code})?\n\nThe branch administrator will immediately lose Center Panel access. Existing student accounts will remain safe in HQ.`)) return;
  const { error } = await sb.from('gci_centers').delete().eq('id', id);
  if (error) return toast(ctrErr(error), 'err');
  CTR.list = CTR.list.filter(r => r.id !== id);
  A.newCtr = CTR.list.filter(r => r.status === 'pending').length;
  delete CTR.view[id];
  toast('Center deleted.');
  go('/admin/centers');
}

function hqCenterForm(x) {
  const isNew = !x || x === 'new';
  if (!isNew && !CTR.list) { if (!CTR.busy) hqCentersLoad(); return bar('Center') + spinner(); }
  const c = isNew
    ? { name: '', center_code: '', owner_name: '', mobile: '', email: '', city: '', state: '', address: '', max_students: 0, status: 'approved', admin_note: '' }
    : (CTR.list || []).find(r => r.id == x);
  if (!c) return msgV('Center not found', '', '/admin/centers', 'Back to centers');

  return bar(isNew ? 'Add new center / branch' : 'Edit center') + `<div class="adm-wrap"><form onsubmit="hqCenterSave(event,${isNew ? 'null' : c.id})" class="card p-5 flex flex-col gap-4" style="max-width:760px">
    <div class="gci-cr-fgrid">
      ${lbl('Branch / Center Name *', inp('name', c.name, 'required maxlength="120" placeholder="e.g. GCI India – Bareilly Branch"'))}
      ${lbl('Center Code (optional)', inp('center_code', c.center_code, 'maxlength="30" placeholder="Auto e.g. GCI-BR-001" style="text-transform:uppercase"'), 'Leave blank to auto-generate')}
    </div>
    <div class="gci-cr-fgrid">
      ${lbl('Center Admin Login Email' + (isNew ? ' *' : ' (leave blank to keep current)'), inp('owner_email', isNew ? '' : c.email, (isNew ? 'required ' : '') + 'type="email" maxlength="120" placeholder="partner@gmail.com"'), 'Must be a registered account on this website')}
      ${lbl('Center Head Full Name *', inp('owner_name', c.owner_name, 'required maxlength="100"'))}
    </div>
    <div class="gci-cr-fgrid">
      ${lbl('Mobile Number *', inp('mobile', c.mobile, 'required inputmode="numeric" maxlength="14" placeholder="10-digit number"'))}
      ${lbl('Display Contact Email', inp('email', c.email, 'type="email" maxlength="120"'))}
    </div>
    <div class="gci-cr-fgrid">
      ${lbl('City', inp('city', c.city, 'maxlength="80"'))}
      ${lbl('State', `<select name="state" class="${IN} mt-1 font-normal"><option value="">Select state</option>${STATES.map(s => `<option ${c.state === s ? 'selected' : ''}>${s}</option>`).join('')}</select>`)}
    </div>
    ${lbl('Full Branch Address', area('address', c.address, 2, 'maxlength="300"'))}
    <div class="gci-cr-fgrid">
      ${lbl('Status', `<select name="status" class="${IN} mt-1 font-normal">${[['approved', 'Approved (Active)'], ['pending', 'Pending Approval'], ['suspended', 'Suspended'], ['rejected', 'Rejected']].map(([k, l]) => `<option value="${k}" ${c.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}
      ${lbl('Max Students Quota (0 = Unlimited)', inp('max_students', c.max_students || 0, 'type="number" min="0"'))}
    </div>
    <div class="border-t border-slate-200 pt-4 mt-1"><h3 class="font-extrabold text-base mb-3">Branch UPI &amp; Payment Mode</h3>
      ${lbl('Course Payment Collection Mode', `<select name="payment_mode" class="${IN} mt-1 font-normal"><option value="branch_upi" ${(c.payment_mode || 'branch_upi') === 'branch_upi' ? 'selected' : ''}>Branch UPI / QR (Branch collects directly)</option><option value="hq_upi" ${c.payment_mode === 'hq_upi' ? 'selected' : ''}>HQ UPI / QR (HQ collects all payments)</option></select>`)}
      <div class="grid sm:grid-cols-2 gap-4 mt-3">
        ${lbl('Branch UPI ID (optional)', inp('upi_id', c.upi_id || '', 'maxlength="100" placeholder="branch@okaxis"'))}
        ${lbl('Branch UPI Payee Name', inp('upi_name', c.upi_name || '', 'maxlength="100" placeholder="Branch business name"'))}
      </div>
      <div class="mt-3">${lbl('Branch UPI QR URL (optional)', inp('upi_qr_url', c.upi_qr_url || '', 'type="url" maxlength="500" placeholder="https://..."'))}</div>
    </div>
    ${lbl('HQ Note / Rejection or Suspension Reason', area('admin_note', c.admin_note, 2, 'maxlength="500"'))}
    <div id="hq-cmsg" role="alert" aria-live="polite" hidden></div>
    <div class="flex gap-3"><button type="submit" class="btn bp py-3 px-8">${isNew ? 'Create Center' : 'Save Changes'}</button><a href="/admin/centers" class="btn bs py-3">Cancel</a></div>
  </form></div>`;
}

async function hqCenterSave(ev, id) {
  ev.preventDefault();
  const f = ev.target, e = f.elements, b = f.querySelector('[type=submit]');
  const mob = e.mobile.value.replace(/\D/g, '').slice(-10);
  if (!/^[6-9]\d{9}$/.test(mob)) return say('#hq-cmsg', 'Please enter a valid 10-digit mobile number.');
  busy(b, true);
  const { data, error } = await sb.rpc('gci_admin_save_center', {
    p_id: id,
    p_owner_email: e.owner_email.value.trim(),
    p_name: e.name.value.trim(),
    p_owner_name: e.owner_name.value.trim(),
    p_mobile: mob,
    p_email: e.email.value.trim(),
    p_city: e.city.value.trim(),
    p_state: e.state.value,
    p_address: e.address.value.trim(),
    p_code: e.center_code.value.trim().toUpperCase(),
    p_max_students: parseInt(e.max_students.value || '0', 10) || 0,
    p_status: e.status.value,
    p_admin_note: e.admin_note.value.trim()
  });
  if (error) { busy(b, false); return say('#hq-cmsg', error.code === '23505' ? 'This center code or owner account is already in use.' : ctrErr(error)); }
  if (data && data.id) {
    await sb.rpc('gci_admin_update_center_finance', {
      p_center_id: data.id,
      p_payment_mode: e.payment_mode ? e.payment_mode.value : 'branch_upi',
      p_hq_commission_pct: 0,
      p_upi_id: e.upi_id ? e.upi_id.value.trim() : '',
      p_upi_name: e.upi_name ? e.upi_name.value.trim() : '',
      p_upi_qr_url: e.upi_qr_url ? e.upi_qr_url.value.trim() : ''
    });
  }
  busy(b, false);
  CTR.list = null; delete CTR.view[data.id];
  toast('Center & Finance settings saved ✔');
  go('/admin/center-view/' + data.id);
}

async function hqCenterDetailLoad(id) {
  CTR.viewBusy[id] = true;
  const c = (CTR.list || []).find(r => r.id === id) || {};
  const signKyc = async path => {
    if (!path) return '';
    try {
      const r = await sb.storage.from('center-kyc').createSignedUrl(path, 600);
      return (r && r.data && r.data.signedUrl) || '';
    } catch (_) { return ''; }
  };
  const [st, stu, adm, kPhoto, kCert, kAadF, kAadB] = await Promise.all([
    sb.rpc('gci_admin_center_stats', { p_center_id: id }),
    sb.from('profiles').select('id,full_name,mobile,state,created_at').eq('center_id', id).order('created_at', { ascending: false }).limit(500),
    sb.from('gci_admissions').select('id,application_no,full_name,course_title,status,created_at').eq('center_id', id).order('created_at', { ascending: false }).limit(50),
    signKyc(c.director_photo_path),
    signKyc(c.director_cert_path),
    signKyc(c.aadhaar_front_path),
    signKyc(c.aadhaar_back_path)
  ]);
  CTR.view[id] = {
    stats: (st.data || {}),
    students: (stu.data || []),
    admissions: (adm.data || []),
    kyc: [
      { label: 'Photo of Director', path: c.director_photo_path || '', url: kPhoto },
      { label: 'Director Certificate / Marksheet', path: c.director_cert_path || '', url: kCert },
      { label: 'Aadhaar Front', path: c.aadhaar_front_path || '', url: kAadF },
      { label: 'Aadhaar Back', path: c.aadhaar_back_path || '', url: kAadB }
    ]
  };
  CTR.viewBusy[id] = false;
  route(1);
}

function hqCenterDetail(id) {
  if (!CTR.list) { if (!CTR.busy) hqCentersLoad(); return bar('Center Details') + spinner(); }
  const c = CTR.list.find(r => r.id === id);
  if (!c) return msgV('Center not found', '', '/admin/centers', 'Back to centers');
  if (!CTR.view[id]) { if (!CTR.viewBusy[id]) hqCenterDetailLoad(id); return bar(c.name) + spinner(); }

  const V = CTR.view[id], S2 = V.stats;
  const stat = (ic, col, n, l, note) => `<div class="adm-stat"><div class="adm-ic" style="background:${col}"><span class="ms">${ic}</span></div><div><b>${n ?? 0}</b><span class="l">${l}</span>${note ? `<br><em>${note}</em>` : ''}</div></div>`;
  const wa = `https://wa.me/91${esc(c.mobile)}?text=${encodeURIComponent(`Hello ${c.owner_name}, this is GCI India HQ regarding ${c.name} (${c.center_code}).`)}`;
  const stuRows = V.students.map(s => `<tr class="border-t border-slate-200"><td class="p-2.5"><b>${esc(s.full_name || '(No name)')}</b></td><td class="p-2.5">${esc(s.mobile || '—')}</td><td class="p-2.5 text-xs text-ov">${esc(s.state || '—')}</td><td class="p-2.5 text-xs text-ov">${ctrDate(s.created_at)}</td></tr>`).join('');
  const admRows = V.admissions.map(a => `<a href="/admin/admission-docs/${a.id}" class="adm-row"><div><b>${esc(a.full_name)}</b><small>${esc(a.course_title)} · ${esc(a.application_no)}</small></div><span class="adm-pill" style="background:#eef0f6;color:#475069">${esc(a.status)}</span></a>`).join('');

  return bar(c.name, `<a href="/admin/center-docs/${c.id}" class="btn bp">🪪 Franchise Cert &amp; ID</a><a href="/admin/center/${c.id}" class="btn bs">Edit</a><a href="/admin/centers" class="btn bs">← All Centers</a>`) + `<div class="adm-wrap">
    <div class="card p-5 mb-5 flex flex-wrap items-start justify-between gap-4">
      <div>
        <div class="flex items-center gap-2 flex-wrap"><b class="text-xl">${esc(c.name)}</b> <span class="font-mono text-xs bg-cl px-2 py-1 rounded font-bold">${esc(c.center_code)}</span> ${ctrPill(c.status)}</div>
        <p class="text-sm text-ov mt-2">Admin: <b>${esc(c.owner_name)}</b> · 📱 <a class="text-p underline" href="${wa}" target="_blank" rel="noopener">${esc(c.mobile)}</a>${c.email ? ' · ✉️ ' + esc(c.email) : ''}</p>
        <p class="text-xs text-ov mt-1">📍 ${esc([c.address, c.city, c.state, c.pincode].filter(Boolean).join(', ') || 'No address')}${c.lab_capacity ? ' · 💻 ' + esc(c.lab_capacity) : ''} · Created ${ctrDate(c.created_at)}</p>
        ${c.admin_note ? `<p class="text-xs text-red-700 mt-1">HQ Note: ${esc(c.admin_note)}</p>` : ''}
      </div>
      <div class="flex flex-wrap gap-2">
        ${c.status !== 'approved' ? `<button class="btn bp" onclick="hqCenterStatus(${c.id},'approved')">✔ Approve</button>` : `<button class="btn bs text-amber-800" onclick="hqCenterStatus(${c.id},'suspended')">⏸ Suspend</button>`}
        ${c.status === 'pending' ? `<button class="btn bs text-red-700" onclick="hqCenterStatus(${c.id},'rejected')">✖ Reject</button>` : ''}
        <a href="${wa}" target="_blank" rel="noopener" class="btn bs">💬 WhatsApp</a>
        <button class="btn bs text-red-700" onclick="hqCenterDelete(${c.id})">🗑 Delete</button>
      </div>
    </div>

    <div class="adm-stats" style="margin-top:0">
      ${stat('account_balance', '#059669', m(c.wallet_balance || 0), 'Wallet Balance', 'Prepaid credits')}
      ${stat('groups', '#0f766e', S2.students, 'Branch Students', c.max_students ? 'Limit: ' + c.max_students : 'Unlimited')}
      ${stat('assignment_ind', '#ff6f61', S2.admissions, 'Admissions', S2.pending_admissions ? S2.pending_admissions + ' pending' : '')}
      ${stat('payments', '#10b981', m(S2.fee_paid || 0), 'Offline Fees Collected', S2.fee_pending ? m(S2.fee_pending) + ' pending' : 'No dues')}
      ${stat('receipt_long', '#2563eb', m(S2.course_sales || 0), 'Online Course Sales', 'Paid course orders')}
      ${stat('event_available', '#4a74e6', S2.batches, 'Batches')}
      ${stat('quiz', '#8b5cf6', S2.exams, 'Exams')}
      ${stat('support_agent', '#f59e0b', S2.open_tickets, 'Open Queries')}
    </div>

    <div class="adm-box mt-6">
      <h4>Director KYC Verification Documents</h4>
      <div class="gci-hq-kyc-grid">
        ${(V.kyc || []).map(k => {
          const isPdf = k.path && k.path.toLowerCase().endsWith('.pdf');
          return `<div class="gci-hq-kyc-card">
            <div class="text-xs font-extrabold text-slate-900">${esc(k.label)}</div>
            ${k.url
              ? (isPdf
                  ? `<div class="gci-hq-kyc-thumb flex flex-col items-center justify-center text-ov gap-1"><span class="ms text-p" style="font-size:34px">picture_as_pdf</span><span class="text-xs font-semibold">PDF Document</span></div>`
                  : `<a href="${esc(k.url)}" target="_blank" rel="noopener"><img src="${esc(k.url)}" alt="${esc(k.label)}" class="gci-hq-kyc-thumb"></a>`)
              : `<div class="gci-hq-kyc-thumb flex items-center justify-center text-xs text-ov">Not uploaded</div>`}
            ${k.url ? `<a href="${esc(k.url)}" target="_blank" rel="noopener" class="btn bs py-1.5 text-xs text-center font-bold">Open Full Document ↗</a>` : ''}
          </div>`;
        }).join('')}
      </div>
    </div>

    <div class="adm-two mt-6">
      <div class="adm-box">
        <h4>Branch Students (${V.students.length})</h4>
        <div class="overflow-x-auto"><table class="w-full text-sm"><thead><tr class="text-left text-xs text-ov"><th class="p-2">Name</th><th class="p-2">Mobile</th><th class="p-2">State</th><th class="p-2">Joined</th></tr></thead><tbody>${stuRows || '<tr><td colspan="4" class="p-6 text-center text-ov">No students yet.</td></tr>'}</tbody></table></div>
      </div>
      <div class="adm-box">
        <h4>Recent Branch Admissions (${V.admissions.length})</h4>
        ${admRows || '<div class="adm-empty">No admissions yet.</div>'}
      </div>
    </div>
  </div>`;
}

async function hqSettleCenter(id, amt) {
  if (!confirm(`Mark HQ royalty of ${m(amt)} as SETTLED (received from this branch)?`)) return;
  const { data, error } = await sb.rpc('gci_admin_settle_center_orders', { p_center_id: id });
  if (error) return toast(ctrErr(error), 'err');
  delete CTR.view[id];
  toast(`${data || 0} order(s) marked settled ✔`);
  route(1);
}

/* ============================================================================
   4. BRANCH WALLET & RECHARGE (/center/wallet)
   ============================================================================ */
async function centerWalletLoad() {
  CTR.wtxnsBusy = true;
  const [mc, r, t] = await Promise.all([
    sb.rpc('gci_my_center'),
    sb.from('gci_wallet_requests').select('*').order('created_at', { ascending: false }).limit(100),
    sb.from('gci_center_wallet_txns').select('*').order('created_at', { ascending: false }).limit(200)
  ]);
  if (!mc.error && mc.data) S.center = mc.data;
  if (r.error) toast(ctrErr(r.error), 'err');
  CTR.wreqs = r.data || [];
  CTR.wtxns = t.data || [];
  CTR.wtxnsBusy = false;
  route(1);
}

function centerWalletView() {
  if (!CTR.wtxns) { if (!CTR.wtxnsBusy) centerWalletLoad(); return bar('Wallet & Recharge') + spinner(); }
  const c = S.center || {}, txns = CTR.wtxns || [], reqs = CTR.wreqs || [];
  const totIn = txns.filter(x => x.txn_type === 'credit').reduce((n, x) => n + x.amount, 0);
  const totOut = txns.filter(x => x.txn_type === 'debit').reduce((n, x) => n + x.amount, 0);
  const stg = window.GCI_SETTINGS || {}, cfg = window.GCI_CONFIG || {};
  const hqUpi = (stg.upi_id || cfg.UPI_ID || '').trim();
  const hqName = (stg.upi_name || cfg.UPI_NAME || 'GCI India HQ').trim();
  const hqQr = (stg.upi_qr_url || cfg.UPI_QR || '').trim();
  const upiLink = hqUpi ? `upi://pay?pa=${encodeURIComponent(hqUpi)}&pn=${encodeURIComponent(hqName)}&cu=INR&tn=${encodeURIComponent('Wallet ' + c.center_code)}` : '';
  const waHq = 'https://wa.me/' + ((window.GCI_ORG && GCI_ORG.whatsapp) || '919932295992');

  const stat = (ic, col, n, l) => `<div class="adm-stat"><div class="adm-ic" style="background:${col}"><span class="ms">${ic}</span></div><div><b>${n}</b><span class="l">${l}</span></div></div>`;
  const feeRows = (A.courses || []).map(co => `<tr class="border-t border-slate-200"><td class="p-2.5"><b>${esc(co.title)}</b></td><td class="p-2.5 text-right whitespace-nowrap">${co.center_fee ? `<b class="text-p">${m(co.center_fee)}</b>` : '<span class="text-t font-bold">₹0 (Free)</span>'}</td></tr>`).join('');
  const reqStl = { pending: 'background:#fef3c7;color:#92400e', approved: 'background:#d1fae5;color:#065f46', rejected: 'background:#fee2e2;color:#991b1b' };
  const reqRows = reqs.map(r => `<div class="adm-row"><div><b>${m(r.amount)}</b> · UTR: <span class="font-mono">${esc(r.utr)}</span><small>${ctrDate(r.created_at)}${r.admin_note ? ' · HQ: ' + esc(r.admin_note) : ''}</small></div><span class="adm-pill" style="${reqStl[r.status] || ''}">${esc(r.status.toUpperCase())}</span></div>`).join('');
  const txnRows = txns.map(t => `<tr class="border-t border-slate-200"><td class="p-2.5 text-xs text-ov whitespace-nowrap">${ctrDate(t.created_at)}</td><td class="p-2.5 text-sm">${esc(t.note)}</td><td class="p-2.5 text-right whitespace-nowrap font-bold" style="color:${t.txn_type === 'credit' ? '#047857' : '#b91c1c'}">${t.txn_type === 'credit' ? '+' : '−'}${m(t.amount)}</td><td class="p-2.5 text-right whitespace-nowrap text-xs font-mono"><b>${m(t.balance_after)}</b></td></tr>`).join('');

  return bar('Wallet & Recharge', `<button class="btn bs" onclick="CTR.wtxns=null;route(1)">↻ Refresh</button>`) + `<div class="adm-wrap">
    <div class="adm-stats" style="margin-top:0">
      ${stat('account_balance_wallet', '#059669', m(c.wallet_balance || 0), 'Available Balance')}
      ${stat('add_circle', '#2563eb', m(totIn), 'Total Recharged')}
      ${stat('receipt_long', '#d97706', m(totOut), 'Spent on Admissions')}
    </div>

    <div class="grid lg:grid-cols-2 gap-6 mt-6">
      <div class="card p-5 flex flex-col gap-4">
        <h3 class="font-extrabold text-lg">Add Money to Branch Wallet</h3>
        <p class="text-xs text-ov">Pay GCI India HQ via UPI/QR below, then submit the amount &amp; UTR. Once HQ verifies, the balance credits to your wallet immediately for taking student admissions.</p>
        ${hqUpi || hqQr ? `<div class="p-4 rounded-xl bg-cl flex flex-col gap-3">
          ${hqUpi ? `<div class="flex items-center justify-between gap-2 text-sm"><span>HQ UPI ID: <b id="hq-upi-id">${esc(hqUpi)}</b></span><button type="button" class="text-p underline text-xs font-bold" onclick="ctrCopy('${esc(hqUpi)}','HQ UPI ID')">Copy</button></div><a href="${upiLink}" class="btn bd w-full text-sm">Pay HQ with UPI App</a>` : ''}
          ${hqQr ? `<div class="text-center"><img src="${esc(hqQr)}" alt="HQ UPI QR" class="w-44 h-44 mx-auto rounded-lg border border-slate-300 bg-white p-1 object-contain"><p class="text-xs text-ov mt-1">Scan &amp; pay to <b>${esc(hqName)}</b></p></div>` : ''}
        </div>` : `<div class="p-4 rounded-xl bg-amber-50 text-sm">HQ UPI / QR is not set yet. <a class="text-p underline font-bold" target="_blank" rel="noopener" href="${waHq}">Contact HQ on WhatsApp</a> for payment details.</div>`}
        <form onsubmit="centerSubmitRecharge(event)" class="flex flex-col gap-3 border-t border-slate-200 pt-3">
          <div class="grid sm:grid-cols-2 gap-3">
            ${lbl('Amount Paid (₹) *', inp('amount', '', 'type="number" min="10" max="1000000" required placeholder="e.g. 5000"'))}
            ${lbl('UPI Reference / UTR *', inp('utr', '', 'required maxlength="40" placeholder="e.g. 412345678901"'))}
          </div>
          ${lbl('Note (optional)', inp('note', '', 'maxlength="300" placeholder="e.g. Paid via PhonePe"'))}
          <div id="ctr-wmsg" role="alert" aria-live="polite" hidden></div>
          <button type="submit" class="btn bp py-3">Submit Recharge Request</button>
        </form>
      </div>

      <div class="flex flex-col gap-5">
        <div class="card p-5">
          <h3 class="font-extrabold text-base mb-2">Per-Student HQ Admission Charges</h3>
          <p class="text-xs text-ov mb-3">This fixed amount is automatically deducted from your wallet whenever you admit a student in that course.</p>
          <div class="overflow-x-auto max-h-64 overflow-y-auto"><table class="w-full text-sm"><thead><tr class="text-left text-xs uppercase text-ov"><th class="p-2">Course</th><th class="p-2 text-right">HQ Charge</th></tr></thead><tbody>${feeRows || '<tr><td colspan="2" class="p-4 text-ov">No courses found.</td></tr>'}</tbody></table></div>
        </div>
        <div class="card p-5">
          <h3 class="font-extrabold text-base mb-2">Recent Recharge Requests (${reqs.length})</h3>
          ${reqRows || '<div class="adm-empty">No recharge requests yet.</div>'}
        </div>
      </div>
    </div>

    <div class="card p-5 mt-6">
      <h3 class="font-extrabold text-base mb-3">Wallet Passbook / Transaction History (${txns.length})</h3>
      <div class="overflow-x-auto"><table class="w-full text-sm">
        <thead><tr class="text-left text-xs uppercase text-ov"><th class="p-2.5">Date</th><th class="p-2.5">Particulars</th><th class="p-2.5 text-right">Amount</th><th class="p-2.5 text-right">Balance</th></tr></thead>
        <tbody>${txnRows || '<tr><td colspan="4" class="p-8 text-center text-ov">No wallet transactions yet.</td></tr>'}</tbody>
      </table></div>
    </div>
  </div>`;
}

async function centerSubmitRecharge(ev) {
  ev.preventDefault();
  const f = ev.target, e = f.elements, b = f.querySelector('[type=submit]');
  const amt = parseInt(e.amount.value || '0', 10);
  const utr = e.utr.value.trim().replace(/\s+/g, '');
  if (!(amt >= 10)) return say('#ctr-wmsg', 'Enter an amount of at least ₹10.');
  if (!/^[A-Za-z0-9\-]{6,40}$/.test(utr)) return say('#ctr-wmsg', 'Enter a valid 6–40 character UTR number.');
  busy(b, true);
  const { error } = await sb.rpc('gci_center_request_recharge', { p_amount: amt, p_utr: utr, p_note: e.note.value.trim() });
  busy(b, false);
  if (error) return say('#ctr-wmsg', ctrErr(error));
  f.reset();
  CTR.wtxns = null;
  toast('Recharge request submitted ✔ HQ will verify and credit your wallet.');
  route(1);
}

/* ============================================================================
   5. HQ SUPER ADMIN: WALLET RECHARGE APPROVALS (/admin/wallet-requests)
   ============================================================================ */
async function hqWalletLoad() {
  CTR.wreqsBusy = true;
  const [r, c] = await Promise.all([
    sb.from('gci_wallet_requests').select('*').order('created_at', { ascending: false }).limit(500),
    CTR.list ? Promise.resolve({ data: CTR.list }) : sb.from('gci_centers').select('*').order('name')
  ]);
  if (r.error) toast(ctrErr(r.error), 'err');
  if (!CTR.list && c.data) CTR.list = c.data;
  CTR.wreqs = r.data || [];
  A.newWreq = CTR.wreqs.filter(x => x.status === 'pending').length;
  CTR.wreqsBusy = false;
  route(1);
}

function hqWalletAdminView() {
  if (!CTR.wreqs) { if (!CTR.wreqsBusy) hqWalletLoad(); return bar('Branch Wallet Recharges') + spinner(); }
  const L = CTR.wreqs, centers = CTR.list || [];
  const cmap = {}; centers.forEach(c => cmap[c.id] = c);
  const cnt = k => k === 'all' ? L.length : L.filter(r => r.status === k).length;
  const shown = L.filter(r => CTR.wreqTab === 'all' || r.status === CTR.wreqTab);
  const tabs = [['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['all', 'All']].map(([k, l]) =>
    `<button class="${CTR.wreqTab === k ? 'on' : ''}" onclick="CTR.wreqTab='${k}';route(1)">${l} (${cnt(k)})</button>`).join('');
  const stl = { pending: 'background:#fef3c7;color:#92400e', approved: 'background:#d1fae5;color:#065f46', rejected: 'background:#fee2e2;color:#991b1b' };

  const cards = shown.map(r => {
    const c = cmap[r.center_id] || {};
    const wa = c.mobile ? `https://wa.me/91${esc(c.mobile)}?text=${encodeURIComponent(`Hello ${c.owner_name || ''}, regarding your branch wallet recharge of ${m(r.amount)} (UTR: ${r.utr}).`)}` : '';
    return `<div class="card p-4" ${r.status === 'pending' ? 'style="border-left:4px solid #f59e0b"' : ''}>
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <b class="text-base">${esc(c.name || 'Branch #' + r.center_id)}</b> <span class="font-mono text-xs bg-cl px-2 py-0.5 rounded">${esc(c.center_code || '')}</span>
          <div class="text-lg font-extrabold text-p mt-1">${m(r.amount)}</div>
          <div class="text-xs text-ov mt-1">UTR: <b class="text-black font-mono">${esc(r.utr)}</b> · ${ctrDate(r.created_at)} · Current Wallet: <b>${m(c.wallet_balance || 0)}</b></div>
          ${r.note ? `<div class="text-xs text-ov mt-1">Branch note: ${esc(r.note)}</div>` : ''}
          ${r.admin_note ? `<div class="text-xs text-red-700 mt-1">HQ note: ${esc(r.admin_note)}</div>` : ''}
        </div>
        <span class="adm-pill" style="${stl[r.status] || ''}">${esc(r.status.toUpperCase())}</span>
      </div>
      <div class="flex flex-wrap gap-2 mt-3 items-center">
        ${r.status === 'pending' ? `<button class="btn bp" onclick="hqHandleRecharge(${r.id},'approved',${r.amount},'${esc((c.name || '').replace(/'/g, ''))}')">✔ Approve &amp; Credit ${m(r.amount)}</button><button class="btn bs text-red-700" onclick="hqHandleRecharge(${r.id},'rejected',${r.amount},'${esc((c.name || '').replace(/'/g, ''))}')">✖ Reject</button>` : ''}
        ${wa ? `<a class="btn bs" target="_blank" rel="noopener" href="${wa}">💬 WhatsApp Branch</a>` : ''}
        ${c.id ? `<a class="btn bs ml-auto" href="/admin/center-view/${c.id}">View Branch</a>` : ''}
      </div>
    </div>`;
  }).join('');

  return bar('Branch Wallet Recharges', `<button class="btn bs" onclick="CTR.wreqs=null;CTR.list=null;route(1)">↻ Refresh</button>`) + `<div class="adm-wrap">
    <div class="card p-4 text-sm bg-teal-50 mb-5"><b>How it works:</b> Branches pay HQ's UPI/QR (configured in <a class="text-p underline font-bold" href="/admin/settings">Offer &amp; UPI Settings</a>) and submit the UTR here. Verify the payment in your bank app, then click <b>Approve &amp; Credit</b> — the credits appear in the branch's wallet and auto-deduct on every admission!</div>

    <form onsubmit="hqManualWallet(event)" class="card p-4 mb-5 grid sm:grid-cols-12 gap-3 items-end">
      <div class="sm:col-span-4"><label class="text-xs font-semibold block">Manual Credit / Debit — Select Branch<select name="center_id" required class="${IN} mt-1 font-normal">${centers.map(c => `<option value="${c.id}">${esc(c.name)} (${esc(c.center_code)}) · Bal ${m(c.wallet_balance || 0)}</option>`).join('')}</select></label></div>
      <div class="sm:col-span-2"><label class="text-xs font-semibold block">Type<select name="type" class="${IN} mt-1 font-normal"><option value="credit">+ Credit (Add)</option><option value="debit">− Debit (Deduct)</option></select></label></div>
      <div class="sm:col-span-2"><label class="text-xs font-semibold block">Amount (₹)<input name="amount" type="number" min="1" required placeholder="5000" class="${IN} mt-1 font-normal"></label></div>
      <div class="sm:col-span-2"><label class="text-xs font-semibold block">Note<input name="note" maxlength="200" placeholder="Cash / Bank" class="${IN} mt-1 font-normal"></label></div>
      <div class="sm:col-span-2"><button type="submit" class="btn bp w-full py-3">Apply</button></div>
    </form>

    <div class="exa-tabs">${tabs}</div>
    <div class="flex flex-col gap-3">${cards || '<div class="card p-8 text-center text-ov">No recharge requests in this tab.</div>'}</div>
  </div>`;
}

async function hqHandleRecharge(id, status, amt, cname) {
  let note = '';
  if (status === 'rejected') {
    const n = prompt(`Reason for rejecting ${cname}'s recharge of ${m(amt)}:`, 'Payment not received, please check UTR');
    if (n === null) return;
    note = n.trim().slice(0, 400);
  } else if (!confirm(`Confirm that you received ${m(amt)} in your HQ bank/UPI account from "${cname}"? This will immediately add ${m(amt)} credits to their branch wallet.`)) return;
  const { error } = await sb.rpc('gci_admin_handle_recharge', { p_req_id: id, p_status: status, p_note: note });
  if (error) return toast(ctrErr(error), 'err');
  CTR.wreqs = null; CTR.list = null;
  toast(status === 'approved' ? `Credited ${m(amt)} to branch wallet ✔` : 'Recharge rejected.');
  route(1);
}

async function hqManualWallet(ev) {
  ev.preventDefault();
  const f = ev.target, e = f.elements, b = f.querySelector('[type=submit]');
  const cid = +e.center_id.value, type = e.type.value, amt = parseInt(e.amount.value || '0', 10), note = e.note.value.trim();
  if (!cid || !(amt > 0)) return toast('Select a branch and valid amount.', 'err');
  if (!confirm(`${type === 'credit' ? 'ADD' : 'DEDUCT'} ${m(amt)} ${type === 'credit' ? 'to' : 'from'} this branch wallet?`)) return;
  busy(b, true);
  const { error } = await sb.rpc('gci_admin_adjust_wallet', { p_center_id: cid, p_type: type, p_amount: amt, p_note: note });
  busy(b, false);
  if (error) return toast(ctrErr(error), 'err');
  f.reset();
  CTR.wreqs = null; CTR.list = null;
  toast('Wallet updated ✔');
  route(1);
}


/* ============================================================================
   5. AUTHORIZED FRANCHISE CERTIFICATE & DIRECTOR ID CARD (/center/franchise-docs)
   ============================================================================ */
const FDOC = { tab: 'fcert', photoCache: {}, photoBusy: {} };

async function gciLoadDirectorPhoto(c) {
  if (!c || !c.id) return;
  const key = c.id + ':' + (c.director_photo_path || '');
  if (FDOC.photoCache[key] !== undefined || FDOC.photoBusy[key]) return;
  if (!c.director_photo_path) { FDOC.photoCache[key] = ''; return; }
  FDOC.photoBusy[key] = true;
  try {
    const r = await sb.storage.from('center-kyc').createSignedUrl(c.director_photo_path, 900);
    const url = (r && r.data && r.data.signedUrl) || '';
    if (!url) { FDOC.photoCache[key] = ''; FDOC.photoBusy[key] = false; route(1); return; }
    // Convert to data URL so html2canvas PNG download and print iframe never hit CORS issues
    try {
      const resp = await fetch(url);
      const blob = await resp.blob();
      const dataUrl = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(blob); });
      FDOC.photoCache[key] = dataUrl;
    } catch (_) {
      FDOC.photoCache[key] = url;
    }
  } catch (_) {
    FDOC.photoCache[key] = '';
  }
  FDOC.photoBusy[key] = false;
  route(1);
}

async function centerUploadDirectorPhoto(input) {
  const file = input && input.files && input.files[0];
  if (!file || !S.user || !S.center) return;
  try {
    toast('Cropping & uploading passport photo…');
    const dataUrl = await gdPhotoFile(file); // 3:4 passport crop from admissions.js
    const blob = await (await fetch(dataUrl)).blob();
    const path = `${S.user.id}/director_photo_${Date.now()}.jpg`;
    const { error: upErr } = await sb.storage.from('center-kyc').upload(path, blob, { upsert: true, contentType: 'image/jpeg' });
    if (upErr) throw upErr;
    const { data, error } = await sb.rpc('gci_center_update_director_photo', { p_photo_path: path });
    if (error) throw error;
    S.center = data;
    FDOC.photoCache[data.id + ':' + path] = dataUrl;
    toast('Director passport photo updated ✔');
    route(1);
  } catch (err) {
    toast((err && err.message) || 'Could not upload photo.', 'err');
  } finally {
    if (input) input.value = '';
  }
}

function fdocSwitch(t) {
  FDOC.tab = t;
  route(1);
}

function hqCenterDocsView(id) {
  if (!CTR.list) { if (!CTR.busy) hqCentersLoad(); return bar('Franchise Cert & ID') + spinner(); }
  const c = CTR.list.find(r => r.id === id);
  if (!c) return msgV('Center not found', '', '/admin/centers', 'Back to centers');
  return centerFranchiseDocsView(c, true);
}

function centerFranchiseDocsView(c, isHq) {
  if (!c) return msgV('Center not found', '', '/center', 'Back');
  if (!window.GCI_ADM) { if (typeof withAdm === 'function') withAdm(); return bar('Franchise Cert & ID') + spinner(); }
  const key = c.id + ':' + (c.director_photo_path || '');
  if (c.director_photo_path && FDOC.photoCache[key] === undefined) {
    gciLoadDirectorPhoto(c);
    return bar('Authorized Franchise Certificate & ID Card') + spinner();
  }
  const photoData = FDOC.photoCache[key] || '';
  const docRow = Object.assign({}, c, { photo_data: photoData, application_no: c.center_code });
  window.__fdocRow = docRow;
  const tab = FDOC.tab === 'fid' ? 'fid' : 'fcert';
  const verifyUrl = gdVerifyUrl(c.center_code || '');
  setTimeout(() => { if (typeof gdFit === 'function') gdFit(); }, 30);

  const backBtn = isHq
    ? `<a href="/admin/center-view/${c.id}" class="btn bs">← Back to Branch</a>`
    : `<a href="/center" class="btn bs">← Dashboard</a>`;

  return bar('Authorized Franchise Certificate & Director ID Card', backBtn) + `<div class="adm-wrap">
    <div class="card p-5 mb-5 flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center gap-3.5 min-w-0">
        <div class="rounded-lg border border-slate-300 bg-cl bg-cover bg-center flex items-center justify-center text-[11px] text-ov text-center shrink-0" style="width:54px;height:72px;background-size:cover;background-position:center;${photoData ? `background-image:url('${photoData}')` : ''}">${photoData ? '' : 'No Photo'}</div>
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap"><b class="text-lg truncate">${esc(c.name)}</b> <span class="font-mono text-xs bg-cl px-2 py-0.5 rounded font-bold">${esc(c.center_code)}</span> ${ctrPill(c.status)}</div>
          <p class="text-xs text-ov mt-1">Director: <b>${esc(c.owner_name)}</b>${c.city ? ' · ' + esc(c.city) : ''}${c.state ? ', ' + esc(c.state) : ''}</p>
          ${!isHq ? `<div class="mt-2"><label for="fdoc-ph-in" class="btn bs text-xs py-1.5 px-3 cursor-pointer"><span class="ms" style="font-size:16px">photo_camera</span> ${photoData ? 'Change Director Passport Photo' : 'Upload Director Passport Photo (3:4)'}</label><input id="fdoc-ph-in" type="file" accept="image/*" onchange="centerUploadDirectorPhoto(this)" class="sr-only"></div>` : ''}
        </div>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn bp" onclick="gdPrint('${tab}', window.__fdocRow)"><span class="ms" style="font-size:18px">print</span> Print / Save as PDF</button>
        <button type="button" class="btn bs" onclick="gdImage('${tab}', window.__fdocRow)"><span class="ms" style="font-size:18px">download</span> Download PNG</button>
        <a href="${esc(verifyUrl)}" target="_blank" rel="noopener" class="btn bs"><span class="ms" style="font-size:18px">verified</span> Verify Live</a>
      </div>
    </div>

    <div class="flex flex-wrap gap-2 mb-5">
      <button type="button" onclick="fdocSwitch('fcert')" class="px-4 py-2.5 rounded-xl text-sm font-bold cursor-pointer ${tab === 'fcert' ? 'bg-[#1c1d1f] text-white' : 'bg-cl text-slate-700'}">🏛️ Authorized Franchise Certificate (A4)</button>
      <button type="button" onclick="fdocSwitch('fid')" class="px-4 py-2.5 rounded-xl text-sm font-bold cursor-pointer ${tab === 'fid' ? 'bg-[#1c1d1f] text-white' : 'bg-cl text-slate-700'}">🪪 Franchise Director ID Card (Passport Photo)</button>
    </div>

    <div class="card p-4 sm:p-6 flex flex-col items-center overflow-hidden" style="background:#f1f5f9">
      ${gdPreview(tab, docRow)}
      <p class="text-xs text-ov mt-4 text-center">Tip: Click <b>Print / Save as PDF</b> for real-size A4 Landscape Certificate or 85.6 mm CR80 Director ID Card, or click <b>Download PNG</b> to share on WhatsApp.</p>
    </div>
  </div>`;
}
