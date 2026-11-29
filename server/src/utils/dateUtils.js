/**
 * Return local calendar date formatted as YYYY-MM-DD.
 */
export function getTodayDateString(baseDate = new Date()) {
  const year = baseDate.getFullYear();
  const month = String(baseDate.getMonth() + 1).padStart(2, '0');
  const day = String(baseDate.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Return yesterday's local calendar date formatted as YYYY-MM-DD.
 */
export function getYesterdayDateString(baseDate = new Date()) {
  const d = new Date(baseDate);
  d.setDate(d.getDate() - 1);
  return getTodayDateString(d);
}

/**
 * Validate YYYY-MM-DD calendar date format and real date validity.
 */
export function isValidDateString(value) {
  if (typeof value !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}
