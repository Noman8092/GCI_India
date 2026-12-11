/* GCI admissions: Application Form + Student ID + Certificate, admin screens (/admin/admissions),
   public online admission (/admission) and "my documents" (/my-admission). Lazy-loaded by account.js. Needs js/qr.js and css/docs.css. */
window.GCI_ADM = true;
const _admB = () => (typeof admBase === 'function' ? admBase() : '/admin');
const _admCid = () => (typeof admCenterId === 'function' ? admCenterId() : null);

/* ------------------------------------------------------------------ settings ---- */
const GO = () => Object.assign({
  name: 'Global Computer Institute', short: 'GCI India', tagline: 'Learn. Lead. Grow.',
  address: 'Izzatnagar, Road No 7, Nainital Road, Bareilly, Uttar Pradesh, 243122', addressShort: 'Izzatnagar, Road No 7, Nainital Road, Bareilly, UP, India',
  web: 'www.gciindia.com', signatory: 'Raza Sir', signatoryTitle: 'Director, GCI India', whatsapp: '919932295992'
}, window.GCI_ORG || {});
const gdSite = () => ((window.GCI_SITE && GCI_SITE.url) || location.origin).replace(/\/$/, '');
const gdVerifyUrl = code => gdSite() + '/verify-certificate/?id=' + encodeURIComponent(code);
const GD_SIZE = { form: [794, 1123], id: [800, 504], cert: [1123, 794], fid: [800, 504], fcert: [1123, 794] };
const GD_NAME = { form: 'Application Form', id: 'Student ID Card', cert: 'Certificate', fid: 'Franchise Director ID Card', fcert: 'Authorized Franchise Certificate' };

const gdD = d => (d ? new Date(String(d).slice(0, 10) + 'T00:00:00') : null);
const gdLong = d => { const x = gdD(d); return x ? x.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' }) : '—'; };
const gdDMY = d => { const x = gdD(d); return x ? String(x.getDate()).padStart(2, '0') + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + x.getFullYear() : '—'; };
const gdToday = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);          // today's date in IST
const gdEndOfMonthPlus = (iso, months) => { const x = gdD(iso) || new Date(); const e = new Date(x.getFullYear(), x.getMonth() + months + 1, 0); return e.getFullYear() + '-' + String(e.getMonth() + 1).padStart(2, '0') + '-' + String(e.getDate()).padStart(2, '0'); };

/* form helpers (same look as the admin panel's) */
const gl = (t, inner, hint) => `<label class="block text-sm font-semibold">${t}${inner}${hint ? `<span class="block text-xs font-normal text-ov mt-1">${hint}</span>` : ''}</label>`;
const gi = (name, val, extra = '') => `<input name="${name}" value="${esc(val ?? '')}" ${extra} class="${IN} mt-1 font-normal">`;
const ga = (name, val, rows = 3, extra = '') => `<textarea name="${name}" rows="${rows}" ${extra} class="${IN} mt-1 font-normal">${esc(val ?? '')}</textarea>`;

/* ------------------------------------------------------------------ icons ---- */
const GD_ICO = {
  user: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
  cal: 'M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zM7 12h4v4H7z',
  calok: 'M16.53 11.06L15.47 10l-4.88 4.88-2.12-2.12-1.06 1.06L10.59 17l5.94-5.94zM19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11z',
  doc: 'M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z',
  pin: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z',
  globe: 'M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zm6.93 6h-2.95c-.32-1.25-.78-2.45-1.38-3.56 1.84.63 3.37 1.91 4.33 3.56zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14C4.1 13.36 4 12.69 4 12s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2 0 .68.06 1.34.14 2H4.26zm.82 2h2.95c.32 1.25.78 2.45 1.38 3.56-1.84-.63-3.37-1.9-4.33-3.56zm2.95-8H5.08c.96-1.66 2.49-2.93 4.33-3.56C8.81 5.55 8.35 6.75 8.03 8zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96zM14.34 14H9.66c-.09-.66-.16-1.32-.16-2 0-.68.07-1.35.16-2h4.68c.09.65.16 1.32.16 2 0 .68-.07 1.34-.16 2zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95c-.96 1.65-2.49 2.93-4.33 3.56zM16.36 14c.08-.66.14-1.32.14-2 0-.68-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2h-3.38z',
  cap: 'M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82zM12 3L1 9l11 6 9-4.91V17h2V9L12 3z',
  laptop: 'M20 18c1.1 0 1.99-.9 1.99-2L22 6c0-1.1-.9-2-2-2H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2H0v2h24v-2h-4zM4 6h16v10H4V6z',
  trend: 'M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z',
  sun: 'M6.76 4.84l-1.8-1.79-1.41 1.41 1.79 1.79 1.42-1.41zM4 10.5H1v2h3v-2zm9-9.95h-2V3.5h2V.55zm7.45 3.91l-1.41-1.41-1.79 1.79 1.41 1.41 1.79-1.79zm-3.21 13.7l1.79 1.8 1.41-1.41-1.8-1.79-1.4 1.4zM20 10.5v2h3v-2h-3zm-8-5c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6zm-1 16.95h2V19.5h-2v2.95zm-7.45-3.91l1.41 1.41 1.79-1.8-1.41-1.41-1.79 1.8z',
  clip: 'M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm-2 14l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z',
  call: 'M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z',
  ok: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z'
};
const ico = (n, s, c) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${c || 'currentColor'}"><path d="${GD_ICO[n]}"/></svg>`;
const gdStar = (cx, cy, r, fill) => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .42 : r; p += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1); } return `<path d="${p}Z" fill="${fill}"/>`; };
const gdDefs = k => `<svg width="0" height="0" style="position:absolute"><defs>
  <linearGradient id="${k}-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8791a"/><stop offset=".28" stop-color="#f6df8c"/><stop offset=".52" stop-color="#c9962b"/><stop offset=".78" stop-color="#f8e6a0"/><stop offset="1" stop-color="#a8721a"/></linearGradient>
  <linearGradient id="${k}-navy" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0a2465"/><stop offset=".55" stop-color="#1b3a8f"/><stop offset="1" stop-color="#0c2a73"/></linearGradient>
  <linearGradient id="${k}-navyv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c3c94"/><stop offset="1" stop-color="#0a2465"/></linearGradient>
  <linearGradient id="${k}-blue" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a5bd7"/><stop offset="1" stop-color="#0f2f86"/></linearGradient></defs></svg>`;

/* ------------------------------------------------------------------ logo ---- */
function gdMark(w) {
  return `<svg class="mark" width="${w}" height="${w * .78}" viewBox="0 0 130 100">
   <path d="M58 1l2.2 4.9 5.3.6-4 3.6 1.1 5.3-4.6-2.7-4.6 2.7 1.1-5.3-4-3.6 5.3-.6z" fill="#e0a92a"/>
   <circle cx="58" cy="26" r="6.5" fill="#2a5bd7"/>
   <path d="M58 34c-7 0-13 4-17 11l5 3c3-5 7-7 12-7s9 2 12 7l5-3c-4-7-10-11-17-11z" fill="#1b3a8f"/>
   <path d="M4 60C26 46 47 50 58 66v20C46 73 26 71 4 82z" fill="#1d3f9f"/><path d="M13 62c15-6 31-4 43 7" stroke="#fff" stroke-width="1.8" fill="none" opacity=".85"/><path d="M13 70c15-6 31-4 43 7" stroke="#fff" stroke-width="1.8" fill="none" opacity=".6"/>
   <g transform="translate(116,0) scale(-1,1)"><path d="M4 60C26 46 47 50 58 66v20C46 73 26 71 4 82z" fill="#2a5bd7"/><path d="M13 62c15-6 31-4 43 7" stroke="#fff" stroke-width="1.8" fill="none" opacity=".85"/><path d="M13 70c15-6 31-4 43 7" stroke="#fff" stroke-width="1.8" fill="none" opacity=".6"/></g></svg>`;
}
/* kind 'stack' = mark + GCI over the institute name (certificate); 'row' = mark + GCI + name beside it (form, ID card) */
function gdLogo(x, y, kind, k) {
  const o = GO();
  if (kind === 'row') return `<div class="gd-logo row" style="left:${x}px;top:${y}px">${gdMark(112 * k)}<span class="gci" style="font-size:${80 * k}px">GCI</span>
    <div style="margin-left:${6 * k}px"><div class="nm" style="font-size:${31 * k}px;white-space:nowrap">${esc(o.name).replace(' Institute', '<br>Institute')}</div><div class="tg" style="font-size:${20 * k}px;margin-top:${4 * k}px">${esc(o.tagline)}</div></div></div>`;
  return `<div class="gd-logo stack" style="left:${x}px;top:${y}px;width:${300 * k}px"><div class="top">${gdMark(100 * k)}<span class="gci" style="font-size:${82 * k}px">GCI</span></div>
    <div class="nm" style="font-size:${28 * k}px;margin-top:${9 * k}px;white-space:nowrap">${esc(o.name)}</div><div class="tg" style="font-size:${22 * k}px;margin-top:${2 * k}px">${esc(o.tagline)}</div></div>`;
}
const gdBranch = r => { const c = (r && r.center) || {}; const name = (r && r.center_name) || c.name || ''; const code = (r && r.center_code) || c.center_code || ''; const loc = [((r && r.center_address) || c.address || ''), ((r && r.center_city) || c.city || ''), ((r && r.center_state) || c.state || '')].filter(Boolean).join(', '); return name ? { name, code, loc } : null; };
const gdPhotoCss = r => (r.photo_data ? `background-image:url('${r.photo_data}')` : '');
const gdPhotoEmpty = r => (r.photo_data ? '' : 'Student photo');

/* ------------------------------------------------------------------ CERTIFICATE ---- */
function gdCert(r) {
  const o = GO(), br = gdBranch(r), k = 'c' + (r.id || 'x'), nm = r.full_name || '', ln = nm.length;
  const nameSize = ln <= 15 ? 74 : ln <= 20 ? 64 : ln <= 26 ? 54 : ln <= 34 ? 44 : 38;
  const course = r.course_title || '', cl = course.length, cs = cl <= 24 ? 30 : cl <= 36 ? 25 : cl <= 50 ? 21 : cl <= 66 ? 18 : 15.5;
  const url = r.certificate_id ? gdVerifyUrl(r.certificate_id) : gdVerifyUrl(r.application_no || '');
  const bg = `<svg class="gd-bg" viewBox="0 0 1123 794" preserveAspectRatio="none">
    <path d="M0 0H335C255 12 150 52 88 138C47 195 16 255 0 318Z" fill="url(#${k}-navy)"/>
    <path d="M0 340C14 268 48 200 94 142C158 60 258 20 352 8" fill="none" stroke="url(#${k}-gold)" stroke-width="5"/>
    <path d="M0 356C16 284 52 214 100 156C165 74 262 34 358 22" fill="none" stroke="#2a5bd7" stroke-width="2" opacity=".35"/>
    <path d="M905 0H1123V152C1062 110 985 100 937 86C912 72 906 38 905 0Z" fill="url(#${k}-navy)"/>
    <path d="M901 0C902 42 910 76 936 92C985 108 1062 118 1123 160" fill="none" stroke="url(#${k}-gold)" stroke-width="4"/>
    <path d="M0 585C22 672 108 735 252 752V794H0Z" fill="url(#${k}-navy)"/>
    <path d="M0 556C24 660 112 724 262 742" fill="none" stroke="url(#${k}-gold)" stroke-width="4"/>
    <path d="M1123 585C1101 672 1015 735 871 752V794H1123Z" fill="url(#${k}-navy)"/>
    <path d="M1123 556C1099 660 1011 724 861 742" fill="none" stroke="url(#${k}-gold)" stroke-width="4"/>
    <path d="M0 794V756C70 752 160 742 262 738H861C963 742 1053 752 1123 756V794Z" fill="url(#${k}-navyv)"/>
    <path d="M0 748C70 744 160 734 262 730H861C963 734 1053 744 1123 748" fill="none" stroke="url(#${k}-gold)" stroke-width="4.5"/></svg>`;
  const banner = (w, h, id) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;inset:0"><path d="M26 2H${w - 26}L${w - 4} ${h * .27}L${w - 20} ${h / 2}L${w - 4} ${h * .73}L${w - 26} ${h - 2}H26L4 ${h * .73}L20 ${h / 2}L4 ${h * .27}Z" fill="url(#${k}-navyv)" stroke="url(#${k}-gold)" stroke-width="3.5"/><path d="M34 8H${w - 34}L${w - 14} ${h * .3}L${w - 28} ${h / 2}L${w - 14} ${h * .7}L${w - 34} ${h - 8}H34L14 ${h * .7}L28 ${h / 2}L14 ${h * .3}Z" fill="none" stroke="url(#${k}-gold)" stroke-width="1.2" opacity=".8"/>${id ? gdStar(38, h / 2, 12, `url(#${k}-gold)`) + gdStar(w - 38, h / 2, 12, `url(#${k}-gold)`) : ''}</svg>`;
  const seal = (() => {
    let sc = ''; for (let i = 0; i < 36; i++) { const a = i * Math.PI / 18; sc += `<circle cx="${(112 + 100 * Math.cos(a)).toFixed(1)}" cy="${(112 + 100 * Math.sin(a)).toFixed(1)}" r="9" fill="url(#${k}-gold)"/>`; }
    let lf = ''; for (let i = 0; i < 9; i++) { const t = (28 + i * 13) * Math.PI / 180; [-1, 1].forEach(sd => { const a = Math.PI / 2 + sd * t, x = 62 * Math.cos(a), y = 62 * Math.sin(a); lf += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="3.2" ry="8" transform="rotate(${(a * 180 / Math.PI).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="url(#${k}-gold)"/>`; }); }
    return `<svg class="seal" viewBox="0 0 224 262"><path d="M70 190L32 256L58 247L78 260L106 196Z" fill="url(#${k}-navyv)" stroke="url(#${k}-gold)" stroke-width="2.5"/><path d="M154 190L192 256L166 247L146 260L118 196Z" fill="url(#${k}-navyv)" stroke="url(#${k}-gold)" stroke-width="2.5"/>
     ${sc}<circle cx="112" cy="112" r="98" fill="url(#${k}-gold)"/><circle cx="112" cy="112" r="88" fill="none" stroke="#fff3c4" stroke-width="1.5" opacity=".8"/><circle cx="112" cy="112" r="80" fill="url(#${k}-navyv)" stroke="url(#${k}-gold)" stroke-width="2"/>
     <g transform="translate(112 112)">${lf}</g>
     <path d="M88 62l6 14 9-12 9 14 9-14 9 12 6-14v22H88z" fill="url(#${k}-gold)"/><text x="112" y="124" text-anchor="middle" font-family="'Playfair Display',Georgia,serif" font-weight="800" font-size="40" fill="url(#${k}-gold)">GCI</text>
     <text x="112" y="141" text-anchor="middle" font-family="'Lora',Georgia,serif" font-weight="600" font-size="13" fill="#f6df8c">Skill</text><text x="112" y="155" text-anchor="middle" font-family="'Lora',Georgia,serif" font-weight="600" font-size="13" fill="#f6df8c">for a Better</text><text x="112" y="169" text-anchor="middle" font-family="'Lora',Georgia,serif" font-weight="600" font-size="13" fill="#f6df8c">Future</text>
     ${gdStar(99, 180, 4, '#f6df8c')}${gdStar(112, 181, 4, '#f6df8c')}${gdStar(125, 180, 4, '#f6df8c')}</svg>`;
  })();
  const stamp = `<svg class="stamp" viewBox="0 0 170 170"><defs><path id="${k}-t" d="M 17 85 A 68 68 0 0 1 153 85"/><path id="${k}-b" d="M 12 85 A 73 73 0 0 0 158 85"/></defs>
    <circle cx="85" cy="85" r="82" fill="none" stroke="#1d3f9f" stroke-width="3"/><circle cx="85" cy="85" r="52" fill="none" stroke="#1d3f9f" stroke-width="1.6"/><circle cx="85" cy="85" r="78" fill="none" stroke="#1d3f9f" stroke-width="1"/>
    <text font-family="Inter,Arial,sans-serif" font-weight="700" font-size="11" letter-spacing=".5" fill="#1d3f9f"><textPath href="#${k}-t" startOffset="50%" text-anchor="middle">GLOBAL COMPUTER INSTITUTE</textPath></text>
    <text font-family="'Lora',Georgia,serif" font-style="italic" font-weight="600" font-size="12.5" fill="#1d3f9f"><textPath href="#${k}-b" startOffset="50%" text-anchor="middle">${esc(o.tagline)}</textPath></text>
    <g transform="translate(44 44) scale(.6)"><path d="M58 1l2.2 4.9 5.3.6-4 3.6 1.1 5.3-4.6-2.7-4.6 2.7 1.1-5.3-4-3.6 5.3-.6z" fill="#1d3f9f"/><circle cx="58" cy="26" r="6" fill="#1d3f9f"/><path d="M58 34c-7 0-13 4-17 11l5 3c3-5 7-7 12-7s9 2 12 7l5-3c-4-7-10-11-17-11z" fill="#1d3f9f"/><path d="M4 60C26 46 47 50 58 66v20C46 73 26 71 4 82z" fill="#1d3f9f"/><g transform="translate(116,0) scale(-1,1)"><path d="M4 60C26 46 47 50 58 66v20C46 73 26 71 4 82z" fill="#1d3f9f"/></g></g>
    <text x="85" y="112" text-anchor="middle" font-family="Poppins,Inter,sans-serif" font-weight="800" font-size="26" fill="#1d3f9f">GCI</text>${gdStar(34, 90, 4.5, '#1d3f9f')}${gdStar(136, 90, 4.5, '#1d3f9f')}${gdStar(72, 136, 4, '#1d3f9f')}${gdStar(85, 138, 4, '#1d3f9f')}${gdStar(98, 136, 4, '#1d3f9f')}</svg>`;
  const feat = [['cap', 'Quality<br>Education'], ['laptop', 'Skill<br>Development'], ['trend', 'Better<br>Career'], ['sun', 'Bright<br>Future']].map(f => `<div>${ico(f[0], 42, '#12307f')}${f[1]}</div>`).join('');
  const cell = (i, a, b) => `<div class="c"><span style="color:#12307f;flex:none">${ico(i, 38, '#12307f')}</span><div><small>${a}</small><b>${esc(b)}</b></div></div>`;
  return `<div class="gd gd-cert" data-kind="cert">${gdDefs(k)}<div class="guil"></div>${bg}
   ${br ? `<div style="position:absolute;left:58px;top:24px">${gdMark(86)}</div>
   <div style="position:absolute;left:220px;top:18px;width:675px;text-align:center">
     <div class="gd-serif" style="font-size:${br.name.length > 32 ? 26 : br.name.length > 22 ? 31 : 35}px;font-weight:800;color:#0b2a6f;line-height:1.08;letter-spacing:.02em;text-transform:uppercase">${esc(br.name)}</div>
     <div class="gd-lora" style="font-size:16.5px;font-weight:600;color:#1d3f9f;margin-top:4px">Affiliated by Global Computer Institute (GCI India)${br.code ? ' · Center Code: ' + esc(br.code) : ''}</div>
     ${br.loc ? `<div style="font-size:12.5px;color:#475569;font-weight:600;margin-top:2px">${esc(br.loc)}</div>` : ''}
   </div>` : `${gdLogo(112, 14, 'stack', .78)}
   <div class="feat">${feat}</div>`}
   <div class="addr"><div><span style="flex:none;color:#f6df8c">${ico('pin', 26)}</span><span>${esc(o.addressShort).replace(', ', ',<br>')}</span></div><div><span style="flex:none;color:#f6df8c">${ico('globe', 26)}</span><span style="padding-top:3px">${esc(o.web)}</span></div></div>
   <div class="banner">${banner(670, 84)}<span><i style="width:26px;height:2px;background:#d4a63a;margin-right:14px"></i>CERTIFICATE OF COMPLETION<i style="width:26px;height:2px;background:#d4a63a;margin-left:14px"></i></span></div>
   <div class="photo"><div class="ph ${r.photo_data ? '' : 'empty'}" style="${gdPhotoCss(r)}">${gdPhotoEmpty(r)}</div></div>
   ${seal}
   <div class="certify">This is to certify that</div>
   <div class="stu gd-script" style="font-size:${nameSize}px">${esc(nm)}</div>
   <svg class="div" viewBox="0 0 600 14" preserveAspectRatio="none"><path d="M0 7H292M308 7H600" stroke="url(#${k}-gold)" stroke-width="2"/><path d="M300 0L308 7L300 14L292 7Z" fill="url(#${k}-gold)"/></svg>
   <div class="forc">for successfully completing the course</div>
   <div class="cbanner">${banner(680, 64, 1)}<span style="font-size:${cs}px">${esc(course)}</span></div>
   <div class="para">This is to certify that the above-mentioned student has successfully completed the training program${br ? ` through <b style="color:#12307f;font-style:normal">${esc(br.name)}${br.code ? ' (' + esc(br.code) + ')' : ''}</b>, affiliated by Global Computer Institute (GCI India),` : ''} and demonstrated excellent knowledge and practical skills in the respective course.</div>
   <div class="strip">${cell('user', 'Registration No.', r.application_no || '—')}${cell('cal', 'Course Duration', r.duration_text || '—')}${cell('calok', 'Completion Date', gdLong(r.completion_date))}${cell('doc', 'Certificate ID', r.certificate_id || 'Not issued yet')}</div>
   <div class="qr">${gciQR(url, { quiet: 0 })}</div><div class="qrl">Verify Certificate</div>
   ${stamp}
   <div class="sig"><div class="s gd-script">${esc(o.signatory)}</div><div class="ln"></div><b>Authorized Signatory</b><span>${esc(o.signatoryTitle)}</span></div>
   <div class="foot"><span>${ico('globe', 34, '#fff')}${esc(o.web)}</span><i></i><span>${br ? 'Affiliated by GCI India · ' + esc(br.code || br.name) : 'Certificate Verification Portal'}</span></div></div>`;
}

/* ------------------------------------------------------------------ APPLICATION FORM ---- */
function gdForm(r) {
  const o = GO(), br = gdBranch(r), k = 'f' + (r.id || 'x');
  const bg = `<svg class="gd-bg" viewBox="0 0 794 1123" preserveAspectRatio="none">
   <path d="M0 0H440C360 8 250 40 150 80C90 104 40 140 0 200Z" fill="#e4eefc" opacity=".0"/>
   <path d="M0 0H300C230 20 140 48 80 100C40 134 14 170 0 215Z" fill="url(#${k}-navy)"/>
   <path d="M0 232C16 182 46 140 92 108C150 66 232 34 318 10" fill="none" stroke="url(#${k}-gold)" stroke-width="4"/>
   <path d="M430 0H794V92C690 100 540 66 430 0Z" fill="url(#${k}-navy)"/><path d="M424 0C536 72 690 108 794 100" fill="none" stroke="url(#${k}-gold)" stroke-width="3.5"/>
   <path d="M0 1123V1010C26 1040 70 1070 140 1085H0Z" fill="url(#${k}-navy)"/><path d="M0 1005C26 1050 80 1074 150 1086" fill="none" stroke="url(#${k}-gold)" stroke-width="3.5"/>
   <path d="M794 1123V1010C768 1040 724 1070 654 1085H794Z" fill="url(#${k}-navy)"/><path d="M794 1005C768 1050 714 1074 644 1086" fill="none" stroke="url(#${k}-gold)" stroke-width="3.5"/>
   <rect x="0" y="1085" width="794" height="38" fill="url(#${k}-navyv)"/><path d="M0 1086H794" stroke="url(#${k}-gold)" stroke-width="3"/></svg>`;
  const rad = (label, on) => `<span class="rad ${on ? 'on' : ''}"><i></i>${label}</span>`;
  const sh = (y, ic, t) => `<div class="sh" style="top:${y}px">${ico(ic, 20, '#fff')}${t}</div>`;
  const row = (kk, v) => `<div class="r"><div class="k">${kk}</div><div class="v">${v}</div></div>`;
  const st = r.status === 'approved' ? ['ok', 'Approved', 'ok'] : r.status === 'rejected' ? ['no', 'Rejected', 'ok'] : ['pe', 'Pending', 'ok'];
  const addrLen = (r.address || '').length;
  return `<div class="gd gd-form" data-kind="form">${gdDefs(k)}${bg}
   ${br ? `<div style="position:absolute;left:44px;top:56px;width:540px;display:flex;align-items:center;gap:14px">${gdMark(84)}
     <div style="min-width:0">
       <div class="gd-serif" style="font-size:${br.name.length > 30 ? 21 : br.name.length > 22 ? 24 : 27}px;font-weight:800;color:#0b2a6f;line-height:1.1;text-transform:uppercase">${esc(br.name)}</div>
       <div style="font-size:12.5px;font-weight:600;color:#1d3f9f;margin-top:4px">Affiliated by Global Computer Institute (GCI India)</div>
       ${br.code ? `<div style="display:inline-block;margin-top:4px;background:#fef3c7;color:#92400e;font-size:11px;font-weight:700;padding:2px 9px;border-radius:99px">Center Code: ${esc(br.code)}</div>` : ''}
     </div></div>` : gdLogo(44, 52, 'row', .8)}
   <div class="skills">Skills • Careers • Entrepreneurship</div>
   <div class="web">${ico('globe', 22, '#12307f')}${esc(o.web)}</div>
   <div class="title">STUDENT ADMISSION APPLICATION FORM</div>
   <div class="appno"><div style="display:flex;align-items:center;gap:6px">${ico('user', 18, '#12307f')}Application No. :<span class="box">${esc(r.application_no || '—')}</span></div><div>Application Date : &nbsp;<span style="font-weight:500">${gdLong(r.application_date)}</span></div></div>
   ${sh(304, 'user', '1. Personal Information')}
   <div class="tb" style="top:336px;width:536px">${row('Full Name :', `<b style="font-weight:600">${esc(r.full_name)}</b>`)}${row('Father’s Name :', esc(r.father_name) || '&nbsp;')}${row('Date of Birth :', gdDMY(r.dob))}${row('Gender :', rad('Male', r.gender === 'Male') + rad('Female', r.gender === 'Female') + rad('Other', r.gender === 'Other'))}</div>
   <div class="pic" style="${gdPhotoCss(r)}">${gdPhotoEmpty(r)}</div>
   ${sh(528, 'call', '2. Contact Details')}
   <div class="tb" style="top:560px;width:702px">${row('Mobile No. :', '+91 ' + esc((r.mobile || '').replace(/^(\d{5})(\d{5})$/, '$1 $2')))}${row('Email ID :', esc(r.email) || '&nbsp;')}<div class="r" style="min-height:${addrLen > 70 ? 60 : 36}px"><div class="k">Address :</div><div class="v">${esc(r.address) || '&nbsp;'}</div></div></div>
   ${sh(724, 'cap', '3. Course Details')}
   <div class="tb" style="top:756px;width:702px">${row('Course Applied For :', `<b style="font-weight:600;font-size:18px">${esc(r.course_title)}</b>${r.duration_text ? `<span style="font-size:14px;color:#3a4a73;font-weight:500">(${esc(r.duration_text)})</span>` : ''}`)}${row('Preferred Mode :', rad('Online', r.mode === 'Online') + rad('Offline', r.mode === 'Offline'))}${row('Batch Timing :', rad('Morning', r.batch === 'Morning') + rad('Afternoon', r.batch === 'Afternoon') + rad('Evening', r.batch === 'Evening'))}</div>
   ${sh(886, 'ok', '4. Declaration')}
   <div class="decl" style="top:918px"><p>I hereby declare that all the information provided above is true and correct to the best of my knowledge. I agree to follow the rules and regulations of ${esc(o.short)}.</p>
    <div class="sg"><div class="a"><span>Student Signature :</span><span class="s gd-script">${esc(r.student_signature || r.full_name)}</span></div><div class="b">Date : &nbsp;${gdDMY(r.application_date)}</div></div></div>
   <div class="office"><span style="color:#12307f">${ico('clip', 34, '#12307f')}</span><div class="t">For Office<br>Use Only</div><span>Verified By : <span class="ln">${esc(r.verified_by)}</span></span><span>Admission Status : <span class="stt ${st[0]}">${ico('ok', 16, '#fff')}${st[1]}</span></span><span>Authorized Signatory : <span class="ln"></span></span></div>
   <div class="foot"><span style="max-width:440px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${ico('pin', 18, '#fff')}${esc(br && br.loc ? br.loc : o.address)}</span><i></i><span>${br ? 'Affiliated by GCI India · ' : ''}${ico('globe', 18, '#fff')}${esc(o.web)}</span></div></div>`;
}

/* ------------------------------------------------------------------ STUDENT ID CARD ---- */
function gdId(r) {
  const o = GO(), br = gdBranch(r), k = 'i' + (r.id || 'x'), nm = r.full_name || '';
  const fs = (t, a, b) => (String(t).length > a ? (String(t).length > b ? 15 : 17) : 20);
  const bg = `<svg class="gd-bg" viewBox="0 0 800 504" preserveAspectRatio="none">
   <path d="M0 0H170C100 12 36 56 0 130Z" fill="url(#${k}-navy)"/><path d="M0 150C34 70 108 22 190 8" fill="none" stroke="url(#${k}-gold)" stroke-width="4"/>
   <path d="M800 0V70C720 60 640 30 590 0Z" fill="url(#${k}-navy)"/>
   <path d="M0 504V462C100 440 260 448 420 466C560 482 700 470 800 440V504Z" fill="url(#${k}-navyv)"/>
   <path d="M0 458C100 436 262 444 422 462C562 478 702 466 800 436" fill="none" stroke="url(#${k}-gold)" stroke-width="5"/></svg>`;
  const rows = [['Student Name', nm], ['Student ID', r.application_no], ['Course', r.course_title], ['Batch', (r.batch || '') + ' Batch'], ['Valid Upto', gdLong(r.valid_upto)]]
    .map(x => `<div><span class="k">${x[0]}</span><span class="c">:</span><span class="v" style="font-size:${x[0] === 'Student Name' || x[0] === 'Course' ? fs(x[1], 17, 24) : 20}px">${esc(x[1])}</span></div>`).join('');
  return `<div class="gd gd-id" data-kind="id">${gdDefs(k)}${bg}
   ${br ? `<div style="position:absolute;left:52px;top:22px;width:680px;display:flex;align-items:center;gap:14px">${gdMark(76)}
     <div style="min-width:0">
       <div class="gd-serif" style="font-size:${br.name.length > 30 ? 21 : br.name.length > 22 ? 24 : 27}px;font-weight:800;color:#0b2a6f;line-height:1.08;text-transform:uppercase">${esc(br.name)}</div>
       <div style="font-size:13px;font-weight:600;color:#1d3f9f;margin-top:3px">Affiliated by Global Computer Institute (GCI India)${br.code ? ` <span style="background:#dbeafe;color:#12307f;font-size:11px;font-weight:700;padding:1px 8px;border-radius:99px;margin-left:4px">${esc(br.code)}</span>` : ''}</div>
     </div></div>` : gdLogo(58, 28, 'row', .7)}
   <div class="pill">STUDENT ID CARD</div>
   <div class="photo" style="${gdPhotoCss(r)}">${gdPhotoEmpty(r)}</div>
   <div class="rows">${rows}</div>
   <div class="qr">${gciQR(gdVerifyUrl(r.application_no || ''), { quiet: 0 })}</div><div class="qrl">Scan to Verify</div>
   <div class="sig"><div class="s gd-script">${esc(o.signatory)}</div><div class="ln"></div><b>${esc(o.signatoryTitle)}</b></div>
   <div class="tag">${br ? 'Affiliated by GCI India · ' : ''}${esc(o.tagline)}</div></div>`;
}


/* ------------------------------------------------------------------ AUTHORIZED FRANCHISE CERTIFICATE ---- */
function gdFranchiseCert(r) {
  const o = GO(), k = 'fc' + (r.id || 'x');
  const cname = r.name || r.center_name || 'Authorized Center';
  const dirName = r.owner_name || 'Center Director';
  const code = r.center_code || r.application_no || '—';
  const loc = [r.address, r.city, r.state, r.pincode].filter(Boolean).join(', ');
  const ln = cname.length;
  const nameSize = ln <= 18 ? 58 : ln <= 26 ? 48 : ln <= 36 ? 38 : 32;
  const dl = dirName.length, ds = dl <= 22 ? 28 : dl <= 34 ? 23 : 19;
  const url = gdVerifyUrl(code);
  const bg = `<svg class="gd-bg" viewBox="0 0 1123 794" preserveAspectRatio="none">
    <path d="M0 0H335C255 12 150 52 88 138C47 195 16 255 0 318Z" fill="url(#${k}-navy)"/>
    <path d="M0 340C14 268 48 200 94 142C158 60 258 20 352 8" fill="none" stroke="url(#${k}-gold)" stroke-width="5"/>
    <path d="M0 356C16 284 52 214 100 156C165 74 262 34 358 22" fill="none" stroke="#2a5bd7" stroke-width="2" opacity=".35"/>
    <path d="M905 0H1123V152C1062 110 985 100 937 86C912 72 906 38 905 0Z" fill="url(#${k}-navy)"/>
    <path d="M901 0C902 42 910 76 936 92C985 108 1062 118 1123 160" fill="none" stroke="url(#${k}-gold)" stroke-width="4"/>
    <path d="M0 585C22 672 108 735 252 752V794H0Z" fill="url(#${k}-navy)"/>
    <path d="M0 556C24 660 112 724 262 742" fill="none" stroke="url(#${k}-gold)" stroke-width="4"/>
    <path d="M1123 585C1101 672 1015 735 871 752V794H1123Z" fill="url(#${k}-navy)"/>
    <path d="M1123 556C1099 660 1011 724 861 742" fill="none" stroke="url(#${k}-gold)" stroke-width="4"/>
    <path d="M0 794V756C70 752 160 742 262 738H861C963 742 1053 752 1123 756V794Z" fill="url(#${k}-navyv)"/>
    <path d="M0 748C70 744 160 734 262 730H861C963 734 1053 744 1123 748" fill="none" stroke="url(#${k}-gold)" stroke-width="4.5"/></svg>`;
  const banner = (w, h, id) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;inset:0"><path d="M26 2H${w - 26}L${w - 4} ${h * .27}L${w - 20} ${h / 2}L${w - 4} ${h * .73}L${w - 26} ${h - 2}H26L4 ${h * .73}L20 ${h / 2}L4 ${h * .27}Z" fill="url(#${k}-navyv)" stroke="url(#${k}-gold)" stroke-width="3.5"/><path d="M34 8H${w - 34}L${w - 14} ${h * .3}L${w - 28} ${h / 2}L${w - 14} ${h * .7}L${w - 34} ${h - 8}H34L14 ${h * .7}L28 ${h / 2}L14 ${h * .3}Z" fill="none" stroke="url(#${k}-gold)" stroke-width="1.2" opacity=".8"/>${id ? gdStar(38, h / 2, 12, `url(#${k}-gold)`) + gdStar(w - 38, h / 2, 12, `url(#${k}-gold)`) : ''}</svg>`;
  const seal = (() => {
    let sc = ''; for (let i = 0; i < 36; i++) { const a = i * Math.PI / 18; sc += `<circle cx="${(112 + 100 * Math.cos(a)).toFixed(1)}" cy="${(112 + 100 * Math.sin(a)).toFixed(1)}" r="9" fill="url(#${k}-gold)"/>`; }
    let lf = ''; for (let i = 0; i < 9; i++) { const t = (28 + i * 13) * Math.PI / 180; [-1, 1].forEach(sd => { const a = Math.PI / 2 + sd * t, x = 62 * Math.cos(a), y = 62 * Math.sin(a); lf += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="3.2" ry="8" transform="rotate(${(a * 180 / Math.PI).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="url(#${k}-gold)"/>`; }); }
    return `<svg class="seal" viewBox="0 0 224 262"><path d="M70 190L32 256L58 247L78 260L106 196Z" fill="url(#${k}-navyv)" stroke="url(#${k}-gold)" stroke-width="2.5"/><path d="M154 190L192 256L166 247L146 260L118 196Z" fill="url(#${k}-navyv)" stroke="url(#${k}-gold)" stroke-width="2.5"/>
     ${sc}<circle cx="112" cy="112" r="98" fill="url(#${k}-gold)"/><circle cx="112" cy="112" r="88" fill="none" stroke="#fff3c4" stroke-width="1.5" opacity=".8"/><circle cx="112" cy="112" r="80" fill="url(#${k}-navyv)" stroke="url(#${k}-gold)" stroke-width="2"/>
     <g transform="translate(112 112)">${lf}</g>
     <path d="M88 62l6 14 9-12 9 14 9-14 9 12 6-14v22H88z" fill="url(#${k}-gold)"/><text x="112" y="124" text-anchor="middle" font-family="'Playfair Display',Georgia,serif" font-weight="800" font-size="40" fill="url(#${k}-gold)">GCI</text>
     <text x="112" y="141" text-anchor="middle" font-family="'Lora',Georgia,serif" font-weight="600" font-size="13" fill="#f6df8c">Authorized</text><text x="112" y="155" text-anchor="middle" font-family="'Lora',Georgia,serif" font-weight="600" font-size="13" fill="#f6df8c">Training</text><text x="112" y="169" text-anchor="middle" font-family="'Lora',Georgia,serif" font-weight="600" font-size="13" fill="#f6df8c">Center</text>
     ${gdStar(99, 180, 4, '#f6df8c')}${gdStar(112, 181, 4, '#f6df8c')}${gdStar(125, 180, 4, '#f6df8c')}</svg>`;
  })();
  const stamp = `<svg class="stamp" viewBox="0 0 170 170"><defs><path id="${k}-t" d="M 17 85 A 68 68 0 0 1 153 85"/><path id="${k}-b" d="M 12 85 A 73 73 0 0 0 158 85"/></defs>
    <circle cx="85" cy="85" r="82" fill="none" stroke="#1d3f9f" stroke-width="3"/><circle cx="85" cy="85" r="52" fill="none" stroke="#1d3f9f" stroke-width="1.6"/><circle cx="85" cy="85" r="78" fill="none" stroke="#1d3f9f" stroke-width="1"/>
    <text font-family="Inter,Arial,sans-serif" font-weight="700" font-size="11" letter-spacing=".5" fill="#1d3f9f"><textPath href="#${k}-t" startOffset="50%" text-anchor="middle">GLOBAL COMPUTER INSTITUTE</textPath></text>
    <text font-family="'Lora',Georgia,serif" font-style="italic" font-weight="600" font-size="12.5" fill="#1d3f9f"><textPath href="#${k}-b" startOffset="50%" text-anchor="middle">${esc(o.tagline)}</textPath></text>
    <g transform="translate(44 44) scale(.6)"><path d="M58 1l2.2 4.9 5.3.6-4 3.6 1.1 5.3-4.6-2.7-4.6 2.7 1.1-5.3-4-3.6 5.3-.6z" fill="#1d3f9f"/><circle cx="58" cy="26" r="6" fill="#1d3f9f"/><path d="M58 34c-7 0-13 4-17 11l5 3c3-5 7-7 12-7s9 2 12 7l5-3c-4-7-10-11-17-11z" fill="#1d3f9f"/><path d="M4 60C26 46 47 50 58 66v20C46 73 26 71 4 82z" fill="#1d3f9f"/><g transform="translate(116,0) scale(-1,1)"><path d="M4 60C26 46 47 50 58 66v20C46 73 26 71 4 82z" fill="#1d3f9f"/></g></g>
    <text x="85" y="112" text-anchor="middle" font-family="Poppins,Inter,sans-serif" font-weight="800" font-size="26" fill="#1d3f9f">GCI</text>${gdStar(34, 90, 4.5, '#1d3f9f')}${gdStar(136, 90, 4.5, '#1d3f9f')}${gdStar(72, 136, 4, '#1d3f9f')}${gdStar(85, 138, 4, '#1d3f9f')}${gdStar(98, 136, 4, '#1d3f9f')}</svg>`;
  const feat = [['cap', 'Authorized<br>Center'], ['laptop', 'Digital<br>LMS Portal'], ['trend', 'Verified<br>Credentials'], ['sun', 'Pan-India<br>Network']].map(f => `<div>${ico(f[0], 42, '#12307f')}${f[1]}</div>`).join('');
  const cell = (i, a, b) => `<div class="c"><span style="color:#12307f;flex:none">${ico(i, 38, '#12307f')}</span><div><small>${a}</small><b>${esc(b)}</b></div></div>`;
  const phCss = r.photo_data ? `background-image:url('${r.photo_data}')` : '';
  const phEmpty = r.photo_data ? '' : 'Director Photo';
  return `<div class="gd gd-cert" data-kind="fcert">${gdDefs(k)}<div class="guil"></div>${bg}
   ${gdLogo(112, 14, 'stack', .78)}
   <div class="feat">${feat}</div>
   <div class="addr"><div><span style="flex:none;color:#f6df8c">${ico('pin', 26)}</span><span>${esc(o.addressShort).replace(', ', ',<br>')}</span></div><div><span style="flex:none;color:#f6df8c">${ico('globe', 26)}</span><span style="padding-top:3px">${esc(o.web)}</span></div></div>
   <div class="banner">${banner(720, 84)}<span style="font-size:27px"><i style="width:20px;height:2px;background:#d4a63a;margin-right:12px"></i>AUTHORIZED FRANCHISE CERTIFICATE<i style="width:20px;height:2px;background:#d4a63a;margin-left:12px"></i></span></div>
   <div class="photo"><div class="ph ${r.photo_data ? '' : 'empty'}" style="${phCss}">${phEmpty}</div></div>
   ${seal}
   <div class="certify">This is to certify that</div>
   <div class="stu gd-serif" style="font-size:${nameSize}px;font-weight:800;letter-spacing:.01em">${esc(cname)}</div>
   <svg class="div" viewBox="0 0 600 14" preserveAspectRatio="none"><path d="M0 7H292M308 7H600" stroke="url(#${k}-gold)" stroke-width="2"/><path d="M300 0L308 7L300 14L292 7Z" fill="url(#${k}-gold)"/></svg>
   <div class="forc">Directed by</div>
   <div class="cbanner">${banner(680, 64, 1)}<span style="font-size:${ds}px">${esc(dirName)}</span></div>
   <div class="para">is an officially <b style="color:#12307f;font-style:normal">Authorized Training &amp; Examination Center</b> affiliated with <b style="color:#12307f;font-style:normal">Global Computer Institute (GCI India)</b>${loc ? ` located at <b style="color:#12307f;font-style:normal">${esc(loc)}</b>` : ''}, authorized to conduct computer &amp; skill programs and issue GCI India verifiable student credentials.</div>
   <div class="strip">${cell('doc', 'Center Code', code)}${cell('user', 'Center Director', dirName)}${cell('calok', 'Authorized Since', gdLong(r.created_at))}${cell('ok', 'Authorization Status', r.status === 'approved' ? 'ACTIVE' : String(r.status || '').toUpperCase())}</div>
   <div class="qr">${gciQR(url, { quiet: 0 })}</div><div class="qrl">Verify Franchise</div>
   ${stamp}
   <div class="sig"><div class="s gd-script">${esc(o.signatory)}</div><div class="ln"></div><b>Authorized Signatory</b><span>${esc(o.signatoryTitle)}</span></div>
   <div class="foot"><span>${ico('globe', 34, '#fff')}${esc(o.web)}</span><i></i><span>Authorized Franchise Verification · ${esc(code)}</span></div></div>`;
}

/* ------------------------------------------------------------------ FRANCHISE DIRECTOR ID CARD ---- */
function gdFranchiseId(r) {
  const o = GO(), k = 'fi' + (r.id || 'x');
  const cname = r.name || r.center_name || 'Authorized Center';
  const dirName = r.owner_name || 'Center Director';
  const code = r.center_code || r.application_no || '—';
  const loc = [r.city, r.state].filter(Boolean).join(', ') || '—';
  const fs = (t, a, b) => (String(t).length > a ? (String(t).length > b ? 14.5 : 16.5) : 19.5);
  const bg = `<svg class="gd-bg" viewBox="0 0 800 504" preserveAspectRatio="none">
   <path d="M0 0H170C100 12 36 56 0 130Z" fill="url(#${k}-navy)"/><path d="M0 150C34 70 108 22 190 8" fill="none" stroke="url(#${k}-gold)" stroke-width="4"/>
   <path d="M800 0V70C720 60 640 30 590 0Z" fill="url(#${k}-navy)"/>
   <path d="M0 504V462C100 440 260 448 420 466C560 482 700 470 800 440V504Z" fill="url(#${k}-navyv)"/>
   <path d="M0 458C100 436 262 444 422 462C562 478 702 466 800 436" fill="none" stroke="url(#${k}-gold)" stroke-width="5"/></svg>`;
  const rows = [
    ['Director Name', dirName],
    ['Center Code', code],
    ['Franchise', cname],
    ['Location', loc],
    ['Status', r.status === 'approved' ? 'Active Authorized' : String(r.status || 'Pending')]
  ].map(x => `<div><span class="k">${x[0]}</span><span class="c">:</span><span class="v" style="font-size:${x[0] === 'Director Name' || x[0] === 'Franchise' || x[0] === 'Location' ? fs(x[1], 18, 25) : 19.5}px">${esc(x[1])}</span></div>`).join('');
  const phCss = r.photo_data ? `background-image:url('${r.photo_data}')` : '';
  const phEmpty = r.photo_data ? '' : 'Director Photo';
  return `<div class="gd gd-id" data-kind="fid">${gdDefs(k)}${bg}
   <div style="position:absolute;left:52px;top:22px;width:680px;display:flex;align-items:center;gap:14px">${gdMark(76)}
     <div style="min-width:0">
       <div class="gd-serif" style="font-size:${cname.length > 30 ? 20 : cname.length > 22 ? 23 : 26}px;font-weight:800;color:#0b2a6f;line-height:1.08;text-transform:uppercase">${esc(cname)}</div>
       <div style="font-size:13px;font-weight:600;color:#1d3f9f;margin-top:3px">Authorized Franchise · Global Computer Institute (GCI India)</div>
     </div></div>
   <div class="pill" style="padding:0 24px">FRANCHISE DIRECTOR ID CARD</div>
   <div class="photo" style="${phCss}">${phEmpty}</div>
   <div class="rows">${rows}</div>
   <div class="qr">${gciQR(gdVerifyUrl(code), { quiet: 0 })}</div><div class="qrl">Scan to Verify</div>
   <div class="sig"><div class="s gd-script">${esc(o.signatory)}</div><div class="ln"></div><b>${esc(o.signatoryTitle)}</b></div>
   <div class="tag">Authorized GCI India Franchise Partner · ${esc(o.tagline)}</div></div>`;
}

const gdDoc = (kind, r) => (kind === 'cert' ? gdCert(r) : kind === 'id' ? gdId(r) : kind === 'fcert' ? gdFranchiseCert(r) : kind === 'fid' ? gdFranchiseId(r) : gdForm(r));
/* scaled on-screen preview that always fits its container */
const gdPreview = (kind, r) => `<div class="gd-fit gd-shadow" data-w="${GD_SIZE[kind][0]}" data-h="${GD_SIZE[kind][1]}"><div class="gd-in">${gdDoc(kind, r)}</div></div>`;
function gdFit() {
  document.querySelectorAll('.gd-fit').forEach(el => {
    const w = +el.dataset.w, h = +el.dataset.h, cw = el.clientWidth; if (!cw) return;
    const s = Math.min(1, cw / w), inner = el.firstElementChild;
    inner.style.transform = 'scale(' + s + ')'; el.style.height = Math.round(h * s) + 'px'; el.style.maxWidth = w + 'px';
  });
}
window.addEventListener('resize', () => gdFit());

/* ------------------------------------------------------------------ print / image / share ---- */
const GDT = { tab: 'form', row: null };
function gdLoadScript(src) {
  return new Promise((res, rej) => { if (gdLoadScript.c && gdLoadScript.c[src]) return res(); const s = document.createElement('script'); s.src = src; s.onload = () => { (gdLoadScript.c = gdLoadScript.c || {})[src] = 1; res(); }; s.onerror = () => rej(new Error('Could not load ' + src)); document.head.appendChild(s); });
}
/* Prints ONLY the document, at real size, from a hidden iframe (A4 for form/certificate; ID card at 85.6 mm wide so it can be cut out). */
function gdPrint(kind, r) {
  r = r || GDT.row; if (!r) return;
  const [w, h] = GD_SIZE[kind], mm = v => v * 96 / 25.4, f = .996;
  const sc = (kind === 'form' ? mm(210) : (kind === 'cert' || kind === 'fcert') ? mm(297) : mm(85.6)) / w * f;
  const page = (kind === 'cert' || kind === 'fcert') ? 'A4 landscape' : 'A4 portrait';
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${GD_NAME[kind]} - ${esc(r.application_no || r.center_code || 'GCI')}</title><link rel="stylesheet" href="${location.origin}/css/docs.css">
   <style>@page{size:${page};margin:0}html,body{margin:0;padding:0;background:#fff}.wrap{width:${(w * sc).toFixed(2)}px;height:${(h * sc).toFixed(2)}px;overflow:hidden;${(kind === 'id' || kind === 'fid') ? 'margin:14mm auto 0;' : ''}}.in{width:${w}px;height:${h}px;transform:scale(${sc.toFixed(5)});transform-origin:0 0}</style></head><body><div class="wrap"><div class="in">${gdDoc(kind, r)}</div></div></body></html>`;
  const fr = document.createElement('iframe'); fr.setAttribute('aria-hidden', 'true'); fr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0';
  document.body.appendChild(fr);
  const d = fr.contentWindow.document; d.open(); d.write(html); d.close();
  let fired = false;
  const go2 = () => { if (fired) return; fired = true; const w2 = fr.contentWindow; const run = () => { try { w2.focus(); w2.print(); } catch (e) { toast('Printing is not available in this browser.', 'err'); } setTimeout(() => fr.remove(), 60000); }; (w2.document.fonts && w2.document.fonts.ready ? w2.document.fonts.ready : Promise.resolve()).then(() => setTimeout(run, 250)); };
  fr.onload = go2; setTimeout(go2, 1500);
}
async function gdImage(kind, r) {
  r = r || GDT.row; if (!r) return;
  try {
    toast('Preparing image…');
    await gdLoadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-99999px;top:0;z-index:-1'; host.innerHTML = gdDoc(kind, r); document.body.appendChild(host);
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const cv = await html2canvas(host.firstElementChild, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false });
    host.remove();
    const a = document.createElement('a'); a.download = (GD_NAME[kind] + ' - ' + (r.application_no || r.center_code || 'GCI') + '.png').replace(/\s+/g, '_'); a.href = cv.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove();
  } catch (e) { toast('Could not create the image. Please use Print / Save as PDF instead.', 'err'); }
}
const gdWa = (mobile, text) => 'https://wa.me/91' + String(mobile || '').replace(/\D/g, '').slice(-10) + '?text=' + encodeURIComponent(text);
function gdStudentMsg(r) {
  const o = GO();
  return `Hello ${r.full_name}, your admission at ${o.short} is ${r.status === 'approved' ? 'confirmed' : 'received'}.\nCourse: ${r.course_title}\nStudent ID / Application No: ${r.application_no}\n\nDownload your Application Form${r.status === 'approved' ? ', Student ID card' : ''}${r.certificate_id ? ' and Certificate' : ''} here: ${gdSite()}/my-admission?no=${encodeURIComponent(r.application_no)}\n(Enter your ID and the mobile number you gave us.)`;
}

/* ------------------------------------------------------------------ photo upload (resized in the browser, stored as a small JPEG) ---- */
const GDF = { photo: '' };
function gdPhotoFile(file) {
  return new Promise((res, rej) => {
    if (!file || !/^image\//.test(file.type)) return rej(new Error('Please choose a photo (JPG or PNG).'));
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const W = 360, H = 480, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d'), ar = W / H;
      let sw = img.width, sh = img.height, sx = 0, sy = 0;
      if (sw / sh > ar) { const nw = sh * ar; sx = (sw - nw) / 2; sw = nw; } else { const nh = sw / ar; sy = (sh - nh) * .2; sh = nh; }   // 3:4 crop, keeps the face
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H); URL.revokeObjectURL(url);
      let q = .86, d = cv.toDataURL('image/jpeg', q); while (d.length > 140000 && q > .4) { q -= .1; d = cv.toDataURL('image/jpeg', q); }
      res(d);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Could not read this photo. Try another one.')); };
    img.src = url;
  });
}
async function gdPickPhoto(input) {
  const f = input.files && input.files[0]; if (!f) return;
  try { GDF.photo = await gdPhotoFile(f); const p = $('#gd-photo-prev'); if (p) { p.style.backgroundImage = `url('${GDF.photo}')`; p.textContent = ''; } const c = $('#gd-photo-clear'); if (c) c.hidden = false; }
  catch (e) { toast(e.message, 'err'); input.value = ''; }
}
function gdClearPhoto() { GDF.photo = ''; const p = $('#gd-photo-prev'); if (p) { p.style.backgroundImage = ''; p.textContent = 'No photo'; } const c = $('#gd-photo-clear'); if (c) c.hidden = true; const i = $('#gd-photo-in'); if (i) i.value = ''; }
const gdPhotoField = (photo, req) => `<div class="flex items-start gap-4"><div id="gd-photo-prev" class="rounded-lg border border-slate-300 bg-cl bg-cover bg-center flex items-center justify-center text-xs text-ov text-center shrink-0" style="width:96px;height:128px;flex-shrink:0;background-size:cover;background-position:center;${photo ? `background-image:url('${photo}')` : ''}">${photo ? '' : 'No photo'}</div>
  <div class="text-sm min-w-0 flex-1"><b>Student photo${req ? ' *' : ''}</b><p class="text-xs text-ov mt-1 mb-3">Clear face photo, light background. Cropped to passport size (3:4) for your ID card, form and certificate.</p>
  <div class="flex flex-wrap items-center gap-2"><label for="gd-photo-in" class="btn bs text-xs py-2 px-3 cursor-pointer"><span class="ms text-base">photo_camera</span> Choose photo</label><input id="gd-photo-in" type="file" accept="image/*" onchange="gdPickPhoto(this)" class="sr-only"><button type="button" id="gd-photo-clear" onclick="gdClearPhoto()" ${photo ? '' : 'hidden'} class="btn bs text-xs py-2 px-3 text-red-700">Remove</button></div></div></div>`;

/* ------------------------------------------------------------------ course picker shared by admin + public form ---- */
const gdCat = () => (typeof C !== 'undefined' && C && C.length ? C : (window.GCI_COURSES || []));
const gdCourses = () => gdCat().map(c => ({ id: c.id, t: c.t, d: c.d || '' }));
function gdUpdateWalletNotice(cid) {
  const box = $('#adm-wallet-note'); if (!box || !_admCid()) return;
  const co = (typeof A !== 'undefined' && A.courses || []).find(x => String(x.id) === String(cid));
  const fee = co ? (+co.center_fee || 0) : 0;
  const bal = (S.center && +S.center.wallet_balance) || 0;
  const low = fee > 0 && bal < fee;
  box.style.background = low ? '#fef2f2' : '#f0fdfa';
  box.style.borderColor = low ? '#fecaca' : '#99f6e4';
  box.innerHTML = low
    ? `<b style="color:#b91c1c">⚠ Insufficient Wallet Balance!</b> HQ Admission Charge for this course: <b>${m(fee)}</b> · Your Balance: <b>${m(bal)}</b>. <a href="/center/wallet" class="text-p underline font-bold ml-1">Recharge Wallet →</a>`
    : `<b>Branch Wallet:</b> Available <b>${m(bal)}</b> · HQ Admission Charge for selected course: <b>${fee ? m(fee) : '₹0 (Free)'}</b>${fee ? ' (deducted automatically on submit)' : ''}`;
}
function gdCoursePick(sel) {
  const f = sel.form, o = sel.selectedOptions[0]; if (!f) return;
  if (sel.value === 'other') { f.elements.course_id.value = ''; f.elements.course_title.readOnly = false; f.elements.course_title.value = ''; f.elements.course_title.focus(); gdUpdateWalletNotice(''); return; }
  if (!sel.value) { gdUpdateWalletNotice(''); return; }
  f.elements.course_id.value = sel.value; f.elements.course_title.value = o.dataset.t; f.elements.duration_text.value = o.dataset.d || f.elements.duration_text.value;
  gdUpdateWalletNotice(sel.value);
}
const gdCourseSelect = (cid, title) => {
  const cs = gdCourses(), hit = cid && cs.find(c => c.id == cid);
  return `<select name="course_pick" onchange="gdCoursePick(this)" class="${IN} mt-1 font-normal"><option value="">Choose a course…</option>${cs.map(c => `<option value="${c.id}" data-t="${esc(c.t)}" data-d="${esc(c.d)}" ${hit && hit.id == c.id ? 'selected' : ''}>${esc(c.t)}</option>`).join('')}<option value="other" ${title && !hit ? 'selected' : ''}>Other course (type the name)</option></select>`;
};

/* ------------------------------------------------------------------ document panel (tabs + previews + buttons), used by admin and student ---- */
function gdSwitch(t) {
  GDT.tab = t;
  document.querySelectorAll('[data-tabbtn]').forEach(b => { const on = b.dataset.tabbtn === t; b.classList.toggle('bg-[#1c1d1f]', on); b.classList.toggle('text-white', on); b.classList.toggle('bg-cl', !on); });
  document.querySelectorAll('[data-pane]').forEach(p => { p.hidden = p.dataset.pane !== t; });
  gdFit();
}
/* avail = { form:true, id:bool, cert:bool }; lockedNote = { id:'…', cert:'…' } or html shown in the tab when not available */
function gdPanel(r, avail, locked) {
  GDT.row = r; if (!avail[GDT.tab]) GDT.tab = avail.form ? 'form' : Object.keys(avail).find(k => avail[k]) || 'form';
  const kinds = ['form', 'id', 'cert'], lbl2 = { form: 'Application Form', id: 'Student ID Card', cert: 'Certificate' }, icn = { form: 'description', id: 'badge', cert: 'workspace_premium' };
  const tabs = kinds.map(k => `<button type="button" data-tabbtn="${k}" onclick="gdSwitch('${k}')" class="px-4 py-2 rounded-full text-sm font-semibold flex items-center gap-1.5 ${GDT.tab === k ? 'bg-[#1c1d1f] text-white' : 'bg-cl hover:bg-c'}"><span class="ms text-lg">${icn[k]}</span>${lbl2[k]}${avail[k] ? '' : ' <span class="ms text-base opacity-70">lock</span>'}</button>`).join('');
  const panes = kinds.map(k => avail[k]
    ? `<div data-pane="${k}" ${GDT.tab === k ? '' : 'hidden'}><div class="flex flex-wrap gap-2 mb-4"><button type="button" onclick="gdPrint('${k}')" class="btn bp"><span class="ms mr-1">print</span>Print / Save as PDF</button><button type="button" onclick="gdImage('${k}')" class="btn bs"><span class="ms mr-1">download</span>Download image</button></div>${gdPreview(k, r)}${k === 'id' ? '<p class="text-xs text-ov mt-3">Prints at real card size (85.6 × 54 mm). Print on thick paper or PVC card stock and laminate.</p>' : ''}</div>`
    : `<div data-pane="${k}" ${GDT.tab === k ? '' : 'hidden'}>${(locked && locked[k]) || ''}</div>`).join('');
  setTimeout(gdFit, 0); setTimeout(gdFit, 300);
  return `<div class="flex flex-wrap gap-2 mb-5">${tabs}</div>${panes}`;
}

/* ================================================================== ADMIN ================================================================== */
const AD = { list: null, busy: false, filter: 'pending', q: '', cur: {}, fetching: {} };
const ADM_COLS = 'id,user_id,course_id,payment_status,amount_paid,order_id,application_no,full_name,father_name,mobile,course_title,duration_text,mode,batch,status,application_date,certificate_id,certificate_revoked,completion_date,source,created_at';
const admMissing = e => /relation|does not exist|schema cache|gci_admissions/i.test((e && e.message) || '');
const admErr = e => (admMissing(e) ? 'Admissions tables are missing. Run supabase/011_admissions.sql in Supabase → SQL Editor.' : friendly(e));
async function admLoad() {
  AD.busy = true;
  const r = await sb.from('gci_admissions').select(ADM_COLS).order('created_at', { ascending: false }).limit(1000);
  if (r.error) toast(admErr(r.error), 'err');
  AD.list = r.data || []; AD.busy = false; A.newAdm = AD.list.filter(x => x.status === 'pending').length; route(1);
}
async function admAttachCenter(row) {
  if (!row || !row.center_id || row.center) return row;
  if (S.center && S.center.id === row.center_id) { row.center = S.center; return row; }
  const c = await sb.from('gci_centers').select('name,center_code,city,state,address').eq('id', row.center_id).maybeSingle();
  if (!c.error && c.data) row.center = c.data;
  return row;
}
async function admFetch(id) {
  if (AD.fetching[id]) return; AD.fetching[id] = 1;
  const r = await sb.from('gci_admissions').select('*').eq('id', id).maybeSingle();
  AD.fetching[id] = 0; if (r.error) toast(admErr(r.error), 'err');
  AD.cur[id] = r.data ? await admAttachCenter(r.data) : false; route(1);
}
function admAdminView(b, x) {
  if (b === 'admissions') return admList();
  if (b === 'admission') return admForm(x);
  return admDocs(+x);
}
const admPayLine = r => r.payment_status === 'submitted' ? '<div class="text-xs mt-2 font-semibold" style="color:#92400e">⏳ Payment submitted' + (r.amount_paid ? ' (₹' + r.amount_paid + ')' : '') + ' — waiting for your verification</div>'
  : r.payment_status === 'rejected' ? '<div class="text-xs mt-2 font-semibold text-red-700">✖ Payment was not received — student can pay again</div>'
  : r.payment_status === 'verified' && r.user_id ? '<div class="text-xs mt-2 font-semibold text-teal-800">✔ Payment verified' + (r.amount_paid ? ' (₹' + r.amount_paid + ')' : '') + ' · course unlocked</div>' : '';
const admBadge = r => r.certificate_id && !r.certificate_revoked ? '<span class="text-xs font-bold px-2 py-1 rounded bg-indigo-100 text-indigo-800">Certificate issued</span>'
  : r.status === 'approved' ? '<span class="text-xs font-bold px-2 py-1 rounded bg-teal-100 text-teal-800">Approved</span>'
  : r.status === 'rejected' ? '<span class="text-xs font-bold px-2 py-1 rounded bg-red-100 text-red-800">Rejected</span>'
  : '<span class="text-xs font-bold px-2 py-1 rounded bg-amber-100 text-amber-800">Pending</span>';
function admList() {
  const right = `<a href="${_admB()}/admission" class="btn bg-white text-black">+ New admission</a>`;
  if (!AD.list) { if (!AD.busy) admLoad(); return bar('Admissions', right) + spinner(); }
  const F = AD.filter, q = AD.q.trim().toLowerCase(), isDone = r => r.certificate_id && !r.certificate_revoked;
  const cnt = k => k === 'all' ? AD.list.length : k === 'done' ? AD.list.filter(isDone).length : AD.list.filter(r => r.status === k).length;
  const list = AD.list.filter(r => (F === 'all' || (F === 'done' ? isDone(r) : r.status === F)) && (!q || (r.full_name + ' ' + r.mobile + ' ' + r.application_no + ' ' + r.course_title + ' ' + (r.certificate_id || '')).toLowerCase().includes(q)));
  const tabs = [['pending', 'Pending'], ['approved', 'Approved'], ['done', 'Certificate issued'], ['rejected', 'Rejected'], ['all', 'All']].map(t => `<button onclick="AD.filter='${t[0]}';route(1)" class="px-3 py-1.5 rounded-full text-sm font-semibold ${F === t[0] ? 'bg-[#1c1d1f] text-white' : 'bg-cl hover:bg-c'}">${t[1]} (${cnt(t[0])})</button>`).join('');
  const card = r => `<div class="card p-4" ${r.status === 'pending' ? 'style="border-left:4px solid #d98a0b"' : ''}><div class="flex flex-wrap items-start justify-between gap-3"><div class="min-w-0"><b class="text-base">${esc(r.full_name)}</b> <span class="text-xs font-mono bg-cl px-2 py-0.5 rounded">${esc(r.application_no)}</span> ${r.source === 'online' ? '<span class="text-xs text-ov">· online</span>' : ''}
    <div class="text-sm mt-1">${esc(r.course_title)}${r.duration_text ? ' · ' + esc(r.duration_text) : ''} · ${esc(r.mode)} · ${esc(r.batch)}</div>
    <div class="text-xs text-ov mt-1">Applied ${esc(gdLong(r.application_date))}${r.certificate_id ? ' · ' + esc(r.certificate_id) : ''}</div></div>${admBadge(r)}</div>
    ${admPayLine(r)}
    <div class="flex flex-wrap gap-2 items-center mt-3"><a class="btn bp" href="${_admB()}/admission-docs/${r.id}">Documents</a><a class="btn bs" href="${_admB()}/admission/${r.id}">Edit</a>
    ${r.payment_status === 'submitted' ? `<a class="btn bp" href="${_admB()}/course-orders">Verify payment</a>` : r.status !== 'approved' ? `<button class="btn bs text-teal-800" onclick="admSetStatus(${r.id},'approved')">${r.user_id && r.course_id ? 'Approve & unlock course' : 'Approve'}</button>` : ''}${r.status === 'pending' ? `<button class="btn bs" onclick="admSetStatus(${r.id},'rejected')">Reject</button>` : ''}
    <a class="text-p underline text-sm" target="_blank" rel="noopener" href="${esc(gdWa(r.mobile, gdStudentMsg(r)))}">WhatsApp ${esc(r.mobile)}</a><a class="text-p underline text-sm" href="tel:+91${esc(r.mobile)}">Call</a>
    <button class="btn bs text-red-700 ml-auto" onclick="admDelete(${r.id})">Delete</button></div></div>`;
  return bar('Admissions', right) + `<section class="max-w-4xl mx-auto px-4 py-6"><div class="flex flex-wrap gap-2 mb-3">${tabs}</div>
   <input id="adm-q" value="${esc(AD.q)}" oninput="AD.q=this.value;admSearch()" placeholder="Search name, mobile, Student ID, course…" class="${IN} mb-5">
   <div id="adm-list" class="flex flex-col gap-3">${list.map(card).join('') || '<div class="card p-8 text-center text-ov">No admissions here yet. Click “+ New admission”, or share the /admission link with students.</div>'}</div></section>`;
}
function admSearch() { clearTimeout(admSearch.t); admSearch.t = setTimeout(() => { const v = $('#adm-q'); route('q'); if (v) { const e = $('#adm-q'); e && e.focus(); e && e.setSelectionRange(e.value.length, e.value.length); } }, 200); }
async function admSetStatus(id, st) {
  const { data, error } = await sb.rpc('gci_adm_set_status', { p_id: id, p_status: st });
  if (error) return toast(/gci_adm_set_status|does not exist|schema cache/i.test(error.message || '') ? 'Run supabase/013_admission_payment_flow.sql in Supabase → SQL Editor.' : admErr(error), 'err');
  const patch = { status: st }; if (st === 'approved') { patch.payment_status = 'verified'; patch.verified_by = AD.cur[id] && AD.cur[id].verified_by || GO().signatory; }
  const r = AD.list && AD.list.find(x => x.id === id); if (r) Object.assign(r, patch); if (AD.cur[id]) Object.assign(AD.cur[id], patch);
  A.newAdm = (AD.list || []).filter(x => x.status === 'pending').length; A.cord = null;
  toast(st === 'approved' ? (/unlocked/i.test(data || '') ? 'Admission approved ✔ Course unlocked for the student' : 'Admission approved ✔ ID card is ready') : 'Updated'); route(1);
}
async function admDelete(id) {
  const r = AD.list.find(x => x.id === id); if (!r || !confirm('Delete the admission of ' + r.full_name + ' (' + r.application_no + ')? This cannot be undone.')) return;
  const { error } = await sb.from('gci_admissions').delete().eq('id', id); if (error) return toast(admErr(error), 'err');
  AD.list = AD.list.filter(x => x.id !== id); delete AD.cur[id]; toast('Deleted.'); route(1);
}
function admForm(x) {
  const isNew = !x || x === 'new';
  if (!isNew && AD.cur[x] === undefined) { admFetch(x); return bar('Edit admission') + spinner(); }
  const o = GO(), today = gdToday(), c = isNew ? { gender: 'Male', mode: 'Online', batch: 'Morning', application_date: today, valid_upto: gdEndOfMonthPlus(today, 6), status: 'approved', verified_by: o.signatory, photo_data: '' } : AD.cur[x];
  if (!c) return msgV('Admission not found', 'This admission does not exist.', _admB() + '/admissions', 'Back to admissions');
  GDF.photo = c.photo_data || '';
  const sel = (n, opts, v) => `<select name="${n}" class="${IN} mt-1 font-normal">${opts.map(k => `<option value="${k[0]}" ${v === k[0] ? 'selected' : ''}>${k[1]}</option>`).join('')}</select>`;
  const two = (a, b) => `<div class="grid sm:grid-cols-2 gap-4">${a}${b}</div>`;
  return bar(isNew ? 'New admission' : 'Edit admission') + `<section class="max-w-3xl mx-auto px-4 py-8"><form onsubmit="admSave(event,${isNew ? 'null' : c.id})" class="flex flex-col gap-5" novalidate>
   <div class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold text-lg">Student details</h2>
    ${gl('Full name *', gi('full_name', c.full_name, 'required maxlength="100"'), 'Printed on the ID card and certificate exactly like this')}
    ${two(gl('Father’s name', gi('father_name', c.father_name, 'maxlength="100"')), gl('Date of birth', gi('dob', c.dob, 'type="date"')))}
    ${two(gl('Gender', sel('gender', [['Male', 'Male'], ['Female', 'Female'], ['Other', 'Other']], c.gender)), gl('Mobile number *', gi('mobile', c.mobile, 'required inputmode="numeric" maxlength="14" placeholder="10-digit number"')))}
    ${gl('Email', gi('email', c.email, 'type="email" maxlength="120"'))}${gl('Address', ga('address', c.address, 2, 'maxlength="300"'))}${gdPhotoField(c.photo_data, false)}</div>
   <div class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold text-lg">Course</h2>
    ${gl('Choose course', gdCourseSelect(c.course_id, c.course_title), 'Pick a website course, or choose “Other” and type any course name (e.g. Advanced MS Excel)')}
    <input type="hidden" name="course_id" value="${esc(c.course_id || '')}">${isNew && _admCid() ? `<div id="adm-wallet-note" class="p-3 rounded-lg border text-xs" style="background:#f0fdfa;border-color:#99f6e4"><b>Branch Wallet:</b> Available <b>${m((S.center && S.center.wallet_balance) || 0)}</b> · Select a course above to see the HQ admission charge.</div>` : ''}
    ${two(gl('Course name on documents *', gi('course_title', c.course_title, 'required maxlength="150"')), gl('Course duration', gi('duration_text', c.duration_text, 'maxlength="40" list="adm-dur" placeholder="e.g. 3 Months"') + '<datalist id="adm-dur"><option value="1 Month"><option value="2 Months"><option value="3 Months"><option value="6 Months"><option value="1 Year"></datalist>'))}
    ${two(gl('Preferred mode', sel('mode', [['Online', 'Online'], ['Offline', 'Offline']], c.mode)), gl('Batch timing', sel('batch', [['Morning', 'Morning'], ['Afternoon', 'Afternoon'], ['Evening', 'Evening']], c.batch)))}</div>
   <div class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold text-lg">Admission</h2>
    ${two(gl('Application date', gi('application_date', c.application_date, 'type="date" required')), gl('ID card valid upto', gi('valid_upto', c.valid_upto, 'type="date"')))}
    ${two(gl('Status', sel('status', [['approved', 'Approved'], ['pending', 'Pending'], ['rejected', 'Rejected']], c.status), 'The ID card and certificate need “Approved”'), gl('Verified by', gi('verified_by', c.verified_by, 'maxlength="100"')))}
    ${gl('Student signature (typed name)', gi('student_signature', c.student_signature, 'maxlength="100" placeholder="Leave empty to use the full name"'))}
    ${gl('Private note (not printed)', gi('admin_note', c.admin_note, 'maxlength="500"'))}</div>
   <div id="adm-msg" role="alert" aria-live="polite" hidden></div>
   <div class="flex gap-3"><button type="submit" class="btn bp py-3 px-8">Save & generate documents</button><a href="${_admB()}/admissions" class="btn bs py-3">Cancel</a></div></form></section>`;
}
async function admSave(ev, id) {
  ev.preventDefault(); const f = ev.target, e = f.elements, b = f.querySelector('[type=submit]');
  const name = e.full_name.value.trim(), mob = e.mobile.value.replace(/\D/g, '').slice(-10), course = e.course_title.value.trim();
  if (name.length < 2) return say('#adm-msg', 'Please enter the student’s full name.');
  if (!/^[6-9]\d{9}$/.test(mob)) return say('#adm-msg', 'Please enter a valid 10-digit mobile number.');
  if (course.length < 2) return say('#adm-msg', 'Please choose or type the course name.');
  const row = { full_name: name, father_name: e.father_name.value.trim(), dob: e.dob.value || null, gender: e.gender.value, mobile: mob, email: e.email.value.trim(), address: e.address.value.trim(),
    course_id: e.course_id.value ? +e.course_id.value : null, course_title: course, duration_text: e.duration_text.value.trim(), mode: e.mode.value, batch: e.batch.value,
    application_date: e.application_date.value || gdToday(), valid_upto: e.valid_upto.value || null, status: e.status.value, verified_by: e.verified_by.value.trim(),
    student_signature: e.student_signature.value.trim() || name, admin_note: e.admin_note.value.trim(), photo_data: GDF.photo || '' };
  busy(b, true);
  const cid = _admCid();
  const q = id ? sb.from('gci_admissions').update(row).eq('id', id).select('*').single() : sb.from('gci_admissions').insert(Object.assign(row, { source: 'admin' }, cid ? { center_id: cid } : {})).select('*').single();
  const { data, error } = await q; busy(b, false);
  if (error) return say('#adm-msg', admErr(error));
  AD.list = null; AD.cur[data.id] = await admAttachCenter(data); GDT.tab = 'form'; if (cid) { const mc = await sb.rpc('gci_my_center'); if (!mc.error && mc.data) S.center = mc.data; if (typeof CTR !== 'undefined') { CTR.dash = null; CTR.wtxns = null; } } toast(data.hq_fee_charged ? 'Admission saved ✔ ₹' + data.hq_fee_charged + ' deducted from branch wallet' : 'Saved ✔ Documents generated'); go(_admB() + '/admission-docs/' + data.id);
}
function admDocs(id) {
  if (AD.cur[id] === undefined) { admFetch(id); return bar('Admission') + spinner(); }
  const r = AD.cur[id]; if (!r) return msgV('Admission not found', 'This admission does not exist.', _admB() + '/admissions', 'Back to admissions');
  const issued = r.certificate_id && !r.certificate_revoked, ok = r.status === 'approved';
  const lockId = `<div class="card p-6 text-center"><span class="ms text-4xl text-slate-400">lock</span><p class="mt-2 text-sm">The Student ID card is created after the admission is <b>approved</b>.</p><button class="btn bp mt-4" onclick="admSetStatus(${r.id},'approved')">Approve admission</button></div>`;
  const issue = `<div class="card p-6 max-w-xl"><h3 class="font-extrabold text-lg">${r.certificate_id ? 'Certificate revoked' : 'Issue certificate'}</h3>
    <p class="text-sm text-ov mt-1">${ok ? 'Issue it when the student has completed the course. A unique Certificate ID and a verification QR code are generated automatically.' : 'Approve the admission first, then you can issue the certificate.'}</p>
    ${ok ? `<label class="block text-sm font-semibold mt-4">Course completion date<input id="adm-cdate" type="date" value="${esc(r.completion_date || gdToday())}" class="${IN} mt-1 font-normal"></label><button class="btn bp mt-4" onclick="admIssue(${r.id})">${r.certificate_id ? 'Re-issue certificate' : 'Issue certificate'}</button>` : `<button class="btn bp mt-4" onclick="admSetStatus(${r.id},'approved')">Approve admission</button>`}</div>`;
  const right = `<a href="${_admB()}/admission/${r.id}" class="btn bg-white text-black">Edit</a><a href="${_admB()}/admissions" class="btn bg-white text-black">All admissions</a>`;
  return bar(esc(r.full_name), right) + `<section class="max-w-5xl mx-auto px-4 py-6">
   <div class="card p-4 mb-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm"><span class="font-mono font-bold">${esc(r.application_no)}</span>${admBadge(r)}<span>${esc(r.course_title)}${r.duration_text ? ' · ' + esc(r.duration_text) : ''}</span><span>${esc(r.mobile)}</span>
    <a class="text-p underline" target="_blank" rel="noopener" href="${esc(gdWa(r.mobile, gdStudentMsg(r)))}">Send to student on WhatsApp</a>${ok ? '' : r.payment_status === 'submitted' ? `<a class="btn bp ml-auto" href="${_admB()}/course-orders">Verify payment</a>` : `<button class="btn bp ml-auto" onclick="admSetStatus(${r.id},'approved')">Approve${r.user_id && r.course_id ? ' & unlock course' : ''}</button>`}
    ${issued ? `<button class="btn bs text-red-700 ml-auto" onclick="admRevoke(${r.id})">Revoke certificate</button>` : ''}</div>
   ${gdPanel(r, { form: true, id: ok, cert: !!issued }, { id: lockId, cert: issue })}</section>`;
}
async function admIssue(id) {
  const d = $('#adm-cdate') ? $('#adm-cdate').value : ''; if (!d) return toast('Choose the completion date.', 'err');
  const { data, error } = await sb.rpc('gci_adm_issue_certificate', { p_id: id, p_completion: d }); if (error) return toast(admErr(error), 'err');
  AD.cur[id] = Array.isArray(data) ? data[0] : data; AD.list = null; GDT.tab = 'cert'; toast('Certificate issued 🎉'); route(1);
}
async function admRevoke(id) {
  if (!confirm('Revoke this certificate? Verification will show it as revoked. You can re-issue it later.')) return;
  const { error } = await sb.from('gci_admissions').update({ certificate_revoked: true }).eq('id', id); if (error) return toast(admErr(error), 'err');
  AD.cur[id].certificate_revoked = true; AD.list = null; GDT.tab = 'cert'; toast('Certificate revoked.'); route(1);
}

/* ================================================================== PUBLIC: online admission + my documents ================================================================== */
const AP = { done: null, my: null, busy: false, autoTried: 0 };
function admissionV() {
  if (AP.done) return admDoneV(AP.done);
  const o = GO(), pf = (S.user && S.profile) || {}, IN2 = `${IN} mt-1 font-normal`, qs = new URLSearchParams(location.search), preferredId = qs.get('course') || '', preferredCourse = gdCourses().find(c => String(c.id) === String(preferredId));
  const qCtr = (qs.get('center') || '').trim().toUpperCase(); if (qCtr) { try { sessionStorage.setItem('gci_ref_center', qCtr); } catch (_) {} }
  const refCtr = qCtr || (sessionStorage.getItem('gci_ref_center') || '');
  GDF.photo = '';
  const two = (a, b) => `<div class="grid sm:grid-cols-2 gap-4">${a}${b}</div>`, rd = (n, v, on) => `<label class="flex items-center gap-2 text-sm"><input type="radio" name="${n}" value="${v}" ${on ? 'checked' : ''} class="accent-black w-4 h-4"> ${v}</label>`;
  return `<section class="bg-gradient-to-r from-[#1e3a8a] to-p text-white"><div class="${sec} py-10"><h1 class="text-3xl font-extrabold">Online Admission</h1><p class="mt-2 text-blue-100 max-w-2xl">Fill this form once. You instantly get your Application Form; after approval you also get your Student ID card, and a verified Certificate when you complete the course.</p></div></section>
  <section class="max-w-3xl mx-auto px-4 py-8"><form onsubmit="admSubmit(event)" class="flex flex-col gap-5" novalidate>
   <div class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold text-lg">1. Personal information</h2>
    ${gl('Full name *', gi('full_name', pf.full_name || '', 'required maxlength="100" autocomplete="name"'), 'This name is printed on your ID card and certificate')}
    ${two(gl('Father’s name *', gi('father_name', '', 'required maxlength="100"')), gl('Date of birth *', gi('dob', '', 'type="date" required')))}
    <div class="text-sm font-semibold">Gender<div class="flex gap-5 mt-2 font-normal">${rd('gender', 'Male', 1)}${rd('gender', 'Female')}${rd('gender', 'Other')}</div></div>${gdPhotoField('', true)}</div>
   <div class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold text-lg">2. Contact details</h2>
    ${two(gl('Mobile number *', gi('mobile', /^[6-9]\d{9}$/.test(pf.mobile || '') ? pf.mobile : '', 'required type="tel" inputmode="numeric" maxlength="14" autocomplete="tel" placeholder="10-digit number"')), gl('Email', gi('email', S.user ? S.user.email : '', 'type="email" maxlength="120" autocomplete="email"')))}
    ${gl('Address *', ga('address', '', 2, 'required maxlength="300" placeholder="Village / city, district, state, PIN"'))}</div>
   <div class="card p-5 flex flex-col gap-4"><h2 class="font-extrabold text-lg">3. Course details</h2>
    ${gl('Course applied for *', gdCourseSelect(preferredCourse ? preferredCourse.id : '', ''))}<input type="hidden" name="course_id" value="${preferredCourse ? esc(preferredCourse.id) : ''}">
    ${two(gl('Course name *', gi('course_title', preferredCourse ? preferredCourse.t : '', 'required maxlength="150"')), gl('Duration', gi('duration_text', preferredCourse ? preferredCourse.d : '', 'maxlength="40" placeholder="e.g. 3 Months"')))}
    <div class="grid sm:grid-cols-2 gap-4"><div class="text-sm font-semibold">Preferred mode<div class="flex gap-5 mt-2 font-normal">${rd('mode', 'Online', 1)}${rd('mode', 'Offline')}</div></div>
    <div class="text-sm font-semibold">Batch timing<div class="flex gap-4 mt-2 font-normal flex-wrap">${rd('batch', 'Morning', 1)}${rd('batch', 'Afternoon')}${rd('batch', 'Evening')}</div></div></div>
    ${gl('Branch / Center Code (optional)', gi('center_code', refCtr, 'maxlength="30" placeholder="Leave blank for Direct / HQ admission" style="text-transform:uppercase"'), 'If you are taking admission at a GCI India branch, enter its Center Code here.')}</div>
   <div class="card p-5 flex flex-col gap-3"><h2 class="font-extrabold text-lg">4. Declaration</h2>
    <label class="flex gap-3 text-sm"><input type="checkbox" name="agree" class="accent-black w-5 h-5 mt-0.5 shrink-0"><span>I declare that all the information given above is true and correct to the best of my knowledge. I agree to follow the rules and regulations of ${esc(o.short)}.</span></label>
    <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;opacity:0"></div>
   <div id="adm-msg" role="alert" aria-live="polite" hidden></div>
   <button type="submit" class="btn bp py-3.5 text-base">Submit admission form</button>
   <p class="text-sm text-center text-ov">Already applied? <a class="text-p font-semibold" href="/my-admission">Get your documents</a></p></form></section>`;
}
async function admSubmit(ev) {
  ev.preventDefault(); const f = ev.target, e = f.elements, b = f.querySelector('[type=submit]'); if (e.website.value) return;
  const name = e.full_name.value.trim(), mob = e.mobile.value.replace(/\D/g, '').slice(-10), course = e.course_title.value.trim();
  if (name.length < 2) return say('#adm-msg', 'Please enter your full name.');
  if (!e.father_name.value.trim()) return say('#adm-msg', 'Please enter your father’s name.');
  if (!e.dob.value) return say('#adm-msg', 'Please enter your date of birth.');
  if (!GDF.photo) return say('#adm-msg', 'Please upload your photo. It is needed for the ID card.');
  if (!/^[6-9]\d{9}$/.test(mob)) return say('#adm-msg', 'Please enter a valid 10-digit mobile number.');
  if (!e.address.value.trim()) return say('#adm-msg', 'Please enter your address.');
  if (course.length < 2) return say('#adm-msg', 'Please choose your course.');
  if (!e.agree.checked) return say('#adm-msg', 'Please tick the declaration to continue.');
  const p = { p_name: name, p_father: e.father_name.value.trim(), p_dob: e.dob.value, p_gender: f.querySelector('[name=gender]:checked').value, p_mobile: mob, p_email: e.email.value.trim(), p_address: e.address.value.trim(),
    p_course_title: course, p_course_id: e.course_id.value ? +e.course_id.value : null, p_duration: e.duration_text.value.trim(), p_mode: f.querySelector('[name=mode]:checked').value, p_batch: f.querySelector('[name=batch]:checked').value, p_photo: GDF.photo, p_signature: name, p_center_code: (e.center_code ? e.center_code.value.trim().toUpperCase() : '') };
  busy(b, true); const { data, error } = await sb.rpc('gci_submit_admission', p); busy(b, false);
  if (error) return say('#adm-msg', admMissing(error) ? 'Online admission is not set up yet. Please contact GCI India on WhatsApp.' : friendly(error));
  let res = data; if (typeof res === 'string') { try { res = JSON.parse(res); } catch (_) { } }
  AP.done = { id: 0, application_no: res.application_no, application_date: res.application_date, status: 'pending', full_name: name, father_name: p.p_father, dob: p.p_dob, gender: p.p_gender, mobile: mob, email: p.p_email, address: p.p_address,
    course_title: course, duration_text: p.p_duration, mode: p.p_mode, batch: p.p_batch, photo_data: GDF.photo, student_signature: name, verified_by: '' };
  GDT.tab = 'form'; AP.done.course_id = p.p_course_id; AP.done.payment_status = res.payment_status || 'unpaid';
  if (typeof admRefresh === 'function') await admRefresh();
  const cid = p.p_course_id, paid = cid && gdCat().some(c => c.id == cid && c.p);
  if (sessionStorage.getItem('gci_return_to_checkout') === '1' && paid && S.user) {     // came from "Buy now": continue straight to payment
    sessionStorage.setItem('gci_course_admission_no', res.application_no); sessionStorage.removeItem('gci_return_to_checkout');
    AP.done = null; if (!cart.includes(cid)) cart.push(cid); upd();
    toast('Application ID ' + res.application_no + ' created ✔ Now complete the payment.'); go('/cart'); setTimeout(() => { checkoutOpen = true; route(1); }, 80); return;
  }
  route(); window.scrollTo(0, 0);
}
function admDoneV(r) {
  const o = GO(), wa = 'https://wa.me/' + o.whatsapp + '?text=' + encodeURIComponent(`Hello ${o.short}, I have submitted the online admission form.\nName: ${r.full_name}\nApplication No: ${r.application_no}\nCourse: ${r.course_title}\nMobile: ${r.mobile}`);
  return `<section class="max-w-4xl mx-auto px-4 py-8"><div class="card p-6 bg-teal-50 border-teal-200"><h1 class="text-2xl font-extrabold text-t">🎉 Application submitted</h1>
   <p class="mt-2">Your Student ID / Application No. is <b class="font-mono text-lg">${esc(r.application_no)}</b>. Please save it. After our team approves your admission, your <b>Student ID card</b> becomes available at <a class="text-p font-semibold underline" href="/my-admission?no=${encodeURIComponent(r.application_no)}">My admission documents</a> (use this number + your mobile number).</p>
   ${r.course_id && S.user && gdCat().some(c => c.id == r.course_id && c.p) && r.payment_status !== 'verified' ? `<p class="mt-3 text-sm"><b>Next step: payment.</b> Pay the course fee and our team will verify it, approve your admission and unlock the course.</p>` : ''}<div class="flex flex-wrap gap-3 mt-4">${r.course_id && S.user && gdCat().some(c => c.id == r.course_id && c.p) ? `<button class="btn bp" onclick="admPayNow(${+r.course_id})">Continue to payment</button>` : ''}<a class="btn bs" target="_blank" rel="noopener" href="${esc(wa)}">Confirm on WhatsApp</a><button class="btn bs" onclick="AP.done=null;route()">Submit another</button></div></div>
   <h2 class="text-xl font-extrabold mt-8 mb-4">Your Application Form</h2>${gdPanel(r, { form: true, id: false, cert: false })}</section>`;
}
function myAdmissionV() {
  const qs = new URLSearchParams(location.search), no = qs.get('no') || '', r = AP.my;
  const form = `<div class="card p-6 max-w-lg"><h1 class="text-2xl font-extrabold">My admission documents</h1><p class="text-sm text-ov mt-1 mb-4">Enter your Student ID / Application No. and the mobile number you gave at admission.</p>
   <form onsubmit="admLookup(event)" class="flex flex-col gap-3" novalidate><label class="text-sm font-semibold block">Student ID / Application No.<input name="no" value="${esc(no || (r && r.application_no) || '')}" placeholder="e.g. GCI-2026-00125" required class="${IN} mt-1 font-normal"></label>
   <label class="text-sm font-semibold block">Mobile number<input name="mobile" type="tel" inputmode="numeric" maxlength="14" placeholder="10-digit number" required class="${IN} mt-1 font-normal"></label><div id="adm-msg" role="alert" aria-live="polite" hidden></div><button class="btn bp py-3" type="submit">Show my documents</button></form>
   <p class="text-xs text-ov mt-3">New student? <a class="text-p font-semibold" href="/admission">Apply for admission</a></p></div>`;
  if (!r && no && S.user && !AP.autoTried) { AP.autoTried = 1; admLookupAuto(no); return spinner(); }
  if (!r) return `<section class="max-w-4xl mx-auto px-4 py-10">${form}</section>`;
  const issued = r.certificate_id, ok = r.status === 'approved';
  const lock = t => `<div class="card p-6 text-center"><span class="ms text-4xl text-slate-400">lock</span><p class="mt-2 text-sm">${t}</p></div>`;
  return `<section class="max-w-4xl mx-auto px-4 py-8"><div class="flex flex-wrap items-center justify-between gap-3 mb-5"><div><h1 class="text-2xl font-extrabold">${esc(r.full_name)}</h1><p class="text-sm text-ov">${esc(r.application_no)} · ${esc(r.course_title)}</p></div><button class="btn bs" onclick="AP.my=null;route(1)">Look up another</button></div>
   ${admTracker(r, ok)}
   ${r.status === 'pending' ? '<div class="card p-4 mb-5 bg-amber-50 text-sm mt-4">Your admission is <b>pending approval</b>' + (r.payment_status === 'unpaid' ? ' — payment is not done yet.' : r.payment_status === 'submitted' ? ' — we are verifying your payment.' : '.') + ' Your Student ID card will appear here once it is approved.</div>' : r.status === 'rejected' ? '<div class="card p-4 mb-5 bg-red-50 text-sm">This application was not approved. Please contact GCI India.</div>' : ''}
   ${gdPanel(r, { form: true, id: ok, cert: !!issued }, { id: lock('Your Student ID card is available after your admission is approved.'), cert: lock('Your certificate will be available here after you complete the course.') })}</section>`;
}
async function admLookupAuto(no) {
  const { data, error } = await sb.rpc('gci_get_admission', { p_no: no, p_mobile: '' });
  let r = data; if (typeof r === 'string') { try { r = JSON.parse(r); } catch (_) { } } if (Array.isArray(r)) r = r[0];
  if (!error && r) { r.id = 0; AP.my = r; GDT.tab = 'form'; } route(1);
}
async function admLookup(ev) {
  ev.preventDefault(); const f = ev.target, e = f.elements, b = f.querySelector('[type=submit]');
  const no = e.no.value.trim(), mob = e.mobile.value.replace(/\D/g, '').slice(-10);
  if (!no) return say('#adm-msg', 'Please enter your Student ID.'); if (!/^[6-9]\d{9}$/.test(mob)) return say('#adm-msg', 'Please enter a valid 10-digit mobile number.');
  busy(b, true); const { data, error } = await sb.rpc('gci_get_admission', { p_no: no, p_mobile: mob }); busy(b, false);
  if (error) return say('#adm-msg', admMissing(error) ? 'This service is not set up yet. Please contact GCI India.' : friendly(error));
  let r = data; if (typeof r === 'string') { try { r = JSON.parse(r); } catch (_) { } } if (Array.isArray(r)) r = r[0];
  if (!r) return say('#adm-msg', 'No admission found for this ID and mobile number. Please check and try again.');
  r.id = 0; AP.my = r; GDT.tab = 'form'; route();
}
