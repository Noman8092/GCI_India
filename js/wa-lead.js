/* WhatsApp lead form (all pages).
   Every "WhatsApp" button that points to the GCI India number first opens a short form
   (name + mobile, and WHAT the visitor wants: course / service / PDF). Only after the visitor
   presses "Send on WhatsApp" does WhatsApp open, with a ready message that already says which
   course / service / PDF it is about, plus the visitor's details, so you can reply directly.

   - The number lives in WA_NUMBER below (keep country code, digits only).
   - A link that must skip the form (e.g. "I have paid, UTR ..." messages) can carry the attribute  data-wa-direct.
   - A link can state its item explicitly with  data-wa-kind="Course|Service|PDF"  and  data-wa-item="Title".
   Works with the static pages and the single-page app, because it listens for clicks on the whole document. */
(function () {
  'use strict';
  var WA_NUMBER = '919932295992';
  var OWN = ['919932295992', '919932295992']; // numbers of ours that are intercepted (old one kept so stale links still get the form)
  window.GCI_WA_NUMBER = WA_NUMBER;

  var KINDS = ['Course', 'Service', 'PDF'];
  var OTHER = 'Other / general question';

  function $(s, r) { return (r || document).querySelector(s); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function inr(n) { return '\u20B9' + Number(n).toLocaleString('en-IN'); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k) || ''; localStorage.setItem(k, v); } catch (e) { } return ''; }

  /* ---------- catalogue (for the "what do you want?" drop-downs and prices) ---------- */
  function catalog() {
    var o = { Course: [], Service: [], PDF: [] };
    try { var c = (typeof C !== 'undefined' && C.length ? C : window.GCI_COURSES) || []; o.Course = c.map(function (x) { return { t: x.t, p: +x.p || 0, u: '/course/' + x.slug + '/' }; }); } catch (e) { }
    try { var s = (typeof SV !== 'undefined' && SV.list && SV.list.length ? SV.list : window.GCI_SERVICES) || []; o.Service = s.map(function (x) { return { t: x.t || x.title, p: +x.p || 0, u: '/service/' + x.slug + '/' }; }); } catch (e) { }
    try { var d = (typeof PD !== 'undefined' && PD.list && PD.list.length ? PD.list : window.GCI_PDFS) || []; o.PDF = d.map(function (x) { return { t: x.t || x.title, p: +x.p || 0, u: '/pdf/' + x.slug + '/' }; }); } catch (e) { }
    return o;
  }
  function findItem(kind, title) {
    var l = catalog()[kind] || [];
    for (var i = 0; i < l.length; i++) if (l[i].t === title) return l[i];
    return null;
  }

  /* ---------- work out what the clicked button is about ---------- */
  function ownLink(a) {
    var h = a.getAttribute('href') || '';
    var m = h.match(/^https?:\/\/(?:wa\.me|api\.whatsapp\.com\/send\?phone=)\/?(\d+)/i);
    if (!m) return null;
    if (OWN.indexOf(m[1]) < 0) return null;
    var text = '';
    try { text = new URL(h, location.href).searchParams.get('text') || ''; } catch (e) { }
    return { text: text };
  }
  function pageTitle() {
    var h = $('main h1') || $('h1');
    var t = h ? h.textContent.replace(/\s+/g, ' ').trim() : '';
    if (!t) t = (document.title || '').split(/\s[|\u2013\u2014-]\s/)[0].trim();
    return t;
  }
  function pageKind() {
    var p = location.pathname;
    if (/^\/course\/[^/]+/.test(p)) return 'Course';
    if (/^\/service\/[^/]+/.test(p)) return 'Service';
    if (/^\/pdf\/[^/]+/.test(p)) return 'PDF';
    return '';
  }
  function defaultGroup() {
    var p = location.pathname;
    if (/^\/(courses|free-courses|course)/.test(p)) return 'Course';
    if (/^\/service/.test(p)) return 'Service';
    if (/^\/(pdfs|pdf|notes-and-pdfs)/.test(p)) return 'PDF';
    return '';
  }
  function context(a, link) {
    var kind = a.getAttribute('data-wa-kind') || '', item = a.getAttribute('data-wa-item') || '';
    if (!kind || !item) { kind = pageKind(); item = kind ? pageTitle() : ''; }
    return { kind: kind, item: item, text: link.text, group: defaultGroup() };
  }

  /* ---------- message ---------- */
  function buildMessage(d) {
    var L = [];
    L.push(d.text || (d.kind ? 'Hello GCI India, I want details about this ' + d.kind.toLowerCase() + '.' : 'Hello GCI India, I have a question.'));
    L.push('');
    if (d.kind) {
      L.push('*Request for:* ' + d.kind);
      if (d.item) L.push('*' + d.kind + ' name:* ' + d.item);
      if (d.price) L.push('*Price:* ' + inr(d.price));
      else if (d.kind === 'Service' && d.item) L.push('*Price:* on request');
    }
    if (d.url) L.push('*Page:* ' + location.origin + d.url);
    else if (d.kind || d.text) L.push('*Page:* ' + location.href.split('#')[0]);
    L.push('');
    L.push('*My details*');
    L.push('Name: ' + d.name);
    L.push('Mobile: ' + d.mobile);
    if (d.city) L.push('City: ' + d.city);
    if (d.message) L.push('Message: ' + d.message);
    return L.join('\n');
  }
  function waUrl(msg) { return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(msg); }
  function openWa(msg) {
    var w = null;
    try { w = window.open(waUrl(msg), '_blank'); if (w) w.opener = null; } catch (e) { }   // (no 'noopener' feature: it makes window.open return null)
    if (!w) location.href = waUrl(msg);                                                      // popup blocked -> open in this tab instead
  }

  /* public helper so other scripts (e.g. the service request form) can use the same message format */
  window.GCI_WA = {
    number: WA_NUMBER,
    send: function (d) {
      var it = d.kind && d.item ? findItem(d.kind, d.item) : null;
      d.price = d.price != null ? d.price : (it ? it.p : 0);
      d.url = d.url || (it ? it.u : '');
      openWa(buildMessage(d));
    }
  };

  /* ---------- styles ---------- */
  function css() {
    if ($('#wal-css')) return;
    var s = document.createElement('style'); s.id = 'wal-css';
    s.textContent = '' +
      '.wal-b{position:fixed;inset:0;z-index:100000;background:rgba(15,23,42,.55);display:flex;align-items:flex-end;justify-content:center;padding:0;overscroll-behavior:contain}' +
      '@media(min-width:640px){.wal-b{align-items:center;padding:16px}}' +
      '.wal-m{background:#fff;color:#1c1d1f;width:100%;max-width:440px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;box-shadow:0 20px 60px rgba(0,0,0,.35);font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}' +
      '@media(min-width:640px){.wal-m{border-radius:16px}}' +
      '.wal-h{display:flex;align-items:center;gap:10px;padding:16px 18px;background:#075e54;color:#fff;border-radius:18px 18px 0 0;position:sticky;top:0}' +
      '@media(min-width:640px){.wal-h{border-radius:16px 16px 0 0}}' +
      '.wal-h b{font-size:16px;flex:1}.wal-x{background:none;border:0;color:#fff;font-size:26px;line-height:1;cursor:pointer;padding:0 4px}' +
      '.wal-f{padding:16px 18px 20px;display:flex;flex-direction:column;gap:12px}' +
      '.wal-f label{font-size:12px;font-weight:700;display:block}' +
      '.wal-f input,.wal-f select,.wal-f textarea{display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:11px 12px;border:1px solid #cbd5e1;border-radius:10px;font:inherit;font-weight:400;background:#fff;color:#1c1d1f}' +
      '.wal-f input:focus,.wal-f select:focus,.wal-f textarea:focus{outline:2px solid #25d366;outline-offset:0;border-color:#25d366}' +
      '.wal-chip{background:#ecfdf5;border:1px solid #a7f3d0;border-radius:10px;padding:10px 12px;font-size:13px}.wal-chip small{display:block;color:#047857;font-weight:700;text-transform:uppercase;letter-spacing:.04em;font-size:10px}' +
      '.wal-go{background:#25d366;color:#fff;border:0;border-radius:999px;padding:13px 16px;font:inherit;font-weight:800;font-size:15px;cursor:pointer}.wal-go:hover{background:#1ebe5b}' +
      '.wal-er{color:#b91c1c;font-size:12px;font-weight:600}.wal-note{font-size:11px;color:#64748b;text-align:center}' +
      '.wal-hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;opacity:0}';
    document.head.appendChild(s);
  }

  /* ---------- modal ---------- */
  var openEl = null, lastFocus = null;
  function close() {
    if (!openEl) return;
    document.removeEventListener('keydown', onKey, true);
    openEl.remove(); openEl = null; document.documentElement.style.overflow = '';
    if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) { }
  }
  function onKey(e) { if (e.key === 'Escape') close(); }

  function opts(arr, sel) { return arr.map(function (x) { return '<option' + (x === sel ? ' selected' : '') + ' value="' + esc(x) + '">' + esc(x) + '</option>'; }).join(''); }

  function openForm(ctx) {
    close(); css(); lastFocus = document.activeElement;
    var prof = {}; try { prof = (typeof S !== 'undefined' && S && S.profile) || {}; } catch (e) { }
    var name = store('gci_wa_name') || prof.full_name || '';
    var mob = store('gci_wa_mobile') || (/^[6-9]\d{9}$/.test(prof.mobile || '') ? prof.mobile : '');
    var known = !!(ctx.kind && ctx.item);               // item known from the page: just show it
    var custom = !known && !!ctx.text;                  // button had its own message: show that
    var picker = !known && !custom;                     // nothing known: let the visitor choose
    var cat = catalog();
    var kindSel = ctx.group || '';

    var top = '';
    if (known) top = '<div class="wal-chip"><small>' + esc(ctx.kind) + '</small>' + esc(ctx.item) + '</div>';
    else if (custom) top = '<div class="wal-chip"><small>Your request</small>' + esc(ctx.text) + '</div>';
    else top = '<label>What do you want to ask about? *<select name="kind" required><option value="">Choose one…</option>' + KINDS.map(function (k) { return '<option value="' + k + '"' + (k === kindSel ? ' selected' : '') + '>' + (k === 'PDF' ? 'PDF / Notes' : k) + '</option>'; }).join('') + '<option value="Other">' + OTHER + '</option></select></label><label id="wal-itemw" hidden>Which one? *<select name="pick"></select></label>';

    var b = document.createElement('div'); b.className = 'wal-b'; b.setAttribute('role', 'presentation');
    b.innerHTML = '<div class="wal-m" role="dialog" aria-modal="true" aria-labelledby="wal-t"><div class="wal-h"><b id="wal-t">Send your details on WhatsApp</b><button type="button" class="wal-x" aria-label="Close">&times;</button></div>' +
      '<form class="wal-f" novalidate>' + top +
      '<label>Your name *<input name="name" maxlength="100" autocomplete="name" value="' + esc(name) + '"></label>' +
      '<label>Mobile number *<input name="mobile" inputmode="numeric" maxlength="10" autocomplete="tel-national" placeholder="10-digit number" value="' + esc(mob) + '"></label>' +
      '<label>City (optional)<input name="city" maxlength="80" autocomplete="address-level2"></label>' +
      '<label>Anything you want to tell us? (optional)<textarea name="message" rows="2" maxlength="500" placeholder="e.g. I want to start on Meesho"></textarea></label>' +
      '<input class="wal-hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<div class="wal-er" role="alert" aria-live="polite" hidden></div>' +
      '<button type="submit" class="wal-go">Send on WhatsApp</button>' +
      '<p class="wal-note">WhatsApp will open with your message ready. Just press Send there.</p></form></div>';
    document.body.appendChild(b); openEl = b; document.documentElement.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey, true);

    var f = $('form', b), er = $('.wal-er', b);
    function say(t) { er.textContent = t; er.hidden = !t; }
    b.addEventListener('mousedown', function (e) { if (e.target === b) close(); });
    $('.wal-x', b).addEventListener('click', close);

    if (picker) {
      var ks = f.elements.kind, iw = $('#wal-itemw', b), is = f.elements.pick;
      var fill = function () {
        var k = ks.value, l = cat[k] || [];
        if (!k || k === 'Other' || !l.length) { iw.hidden = true; is.innerHTML = ''; return; }
        iw.hidden = false;
        is.innerHTML = '<option value="">Choose…</option>' + l.map(function (x) { return '<option value="' + esc(x.t) + '">' + esc(x.t) + (x.p ? ' (' + inr(x.p) + ')' : '') + '</option>'; }).join('') + '<option value="__other">Not listed / not sure</option>';
      };
      ks.addEventListener('change', fill); fill();
    }

    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var el = f.elements, d = { kind: ctx.kind, item: ctx.item, text: ctx.text, name: el.name.value.trim(), mobile: el.mobile.value.replace(/\D/g, '').slice(-10), city: el.city.value.trim(), message: el.message.value.trim() };
      if (picker) {
        var k = el.kind.value;
        if (!k) return say('Please choose what you want to ask about.');
        if (k !== 'Other') {
          d.kind = k; var it = el.pick.value;
          if (!it && !el.pick.closest('label').hidden) return say('Please choose which ' + (k === 'PDF' ? 'PDF' : k.toLowerCase()) + ' you mean.');
          if (it && it !== '__other') d.item = it; else d.item = '';
        }
      }
      if (d.name.length < 2) return say('Please enter your name.');
      if (!/^[6-9]\d{9}$/.test(d.mobile)) return say('Please enter a valid 10-digit mobile number.');
      if (el.website.value) { close(); return; }                       // hidden field filled = bot
      var it2 = d.kind && d.item ? findItem(d.kind, d.item) : null;
      if (it2) { d.price = it2.p; d.url = it2.u; }
      if (known) d.url = d.url || location.pathname;
      store('gci_wa_name', d.name); store('gci_wa_mobile', d.mobile);
      // also keep a copy for the admin "Service requests" list (best effort, never blocks WhatsApp)
      try {
        if (d.kind === 'Service' && typeof BACKEND !== 'undefined' && BACKEND && typeof sb !== 'undefined' && sb && typeof SV !== 'undefined') {
          var s = SV.list.find(function (x) { return x.t === d.item; });
          if (s) sb.from('gci_service_requests').insert({ name: d.name, mobile: d.mobile, email: '', city: d.city, message: d.message, service_id: s.id || null, service_title: s.t }).then(function () { }, function () { });
        }
      } catch (x) { }
      openWa(buildMessage(d));   // opened inside the click, so mobile browsers do not block it
      close();
    });
    setTimeout(function () { var first = f.elements.kind || f.elements.name; if (first && !first.value) first.focus(); else f.elements.name.value ? f.elements.mobile.focus() : f.elements.name.focus(); }, 30);
  }

  /* ---------- hook every WhatsApp button ---------- */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.hasAttribute('data-wa-direct') || a.closest('.wal-b')) return;
    var link = ownLink(a); if (!link) return;
    e.preventDefault(); e.stopPropagation();
    openForm(context(a, link));
  }, true);
})();
