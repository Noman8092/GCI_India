/**
 * GCI India — Typed Scroll-Reveal & Reading Progress Engine (TypeScript source)
 * Progressively reveals elements with [data-ab-reveal] as the user scrolls down,
 * triggers numeric count-ups on [data-count], and updates the #ab-prog reading bar.
 */

export type RevealDirection = 'up' | 'left' | 'right' | 'zoom';

export interface ScrollRevealOptions {
  threshold?: number;
  rootMargin?: string;
}

export function initAboutScrollReveal(options: ScrollRevealOptions = {}): () => void {
  const { threshold = 0.16, rootMargin = '0px 0px -70px 0px' } = options;
  const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-ab-reveal]:not(.ab-in)'));

  const revealEl = (el: HTMLElement): void => {
    el.classList.add('ab-in');
    el.querySelectorAll<HTMLElement>('[data-count]').forEach((counter) => {
      const targetVal = Number(counter.dataset.count || 0);
      const suffix = counter.dataset.suffix || '';
      const duration = 900;
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        counter.textContent = Math.round(targetVal * eased).toLocaleString('en-IN') + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  };

  let observer: IntersectionObserver | null = null;
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            revealEl(entry.target as HTMLElement);
            observer?.unobserve(entry.target);
          }
        });
      },
      { threshold, rootMargin }
    );
    targets.forEach((el) => observer?.observe(el));
  } else {
    targets.forEach(revealEl);
  }

  const onScroll = (): void => {
    const bar = document.getElementById('ab-prog');
    if (!bar) return;
    const h = document.documentElement;
    const max = Math.max(1, h.scrollHeight - window.innerHeight);
    bar.style.width = Math.min(100, (window.scrollY / max) * 100).toFixed(1) + '%';
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  return () => {
    observer?.disconnect();
    window.removeEventListener('scroll', onScroll);
  };
}
