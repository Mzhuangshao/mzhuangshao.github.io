import { PERSONAL_LINKS, PUBLIC_REPORTS, I18N } from './data.js';
import { $, $$, initThemeToggle, initScrollUtilities, getSavedLang, saveLang } from './shared.js';

const state = {
  lang: getSavedLang(),
  filter: 'all',
};

function t(key) {
  return I18N[state.lang][key] ?? key;
}

function applyTranslations() {
  document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
  document.title =
    state.lang === 'zh'
      ? '公开报道与研学足迹 · M_zhuangshao'
      : 'Public Reports & Visits · M_zhuangshao';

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

  renderReports(false);
  renderLinksHub();
}

function createReportCard(report) {
  const article = document.createElement('article');
  article.className = 'report-card glass-surface';
  article.dataset.accent = report.accent;
  article.style.viewTransitionName = `report-${report.id}`;

  const meta = document.createElement('div');
  meta.className = 'report-meta';

  const time = document.createElement('time');
  time.className = 'report-date';
  time.dateTime = report.date.replaceAll('.', '-');
  time.textContent = report.date;

  const role = document.createElement('span');
  role.className = 'metric-pill';
  role.textContent = report.role[state.lang];

  const source = document.createElement('span');
  source.className = 'report-source';
  source.textContent = typeof report.source === 'object' ? report.source[state.lang] : report.source;

  meta.append(time, role, source);

  const h2 = document.createElement('h2');
  h2.className = 'report-card-title';
  const titleLink = document.createElement('a');
  titleLink.href = report.url;
  titleLink.target = '_blank';
  titleLink.rel = 'noopener noreferrer';
  titleLink.textContent = report.title[state.lang];
  h2.append(titleLink);

  const summary = document.createElement('p');
  summary.className = 'report-card-summary';
  summary.textContent = report.summary[state.lang];

  const footer = document.createElement('footer');
  footer.className = 'report-card-footer';

  const cta = document.createElement('a');
  cta.className = 'card-btn card-btn-inspect';
  cta.href = report.url;
  cta.target = '_blank';
  cta.rel = 'noopener noreferrer';
  cta.textContent = `${t('reportsReadOriginal')} ↗`;
  cta.setAttribute('aria-label', `${t('reportsReadOriginal')}: ${report.title[state.lang]}`);

  footer.append(cta);
  article.append(meta, h2, summary, footer);
  return article;
}

function renderReports(animate = true) {
  const list = $('#reports-list');
  const filtered =
    state.filter === 'all'
      ? PUBLIC_REPORTS
      : PUBLIC_REPORTS.filter((r) => r.category === state.filter);

  const updateDOM = () => {
    list.replaceChildren(...filtered.map(createReportCard));
  };

  if (animate && document.startViewTransition) {
    const vt = document.startViewTransition(updateDOM);
    vt.finished.catch(() => {});
  } else {
    updateDOM();
  }
}

function renderLinksHub() {
  const grid = $('#links-hub-grid');
  const cards = PERSONAL_LINKS.map((item) => {
    const a = document.createElement('a');
    a.className = 'link-hub-card glass-surface';
    a.href = item.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';

    const head = document.createElement('div');
    head.className = 'link-hub-head';

    const name = document.createElement('strong');
    name.textContent = item.label;

    const arrow = document.createElement('span');
    arrow.className = 'link-hub-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↗';

    head.append(name, arrow);

    const handle = document.createElement('p');
    handle.className = 'link-hub-handle';
    handle.textContent = item.handle;

    const desc = document.createElement('p');
    desc.className = 'link-hub-desc';
    desc.textContent = item.desc[state.lang];

    a.append(head, handle, desc);
    return a;
  });

  grid.replaceChildren(...cards);
}

initThemeToggle();
initScrollUtilities();

$('#lang-toggle').addEventListener('click', () => {
  state.lang = state.lang === 'zh' ? 'en' : 'zh';
  saveLang(state.lang);
  applyTranslations();
});

for (const btn of $$('.filter-btn')) {
  btn.addEventListener('click', () => {
    const next = btn.dataset.filter;
    if (next === state.filter) return;
    state.filter = next;
    for (const other of $$('.filter-btn')) {
      other.setAttribute('aria-pressed', String(other === btn));
    }
    renderReports(true);
  });
}

$('#footer-year').textContent = String(new Date().getFullYear());
applyTranslations();
