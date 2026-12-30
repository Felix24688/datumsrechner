import {
  addDaysToDate,
  calculateDateDiff,
  daysInMonth,
  describeDate,
  formatDecimal,
  formatISODate,
  formatInt,
  getTodayISO,
  parseISODate,
  pluralDe,
} from './date-math.js';

// State
let currentMode = 'diff';
let addSign = 1; // 1 = addieren, -1 = subtrahieren
let lastDiffCopyText = '';
let lastAddCopyText = '';
let lastKnownToday = getTodayISO();
let swRegistration = null;

// Elements — Header, Tabs & Footer
const headerTodayEl = document.getElementById('header-today');
const modeSwitchEl = document.querySelector('.mode-switch');
const tabDiffEl = document.getElementById('tab-diff');
const tabAddEl = document.getElementById('tab-add');
const panelDiffEl = document.getElementById('panel-diff');
const panelAddEl = document.getElementById('panel-add');
const appRefreshBtn = document.getElementById('app-refresh');
const appRefreshLabelEl = document.getElementById('app-refresh-label');
const appRefreshStatusEl = document.getElementById('app-refresh-status');

// Elements — Mode 1 (Diff)
const diffStartEl = document.getElementById('diff-start');
const diffEndEl = document.getElementById('diff-end');
const diffStartWeekdayEl = document.getElementById('diff-start-weekday');
const diffEndWeekdayEl = document.getElementById('diff-end-weekday');
const diffStartTodayBtn = document.getElementById('diff-start-today');
const diffEndClearBtn = document.getElementById('diff-end-clear');
const diffSwapBtn = document.getElementById('diff-swap');
const diffEmptyEl = document.getElementById('diff-empty');
const diffOutputEl = document.getElementById('diff-output');
const diffDirectionEl = document.getElementById('diff-direction');
const diffDaysValueEl = document.getElementById('diff-days-value');
const diffDaysUnitEl = document.getElementById('diff-days-unit');
const diffWeeksValueEl = document.getElementById('diff-weeks-value');
const diffWeeksSubEl = document.getElementById('diff-weeks-sub');
const diffMonthsValueEl = document.getElementById('diff-months-value');
const diffMonthsSubEl = document.getElementById('diff-months-sub');
const diffSummaryStartDayEl = document.getElementById('diff-summary-start-day');
const diffSummaryStartDateEl = document.getElementById('diff-summary-start-date');
const diffSummaryEndDayEl = document.getElementById('diff-summary-end-day');
const diffSummaryEndDateEl = document.getElementById('diff-summary-end-date');
const diffCopyBtn = document.getElementById('diff-copy');

// Elements — Mode 2 (Add Days)
const addStartEl = document.getElementById('add-start');
const addStartWeekdayEl = document.getElementById('add-start-weekday');
const addStartTodayBtn = document.getElementById('add-start-today');
const addDaysEl = document.getElementById('add-days');
const addSignPrefixEl = document.getElementById('add-sign-prefix');
const signPlusBtn = document.getElementById('sign-plus');
const signMinusBtn = document.getElementById('sign-minus');
const addEmptyEl = document.getElementById('add-empty');
const addOutputEl = document.getElementById('add-output');
const addSummaryLabelEl = document.getElementById('add-summary-label');
const addResultWeekdayEl = document.getElementById('add-result-weekday');
const addResultDateEl = document.getElementById('add-result-date');
const addResultKwEl = document.getElementById('add-result-kw');
const addResultWeeksEl = document.getElementById('add-result-weeks');
const addSummaryStartDayEl = document.getElementById('add-summary-start-day');
const addSummaryStartDateEl = document.getElementById('add-summary-start-date');
const addSummaryDeltaEl = document.getElementById('add-summary-delta');
const addSummaryEndDayEl = document.getElementById('add-summary-end-day');
const addSummaryEndDateEl = document.getElementById('add-summary-end-date');
const addCopyBtn = document.getElementById('add-copy');

const quickTargetButtons = document.querySelectorAll('[data-quick-target]');
const quickDaysButtons = document.querySelectorAll('[data-quick-days]');

/**
 * Render formatted weekday readout beneath a date input.
 */
function renderWeekdayReadout(el, isoStr, placeholderText) {
  const info = describeDate(isoStr);
  if (!info) {
    el.classList.add('is-placeholder');
    el.textContent = placeholderText;
    return;
  }
  el.classList.remove('is-placeholder');
  el.innerHTML = '';

  const mainText = document.createTextNode(`${info.weekday}, ${info.long} `);
  const kwSpan = document.createElement('span');
  kwSpan.className = 'kw-badge';
  kwSpan.textContent = `· KW ${info.isoWeek}`;

  el.append(mainText, kwSpan);
}

/**
 * Update header "Today" readout.
 */
function updateHeaderToday() {
  const todayISO = getTodayISO();
  const info = describeDate(todayISO);
  if (info) {
    headerTodayEl.dateTime = todayISO;
    headerTodayEl.textContent = `${info.weekdayShort}, ${info.compact}`;
  }
}

/**
 * Switch active mode ('diff' | 'add').
 */
function setMode(mode) {
  currentMode = mode;
  const isAdd = mode === 'add';

  modeSwitchEl.classList.toggle('is-add', isAdd);

  tabDiffEl.classList.toggle('is-active', !isAdd);
  tabDiffEl.setAttribute('aria-selected', String(!isAdd));
  panelDiffEl.hidden = isAdd;
  panelDiffEl.classList.toggle('is-active', !isAdd);

  tabAddEl.classList.toggle('is-active', isAdd);
  tabAddEl.setAttribute('aria-selected', String(isAdd));
  panelAddEl.hidden = !isAdd;
  panelAddEl.classList.toggle('is-active', isAdd);
}

/**
 * Update Mode 1: Date Difference
 */
function updateDiffView() {
  const todayISO = getTodayISO();
  const startISO = diffStartEl.value;
  const endISO = diffEndEl.value;

  renderWeekdayReadout(diffStartWeekdayEl, startISO, 'Startdatum auswählen');
  renderWeekdayReadout(diffEndWeekdayEl, endISO, 'Zieldatum auswählen');

  diffStartTodayBtn.hidden = startISO === todayISO;
  diffEndClearBtn.hidden = !endISO;

  const diff = calculateDateDiff(startISO, endISO);
  if (!diff) {
    diffEmptyEl.hidden = false;
    diffOutputEl.hidden = true;
    lastDiffCopyText = '';
    return;
  }

  diffEmptyEl.hidden = true;
  diffOutputEl.hidden = false;

  // Direction label
  diffDirectionEl.className = 'direction-label';
  if (diff.direction === 'future') {
    diffDirectionEl.classList.add('is-future');
    diffDirectionEl.textContent =
      startISO === todayISO ? 'In der Zukunft' : 'Später als Startdatum';
  } else if (diff.direction === 'past') {
    diffDirectionEl.classList.add('is-past');
    diffDirectionEl.textContent =
      startISO === todayISO ? 'In der Vergangenheit' : 'Vor dem Startdatum';
  } else {
    diffDirectionEl.textContent = 'Gleicher Tag';
  }

  // Hero Days
  diffDaysValueEl.textContent = formatInt(diff.absDays);
  diffDaysUnitEl.textContent = pluralDe(diff.absDays, 'Tag', 'Tage');

  // Weeks breakdown
  if (diff.weeks === 0) {
    diffWeeksValueEl.textContent =
      diff.absDays === 0
        ? '0 Wochen'
        : `${formatDecimal(diff.decimalWeeks)} Wochen`;
    diffWeeksSubEl.textContent =
      diff.absDays === 0 ? '' : `unter 1 Woche (${diff.absDays} ${pluralDe(diff.absDays, 'Tag', 'Tage')})`;
  } else if (diff.weekRemDays === 0) {
    diffWeeksValueEl.textContent = `${formatInt(diff.weeks)} ${pluralDe(diff.weeks, 'Woche', 'Wochen')}`;
    diffWeeksSubEl.textContent = 'exakt volle Wochen';
  } else {
    diffWeeksValueEl.textContent = `${formatInt(diff.weeks)} ${pluralDe(diff.weeks, 'Wo.', 'Wo.')}, ${diff.weekRemDays} ${pluralDe(diff.weekRemDays, 'Tag', 'Tage')}`;
    diffWeeksSubEl.textContent = `≈ ${formatDecimal(diff.decimalWeeks)} Wochen gesamt`;
  }

  // Months breakdown (exact calendar months + remaining days)
  if (diff.totalMonths === 0) {
    diffMonthsValueEl.textContent = '0 Monate';
    diffMonthsSubEl.textContent =
      diff.absDays === 0
        ? ''
        : `${diff.monthRemDays} ${pluralDe(diff.monthRemDays, 'Tag', 'Tage')}`;
  } else if (diff.monthRemDays === 0) {
    diffMonthsValueEl.textContent = `${formatInt(diff.totalMonths)} ${pluralDe(diff.totalMonths, 'Monat', 'Monate')}`;
    diffMonthsSubEl.textContent =
      diff.years >= 1
        ? formatYearsMonths(diff.years, diff.monthsAfterYears, 0)
        : 'exakt volle Kalendermonate';
  } else {
    diffMonthsValueEl.textContent = `${formatInt(diff.totalMonths)} ${pluralDe(diff.totalMonths, 'Monat', 'Monate')}, ${diff.monthRemDays} ${pluralDe(diff.monthRemDays, 'Tag', 'Tage')}`;
    diffMonthsSubEl.textContent =
      diff.years >= 1
        ? formatYearsMonths(diff.years, diff.monthsAfterYears, diff.monthRemDays)
        : '';
  }

  // Span summary with weekdays
  diffSummaryStartDayEl.textContent = diff.start.weekday;
  diffSummaryStartDateEl.textContent = diff.start.medium;
  diffSummaryEndDayEl.textContent = diff.end.weekday;
  diffSummaryEndDateEl.textContent = diff.end.medium;

  // Clipboard text
  const daysStr = `${formatInt(diff.absDays)} ${pluralDe(diff.absDays, 'Tag', 'Tage')}`;
  const weeksStr =
    diff.weekRemDays === 0
      ? `${formatInt(diff.weeks)} ${pluralDe(diff.weeks, 'Woche', 'Wochen')}`
      : `${formatInt(diff.weeks)} ${pluralDe(diff.weeks, 'Woche', 'Wochen')}, ${diff.weekRemDays} ${pluralDe(diff.weekRemDays, 'Tag', 'Tage')}`;
  const monthsStr =
    diff.monthRemDays === 0
      ? `${formatInt(diff.totalMonths)} ${pluralDe(diff.totalMonths, 'Monat', 'Monate')}`
      : `${formatInt(diff.totalMonths)} ${pluralDe(diff.totalMonths, 'Monat', 'Monate')}, ${diff.monthRemDays} ${pluralDe(diff.monthRemDays, 'Tag', 'Tage')}`;

  lastDiffCopyText = `${diff.start.weekday}, ${diff.start.medium} → ${diff.end.weekday}, ${diff.end.medium}: ${daysStr} (${weeksStr} / ${monthsStr})`;
}

function formatYearsMonths(years, months, days) {
  const parts = [`${formatInt(years)} ${pluralDe(years, 'Jahr', 'Jahre')}`];
  if (months > 0) {
    parts.push(`${months} ${pluralDe(months, 'Monat', 'Monate')}`);
  }
  if (days > 0) {
    parts.push(`${days} ${pluralDe(days, 'Tag', 'Tage')}`);
  }
  return parts.join(', ');
}

/**
 * Update Mode 2: Add/Subtract Days
 */
function updateAddView() {
  const todayISO = getTodayISO();
  const startISO = addStartEl.value;
  const rawDays = addDaysEl.value.trim();

  renderWeekdayReadout(addStartWeekdayEl, startISO, 'Ausgangsdatum auswählen');
  addStartTodayBtn.hidden = startISO === todayISO;

  // Sync active chip state
  quickDaysButtons.forEach((btn) => {
    btn.classList.toggle('is-selected', rawDays !== '' && btn.dataset.quickDays === rawDays);
  });

  if (!startISO || rawDays === '') {
    addEmptyEl.hidden = false;
    addOutputEl.hidden = true;
    lastAddCopyText = '';
    return;
  }

  const parsedAbs = Number(rawDays);
  if (!Number.isFinite(parsedAbs) || parsedAbs < 0 || parsedAbs > 365000) {
    addEmptyEl.hidden = false;
    addOutputEl.hidden = true;
    lastAddCopyText = '';
    return;
  }

  const signedDelta = Math.trunc(parsedAbs) * addSign;
  const calc = addDaysToDate(startISO, signedDelta);
  if (!calc) {
    addEmptyEl.hidden = false;
    addOutputEl.hidden = true;
    lastAddCopyText = '';
    return;
  }

  addEmptyEl.hidden = true;
  addOutputEl.hidden = false;

  const absDelta = Math.abs(calc.deltaDays);
  const signChar = calc.deltaDays < 0 ? '−' : '+';

  addSummaryLabelEl.className = 'direction-label';
  if (calc.deltaDays > 0) {
    addSummaryLabelEl.classList.add('is-future');
    addSummaryLabelEl.textContent = 'Ergebnisdatum';
  } else if (calc.deltaDays < 0) {
    addSummaryLabelEl.classList.add('is-past');
    addSummaryLabelEl.textContent = 'Ergebnisdatum (zurückgerechnet)';
  } else {
    addSummaryLabelEl.textContent = 'Unverändertes Datum';
  }

  addResultWeekdayEl.textContent = calc.result.weekday;
  addResultDateEl.textContent = calc.result.long;

  addResultKwEl.textContent = `Kalenderwoche ${calc.result.isoWeek}`;
  const fullWeeks = Math.floor(absDelta / 7);
  const remDays = absDelta % 7;
  if (absDelta === 0) {
    addResultWeeksEl.textContent = '0 Tage Differenz';
  } else if (fullWeeks === 0) {
    addResultWeeksEl.textContent = `${absDelta} ${pluralDe(absDelta, 'Tag', 'Tage')}`;
  } else if (remDays === 0) {
    addResultWeeksEl.textContent = `${formatInt(fullWeeks)} ${pluralDe(fullWeeks, 'Woche', 'Wochen')}`;
  } else {
    addResultWeeksEl.textContent = `${formatInt(fullWeeks)} ${pluralDe(fullWeeks, 'Wo.', 'Wo.')}, ${remDays} ${pluralDe(remDays, 'Tag', 'Tage')}`;
  }

  addSummaryStartDayEl.textContent = calc.start.weekday;
  addSummaryStartDateEl.textContent = calc.start.medium;
  addSummaryDeltaEl.textContent = `${signChar}${formatInt(absDelta)} ${pluralDe(absDelta, 'Tag', 'Tage')}`;
  addSummaryDeltaEl.classList.toggle('is-minus', calc.deltaDays < 0);
  addSummaryEndDayEl.textContent = calc.result.weekday;
  addSummaryEndDateEl.textContent = calc.result.medium;

  lastAddCopyText = `${calc.result.weekday}, ${calc.result.long} (KW ${calc.result.isoWeek})`;
}

/**
 * Update +/- sign in Mode 2
 */
function setAddSign(sign) {
  addSign = sign;
  const isMinus = sign < 0;

  signPlusBtn.classList.toggle('is-active', !isMinus);
  signPlusBtn.setAttribute('aria-pressed', String(!isMinus));
  signMinusBtn.classList.toggle('is-active', isMinus);
  signMinusBtn.setAttribute('aria-pressed', String(isMinus));

  addSignPrefixEl.textContent = isMinus ? '−' : '+';
  addSignPrefixEl.classList.toggle('is-minus', isMinus);

  updateAddView();
}

/**
 * Copy helper with brief button confirmation
 */
async function copyWithFeedback(button, text) {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.setAttribute('readonly', '');
    temp.style.position = 'fixed';
    temp.style.opacity = '0';
    document.body.appendChild(temp);
    temp.select();
    document.execCommand('copy');
    temp.remove();
  }

  const label = button.querySelector('span');
  const original = label.textContent;
  button.classList.add('is-copied');
  label.textContent = 'Kopiert';
  window.setTimeout(() => {
    button.classList.remove('is-copied');
    label.textContent = original;
  }, 1600);
}

/**
 * Quick target presets for Mode 1 empty state
 */
function applyQuickTarget(preset) {
  const baseISO = diffStartEl.value || getTodayISO();
  const base = parseISODate(baseISO);
  if (!base) return;

  if (preset === 'month-end') {
    const lastDay = daysInMonth(base.year, base.month);
    diffEndEl.value = formatISODate(base.year, base.month, lastDay);
  } else if (preset === 'year-end') {
    diffEndEl.value = formatISODate(base.year, 12, 31);
  } else if (preset.startsWith('+')) {
    const days = Number(preset.slice(1));
    const calc = addDaysToDate(baseISO, days);
    if (calc) diffEndEl.value = calc.result.iso;
  }

  updateDiffView();
}

/**
 * Wire up event listeners
 */
function initEvents() {
  tabDiffEl.addEventListener('click', () => setMode('diff'));
  tabAddEl.addEventListener('click', () => setMode('add'));

  // Keyboard navigation between tabs
  modeSwitchEl.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const nextMode = currentMode === 'diff' ? 'add' : 'diff';
      setMode(nextMode);
      (nextMode === 'diff' ? tabDiffEl : tabAddEl).focus();
    }
  });

  // Mode 1 inputs
  diffStartEl.addEventListener('input', updateDiffView);
  diffStartEl.addEventListener('change', updateDiffView);
  diffEndEl.addEventListener('input', updateDiffView);
  diffEndEl.addEventListener('change', updateDiffView);

  diffStartTodayBtn.addEventListener('click', () => {
    diffStartEl.value = getTodayISO();
    updateDiffView();
  });

  diffEndClearBtn.addEventListener('click', () => {
    diffEndEl.value = '';
    updateDiffView();
    diffEndEl.focus();
  });

  diffSwapBtn.addEventListener('click', () => {
    const prevStart = diffStartEl.value;
    const prevEnd = diffEndEl.value;
    if (!prevEnd) {
      diffEndEl.focus();
      return;
    }
    diffStartEl.value = prevEnd;
    diffEndEl.value = prevStart;
    updateDiffView();
  });

  quickTargetButtons.forEach((btn) => {
    btn.addEventListener('click', () => applyQuickTarget(btn.dataset.quickTarget));
  });

  diffCopyBtn.addEventListener('click', () =>
    copyWithFeedback(diffCopyBtn, lastDiffCopyText)
  );

  // Mode 2 inputs
  addStartEl.addEventListener('input', updateAddView);
  addStartEl.addEventListener('change', updateAddView);
  addDaysEl.addEventListener('input', () => {
    // Allow users typing a leading minus to automatically switch to subtract mode
    if (addDaysEl.value.startsWith('-')) {
      addDaysEl.value = addDaysEl.value.replace('-', '');
      setAddSign(-1);
      return;
    }
    updateAddView();
  });

  addStartTodayBtn.addEventListener('click', () => {
    addStartEl.value = getTodayISO();
    updateAddView();
  });

  signPlusBtn.addEventListener('click', () => setAddSign(1));
  signMinusBtn.addEventListener('click', () => setAddSign(-1));

  quickDaysButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      addDaysEl.value = btn.dataset.quickDays;
      updateAddView();
    });
  });

  addCopyBtn.addEventListener('click', () =>
    copyWithFeedback(addCopyBtn, lastAddCopyText)
  );

  if (appRefreshBtn) {
    appRefreshBtn.addEventListener('click', refreshApp);
  }

  // Refresh "today" if the installed PWA stays open past midnight
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    const nowToday = getTodayISO();
    if (nowToday !== lastKnownToday) {
      const prevToday = lastKnownToday;
      lastKnownToday = nowToday;
      updateHeaderToday();
      if (diffStartEl.value === prevToday) diffStartEl.value = nowToday;
      if (addStartEl.value === prevToday) addStartEl.value = nowToday;
      updateDiffView();
      updateAddView();
    }
  });
}

/**
 * Mark the refresh button when a newer Service Worker is waiting
 */
function markUpdateAvailable() {
  if (!appRefreshBtn || !appRefreshLabelEl) return;
  appRefreshBtn.classList.add('has-update');
  appRefreshLabelEl.textContent = 'Update verfügbar – aktualisieren';
}

/**
 * Safely check for updates, clear stale PWA caches when online, and reload the app
 */
async function refreshApp() {
  if (!appRefreshBtn || appRefreshBtn.disabled) return;

  appRefreshBtn.disabled = true;
  appRefreshBtn.classList.add('is-loading');
  if (appRefreshStatusEl) appRefreshStatusEl.textContent = '';
  if (appRefreshLabelEl) appRefreshLabelEl.textContent = 'Aktualisiere…';

  try {
    // Verify network reachability before clearing caches so offline mode never breaks
    if (!navigator.onLine) {
      throw new Error('offline');
    }

    const probe = await fetch(`./manifest.webmanifest?refresh=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!probe.ok) {
      throw new Error('network');
    }

    if (swRegistration) {
      await swRegistration.update().catch(() => {});
      if (swRegistration.waiting) {
        swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
    }

    if ('caches' in window) {
      const cacheNames = await caches.keys();
      await Promise.all(cacheNames.map((name) => caches.delete(name)));
    }

    window.location.reload();
  } catch {
    appRefreshBtn.disabled = false;
    appRefreshBtn.classList.remove('is-loading');
    if (appRefreshLabelEl) appRefreshLabelEl.textContent = 'App aktualisieren';
    if (appRefreshStatusEl) {
      appRefreshStatusEl.textContent = 'Offline – Aktualisierung gerade nicht möglich';
      window.setTimeout(() => {
        if (appRefreshStatusEl) appRefreshStatusEl.textContent = '';
      }, 3500);
    }
  }
}

/**
 * Register PWA Service Worker and listen for updates
 */
function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;

  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js');
      swRegistration = reg;

      if (reg.waiting) {
        markUpdateAvailable();
      }

      reg.addEventListener('updatefound', () => {
        const installing = reg.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (
            installing.state === 'installed' &&
            navigator.serviceWorker.controller
          ) {
            markUpdateAvailable();
          }
        });
      });
    } catch (err) {
      console.warn('Service Worker Registrierung fehlgeschlagen:', err);
    }
  });
}

/**
 * Boot application
 */
function init() {
  const todayISO = getTodayISO();
  lastKnownToday = todayISO;

  updateHeaderToday();
  diffStartEl.value = todayISO;
  addStartEl.value = todayISO;

  initEvents();
  updateDiffView();
  updateAddView();
  registerServiceWorker();
}

init();
