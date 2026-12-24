import {
  PROFILE,
  PROJECTS,
  STACK_GROUPS,
  MC_CHRONICLE,
  FRIENDS,
  I18N,
} from './data.js';

const state = {
  lang: 'zh',
  filter: 'all',
  tickerIndex: 0,
  tickerPaused: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  stats: { ...PROFILE.statsFallback },
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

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
  colorSchemeMeta.content = storedValue || 'light dark';
}

function toggleColorScheme() {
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
}

window.addEventListener('storage', (event) => {
  if (event.key === 'color-scheme') {
    applyScheme(event.newValue);
  }
});

/* --------------------------------------------------------------------------
 * 2. Bilingual Support (ZH / EN)
 * ------------------------------------------------------------------------ */
function t(key) {
  return I18N[state.lang][key] ?? key;
}

function applyTranslations() {
  document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';

  for (const el of $$('[data-i18n]')) {
    const key = el.dataset.i18n;
    if (I18N[state.lang][key]) {
      el.textContent = I18N[state.lang][key];
    }
  }

  for (const el of $$('[data-i18n-aria]')) {
    const key = el.dataset.i18nAria;
    if (I18N[state.lang][key]) {
      el.setAttribute('aria-label', I18N[state.lang][key]);
    }
  }

  const langBtn = $('#lang-toggle');
  langBtn.setAttribute('aria-label', t('langSwitchLabel'));
  $('.lang-code', langBtn).textContent = state.lang === 'zh' ? 'EN' : '中';

  updateTickerButtonLabel();
  updateTaglineText();
  renderProjects(false);
  renderStack();
  renderChronicle();
  renderFriends();
}

/* --------------------------------------------------------------------------
 * 3. Tagline Ticker with WCAG 2.2.2 Pause / Play control
 * ------------------------------------------------------------------------ */
let tickerTimer = null;

function updateTaglineText() {
  const list = PROFILE.taglines[state.lang];
  $('#tagline-text').textContent = list[state.tickerIndex % list.length];
}

function updateTickerButtonLabel() {
  const bar = $('.tagline-bar');
  const btn = $('#ticker-toggle');
  bar.dataset.paused = String(state.tickerPaused);
  btn.setAttribute('aria-label', state.tickerPaused ? t('playTicker') : t('pauseTicker'));
}

function startTicker() {
  stopTicker();
  if (state.tickerPaused) return;
  tickerTimer = window.setInterval(() => {
    const list = PROFILE.taglines[state.lang];
    state.tickerIndex = (state.tickerIndex + 1) % list.length;
    updateTaglineText();
  }, 4200);
}

function stopTicker() {
  if (tickerTimer !== null) {
    clearInterval(tickerTimer);
    tickerTimer = null;
  }
}

/* --------------------------------------------------------------------------
 * 4. Live Asia/Shanghai Clock & Presence Telemetry
 * ------------------------------------------------------------------------ */
function updateClock() {
  const now = new Date();
  const timeFmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Shanghai',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = Object.fromEntries(
    timeFmt.formatToParts(now).map((p) => [p.type, p.value]),
  );
  const hours = Number(parts.hour);
  const minutes = Number(parts.minute);
  const seconds = Number(parts.second);

  $('#digital-time').textContent = `${parts.hour}:${parts.minute}:${parts.second}`;

  const dateFmt = new Intl.DateTimeFormat(state.lang === 'zh' ? 'zh-CN' : 'en-US', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    weekday: 'short',
  });
  $('#digital-date').textContent = dateFmt.format(now);

  const hourDeg = ((hours % 12) + minutes / 60) * 30;
  const minDeg = (minutes + seconds / 60) * 6;
  const secDeg = seconds * 6;

  $('#clock-hour').style.transform = `rotate(${hourDeg}deg)`;
  $('#clock-minute').style.transform = `rotate(${minDeg}deg)`;
  $('#clock-second').style.transform = `rotate(${secDeg}deg)`;

  const presence = $('#presence-badge');
  if (hours >= 0 && hours < 6) {
    presence.textContent = state.lang === 'zh' ? '深夜修仙写代码中' : 'Late-night hacking';
  } else if (hours >= 6 && hours < 12) {
    presence.textContent = state.lang === 'zh' ? '上午元气满满' : 'Morning focus';
  } else if (hours >= 12 && hours < 18) {
    presence.textContent = state.lang === 'zh' ? '焊板子 / 调试固件中' : 'Soldering & debugging';
  } else {
    presence.textContent = state.lang === 'zh' ? '生电服务器摸鱼中' : 'Crafting in Minecraft';
  }
}

/* --------------------------------------------------------------------------
 * 5. Live Modrinth & GitHub Stats Enrichment (graceful fallback)
 * ------------------------------------------------------------------------ */
function formatNumber(n) {
  return new Intl.NumberFormat('en-US').format(n);
}

function paintStats() {
  for (const el of $$('[data-stat="modrinthDownloads"]')) {
    el.textContent = `${formatNumber(state.stats.modrinthDownloads)}+`;
  }
  for (const el of $$('[data-stat="githubRepos"]')) {
    el.textContent = String(state.stats.githubRepos);
  }
}

async function hydrateLiveStats() {
  try {
    const [atlantisRes, gridRes, ghRes] = await Promise.allSettled([
      fetch('https://api.modrinth.com/v2/project/atlantis-firebeneathwater'),
      fetch('https://api.modrinth.com/v2/project/mzhuangshao-block-grid'),
      fetch(`https://api.github.com/users/${PROFILE.githubUser}`),
    ]);

    let updated = false;

    if (atlantisRes.status === 'fulfilled' && atlantisRes.value.ok) {
      const data = await atlantisRes.value.json();
      if (typeof data.downloads === 'number') {
        state.stats.atlantisDownloads = data.downloads;
        const proj = PROJECTS.find((p) => p.id === 'atlantis');
        if (proj) proj.metrics[0].value = `${formatNumber(data.downloads)}+`;
        updated = true;
      }
    }

    if (gridRes.status === 'fulfilled' && gridRes.value.ok) {
      const data = await gridRes.value.json();
      if (typeof data.downloads === 'number') {
        state.stats.blockGridDownloads = data.downloads;
        const proj = PROJECTS.find((p) => p.id === 'block-grid');
        if (proj) proj.metrics[0].value = `${formatNumber(data.downloads)}+`;
        updated = true;
      }
    }

    if (ghRes.status === 'fulfilled' && ghRes.value.ok) {
      const data = await ghRes.value.json();
      if (typeof data.public_repos === 'number') {
        state.stats.githubRepos = data.public_repos;
        updated = true;
      }
    }

    if (updated) {
      state.stats.modrinthDownloads =
        state.stats.atlantisDownloads + state.stats.blockGridDownloads;
      paintStats();
      renderProjects(false);
    }
  } catch {
    // Keep pre-baked verified fallback numbers silently
  }
}

/* --------------------------------------------------------------------------
 * 6. Portfolio Rendering + View Transitions Category Filter
 * ------------------------------------------------------------------------ */
function localizeVal(val) {
  return typeof val === 'object' && val !== null ? (val[state.lang] ?? val.zh) : val;
}

function createProjectCard(project) {
  const article = document.createElement('article');
  article.className = `project-card glass-surface${project.featured && state.filter === 'all' ? ' is-featured' : ''}`;
  article.dataset.accent = project.accent;
  article.style.viewTransitionName = `project-${project.id}`;

  const top = document.createElement('div');
  top.className = 'project-card-top';

  if (project.icon) {
    const img = document.createElement('img');
    img.src = project.icon;
    img.alt = project.iconAlt;
    img.width = 52;
    img.height = 52;
    img.loading = 'lazy';
    img.className = 'project-badge-icon';
    top.append(img);
  } else {
    const glyph = document.createElement('span');
    glyph.className = 'project-glyph';
    glyph.setAttribute('aria-hidden', 'true');
    glyph.textContent = project.glyph;
    top.append(glyph);
  }

  const metricsWrap = document.createElement('div');
  metricsWrap.className = 'project-metrics-inline';
  for (const m of project.metrics) {
    const pill = document.createElement('span');
    pill.className = 'metric-pill';
    pill.textContent = `${m.label[state.lang]} · ${localizeVal(m.value)}`;
    metricsWrap.append(pill);
  }
  top.append(metricsWrap);

  const header = document.createElement('hgroup');
  const h3 = document.createElement('h3');
  h3.className = 'project-title';
  h3.textContent = project.title[state.lang];
  const sub = document.createElement('p');
  sub.className = 'project-subtitle';
  sub.textContent = project.subtitle[state.lang];
  header.append(h3, sub);

  const bodyWrap = document.createElement('div');
  bodyWrap.className = 'project-card-body-split';

  const summary = document.createElement('p');
  summary.className = 'project-summary';
  summary.textContent = project.summary[state.lang];

  const tags = document.createElement('ul');
  tags.className = 'tag-list';
  tags.setAttribute('role', 'list');
  const tagItems = Array.isArray(project.tags) ? project.tags : project.tags[state.lang];
  for (const tag of tagItems) {
    const li = document.createElement('li');
    li.textContent = tag;
    tags.append(li);
  }
  bodyWrap.append(summary, tags);

  const footer = document.createElement('footer');
  footer.className = 'project-footer';

  const actions = document.createElement('div');
  actions.className = 'card-action-links';

  const inspectBtn = document.createElement('button');
  inspectBtn.type = 'button';
  inspectBtn.className = 'card-btn card-btn-inspect';
  inspectBtn.textContent = t('inspectBtn');
  inspectBtn.setAttribute('aria-label', `${t('inspectBtn')}: ${project.title[state.lang]}`);
  inspectBtn.addEventListener('click', () => openProjectDialog(project));
  actions.append(inspectBtn);

  const primaryLink = project.links[0];
  if (primaryLink) {
    const a = document.createElement('a');
    a.className = 'card-btn card-btn-ext';
    a.href = primaryLink.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = `${primaryLink.label[state.lang]} ↗`;
    a.setAttribute('aria-label', `${primaryLink.label[state.lang]} — ${project.title[state.lang]}`);
    actions.append(a);
  }

  footer.append(actions);
  article.append(top, header, bodyWrap, footer);
  return article;
}

function renderProjects(animate = true) {
  const grid = $('#project-grid');
  const filtered =
    state.filter === 'all'
      ? PROJECTS
      : PROJECTS.filter((p) => p.category === state.filter);

  const updateDOM = () => {
    grid.replaceChildren(...filtered.map(createProjectCard));
  };

  if (animate && document.startViewTransition) {
    document.startViewTransition(updateDOM);
  } else {
    updateDOM();
  }
}

/* --------------------------------------------------------------------------
 * 7. Stack, MC Chronicle & Friends Rendering
 * ------------------------------------------------------------------------ */
function renderStack() {
  const grid = $('#stack-grid');
  const nodes = STACK_GROUPS.map((group) => {
    const card = document.createElement('article');
    card.className = 'stack-card glass-surface reveal';

    const h3 = document.createElement('h3');
    h3.textContent = group.title[state.lang];

    const p = document.createElement('p');
    p.textContent = group.desc[state.lang];

    const ul = document.createElement('ul');
    ul.className = 'stack-pills';
    ul.setAttribute('role', 'list');
    const items = Array.isArray(group.items) ? group.items : group.items[state.lang];
    for (const item of items) {
      const li = document.createElement('li');
      li.textContent = item;
      ul.append(li);
    }

    card.append(h3, p, ul);
    return card;
  });

  grid.replaceChildren(...nodes);
}

function renderChronicle() {
  const tbody = $('#chronicle-body');
  const rows = MC_CHRONICLE.map((entry) => {
    const tr = document.createElement('tr');

    const th = document.createElement('th');
    th.scope = 'row';
    th.textContent = entry.name;

    const tdRole = document.createElement('td');
    tdRole.textContent = entry.role[state.lang];

    const tdState = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = `state-badge ${entry.active ? 'state-active' : 'state-alumni'}`;
    badge.textContent = entry.active ? t('mcActive') : t('mcAlumni');
    tdState.append(badge);

    tr.append(th, tdRole, tdState);
    return tr;
  });

  tbody.replaceChildren(...rows);
}

function renderFriends() {
  const grid = $('#friends-grid');
  const cards = FRIENDS.map((friend) => {
    const a = document.createElement('a');
    a.className = 'friend-card glass-surface';
    a.href = friend.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.dataset.accent = friend.accent;

    const mono = document.createElement('span');
    mono.className = 'friend-monogram';
    mono.setAttribute('aria-hidden', 'true');
    mono.textContent = friend.monogram;

    const info = document.createElement('div');
    info.className = 'friend-info';

    const h3 = document.createElement('h3');
    h3.textContent = friend.name;

    const handle = document.createElement('p');
    handle.className = 'friend-handle';
    handle.textContent = friend.handle;

    const bio = document.createElement('p');
    bio.textContent = friend.bio[state.lang];

    info.append(h3, handle, bio);
    a.append(mono, info);
    return a;
  });

  grid.replaceChildren(...cards);
}

/* --------------------------------------------------------------------------
 * 8. Native Modal <dialog> with Top-Layer Exit Fallback & closedby Fallback
 * ------------------------------------------------------------------------ */
const projectDialog = $('#project-dialog');
let supportsDisplayTransition;

function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit() {
  return window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay();
}

async function closeTopLayer(dialogEl) {
  if (!dialogEl.open) return;
  if (!supportsTopLayerExit()) {
    dialogEl.setAttribute('data-closing', '');
    const animations = dialogEl.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    }
    if (!dialogEl.hasAttribute('data-closing')) return;
    dialogEl.removeAttribute('data-closing');
  }
  dialogEl.close();
}

function openProjectDialog(project) {
  const iconSlot = $('#dialog-icon-slot');
  iconSlot.replaceChildren();
  if (project.icon) {
    const img = document.createElement('img');
    img.src = project.icon;
    img.alt = '';
    img.width = 48;
    img.height = 48;
    img.className = 'project-badge-icon';
    iconSlot.append(img);
  } else {
    const glyph = document.createElement('span');
    glyph.className = 'project-glyph';
    glyph.textContent = project.glyph;
    iconSlot.append(glyph);
  }

  $('#dialog-subtitle').textContent = project.subtitle[state.lang];
  $('#dialog-title').textContent = project.title[state.lang];
  $('#dialog-summary').textContent = project.summary[state.lang];

  const metricsEl = $('#dialog-metrics');
  metricsEl.replaceChildren(
    ...project.metrics.map((m) => {
      const span = document.createElement('span');
      span.className = 'metric-pill';
      span.textContent = `${m.label[state.lang]} · ${localizeVal(m.value)}`;
      return span;
    }),
  );

  const highlightsEl = $('#dialog-highlights');
  highlightsEl.replaceChildren(
    ...project.highlights[state.lang].map((line) => {
      const li = document.createElement('li');
      li.textContent = line;
      return li;
    }),
  );

  const tagsEl = $('#dialog-tags');
  const modalTags = Array.isArray(project.tags) ? project.tags : project.tags[state.lang];
  tagsEl.replaceChildren(
    ...modalTags.map((tag) => {
      const li = document.createElement('li');
      li.textContent = tag;
      return li;
    }),
  );

  const linksEl = $('#dialog-links');
  linksEl.replaceChildren(
    ...project.links.map((link) => {
      const a = document.createElement('a');
      a.className = link.primary ? 'btn btn-primary' : 'btn btn-glass';
      a.href = link.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = `${link.label[state.lang]} ↗`;
      return a;
    }),
  );

  projectDialog.removeAttribute('data-closing');
  projectDialog.showModal();
}

projectDialog.addEventListener('cancel', (event) => {
  if (!supportsTopLayerExit()) {
    event.preventDefault();
    closeTopLayer(projectDialog);
  }
});

projectDialog.addEventListener('close', () => {
  projectDialog.returnValue = '';
});

$('#dialog-close-btn').addEventListener('click', () => closeTopLayer(projectDialog));

/* Fallback light-dismiss for browsers without <dialog closedby="any"> */
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const outside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  projectDialog.addEventListener('pointerdown', (e) => {
    pressedOutside = outside(e, projectDialog);
  });
  projectDialog.addEventListener('pointerup', (e) => {
    if (pressedOutside && outside(e, projectDialog)) {
      closeTopLayer(projectDialog);
    }
  });
}

/* Conditional Popover polyfill only when native support is missing */
if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
  import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js').catch(() => {});
}

/* --------------------------------------------------------------------------
 * 9. Copy Friend-Link JSON + Accessible Live Toast
 * ------------------------------------------------------------------------ */
let toastTimer = null;

function showToast(message) {
  const toast = $('#live-toast');
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 2600);
}

const formattedFriendJson = JSON.stringify(PROFILE.friendJson, null, 2);
$('#friend-json-code').textContent = formattedFriendJson;
$('#popover-json-code').textContent = formattedFriendJson;

async function copyFriendJson() {
  try {
    await navigator.clipboard.writeText(formattedFriendJson);
    showToast(t('copiedJson'));
  } catch {
    showToast(t('copyFailed'));
  }
}

$('#copy-json-btn').addEventListener('click', copyFriendJson);
$('#popover-copy-btn').addEventListener('click', copyFriendJson);

/* --------------------------------------------------------------------------
 * 10. Scroll-Driven Animation Fallbacks + Back-to-Top Dock
 * ------------------------------------------------------------------------ */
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
      backToTopBtn.hidden = y < 420;

      if (needsScrollProgressFallback) {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = scrollable > 0 ? Math.min(1, Math.max(0, y / scrollable)) : 0;
        progressEl.style.transform = `scaleX(${ratio})`;
      }
    });
  },
  { passive: true },
);

backToTopBtn.addEventListener('click', () => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
});

/* IntersectionObserver fallback for scroll reveal when CSS view() is unsupported */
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

/* --------------------------------------------------------------------------
 * 11. Event Wiring & Init
 * ------------------------------------------------------------------------ */
$('#theme-toggle').addEventListener('click', toggleColorScheme);

$('#lang-toggle').addEventListener('click', () => {
  state.lang = state.lang === 'zh' ? 'en' : 'zh';
  applyTranslations();
  updateClock();
});

$('#ticker-toggle').addEventListener('click', () => {
  state.tickerPaused = !state.tickerPaused;
  updateTickerButtonLabel();
  if (state.tickerPaused) {
    stopTicker();
  } else {
    startTicker();
  }
});

for (const btn of $$('.filter-btn')) {
  btn.addEventListener('click', () => {
    const nextFilter = btn.dataset.filter;
    if (nextFilter === state.filter) return;
    state.filter = nextFilter;
    for (const other of $$('.filter-btn')) {
      other.setAttribute('aria-pressed', String(other === btn));
    }
    renderProjects(true);
  });
}

$('#footer-year').textContent = String(new Date().getFullYear());

paintStats();
applyTranslations();
updateClock();
window.setInterval(updateClock, 1000);
startTicker();
hydrateLiveStats();
