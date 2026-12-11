/* Compiled from js/motion-engine.ts — GCI India Site-Wide Interactive Motion & Transition Engine */
(function () {
  'use strict';

  var DEFAULT_CONFIG = {
    revealThreshold: 0.08,
    revealRootMargin: '0px 0px -36px 0px',
    maxStaggerIndex: 6,
    staggerStepSec: 0.065,
    typeSpeedMs: 62,
    deleteSpeedMs: 34,
    holdDelayMs: 1850,
    backToTopOffsetPx: 360
  };

  var TICKER_ITEMS = [
    { icon: 'how_to_reg', badge: 'ADMISSION', text: 'Online Admission Open — Get Instant Student ID & Application Form', href: '/admission' },
    { icon: 'store', badge: 'FRANCHISE', text: 'Open Your Authorized GCI India Computer Center — ₹0 Annual Renewal Fee', href: '/center-register' },
    { icon: 'school', badge: 'COURSES', text: 'Learn CCC, ADCA, O Level, Tally Prime, Web Development & E-Commerce', href: '/courses/' },
    { icon: 'verified', badge: 'VERIFY', text: 'Lifetime Online QR-Verified Student Certificates & Branch Codes', href: '/verify-certificate/' },
    { icon: 'picture_as_pdf', badge: 'PDF STORE', text: 'Exam-Ready Bilingual Notes, Shortcut Guides & Practice PDFs', href: '/pdfs/' },
    { icon: 'videocam', badge: 'LIVE', text: 'Interactive Live Doubt Classes in Simple Hindi & English', href: '/live-classes/' }
  ];

  var SKIP_TICKER_ROUTES = { admin: 1, center: 1, login: 1, signup: 1, 'reset-password': 1 };

  function GCIMotionEngine(config) {
    this.cfg = Object.assign({}, DEFAULT_CONFIG, config || {});
    this.observer = null;
    this.typeTimers = [];
    this.scrollRaf = 0;
    this.reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.initialized = false;
    this.bttBtn = null;
    this.bttCircle = null;
    this.progBar = null;
    this.routeBar = null;
    this._onScroll = this.handleScroll.bind(this);
    this._onRipple = this.handleRipple.bind(this);
    this._onSheen = this.handleCardSheen.bind(this);
  }

  GCIMotionEngine.prototype.mountGlobalChrome = function () {
    if (this.initialized) return;
    this.initialized = true;
    var self = this;

    if (!document.getElementById('gci-scroll-prog')) {
      var bar = document.createElement('div');
      bar.id = 'gci-scroll-prog';
      bar.setAttribute('aria-hidden', 'true');
      document.body.appendChild(bar);
      this.progBar = bar;
    } else {
      this.progBar = document.getElementById('gci-scroll-prog');
    }

    if (!document.getElementById('gci-route-bar')) {
      var rbar = document.createElement('div');
      rbar.id = 'gci-route-bar';
      rbar.setAttribute('aria-hidden', 'true');
      document.body.appendChild(rbar);
      this.routeBar = rbar;
    } else {
      this.routeBar = document.getElementById('gci-route-bar');
    }

    if (!document.getElementById('gci-btt')) {
      var btn = document.createElement('button');
      btn.id = 'gci-btt';
      btn.type = 'button';
      btn.className = 'gci-btt';
      btn.setAttribute('aria-label', 'Back to top');
      btn.innerHTML =
        '<svg class="gci-btt-ring" viewBox="0 0 44 44" aria-hidden="true">' +
        '<circle class="gci-btt-bg" cx="22" cy="22" r="19"></circle>' +
        '<circle class="gci-btt-fg" cx="22" cy="22" r="19"></circle>' +
        '</svg><span class="ms" style="font-size:20px">arrow_upward</span>';
      btn.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: self.reducedMotion ? 'auto' : 'smooth' });
      });
      document.body.appendChild(btn);
      this.bttBtn = btn;
      this.bttCircle = btn.querySelector('.gci-btt-fg');
    }

    window.addEventListener('scroll', this._onScroll, { passive: true });
    document.addEventListener('pointerdown', this._onRipple, { passive: true });
    if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
      document.addEventListener('pointermove', this._onSheen, { passive: true });
    }
  };

  GCIMotionEngine.prototype.refresh = function (routeName, keepScroll) {
    this.mountGlobalChrome();
    this.cleanupTimers();
    routeName = routeName || '';

    var isPanel =
      document.body.classList.contains('adm-on') ||
      document.body.classList.contains('ctr-on') ||
      routeName === 'admin' ||
      routeName === 'center';

    var app = document.getElementById('app');
    if (!app) return;

    if (!keepScroll && !this.reducedMotion) {
      this.triggerPageTransition(app);
    }

    this.syncTicker(app, routeName, isPanel);
    this.startTypewriters(app);

    if (!isPanel) {
      this.instrumentPageElements(app);
      this.observeRevealTargets();
    } else {
      this.revealAllImmediate(app);
    }

    this.updateScrollUI();
  };

  GCIMotionEngine.prototype.triggerPageTransition = function (app) {
    app.classList.remove('gci-page-enter');
    void app.offsetWidth;
    app.classList.add('gci-page-enter');

    if (this.routeBar) {
      this.routeBar.classList.remove('is-go');
      void this.routeBar.offsetWidth;
      this.routeBar.classList.add('is-go');
    }
  };

  GCIMotionEngine.prototype.syncTicker = function (app, routeName, isPanel) {
    var existing = document.getElementById('gci-ticker');
    if (existing) existing.remove();
    if (isPanel || SKIP_TICKER_ROUTES[routeName]) return;

    var ticker = document.createElement('div');
    ticker.id = 'gci-ticker';
    ticker.className = 'gci-ticker';
    ticker.setAttribute('aria-label', 'GCI India Live Updates');

    var groupHtml = TICKER_ITEMS.map(function (item) {
      return (
        '<a href="' + item.href + '" class="gci-tk-item">' +
        (item.badge ? '<span class="gci-tk-badge">' + item.badge + '</span>' : '') +
        '<span class="ms" style="font-size:15px">' + item.icon + '</span>' +
        '<span>' + item.text + '</span></a>' +
        '<span class="gci-tk-dot" aria-hidden="true">•</span>'
      );
    }).join('');

    ticker.innerHTML =
      '<div class="gci-tk-live"><span class="gci-tk-pulse"></span><span>LIVE</span></div>' +
      '<div class="gci-tk-viewport"><div class="gci-tk-track">' + groupHtml + groupHtml + '</div></div>';

    app.insertBefore(ticker, app.firstChild);
  };

  GCIMotionEngine.prototype.instrumentPageElements = function (app) {
    if (this.reducedMotion) {
      this.revealAllImmediate(document);
      return;
    }
    var self = this;
    var vh = window.innerHeight || 800;

    var sections = Array.prototype.slice.call(app.children).filter(function (el) {
      if (!el || el.nodeType !== 1) return false;
      if (el.id === 'gci-ticker' || el.id === 'ab-prog' || el.id === 'hs') return false;
      if (el.classList.contains('gci-ab-hero') || el.classList.contains('gci-cr-hero')) return false;
      return true;
    });

    sections.forEach(function (sec, idx) {
      var rect = sec.getBoundingClientRect();
      if (idx === 0 && rect.top < vh * 0.55) {
        self.instrumentChildCards(sec, true);
        return;
      }

      if (!self.hasRevealAttr(sec)) {
        var cards = self.findCardsIn(sec);
        if (cards.length >= 2) {
          var headings = sec.querySelectorAll('h2, h3.sec-h');
          Array.prototype.forEach.call(headings, function (h) {
            if (!self.hasRevealAttr(h)) h.setAttribute('data-gci-reveal', 'up');
          });
          self.instrumentChildCards(sec, false);
        } else {
          sec.setAttribute('data-gci-reveal', 'up');
        }
      }
    });

    var footerCols = document.querySelectorAll('footer > div:first-child > div');
    Array.prototype.forEach.call(footerCols, function (col, i) {
      if (!self.hasRevealAttr(col)) {
        col.setAttribute('data-gci-reveal', 'up');
        col.style.setProperty('--d', (i * 0.07).toFixed(2) + 's');
      }
    });
  };

  GCIMotionEngine.prototype.findCardsIn = function (scope) {
    var sel = '.card, .gci-stat-card, .gci-ab-ecard, .gci-ab-step, .gci-tes-card, .gci-cr-card, .gci-cr-ben, details, article';
    return Array.prototype.slice.call(scope.querySelectorAll(sel)).filter(function (el) {
      return !el.closest('#hs') && !el.closest('.ddm') && !el.closest('#mn');
    });
  };

  GCIMotionEngine.prototype.instrumentChildCards = function (scope, skipAboveFold) {
    var self = this;
    var vh = window.innerHeight || 800;
    var cards = this.findCardsIn(scope);
    cards.forEach(function (card, i) {
      if (self.hasRevealAttr(card)) return;
      if (skipAboveFold && card.getBoundingClientRect().top < vh * 0.72) return;
      var dir = card.classList.contains('gci-stat-card') ? 'zoom' : 'up';
      card.setAttribute('data-gci-reveal', dir);
      var stagger = (i % self.cfg.maxStaggerIndex) * self.cfg.staggerStepSec;
      card.style.setProperty('--d', stagger.toFixed(3) + 's');
    });
  };

  GCIMotionEngine.prototype.hasRevealAttr = function (el) {
    return (
      el.hasAttribute('data-gci-reveal') ||
      el.hasAttribute('data-reveal') ||
      el.hasAttribute('data-ab-reveal')
    );
  };

  GCIMotionEngine.prototype.observeRevealTargets = function () {
    var self = this;
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }

    var sel = '[data-gci-reveal]:not(.gci-in), [data-reveal]:not(.in), [data-ab-reveal]:not(.ab-in)';
    var targets = Array.prototype.slice.call(document.querySelectorAll(sel));
    if (!targets.length) return;

    if (this.reducedMotion || !('IntersectionObserver' in window)) {
      targets.forEach(function (el) { self.markRevealed(el); });
      return;
    }

    this.observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            self.markRevealed(entry.target);
            if (self.observer) self.observer.unobserve(entry.target);
          }
        });
      },
      { threshold: this.cfg.revealThreshold, rootMargin: this.cfg.revealRootMargin }
    );

    targets.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
        requestAnimationFrame(function () { self.markRevealed(el); });
      } else {
        self.observer.observe(el);
      }
    });
  };

  GCIMotionEngine.prototype.markRevealed = function (el) {
    if (el.hasAttribute('data-gci-reveal')) el.classList.add('gci-in');
    if (el.hasAttribute('data-reveal')) el.classList.add('in');
    if (el.hasAttribute('data-ab-reveal')) el.classList.add('ab-in');

    var self = this;
    var counters = el.matches && el.matches('[data-count]')
      ? [el]
      : Array.prototype.slice.call(el.querySelectorAll('[data-count]'));
    counters.forEach(function (c) { self.animateCountUp(c); });
  };

  GCIMotionEngine.prototype.animateCountUp = function (el) {
    if (el.dataset.counted === '1') return;
    el.dataset.counted = '1';
    var target = Number(el.dataset.count || 0);
    var suffix = el.dataset.suffix || '';
    if (!isFinite(target) || this.reducedMotion) {
      el.textContent = target.toLocaleString('en-IN') + suffix;
      return;
    }
    var duration = 1050;
    var start = performance.now();
    function tick(now) {
      var p = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString('en-IN') + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  };

  GCIMotionEngine.prototype.revealAllImmediate = function (scope) {
    var self = this;
    var els = scope.querySelectorAll('[data-gci-reveal], [data-reveal], [data-ab-reveal]');
    Array.prototype.forEach.call(els, function (el) { self.markRevealed(el); });
  };

  GCIMotionEngine.prototype.revealNow = function () {
    var self = this;
    var vh = window.innerHeight || 800;
    var pending = document.querySelectorAll(
      '[data-gci-reveal]:not(.gci-in), [data-reveal]:not(.in), [data-ab-reveal]:not(.ab-in)'
    );
    Array.prototype.forEach.call(pending, function (el) {
      if (el.getBoundingClientRect().top < vh * 0.96) {
        self.markRevealed(el);
        if (self.observer) self.observer.unobserve(el);
      }
    });
  };

  GCIMotionEngine.prototype.startTypewriters = function (scope) {
    var self = this;
    scope = scope || document;
    var nodes = Array.prototype.slice.call(scope.querySelectorAll('[data-gci-type]'));
    nodes.forEach(function (el) {
      var raw = el.getAttribute('data-gci-type') || '';
      var words = raw.split('|').map(function (w) { return w.trim(); }).filter(Boolean);
      if (!words.length) return;

      if (self.reducedMotion) {
        el.textContent = words[0];
        return;
      }

      var wordIdx = 0;
      var charIdx = 0;
      var deleting = false;

      function step() {
        if (!document.body.contains(el)) return;
        var current = words[wordIdx];
        if (!deleting) {
          charIdx++;
          el.textContent = current.slice(0, charIdx);
          if (charIdx >= current.length) {
            deleting = true;
            self.typeTimers.push(window.setTimeout(step, self.cfg.holdDelayMs));
            return;
          }
          self.typeTimers.push(window.setTimeout(step, self.cfg.typeSpeedMs));
        } else {
          charIdx--;
          el.textContent = current.slice(0, Math.max(0, charIdx));
          if (charIdx <= 0) {
            deleting = false;
            wordIdx = (wordIdx + 1) % words.length;
            self.typeTimers.push(window.setTimeout(step, 260));
            return;
          }
          self.typeTimers.push(window.setTimeout(step, self.cfg.deleteSpeedMs));
        }
      }
      step();
    });
  };

  GCIMotionEngine.prototype.handleScroll = function () {
    var self = this;
    if (this.scrollRaf) return;
    this.scrollRaf = requestAnimationFrame(function () {
      self.scrollRaf = 0;
      self.updateScrollUI();
      self.revealNow();
    });
  };

  GCIMotionEngine.prototype.updateScrollUI = function () {
    var doc = document.documentElement;
    var max = Math.max(1, doc.scrollHeight - window.innerHeight);
    var pct = Math.min(1, Math.max(0, window.scrollY / max));

    if (this.progBar) {
      this.progBar.style.width = (pct * 100).toFixed(1) + '%';
    }
    if (this.bttBtn) {
      var show = window.scrollY > this.cfg.backToTopOffsetPx;
      this.bttBtn.classList.toggle('is-show', show);
      if (this.bttCircle) {
        var c = 2 * Math.PI * 19;
        this.bttCircle.style.strokeDashoffset = (c * (1 - pct)).toFixed(1);
      }
    }
  };

  GCIMotionEngine.prototype.handleRipple = function (ev) {
    if (this.reducedMotion) return;
    var target = ev.target && ev.target.closest ? ev.target.closest('.btn, .gci-fr-pill, .gci-hero-btn1, .gci-hero-btn2') : null;
    if (!target) return;
    var rect = target.getBoundingClientRect();
    var size = Math.max(rect.width, rect.height) * 1.4;
    var span = document.createElement('span');
    span.className = 'gci-ripple';
    span.style.width = size + 'px';
    span.style.height = size + 'px';
    span.style.left = (ev.clientX - rect.left - size / 2) + 'px';
    span.style.top = (ev.clientY - rect.top - size / 2) + 'px';
    target.classList.add('gci-rip-host');
    target.appendChild(span);
    window.setTimeout(function () { span.remove(); }, 560);
  };

  GCIMotionEngine.prototype.handleCardSheen = function (ev) {
    var card = ev.target && ev.target.closest ? ev.target.closest('.card, .gci-stat-card, .gci-ab-ecard') : null;
    if (!card) return;
    var rect = card.getBoundingClientRect();
    card.style.setProperty('--mx', (ev.clientX - rect.left).toFixed(1) + 'px');
    card.style.setProperty('--my', (ev.clientY - rect.top).toFixed(1) + 'px');
  };

  GCIMotionEngine.prototype.cleanupTimers = function () {
    this.typeTimers.forEach(function (id) { clearTimeout(id); });
    this.typeTimers = [];
  };

  GCIMotionEngine.prototype.destroy = function () {
    this.cleanupTimers();
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    window.removeEventListener('scroll', this._onScroll);
  };

  var motion = new GCIMotionEngine();
  window.GCIMotion = motion;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { motion.refresh(); });
  } else {
    motion.refresh();
  }
})();
