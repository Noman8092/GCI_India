/* Services (public): /services/ list, /service/<slug>/ detail and the request form.
   Data: window.GCI_SERVICES (written by build/build.py, works offline) is replaced by the live
   "services" table from Supabase as soon as it loads, so edits made in /admin/services show up without a rebuild.
   Loaded after pages.js. Uses helpers from app.js / auth.js / account.js. */
const SV_WA = (typeof WA_NUM !== 'undefined' && WA_NUM) || '919932295992';
const SV_CATS = [['account-setup', 'Account Setup', 'storefront'], ['listing', 'Product Listing', 'inventory_2'], ['images', 'Image & Design', 'image'], ['gst', 'GST & Registration', 'receipt_long'], ['other', 'Other Services', 'handyman']];
const SV_STEPS = [['Send your request', 'Fill the short form. WhatsApp opens with your request ready, just press Send.'], ['We confirm the details', 'We check your documents, confirm the price and delivery time and tell you what we need from you.'], ['We do the work', 'Our team completes the setup, listing or design and keeps you updated.'], ['Handover & support', 'We hand everything over and explain it, so you can run it yourself.']];
const SV_BRAND = [[/flipkart/i, '#2874f0', '#1b4fb5'], [/amazon/i, '#f59e0b', '#b45309'], [/meesho/i, '#9f2089', '#6b1259'], [/gst|registration/i, '#0f766e', '#0a4f49']];
const svTheme = p => { const b = SV_BRAND.find(x => x[0].test(p || '')); return b ? [b[1], b[2]] : ['#2457d6', '#1e3a8a']; };
const svSlug = t => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const svCatName = k => (SV_CATS.find(c => c[0] === k) || [])[1] || 'Other Services';
const svWa = text => `https://wa.me/${SV_WA}?text=${encodeURIComponent(text)}`;
const SV = { list: (window.GCI_SERVICES || []).slice(), loaded: false, busy: false, cat: 'all', plat: 'all', q: '', sent: {} };

const svFromRow = r => ({ id: r.id, slug: r.slug || svSlug(r.title), t: r.title, cat: r.category || 'other', plat: r.platform || '', desc: r.description || '', long: r.long_description || '', p: +r.price || 0, pn: r.price_note || '', d: r.delivery || '', i: r.icon || 'handyman', thumb: r.thumbnail_url || '', tag: r.tag || '', inc: r.includes || [], need: r.needs || [], faq: r.faq || [], seoTitle: r.seo_title || '', seoDesc: r.seo_desc || '', feat: !!r.featured });
async function svLoad() {
  if (SV.busy || SV.loaded || typeof BACKEND === 'undefined' || !BACKEND) { SV.loaded = true; return; }
  SV.busy = true;
  try {
    const { data, error } = await sb.from('gci_services').select('*').eq('published', true).order('sort_order').order('id');
    if (!error && Array.isArray(data)) SV.list = data.map(svFromRow); // on error (table not created yet) keep the built-in list
  } catch (e) { /* keep the built-in list */ }
  SV.busy = false; SV.loaded = true;
  if (S.ready && (/^\/(services|service\/[^/]+)$/.test(pathOf()) || pathOf() === '/')) route(1);
}
function svMeta(p) { const m = /^\/service\/([^/]+)\/$/.exec(p), s = m && SV.list.find(x => x.slug === m[1]); return s ? { t: s.seoTitle || `${s.t} | GCI India`, d: s.seoDesc || s.desc } : null; }

/* ---------- small pieces ---------- */
const svPrice = (s, big) => s.p ? `<span class="${big ? 'text-3xl' : 'text-lg'} font-extrabold">${s.pn ? `<span class="sv-from">${esc(s.pn)}</span> ` : ''}${m(s.p)}</span>` : `<span class="${big ? 'text-2xl' : 'text-base'} font-extrabold text-p">Get a quote</span>`;
function svThumb(s) {
  const [c1, c2] = svTheme(s.plat);
  return `<div class="sv-thumb" style="background:linear-gradient(135deg,${c1},${c2})"><span class="ms sv-ico">${esc(s.i)}</span>${s.thumb ? `<img src="${esc(s.thumb)}" alt="" loading="lazy" onerror="this.remove()">` : ''}${s.plat ? `<span class="sv-plat">${esc(s.plat)}</span>` : ''}${s.tag ? `<span class="sv-tag">${esc(s.tag)}</span>` : ''}</div>`;
}
const svCard = s => `<a href="/service/${esc(s.slug)}/" class="sv-card">${svThumb(s)}<div class="sv-body"><h3 class="font-bold leading-snug">${esc(s.t)}</h3><p class="text-sm text-ov mt-1 line-clamp-2">${esc(s.desc)}</p>${s.d ? `<p class="text-xs text-ov mt-2"><span class="ms" style="font-size:15px">schedule</span> ${esc(s.d)}</p>` : ''}<div class="sv-foot">${svPrice(s)}<span class="sv-go">Details <span class="ms" style="font-size:16px">arrow_forward</span></span></div></div></a>`;
const svSteps = () => `<ol class="sv-steps">${SV_STEPS.map((x, i) => `<li><span class="sv-n">${i + 1}</span><div><b>${esc(x[0])}</b><p class="text-sm text-ov mt-1">${esc(x[1])}</p></div></li>`).join('')}</ol>`;
const svList = (items, icon) => `<ul class="grid sm:grid-cols-2 gap-3">${(items || []).map(x => `<li class="flex gap-3 text-sm"><span class="ms text-base text-t">${icon}</span><span>${esc(x)}</span></li>`).join('')}</ul>`;

/* ---------- home-page block ---------- */
function svHome() {
  const L = SV.list; if (!L.length) return '';
  const pick = (L.filter(s => s.feat).length ? L.filter(s => s.feat) : L).slice(0, 4);
  return `<section class="bg-cl py-10 my-6"><div class="${sec}" data-reveal><div class="flex flex-wrap items-end justify-between gap-3"><div><span class="text-xs font-bold uppercase text-t">Done-for-you services</span><h2 class="text-2xl font-extrabold mt-1">Want us to do it for you?</h2><p class="text-ov mt-1">Seller account setup, product listing, images and GST registration for Amazon, Flipkart and Meesho.</p></div><a href="/services/" class="btn bd">View all services</a></div>
  <div class="sv-grid mt-6">${pick.map(svCard).join('')}</div></div></section>`;
}

/* ---------- /services/ ---------- */
function svFiltered() {
  const q = SV.q.trim().toLowerCase();
  return SV.list.filter(s => (SV.cat === 'all' || s.cat === SV.cat) && (SV.plat === 'all' || s.plat === SV.plat) && (!q || (s.t + ' ' + s.desc + ' ' + s.plat).toLowerCase().includes(q)));
}
function servicesV() {
  if (!SV.loaded && !SV.list.length) { svLoad(); return heroBand('Our Services', 'We set up, list and design so you can start selling faster.') + spinner(); }
  svLoad();
  const L = SV.list, a = svFiltered(), plats = [...new Set(L.map(s => s.plat).filter(Boolean))];
  const chip = (on, label, click) => `<button type="button" onclick="${click}" class="sv-chip ${on ? 'on' : ''}">${label}</button>`;
  const cats = SV_CATS.filter(c => L.some(s => s.cat === c[0]));
  return heroBand('Seller Services by GCI India', 'We create your Flipkart, Amazon and Meesho seller accounts, list your products, design your images and file your GST registration, so you can focus on selling.', `<div class="flex flex-wrap gap-3 mt-6"><a href="#svlist" class="btn bg-white text-black">Browse services</a><a href="${svWa('Hello GCI India, I need help with a marketplace service.')}" target="_blank" rel="noopener" class="btn border border-white text-white">Ask on WhatsApp</a></div>`) +
  `<section class="${sec} pt-8"><div class="sv-trust"><span><span class="ms">verified_user</span> Clear scope &amp; price before work starts</span><span><span class="ms">translate</span> Hindi &amp; English support</span><span><span class="ms">support_agent</span> Updates on WhatsApp</span></div></section>
  <section id="svlist" class="${sec} py-8"><div class="flex flex-wrap gap-3 items-center justify-between"><input id="sq" value="${esc(SV.q)}" oninput="SV.q=this.value;route('q')" placeholder="Search services (e.g. GST, Amazon listing)…" class="border border-slate-400 rounded px-4 py-2.5 text-sm w-full sm:w-80 outline-none focus:border-black"><p class="text-sm text-ov">${a.length} service${a.length === 1 ? '' : 's'}</p></div>
  <div class="sv-chips mt-4">${chip(SV.cat === 'all', 'All types', "SV.cat='all';route(1)")}${cats.map(c => chip(SV.cat === c[0], `<span class="ms" style="font-size:16px">${c[2]}</span> ${c[1]}`, `SV.cat='${c[0]}';route(1)`)).join('')}</div>
  ${plats.length > 1 ? `<div class="sv-chips mt-2">${chip(SV.plat === 'all', 'All platforms', "SV.plat='all';route(1)")}${plats.map(p => chip(SV.plat === p, esc(p), `SV.plat=${esc(JSON.stringify(p))};route(1)`)).join('')}</div>` : ''}
  <div class="sv-grid mt-6">${a.map(svCard).join('') || `<div class="card p-8 text-center text-ov">${L.length ? 'No service matches your filters.' : 'Services will be listed here soon.'}<br><a href="${svWa('Hello GCI India, I need help with a marketplace service.')}" target="_blank" rel="noopener" class="btn bp mt-4">Tell us what you need on WhatsApp</a></div>`}</div></section>
  <section class="bg-cl py-10"><div class="${sec}"><h2 class="text-2xl font-extrabold text-center mb-8">How it works</h2>${svSteps()}</div></section>
  <section class="${sec} py-10"><div class="card p-6 grid md:grid-cols-2 gap-6 items-center"><div><h2 class="text-xl font-extrabold">Need something that is not listed?</h2><p class="text-sm text-ov mt-2">Tell us about your marketplace or business task and we will tell you if we can help and what it costs.</p></div><div class="flex flex-wrap gap-3 md:justify-end"><a href="${svWa('Hello GCI India, I need a custom service: ')}" target="_blank" rel="noopener" class="btn bp">Message us on WhatsApp</a><a href="/courses/ecommerce/" class="btn bo">Learn to do it yourself</a></div></div></section>`;
}

/* ---------- /service/<slug>/ ---------- */
function serviceV(slug) {
  const s = SV.list.find(x => x.slug === slug);
  if (!s) { if (!SV.loaded) { svLoad(); return spinner(); } return msgV('Service not found', 'This service is not available right now. Please see all our services.', '/services/', 'View all services'); }
  const rel = SV.list.filter(x => x.id !== s.id && (x.cat === s.cat || (s.plat && x.plat === s.plat))).slice(0, 3);
  const [c1] = svTheme(s.plat), wa = svWa(`Hello GCI India, I want this service: ${s.t}. Please share the details and price.`);
  const paras = (s.long || s.desc).split(/\n{2,}/).map(p => `<p class="text-sm leading-relaxed mt-2">${esc(p)}</p>`).join('');
  return `<section class="bg-[#1c1d1f] text-white"><div class="${sec} py-8 sv-hero"><div class="lg:w-[64%]"><nav class="text-xs text-violet-300 font-bold mb-3"><a href="/services/">Services</a> › <a href="/services/">${esc(svCatName(s.cat))}</a></nav>
   <div class="lg:hidden mb-5 rounded-xl overflow-hidden shadow-xl">${svThumb(s)}</div>
   <h1 class="text-3xl font-extrabold leading-tight">${esc(s.t)}</h1><p class="text-lg mt-3 text-slate-200">${esc(s.desc)}</p>
   <div class="flex flex-wrap items-center gap-x-4 gap-y-1 mt-4 text-sm text-slate-200">${s.plat ? `<span><span class="ms text-base">storefront</span> ${esc(s.plat)}</span>` : ''}${s.d ? `<span><span class="ms text-base">schedule</span> ${esc(s.d)}</span>` : ''}<span><span class="ms text-base">translate</span> Hindi &amp; English</span></div></div></div></section>
  <section class="${sec} py-8 grid lg:grid-cols-12 gap-8 items-start sv-main"><div class="lg:col-span-8 flex flex-col gap-8 min-w-0">
   <div data-reveal><h2 class="text-xl font-extrabold">About this service</h2>${paras}</div>
   ${(s.inc || []).length ? `<div class="border border-slate-300 p-5" data-reveal><h2 class="text-xl font-extrabold mb-3">What is included</h2>${svList(s.inc, 'check_circle')}</div>` : ''}
   ${(s.need || []).length ? `<div data-reveal><h2 class="text-xl font-extrabold mb-3">What we need from you</h2>${svList(s.need, 'description')}</div>` : ''}
   <div data-reveal><h2 class="text-xl font-extrabold mb-4">How it works</h2>${svSteps()}</div>
   ${(s.faq || []).length ? `<div data-reveal><h2 class="text-xl font-extrabold mb-3">Frequently asked questions</h2>${s.faq.map(q => `<details class="border-b border-slate-300 py-3"><summary class="font-bold flex justify-between gap-4">${esc(q[0])}<span class="ms">expand_more</span></summary><p class="text-sm text-ov mt-2">${esc(q[1])}</p></details>`).join('')}</div>` : ''}</div>
   <aside id="svform-card" class="lg:col-span-4 sv-aside scroll-mt-28"><div class="card shadow-2xl bg-white text-[#1c1d1f] overflow-hidden"><div class="hidden lg:block">${svThumb(s)}</div><div class="p-5 flex flex-col gap-3"><div>${svPrice(s, true)}${s.p ? '<p class="text-xs text-ov mt-1">Final price is confirmed on WhatsApp after we check your requirement.</p>' : '<p class="text-xs text-ov mt-1">Send your request and we will share the price on WhatsApp.</p>'}</div>
    <div id="svform-box">${svForm(s)}</div></div></div></aside></section>
  ${rel.length ? `<section class="${sec} pt-8 pb-24 lg:pb-8 border-t border-slate-200"><h2 class="text-xl font-extrabold mb-4">Related services</h2><div class="sv-grid">${rel.map(svCard).join('')}</div></section>` : '<div class="h-16 lg:hidden"></div>'}
  <div class="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-300 p-3 flex items-center gap-3"><div class="flex-1">${svPrice(s)}</div><button type="button" onclick="svJumpForm()" class="btn bp">Request now</button></div>`;
}
function svForm(s) {
  const p = (S && S.profile) || {};
  if (SV.sent[s.slug]) return `<div class="sv-done"><span class="ms" style="font-size:36px">check_circle</span><b class="block mt-1">WhatsApp opened ✔</b><p class="text-sm mt-1">Your request is ready in WhatsApp. Please press <b>Send</b> there so it reaches us. If WhatsApp did not open, tap the button below.</p><a href="${svWa(`Hello GCI India, I want this service: ${s.t}.`)}" data-wa-direct target="_blank" rel="noopener" class="btn bp mt-3">Open WhatsApp again</a></div>`;
  return `<form onsubmit="svSubmit(event,'${esc(s.slug)}')" class="flex flex-col gap-3" novalidate><b class="text-sm">Request this service</b>
   <label class="text-xs font-semibold">Your name *<input name="name" required maxlength="100" autocomplete="name" value="${esc(p.full_name || '')}" class="${IN} mt-1 font-normal"></label>
   <label class="text-xs font-semibold">Mobile number *<input name="mobile" required inputmode="numeric" maxlength="10" autocomplete="tel-national" placeholder="10-digit number" value="${esc(/^[6-9]\d{9}$/.test(p.mobile || '') ? p.mobile : '')}" class="${IN} mt-1 font-normal"></label>
   <label class="text-xs font-semibold">Email (optional)<input name="email" type="email" maxlength="150" autocomplete="email" class="${IN} mt-1 font-normal"></label>
   <label class="text-xs font-semibold">City (optional)<input name="city" maxlength="80" class="${IN} mt-1 font-normal"></label>
   <label class="text-xs font-semibold">What do you need? (optional)<textarea name="message" rows="3" maxlength="1000" placeholder="e.g. I sell sarees and want to start on Meesho" class="${IN} mt-1 font-normal"></textarea></label>
   <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="sv-hp">
   <div id="msg" role="alert" aria-live="polite" hidden></div><button type="submit" class="btn w-full py-3" style="background:#25D366;color:#fff"><span class="ms">chat</span> Send request on WhatsApp</button></form>`;
}
async function svSubmit(ev, slug) {
  ev.preventDefault(); const f = ev.target, e = f.elements, b = f.querySelector('[type=submit]'), s = SV.list.find(x => x.slug === slug); if (!s) return;
  const row = { name: e.name.value.trim(), mobile: e.mobile.value.replace(/\D/g, '').slice(-10), email: e.email.value.trim(), city: e.city.value.trim(), message: e.message.value.trim() };
  if (row.name.length < 2) return say('#msg', 'Please enter your name.');
  if (!/^[6-9]\d{9}$/.test(row.mobile)) return say('#msg', 'Please enter a valid 10-digit mobile number.');
  if (row.email && !/^\S+@\S+\.\S+$/.test(row.email)) return say('#msg', 'Please check your email address or leave it empty.');
  const done = () => { SV.sent[slug] = 1; $('#svform-box').innerHTML = svForm(s); toast('WhatsApp opened. Press Send there ✔'); };
  if (e.website.value) return done(); // hidden field filled in = a bot; pretend success
  if (Date.now() - (+sessionStorage.getItem('gci_sv_t') || 0) < 20000) return say('#msg', 'Please wait a few seconds before sending another request.');
  // 1) open WhatsApp first (inside the click, so phones do not block it) with the service name + the visitor's details
  if (window.GCI_WA) window.GCI_WA.send({ kind: 'Service', item: s.t, price: s.p, url: '/service/' + s.slug + '/', name: row.name, mobile: row.mobile, city: row.city, message: row.message + (row.email ? (row.message ? ' | ' : '') + 'Email: ' + row.email : '') });
  else window.open(svWa(`Hello GCI India, I want this service: ${s.t}. Name: ${row.name}, Mobile: ${row.mobile}.`), '_blank');
  sessionStorage.setItem('gci_sv_t', Date.now());
  // 2) keep a copy for Admin → Service requests (best effort; WhatsApp is already open)
  if (typeof BACKEND !== 'undefined' && BACKEND) { busy(b, true); try { await sb.from('gci_service_requests').insert({ ...row, service_id: s.id || null, service_title: s.t }); } catch (err) { } busy(b, false); }
  done();
}
svLoad();

function svJumpForm() {
  const el = document.getElementById('svform-card');
  if (!el) return;
  if (el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  else {
    const hdr = document.querySelector('header');
    const offset = (hdr ? hdr.getBoundingClientRect().height : 72) + 20;
    window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset), behavior: 'smooth' });
  }
  setTimeout(() => {
    const inp = el.querySelector('input[name=name], input, textarea');
    if (inp) { try { inp.focus({ preventScroll: true }); } catch (_) {} }
  }, 450);
}
