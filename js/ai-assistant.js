/* GCI India — 3-Mode Role-Aware AI Assistant (Public Counselor | Student Study Tutor | Branch Partner Assistant) */
(function() {
    'use strict';

    var STUDENT_PREFIXES = [
        '/dashboard', '/my-courses', '/my-admission', '/my-certificates', '/my-fees',
        '/my-batch', '/my-downloads', '/my-internship', '/my-awards', '/mock-tests',
        '/mock-test', '/learn', '/support', '/profile', '/certificate'
    ];

    var MODE_CONFIG = {
        visitor: {
            fabText: 'Ask GCI AI',
            title: 'GCI AI Counselor',
            sub: 'Online · Admissions & Franchise',
            icon: 'auto_awesome',
            placeholder: 'Ask about courses, admission, or franchise…',
            welcome: 'Hi! I’m <strong>GCI AI Counselor</strong>. How can I help you today — courses, online admission, or opening a franchise?',
            prompts: [
                { label: 'Best course for Govt jobs?', text: 'Which computer course at GCI India is best for government jobs and office work?' },
                { label: 'Online admission process', text: 'How do I take online admission at GCI India?' },
                { label: 'Open a GCI Franchise', text: 'I want to open an Authorized GCI India Franchise center. Can you tell me about it?' },
                { label: 'Verify certificate', text: 'How can I verify a certificate or franchise center code online?' }
            ]
        },
        student: {
            fabText: 'Study AI',
            title: 'GCI Study Assistant',
            sub: 'Student Portal · Doubts & Help',
            icon: 'school',
            placeholder: 'Ask a study doubt or portal question…',
            welcome: 'Hi! I’m your <strong>GCI Study Assistant</strong>. Ask me any course doubt, or let me help you find your Student ID, mock tests, or certificate.',
            prompts: [
                { label: 'Download Student ID Card', text: 'How do I download my Student ID Card and Application Form?' },
                { label: 'Help with a study doubt', text: 'Can you help me understand an important topic for my computer course exam?' },
                { label: 'How to take Mock Tests?', text: 'Where can I take online mock tests and check my exam results?' },
                { label: 'Download my Certificate', text: 'How and when can I download my QR-verified course certificate?' }
            ]
        },
        center: {
            fabText: 'Branch AI',
            title: 'GCI Branch Assistant',
            sub: 'Partner Portal · Operations Help',
            icon: 'store',
            placeholder: 'Ask about admissions, wallet, UPI, or docs…',
            welcome: 'Hi Director! I’m your <strong>GCI Branch Assistant</strong>. How can I help you manage your center today?',
            prompts: [
                { label: 'How to add & enroll students?', text: 'How do I enroll new students under my branch using my referral links or admission form?' },
                { label: 'Wallet & Recharge guide', text: 'How does the branch prepaid wallet recharge and deduction work?' },
                { label: 'Franchise Cert & Director ID', text: 'Where can I upload my photo and download my Authorized Franchise Certificate and Director ID Card?' },
                { label: 'Setup Branch UPI & Razorpay', text: 'How do I set up my branch UPI QR code and Razorpay for direct fee collection?' }
            ]
        }
    };

    var state = {
        mode: 'visitor',
        open: false,
        busy: false,
        streamTimer: 0,
        history: []
    };

    function detectMode() {
        var p = (location.pathname || '/').replace(/\/+$/, '') || '/';
        var isHqAdmin = p === '/admin' || p.indexOf('/admin/') === 0;
        document.body.classList.toggle('gci-hq-admin', isHqAdmin);
        if (isHqAdmin) return 'hidden';

        var isCenter = document.body.classList.contains('ctr-on') || p === '/center' || p.indexOf('/center/') === 0;
        if (isCenter) return 'center';

        for (var i = 0; i < STUDENT_PREFIXES.length; i++) {
            var pref = STUDENT_PREFIXES[i];
            if (p === pref || p.indexOf(pref + '/') === 0) return 'student';
        }
        return 'visitor';
    }

    function storageKey(mode) {
        return 'gci_ai_chat_v2_' + (mode || state.mode);
    }

    function loadHistory(mode) {
        state.history = [];
        try {
            var raw = sessionStorage.getItem(storageKey(mode));
            if (raw) {
                var arr = JSON.parse(raw);
                if (Array.isArray(arr)) state.history = arr.slice(-16);
            }
        } catch (_) {}
    }

    function saveHistory() {
        try {
            sessionStorage.setItem(storageKey(state.mode), JSON.stringify(state.history.slice(-16)));
        } catch (_) {}
    }

    function escHtml(s) {
        return String(s || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatReply(text) {
        var html = escHtml(text);
        var links = [];
        html = html.replace(
            /\[([^\]]+)\]\(((?:\/[a-z0-9/_-]*|https?:\/\/[^\s)]+))\)/gi,
            function(_, label, href) {
                var ext = href.indexOf('http') === 0 ? ' target="_blank" rel="noopener"' : '';
                var idx = links.length;
                links.push('<a href="' + href + '" class="gci-ai-link"' + ext + '>' + label + '</a>');
                return '@@GCILINK' + idx + '@@';
            }
        );
        html = html.replace(/`(\/[a-z0-9/_-]+)`/gi, '$1');
        html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        html = html.replace(
            /(^|[\s(>:"'`])\/(center(?:\/[a-z0-9/_-]+)?|dashboard|my-courses|my-admission|my-certificates|my-fees|my-batch|my-downloads|my-internship|my-awards|mock-tests?|support|profile|course\/[a-z0-9-]+\/?|courses\/[a-z-]+\/?|courses\/?|free-courses\/?|admission|center-register|verify-certificate\/?|pdf\/[a-z0-9-]+\/?|pdfs\/?|notes-and-pdfs\/?|live-classes\/?|services\/?|service\/[a-z0-9-]+\/?|about-us\/?|contact-us\/?|signup|login)/gi,
            '$1<a href="/$2" class="gci-ai-link">/$2</a>'
        );
        html = html.replace(/@@GCILINK(\d+)@@/g, function(_, i) { return links[+i] || ''; });
        html = html.replace(/(?:^|\n)[*-]\s+(.+)/g, '<br>• $1');
        html = html.replace(/\n/g, '<br>');
        return html.replace(/^<br>/, '');
    }

    function getCatalogSummary() {
        if (state.mode === 'center') return '';
        var parts = [];
        var courses = window.GCI_COURSES;
        if (Array.isArray(courses) && courses.length) {
            parts.push('Courses:\n' + courses.slice(0, 20).map(function(c) {
                var fee = c.p ? '₹' + c.p : 'Free';
                return '- ' + c.t + ' (' + (c.d || 'Self-paced') + ', ' + fee + ', /course/' + c.slug + '/)';
            }).join('\n'));
        }
        var services = window.GCI_SERVICES;
        if (state.mode === 'visitor' && Array.isArray(services) && services.length) {
            parts.push('Seller Services:\n' + services.slice(0, 12).map(function(s) {
                var fee = s.p ? '₹' + s.p : 'Contact';
                return '- ' + s.t + ' (' + (s.plat || 'E-commerce') + ', ' + fee + ', /service/' + s.slug + '/)';
            }).join('\n'));
        }
        return parts.join('\n\n');
    }

    function getUserContext() {
        var lines = ['Current page: ' + (location.pathname || '/')];
        if (state.mode === 'center') {
            var h = document.querySelector('#app .adm-main h1, #app h2');
            if (h && h.textContent) lines.push('Panel view: ' + h.textContent.trim().slice(0, 80));
        }
        return lines.join('\n');
    }

    function getEndpoint() {
        var cfg = window.GCI_CONFIG || {};
        var base = String(cfg.SUPABASE_URL || '').replace(/\/+$/, '');
        return base ? base + '/functions/v1/gci-ai-assistant' : '';
    }

    function applyModeUI() {
        var root = document.getElementById('gci-ai-root');
        if (!root) return;
        var cfg = MODE_CONFIG[state.mode] || MODE_CONFIG.visitor;

        root.className = 'gci-ai-mode-' + state.mode;
        var fabTxt = root.querySelector('.gci-ai-fab-txt');
        var fabIc = root.querySelector('.gci-ai-spark .ms');
        var avIc = root.querySelector('.gci-ai-av .ms');
        var titleEl = root.querySelector('.gci-ai-title');
        var subEl = root.querySelector('.gci-ai-sub');
        var inp = document.getElementById('gci-ai-in');

        if (fabTxt) fabTxt.textContent = cfg.fabText;
        if (fabIc) fabIc.textContent = cfg.icon;
        if (avIc) avIc.textContent = cfg.icon;
        if (titleEl) titleEl.textContent = cfg.title;
        if (subEl) subEl.innerHTML = '<span class="gci-ai-dot"></span>' + cfg.sub;
        if (inp) inp.placeholder = cfg.placeholder;
    }

    function renderMessages() {
        var box = document.getElementById('gci-ai-msgs');
        if (!box) return;
        var cfg = MODE_CONFIG[state.mode] || MODE_CONFIG.visitor;

        var welcome =
            '<div class="gci-ai-msg is-bot">' +
            '<div class="gci-ai-bubble">' + cfg.welcome + '</div>' +
            '</div>';

        var items = state.history.map(function(m) {
            var cls = m.role === 'user' ? 'is-user' : 'is-bot';
            var content = m.role === 'user' ? escHtml(m.text).replace(/\n/g, '<br>') : formatReply(m.text);
            return '<div class="gci-ai-msg ' + cls + '"><div class="gci-ai-bubble">' + content + '</div></div>';
        }).join('');

        var typing = state.busy ?
            '<div class="gci-ai-msg is-bot" id="gci-ai-typing-row"><div class="gci-ai-bubble gci-ai-typing"><span></span><span></span><span></span></div></div>' :
            '';

        var chips = !state.history.length ?
            '<div class="gci-ai-chips">' +
            cfg.prompts.map(function(q, i) {
                return '<button type="button" class="gci-ai-chip" data-q="' + i + '">' + escHtml(q.label) + '</button>';
            }).join('') +
            '</div>' :
            '';

        box.innerHTML = welcome + items + typing + chips;
        box.scrollTop = box.scrollHeight;

        var chipBtns = box.querySelectorAll('.gci-ai-chip');
        Array.prototype.forEach.call(chipBtns, function(btn) {
            btn.addEventListener('click', function() {
                var idx = Number(btn.getAttribute('data-q'));
                if (cfg.prompts[idx]) sendMessage(cfg.prompts[idx].text);
            });
        });
    }

    function streamBotReply(fullText, onDone) {
        var box = document.getElementById('gci-ai-msgs');
        if (!box) { onDone(); return; }

        var typingRow = document.getElementById('gci-ai-typing-row');
        if (typingRow) typingRow.remove();

        var row = document.createElement('div');
        row.className = 'gci-ai-msg is-bot';
        var bubble = document.createElement('div');
        bubble.className = 'gci-ai-bubble';
        row.appendChild(bubble);
        box.appendChild(row);

        var tokens = fullText.match(/(\n+|\S+\s*)/g) || [fullText];
        var idx = 0;
        var acc = '';

        function nextToken() {
            if (idx >= tokens.length) {
                bubble.innerHTML = formatReply(fullText);
                box.scrollTop = box.scrollHeight;
                onDone();
                return;
            }
            var tok = tokens[idx++];
            acc += tok;
            bubble.innerHTML = formatReply(acc) + '<span class="gci-ai-cursor" aria-hidden="true"></span>';
            box.scrollTop = box.scrollHeight;
            var delay = tok.indexOf('\n') !== -1 ? 140 : /[.!?]\s*$/.test(tok) ? 80 : 30;
            state.streamTimer = window.setTimeout(nextToken, delay);
        }

        nextToken();
    }

    async function sendMessage(text) {
        text = String(text || '').trim();
        if (!text || state.busy) return;

        if (state.streamTimer) {
            clearTimeout(state.streamTimer);
            state.streamTimer = 0;
        }

        var endpoint = getEndpoint();
        var cfg = window.GCI_CONFIG || {};
        var activeMode = state.mode;

        state.history.push({ role: 'user', text: text });
        state.busy = true;
        saveHistory();
        renderMessages();

        var input = document.getElementById('gci-ai-in');
        if (input) input.value = '';

        if (!endpoint) {
            var fallback = 'AI Assistant is not configured yet. Please contact Bareilly HQ on WhatsApp (+91 99322 95992).';
            streamBotReply(fallback, function() {
                state.busy = false;
                state.history.push({ role: 'model', text: fallback });
                saveHistory();
            });
            return;
        }

        try {
            var prior = state.history.slice(0, -1).slice(-10);
            var res = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'apikey': cfg.SUPABASE_ANON_KEY || '',
                    'Authorization': 'Bearer ' + (cfg.SUPABASE_ANON_KEY || '')
                },
                body: JSON.stringify({
                    mode: activeMode,
                    message: text,
                    history: prior,
                    catalog: getCatalogSummary(),
                    userContext: getUserContext()
                })
            });

            var data = await res.json().catch(function() { return {}; });
            if (!res.ok || !data.reply) {
                throw new Error(data.error || 'AI service unavailable');
            }

            var replyText = String(data.reply);
            streamBotReply(replyText, function() {
                state.busy = false;
                state.history.push({ role: 'model', text: replyText });
                saveHistory();
                var inp = document.getElementById('gci-ai-in');
                if (inp && state.open) inp.focus();
            });
        } catch (err) {
            var errText = 'Unable to connect right now. Please try again in a moment, or message Bareilly HQ on WhatsApp at **+91 99322 95992**.';
            streamBotReply(errText, function() {
                state.busy = false;
                state.history.push({ role: 'model', text: errText });
                saveHistory();
            });
        }
    }

    function setOpen(flag) {
        state.open = !!flag;
        var panel = document.getElementById('gci-ai-panel');
        var fab = document.getElementById('gci-ai-fab');
        if (panel) panel.classList.toggle('is-open', state.open);
        if (fab) fab.classList.toggle('is-open', state.open);
        if (state.open) {
            if (!state.busy) renderMessages();
            var inp = document.getElementById('gci-ai-in');
            if (inp) setTimeout(function() { inp.focus(); }, 120);
        }
    }

    function syncMode() {
        var root = document.getElementById('gci-ai-root');
        if (!root) return;

        var nextMode = detectMode();
        if (nextMode === 'hidden') {
            root.style.display = 'none';
            if (state.open) setOpen(false);
            return;
        }

        root.style.display = '';
        if (nextMode !== state.mode) {
            if (state.streamTimer) {
                clearTimeout(state.streamTimer);
                state.streamTimer = 0;
            }
            state.busy = false;
            state.mode = nextMode;
            loadHistory(nextMode);
            applyModeUI();
            if (state.open) renderMessages();
        } else {
            applyModeUI();
        }
    }

    function mount() {
        if (document.getElementById('gci-ai-root')) {
            syncMode();
            return;
        }

        var initialMode = detectMode();
        state.mode = initialMode === 'hidden' ? 'visitor' : initialMode;
        loadHistory(state.mode);

        var root = document.createElement('div');
        root.id = 'gci-ai-root';
        root.innerHTML =
            '<button type="button" id="gci-ai-fab" class="gci-ai-fab" aria-label="Open GCI AI Assistant">' +
            '  <span class="gci-ai-spark" aria-hidden="true"><span class="ms" style="font-size:22px">auto_awesome</span></span>' +
            '  <span class="gci-ai-fab-txt">Ask GCI AI</span>' +
            '</button>' +
            '<div id="gci-ai-panel" class="gci-ai-panel" role="dialog" aria-label="GCI AI Assistant">' +
            '  <div class="gci-ai-head">' +
            '    <div class="gci-ai-hleft">' +
            '      <span class="gci-ai-av"><span class="ms" style="font-size:20px">auto_awesome</span></span>' +
            '      <div><div class="gci-ai-title">GCI AI Counselor</div><div class="gci-ai-sub"><span class="gci-ai-dot"></span>Online · Admissions &amp; Franchise</div></div>' +
            '    </div>' +
            '    <div class="gci-ai-hacts">' +
            '      <button type="button" id="gci-ai-clear" title="New chat" aria-label="Clear chat"><span class="ms" style="font-size:18px">refresh</span></button>' +
            '      <button type="button" id="gci-ai-close" title="Close" aria-label="Close"><span class="ms" style="font-size:20px">close</span></button>' +
            '    </div>' +
            '  </div>' +
            '  <div id="gci-ai-msgs" class="gci-ai-msgs"></div>' +
            '  <form id="gci-ai-form" class="gci-ai-form">' +
            '    <input id="gci-ai-in" type="text" autocomplete="off" maxlength="1000" placeholder="Ask about courses, admission, or franchise…">' +
            '    <button type="submit" id="gci-ai-send" aria-label="Send"><span class="ms" style="font-size:20px">send</span></button>' +
            '  </form>' +
            '</div>';

        document.body.appendChild(root);
        applyModeUI();
        syncMode();

        document.getElementById('gci-ai-fab').addEventListener('click', function() {
            setOpen(!state.open);
        });
        document.getElementById('gci-ai-close').addEventListener('click', function() {
            setOpen(false);
        });
        document.getElementById('gci-ai-clear').addEventListener('click', function() {
            if (state.streamTimer) {
                clearTimeout(state.streamTimer);
                state.streamTimer = 0;
            }
            state.busy = false;
            state.history = [];
            saveHistory();
            renderMessages();
        });
        document.getElementById('gci-ai-form').addEventListener('submit', function(ev) {
            ev.preventDefault();
            var inp = document.getElementById('gci-ai-in');
            if (inp) sendMessage(inp.value);
        });

        document.getElementById('gci-ai-msgs').addEventListener('click', function(ev) {
            var a = ev.target && ev.target.closest ? ev.target.closest('a.gci-ai-link') : null;
            if (!a) return;
            var href = a.getAttribute('href') || '';
            setOpen(false);
            if (href.indexOf('/') === 0 && typeof window.go === 'function') {
                ev.preventDefault();
                window.go(href);
            }
        });

        // Watch body class changes (e.g. entering/leaving /center or /admin panels)
        if (window.MutationObserver) {
            var mo = new MutationObserver(function() { syncMode(); });
            mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        }
    }

    window.GCIAIAssistant = {
        open: function() { setOpen(true); },
        close: function() { setOpen(false); },
        sync: syncMode
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mount);
    } else {
        mount();
    }

    window.addEventListener('popstate', syncMode);
    var origPush = history.pushState;
    if (typeof origPush === 'function') {
        history.pushState = function() {
            var r = origPush.apply(this, arguments);
            setTimeout(syncMode, 40);
            return r;
        };
    }
})();