/**
 * GCI India — Site-Wide TypeScript Interactive Motion & Transition Engine
 * -----------------------------------------------------------------------
 * Powers every public page across Global Computer Institute (GCI India):
 *   1. Universal progressive Scroll-Reveal (IntersectionObserver + stagger)
 *   2. Live scrolling Announcement Marquee Ticker (pauses on hover/touch)
 *   3. Dynamic Typewriter / Cycling Text Controller ([data-gci-type])
 *   4. Smooth SPA Page-to-Page Transitions & Global Reading Progress Bar
 *   5. Tactile Micro-Interactions (Button Ripple, Card Spotlight Sheen, Count-Up)
 *   6. Floating Back-to-Top Button with Live Circular Scroll Progress Ring
 *
 * Compiled output for direct browser execution: js/motion-engine.js
 */

export type RevealDirection = 'up' | 'left' | 'right' | 'zoom';

export interface TickerItem {
  icon: string;
  text: string;
  href: string;
  badge?: string;
}

export interface MotionConfig {
  revealThreshold: number;
  revealRootMargin: string;
  maxStaggerIndex: number;
  staggerStepSec: number;
  typeSpeedMs: number;
  deleteSpeedMs: number;
  holdDelayMs: number;
  backToTopOffsetPx: number;
}

export interface GCIMotionAPI {
  refresh(routeName?: string, keepScroll?: boolean): void;
  revealNow(): void;
  startTypewriters(scope?: ParentNode): void;
  destroy(): void;
}

declare global {
  interface Window {
    GCIMotion?: GCIMotionAPI;
    go?: (path: string) => void;
  }
}

const DEFAULT_CONFIG: MotionConfig = {
  revealThreshold: 0.08,
  revealRootMargin: '0px 0px -36px 0px',
  maxStaggerIndex: 6,
  staggerStepSec: 0.065,
  typeSpeedMs: 62,
  deleteSpeedMs: 34,
  holdDelayMs: 1850,
  backToTopOffsetPx: 360,
};

const TICKER_ITEMS: TickerItem[] = [
  {
    icon: 'how_to_reg',
    badge: 'ADMISSION',
    text: 'Online Admission Open — Get Instant Student ID & Application Form',
    href: '/admission',
  },
  {
    icon: 'store',
    badge: 'FRANCHISE',
    text: 'Open Your Authorized GCI India Computer Center — ₹0 Annual Renewal Fee',
    href: '/center-register',
  },
  {
    icon: 'school',
    badge: 'COURSES',
    text: 'Learn CCC, ADCA, O Level, Tally Prime, Web Development & E-Commerce',
    href: '/courses/',
  },
  {
    icon: 'verified',
    badge: 'VERIFY',
    text: 'Lifetime Online QR-Verified Student Certificates & Branch Codes',
    href: '/verify-certificate/',
  },
  {
    icon: 'picture_as_pdf',
    badge: 'PDF STORE',
    text: 'Exam-Ready Bilingual Notes, Shortcut Guides & Practice PDFs',
    href: '/pdfs/',
  },
  {
    icon: 'videocam',
    badge: 'LIVE',
    text: 'Interactive Live Doubt Classes in Simple Hindi & English',
    href: '/live-classes/',
  },
];

const SKIP_TICKER_ROUTES = new Set<string>([
  'admin',
  'center',
  'login',
  'signup',
  'reset-password',
]);

class GCIMotionEngine implements GCIMotionAPI {
  private readonly cfg: MotionConfig;
  private observer: IntersectionObserver | null = null;
  private typeTimers: number[] = [];
  private scrollRaf = 0;
  private reducedMotion = false;
  private initialized = false;
  private bttBtn: HTMLButtonElement | null = null;
  private bttCircle: SVGCircleElement | null = null;
  private progBar: HTMLDivElement | null = null;
  private routeBar: HTMLDivElement | null = null;

  constructor(config: Partial<MotionConfig> = {}) {
    this.cfg = { ...DEFAULT_CONFIG, ...config };
    this.reducedMotion =
      typeof window !== 'undefined' &&
      !!window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  public mountGlobalChrome(): void {
    if (this.initialized) return;
    this.initialized = true;

    // 1. Global top reading progress bar
    if (!document.getElementById('gci-scroll-prog')) {
      const bar = document.createElement('div');
      bar.id = 'gci-scroll-prog';
      bar.setAttribute('aria-hidden', 'true');
      document.body.appendChild(bar);
      this.progBar = bar;
    } else {
      this.progBar = document.getElementById('gci-scroll-prog') as HTMLDivElement;
    }

    // 2. Route transition shimmer bar
    if (!document.getElementById('gci-route-bar')) {
      const rbar = document.createElement('div');
      rbar.id = 'gci-route-bar';
      rbar.setAttribute('aria-hidden', 'true');
      document.body.appendChild(rbar);
      this.routeBar = rbar;
    } else {
      this.routeBar = document.getElementById('gci-route-bar') as HTMLDivElement;
    }

    // 3. Floating Back-to-Top button with circular progress ring
    if (!document.getElementById('gci-btt')) {
      const btn = document.createElement('button');
      btn.id = 'gci-btt';
      btn.type = 'button';
      btn.className = 'gci-btt';
      btn.setAttribute('aria-label', 'Back to top');
      btn.innerHTML =
        '<svg class="gci-btt-ring" viewBox="0 0 44 44" aria-hidden="true">' +
        '<circle class="gci-btt-bg" cx="22" cy="22" r="19"></circle>' +
        '<circle class="gci-btt-fg" cx="22" cy="22" r="19"></circle>' +
        '</svg><span class="ms" style="font-size:20px">arrow_upward</span>';
      btn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: this.reducedMotion ? 'auto' : 'smooth' });
      });
      document.body.appendChild(btn);
      this.bttBtn = btn;
      this.bttCircle = btn.querySelector('.gci-btt-fg');
    }

    // 4. Scroll listener (progress bar + back-to-top + failsafe reveal)
    window.addEventListener('scroll', this.handleScroll, { passive: true });

    // 5. Tactile button ripple + desktop card spotlight sheen
    document.addEventListener('pointerdown', this.handleRipple, { passive: true });
    if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
      document.addEventListener('pointermove', this.handleCardSheen, { passive: true });
    }
  }

  public refresh(routeName = '', keepScroll = false): void {
    this.mountGlobalChrome();
    this.cleanupTimers();

    const isPanel =
      document.body.classList.contains('adm-on') ||
      document.body.classList.contains('ctr-on') ||
      routeName === 'admin' ||
      routeName === 'center';

    const app = document.getElementById('app');
    if (!app) return;

    // Route transition animation (skip when typing in search or keeping scroll)
    if (!keepScroll && !this.reducedMotion) {
      this.triggerPageTransition(app);
    }

    // Live scrolling announcement ticker on public pages
    this.syncTicker(app, routeName, isPanel);

    // Dynamic typewriter elements across the page
    this.startTypewriters(app);

    // Universal scroll-reveal across all public pages (skip dense admin/center tables)
    if (!isPanel) {
      this.instrumentPageElements(app);
      this.observeRevealTargets();
    } else {
      this.revealAllImmediate(app);
    }

    this.updateScrollUI();
  }

  private triggerPageTransition(app: HTMLElement): void {
    app.classList.remove('gci-page-enter');
    void app.offsetWidth;
    app.classList.add('gci-page-enter');

    if (this.routeBar) {
      this.routeBar.classList.remove('is-go');
      void this.routeBar.offsetWidth;
      this.routeBar.classList.add('is-go');
    }
  }

  private syncTicker(app: HTMLElement, routeName: string, isPanel: boolean): void {
    const existing = document.getElementById('gci-ticker');
    if (existing) existing.remove();

    if (isPanel || SKIP_TICKER_ROUTES.has(routeName)) return;

    const ticker = document.createElement('div');
    ticker.id = 'gci-ticker';
    ticker.className = 'gci-ticker';
    ticker.setAttribute('aria-label', 'GCI India Live Updates');

    const renderGroup = (): string =>
      TICKER_ITEMS.map(
        (item) =>
          `<a href="${item.href}" class="gci-tk-item">` +
          (item.badge ? `<span class="gci-tk-badge">${item.badge}</span>` : '') +
          `<span class="ms" style="font-size:15px">${item.icon}</span>` +
          `<span>${item.text}</span>` +
          `</a><span class="gci-tk-dot" aria-hidden="true">•</span>`
      ).join('');

    const groupHtml = renderGroup();
    ticker.innerHTML =
      `<div class="gci-tk-live"><span class="gci-tk-pulse"></span><span>LIVE</span></div>` +
      `<div class="gci-tk-viewport"><div class="gci-tk-track">${groupHtml}${groupHtml}</div></div>`;

    app.insertBefore(ticker, app.firstChild);
  }

  private instrumentPageElements(app: HTMLElement): void {
    if (this.reducedMotion) {
      this.revealAllImmediate(document);
      return;
    }

    const vh = window.innerHeight || 800;

    // Gather direct top-level blocks inside #app (skip ticker & first hero above the fold)
    const sections = Array.from(app.children).filter((el): el is HTMLElement => {
      if (!(el instanceof HTMLElement)) return false;
      if (el.id === 'gci-ticker' || el.id === 'ab-prog' || el.id === 'hs') return false;
      if (el.classList.contains('gci-ab-hero') || el.classList.contains('gci-cr-hero')) return false;
      return true;
    });

    sections.forEach((sec, idx) => {
      const rect = sec.getBoundingClientRect();
      // Keep the very first visible section crisp on initial paint
      if (idx === 0 && rect.top < vh * 0.55) {
        this.instrumentChildCards(sec, true);
        return;
      }

      if (!sec.hasAttribute('data-gci-reveal') && !sec.hasAttribute('data-reveal') && !sec.hasAttribute('data-ab-reveal')) {
        // Check if section has its own internal cards; if so animate cards individually instead of hiding a giant tall wrapper
        const cards = this.findCardsIn(sec);
        if (cards.length >= 2) {
          const headings = sec.querySelectorAll<HTMLElement>('h2, h3.sec-h');
          headings.forEach((h) => {
            if (!this.hasRevealAttr(h)) {
              h.setAttribute('data-gci-reveal', 'up');
            }
          });
          this.instrumentChildCards(sec, false);
        } else {
          sec.setAttribute('data-gci-reveal', 'up');
        }
      }
    });

    // Also smoothly reveal footer columns on scroll
    const footerCols = document.querySelectorAll<HTMLElement>('footer > div:first-child > div');
    footerCols.forEach((col, i) => {
      if (!this.hasRevealAttr(col)) {
        col.setAttribute('data-gci-reveal', 'up');
        col.style.setProperty('--d', `${(i * 0.07).toFixed(2)}s`);
      }
    });
  }

  private findCardsIn(scope: HTMLElement): HTMLElement[] {
    const selector = [
      '.card',
      '.gci-stat-card',
      '.gci-ab-ecard',
      '.gci-ab-step',
      '.gci-tes-card',
      '.gci-cr-card',
      '.gci-cr-ben',
      'details',
      'article',
    ].join(',');
    return Array.from(scope.querySelectorAll<HTMLElement>(selector)).filter(
      (el) => !el.closest('#hs') && !el.closest('.ddm') && !el.closest('#mn')
    );
  }

  private instrumentChildCards(scope: HTMLElement, skipAboveFold: boolean): void {
    const vh = window.innerHeight || 800;
    const cards = this.findCardsIn(scope);
    cards.forEach((card, i) => {
      if (this.hasRevealAttr(card)) return;
      if (skipAboveFold && card.getBoundingClientRect().top < vh * 0.72) return;
      const dir: RevealDirection = card.classList.contains('gci-stat-card') ? 'zoom' : 'up';
      card.setAttribute('data-gci-reveal', dir);
      const stagger = (i % this.cfg.maxStaggerIndex) * this.cfg.staggerStepSec;
      card.style.setProperty('--d', `${stagger.toFixed(3)}s`);
    });
  }

  private hasRevealAttr(el: HTMLElement): boolean {
    return (
      el.hasAttribute('data-gci-reveal') ||
      el.hasAttribute('data-reveal') ||
      el.hasAttribute('data-ab-reveal')
    );
  }

  private observeRevealTargets(): void {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }

    const selector = '[data-gci-reveal]:not(.gci-in), [data-reveal]:not(.in), [data-ab-reveal]:not(.ab-in)';
    const targets = Array.from(document.querySelectorAll<HTMLElement>(selector));

    if (!targets.length) return;

    if (this.reducedMotion || !('IntersectionObserver' in window)) {
      targets.forEach((el) => this.markRevealed(el));
      return;
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            this.markRevealed(entry.target as HTMLElement);
            this.observer?.unobserve(entry.target);
          }
        });
      },
      {
        threshold: this.cfg.revealThreshold,
        rootMargin: this.cfg.revealRootMargin,
      }
    );

    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
        requestAnimationFrame(() => this.markRevealed(el));
      } else {
        this.observer?.observe(el);
      }
    });
  }

  private markRevealed(el: HTMLElement): void {
    if (el.hasAttribute('data-gci-reveal')) el.classList.add('gci-in');
    if (el.hasAttribute('data-reveal')) el.classList.add('in');
    if (el.hasAttribute('data-ab-reveal')) el.classList.add('ab-in');

    // Trigger numeric count-ups inside the revealed block
    const counters = el.matches('[data-count]')
      ? [el]
      : Array.from(el.querySelectorAll<HTMLElement>('[data-count]'));
    counters.forEach((c) => this.animateCountUp(c));
  }

  private animateCountUp(el: HTMLElement): void {
    if (el.dataset.counted === '1') return;
    el.dataset.counted = '1';
    const target = Number(el.dataset.count || 0);
    const suffix = el.dataset.suffix || '';
    if (!Number.isFinite(target) || this.reducedMotion) {
      el.textContent = target.toLocaleString('en-IN') + suffix;
      return;
    }
    const duration = 1050;
    const start = performance.now();
    const tick = (now: number): void => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString('en-IN') + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  private revealAllImmediate(scope: ParentNode): void {
    const els = scope.querySelectorAll<HTMLElement>('[data-gci-reveal], [data-reveal], [data-ab-reveal]');
    els.forEach((el) => this.markRevealed(el));
  }

  public revealNow(): void {
    const vh = window.innerHeight || 800;
    const pending = document.querySelectorAll<HTMLElement>(
      '[data-gci-reveal]:not(.gci-in), [data-reveal]:not(.in), [data-ab-reveal]:not(.ab-in)'
    );
    pending.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.96) {
        this.markRevealed(el);
        this.observer?.unobserve(el);
      }
    });
  }

  public startTypewriters(scope: ParentNode = document): void {
    const nodes = Array.from(scope.querySelectorAll<HTMLElement>('[data-gci-type]'));
    nodes.forEach((el) => {
      const raw = el.getAttribute('data-gci-type') || '';
      const words = raw
        .split('|')
        .map((w) => w.trim())
        .filter(Boolean);
      if (!words.length) return;

      if (this.reducedMotion) {
        el.textContent = words[0];
        return;
      }

      let wordIdx = 0;
      let charIdx = 0;
      let deleting = false;

      const step = (): void => {
        if (!document.body.contains(el)) return;
        const current = words[wordIdx];
        if (!deleting) {
          charIdx++;
          el.textContent = current.slice(0, charIdx);
          if (charIdx >= current.length) {
            deleting = true;
            this.typeTimers.push(window.setTimeout(step, this.cfg.holdDelayMs));
            return;
          }
          this.typeTimers.push(window.setTimeout(step, this.cfg.typeSpeedMs));
        } else {
          charIdx--;
          el.textContent = current.slice(0, Math.max(0, charIdx));
          if (charIdx <= 0) {
            deleting = false;
            wordIdx = (wordIdx + 1) % words.length;
            this.typeTimers.push(window.setTimeout(step, 260));
            return;
          }
          this.typeTimers.push(window.setTimeout(step, this.cfg.deleteSpeedMs));
        }
      };

      step();
    });
  }

  private handleScroll = (): void => {
    if (this.scrollRaf) return;
    this.scrollRaf = requestAnimationFrame(() => {
      this.scrollRaf = 0;
      this.updateScrollUI();
      this.revealNow();
    });
  };

  private updateScrollUI(): void {
    const doc = document.documentElement;
    const max = Math.max(1, doc.scrollHeight - window.innerHeight);
    const pct = Math.min(1, Math.max(0, window.scrollY / max));

    if (this.progBar) {
      this.progBar.style.width = `${(pct * 100).toFixed(1)}%`;
    }

    if (this.bttBtn) {
      const show = window.scrollY > this.cfg.backToTopOffsetPx;
      this.bttBtn.classList.toggle('is-show', show);
      if (this.bttCircle) {
        const circumference = 2 * Math.PI * 19; // ~119.38
        this.bttCircle.style.strokeDashoffset = `${(circumference * (1 - pct)).toFixed(1)}`;
      }
    }
  }

  private handleRipple = (ev: PointerEvent): void => {
    if (this.reducedMotion) return;
    const target = ev.target instanceof Element ? ev.target.closest<HTMLElement>('.btn, .gci-fr-pill, .gci-hero-btn1, .gci-hero-btn2') : null;
    if (!target) return;

    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 1.4;
    const span = document.createElement('span');
    span.className = 'gci-ripple';
    span.style.width = `${size}px`;
    span.style.height = `${size}px`;
    span.style.left = `${ev.clientX - rect.left - size / 2}px`;
    span.style.top = `${ev.clientY - rect.top - size / 2}px`;

    target.classList.add('gci-rip-host');
    target.appendChild(span);
    window.setTimeout(() => span.remove(), 560);
  };

  private handleCardSheen = (ev: PointerEvent): void => {
    const card = ev.target instanceof Element ? ev.target.closest<HTMLElement>('.card, .gci-stat-card, .gci-ab-ecard') : null;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${(ev.clientX - rect.left).toFixed(1)}px`);
    card.style.setProperty('--my', `${(ev.clientY - rect.top).toFixed(1)}px`);
  };

  private cleanupTimers(): void {
    this.typeTimers.forEach((id) => clearTimeout(id));
    this.typeTimers = [];
  }

  public destroy(): void {
    this.cleanupTimers();
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    window.removeEventListener('scroll', this.handleScroll);
  }
}

const motion = new GCIMotionEngine();
window.GCIMotion = motion;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => motion.refresh());
} else {
  motion.refresh();
}
