/**
 * Calendar date utilities operating strictly in YYYY-MM-DD strings
 * to prevent UTC vs. local timezone off-by-one bugs.
 */

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function getLocalISODate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses a strict YYYY-MM-DD string and verifies it represents a real calendar date
 * (rejecting impossible dates such as 2026-02-30 or 2025-02-29).
 */
export function parseStrictISODate(
  value: string,
): { year: number; month: number; day: number } | null {
  const trimmed = value.trim();
  const match = ISO_DATE_RE.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const probe = new Date(year, month - 1, day);
  if (
    probe.getFullYear() !== year ||
    probe.getMonth() !== month - 1 ||
    probe.getDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

export function isValidISODate(value: string): boolean {
  return parseStrictISODate(value) !== null;
}

/**
 * Computes exact whole calendar days from `fromISO` to `toISO` (toISO - fromISO).
 * Uses UTC midnight timestamps so Daylight Saving Time transitions do not cause
 * 23-hour or 25-hour rounding errors.
 */
export function diffCalendarDays(fromISO: string, toISO: string): number {
  const from = parseStrictISODate(fromISO);
  const to = parseStrictISODate(toISO);
  if (!from || !to) return NaN;

  const fromUtc = Date.UTC(from.year, from.month - 1, from.day);
  const toUtc = Date.UTC(to.year, to.month - 1, to.day);
  const MS_PER_DAY = 86_400_000;
  return Math.round((toUtc - fromUtc) / MS_PER_DAY);
}

/**
 * Adds a signed integer number of calendar days to a YYYY-MM-DD string.
 */
export function addDaysISO(isoDate: string, deltaDays: number): string {
  const parsed = parseStrictISODate(isoDate);
  if (!parsed) {
    throw new Error(`Invalid ISO date: ${isoDate}`);
  }
  const utc = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + deltaDays));
  const year = utc.getUTCFullYear();
  const month = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const day = String(utc.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Checks whether `entryDateISO` falls within the rolling last 7 days:
 * [todayISO - 6 days, todayISO] inclusive.
 */
export function isWithinRolling7Days(entryDateISO: string, todayISO: string): boolean {
  const diff = diffCalendarDays(entryDateISO, todayISO);
  return Number.isFinite(diff) && diff >= 0 && diff <= 6;
}

export function formatReadableDate(isoDate: string, todayISO: string = getLocalISODate()): string {
  const parsed = parseStrictISODate(isoDate);
  if (!parsed) return isoDate;

  const diff = diffCalendarDays(isoDate, todayISO);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';

  const dateObj = new Date(parsed.year, parsed.month - 1, parsed.day);
  return dateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: parsed.year !== Number(todayISO.slice(0, 4)) ? 'numeric' : undefined,
  });
}
