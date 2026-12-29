/**
 * Pure calendar-date math utilities (time-of-day & DST independent).
 * All calculations operate on integer UTC midnight timestamps.
 */

const MS_PER_DAY = 86_400_000;

const weekdayFormatter = new Intl.DateTimeFormat('de-DE', {
  weekday: 'long',
  timeZone: 'UTC',
});

const weekdayShortFormatter = new Intl.DateTimeFormat('de-DE', {
  weekday: 'short',
  timeZone: 'UTC',
});

const longDateFormatter = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const mediumDateFormatter = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
});

const compactDateFormatter = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const intFormatter = new Intl.NumberFormat('de-DE');

const decimalFormatter = new Intl.NumberFormat('de-DE', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/**
 * Parse a YYYY-MM-DD string into validated { year, month, day } parts (1-indexed month/day).
 */
export function parseISODate(isoStr) {
  if (typeof isoStr !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoStr.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

/**
 * Format { year, month, day } to YYYY-MM-DD.
 */
export function formatISODate(year, month, day) {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Return today's local calendar date as YYYY-MM-DD.
 */
export function getTodayISO(now = new Date()) {
  return formatISODate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/**
 * Convert validated ISO date string to UTC midnight Date object.
 */
export function toUTCDate(isoStr) {
  const parts = parseISODate(isoStr);
  if (!parts) return null;
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
}

/**
 * Number of days in a given month (month is 1..12).
 */
export function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Add calendar months to { year, month, day }, clamping day to the target month's length.
 */
function addMonthsClamped(parts, monthsToAdd) {
  const totalMonthIndex = parts.year * 12 + (parts.month - 1) + monthsToAdd;
  const targetYear = Math.floor(totalMonthIndex / 12);
  const targetMonth = ((totalMonthIndex % 12) + 12) % 12 + 1;
  const clampedDay = Math.min(parts.day, daysInMonth(targetYear, targetMonth));
  return { year: targetYear, month: targetMonth, day: clampedDay };
}

/**
 * Compute ISO 8601 calendar week number (1..53).
 */
export function getISOWeek(isoStr) {
  const date = toUTCDate(isoStr);
  if (!date) return null;
  const dayNum = date.getUTCDay() || 7; // Mon=1 .. Sun=7
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  return Math.ceil(((date - yearStart) / MS_PER_DAY + 1) / 7);
}

/**
 * Return formatted metadata for a single date.
 */
export function describeDate(isoStr) {
  const date = toUTCDate(isoStr);
  if (!date) return null;
  return {
    iso: isoStr,
    weekday: weekdayFormatter.format(date),
    weekdayShort: weekdayShortFormatter.format(date).replace(/\.$/, ''),
    long: longDateFormatter.format(date),
    medium: mediumDateFormatter.format(date),
    compact: compactDateFormatter.format(date),
    isoWeek: getISOWeek(isoStr),
  };
}

/**
 * Calculate difference between startISO and endISO (pure calendar days, no time of day).
 */
export function calculateDateDiff(startISO, endISO) {
  const startParts = parseISODate(startISO);
  const endParts = parseISODate(endISO);
  if (!startParts || !endParts) return null;

  const startUTC = Date.UTC(startParts.year, startParts.month - 1, startParts.day);
  const endUTC = Date.UTC(endParts.year, endParts.month - 1, endParts.day);

  const signedDays = Math.round((endUTC - startUTC) / MS_PER_DAY);
  const absDays = Math.abs(signedDays);
  const direction = signedDays > 0 ? 'future' : signedDays < 0 ? 'past' : 'same';

  const weeks = Math.floor(absDays / 7);
  const weekRemDays = absDays % 7;
  const decimalWeeks = absDays / 7;

  // Exact calendar months + remaining days between earlier and later date
  const earlier = signedDays >= 0 ? startParts : endParts;
  const later = signedDays >= 0 ? endParts : startParts;
  const laterUTC = Math.max(startUTC, endUTC);

  let totalMonths = (later.year - earlier.year) * 12 + (later.month - earlier.month);
  let anchor = addMonthsClamped(earlier, totalMonths);
  let anchorUTC = Date.UTC(anchor.year, anchor.month - 1, anchor.day);

  if (anchorUTC > laterUTC) {
    totalMonths -= 1;
    anchor = addMonthsClamped(earlier, totalMonths);
    anchorUTC = Date.UTC(anchor.year, anchor.month - 1, anchor.day);
  }

  const monthRemDays = Math.round((laterUTC - anchorUTC) / MS_PER_DAY);
  const years = Math.floor(totalMonths / 12);
  const monthsAfterYears = totalMonths % 12;

  return {
    start: describeDate(startISO),
    end: describeDate(endISO),
    signedDays,
    absDays,
    direction,
    weeks,
    weekRemDays,
    decimalWeeks,
    totalMonths,
    monthRemDays,
    years,
    monthsAfterYears,
  };
}

/**
 * Add (or subtract if negative) an integer number of days to startISO.
 */
export function addDaysToDate(startISO, deltaDays) {
  const startParts = parseISODate(startISO);
  if (!startParts || !Number.isFinite(deltaDays)) return null;

  const safeDelta = Math.trunc(deltaDays);
  const startUTC = Date.UTC(startParts.year, startParts.month - 1, startParts.day);
  const resultDate = new Date(startUTC + safeDelta * MS_PER_DAY);

  const year = resultDate.getUTCFullYear();
  if (year < 1 || year > 9999) return null;

  const resultISO = formatISODate(
    year,
    resultDate.getUTCMonth() + 1,
    resultDate.getUTCDate()
  );

  return {
    start: describeDate(startISO),
    result: describeDate(resultISO),
    deltaDays: safeDelta,
  };
}

/**
 * German formatting & pluralization helpers.
 */
export function formatInt(value) {
  return intFormatter.format(value);
}

export function formatDecimal(value) {
  return decimalFormatter.format(value);
}

export function pluralDe(count, singular, plural) {
  return count === 1 ? singular : plural;
}
