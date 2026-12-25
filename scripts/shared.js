export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* --------------------------------------------------------------------------
 * 1. Dark Mode Toggle (Strict Modern Web Guidance two-state override model)
 * ------------------------------------------------------------------------ */
const colorSchemeMeta = $('meta[name="color-scheme"]');
const systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)');

function getStoredScheme() {
  try {
    return localStorage.getItem('color-scheme');
  } catch {
    return null;
  }
}

function getEffectiveScheme() {
  const stored = getStoredScheme();
  if (stored === 'light' || stored === 'dark') return stored;
  return systemDarkQuery.matches ? 'dark' : 'light';
}

function applyScheme(storedValue) {
  if (colorSchemeMeta) {
    colorSchemeMeta.content = storedValue || 'light dark';
  }
}

export function initThemeToggle(buttonSelector = '#theme-toggle') {
  const btn = $(buttonSelector);
  if (!btn) return;

  btn.addEventListener('click', () => {
    const current = getEffectiveScheme();
    const target = current === 'dark' ? 'light' : 'dark';
    const systemPref = systemDarkQuery.matches ? 'dark' : 'light';

    let nextStored = null;
    if (target !== systemPref) {
      nextStored = target;
      try {
        localStorage.setItem('color-scheme', target);
      } catch {}
    } else {
      try {
        localStorage.removeItem('color-scheme');
      } catch {}
    }
    applyScheme(nextStored);
  });

  window.addEventListener('storage', (event) => {
    if (event.key === 'color-scheme') {
      applyScheme(event.newValue);
    }
  });
}

/* --------------------------------------------------------------------------
 * 2. Language Persistence (Shared between index.html & reports.html)
 * ------------------------------------------------------------------------ */
export function getSavedLang() {
  try {
    const stored = localStorage.getItem('site-lang');
    if (stored === 'zh' || stored === 'en') return stored;
  } catch {}
  return 'zh';
}

export function saveLang(lang) {
  try {
    localStorage.setItem('site-lang', lang);
  } catch {}
}

/* --------------------------------------------------------------------------
 * 3. Scroll Progress Fallback + Back-to-Top Dock + Reveal Fallback
 * ------------------------------------------------------------------------ */
export function initScrollUtilities() {
  const backToTopBtn = $('#back-to-top');
  const progressEl = $('#scroll-progress');
  const needsScrollProgressFallback = !CSS.supports('animation-timeline', 'scroll()');

  let scrollRafPending = false;
  window.addEventListener(
    'scroll',
    () => {
      if (scrollRafPending) return;
      scrollRafPending = true;
      requestAnimationFrame(() => {
        scrollRafPending = false;
        const y = window.scrollY;
        if (backToTopBtn) backToTopBtn.hidden = y < 380;

        if (needsScrollProgressFallback && progressEl) {
          const scrollable = document.documentElement.scrollHeight - window.innerHeight;
          const ratio = scrollable > 0 ? Math.min(1, Math.max(0, y / scrollable)) : 0;
          progressEl.style.transform = `scaleX(${ratio})`;
        }
      });
    },
    { passive: true },
  );

  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  if (
    !CSS.supports('(animation-timeline: view()) and (animation-range: entry)') &&
    window.matchMedia('(prefers-reduced-motion: no-preference)').matches
  ) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12 },
    );

    for (const el of $$('.reveal')) {
      el.style.opacity = '0';
      el.style.transform = 'translateY(16px)';
      el.style.transition = 'opacity 0.45s ease-out, transform 0.45s ease-out';
      observer.observe(el);
    }
  }
}
