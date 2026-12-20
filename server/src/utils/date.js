const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * Returns the current UTC month in YYYY-MM format.
 */
function getCurrentMonth() {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * Validates a YYYY-MM month string.
 */
function isValidMonth(monthStr) {
  return typeof monthStr === 'string' && MONTH_PATTERN.test(monthStr);
}

/**
 * Given a YYYY-MM string, returns inclusive start Date and exclusive end Date in UTC.
 */
function getMonthDateRange(monthStr) {
  const safeMonth = isValidMonth(monthStr) ? monthStr : getCurrentMonth();
  const [yearStr, monthPart] = safeMonth.split('-');
  const year = Number(yearStr);
  const monthIndex = Number(monthPart) - 1;

  const start = new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, monthIndex + 1, 1, 0, 0, 0, 0));

  return { month: safeMonth, start, end };
}

/**
 * Returns an array of the last `count` months (inclusive) ending at `endMonth`.
 */
function getRecentMonths(endMonth, count = 6) {
  const safeMonth = isValidMonth(endMonth) ? endMonth : getCurrentMonth();
  const [yearStr, monthPart] = safeMonth.split('-');
  const endYear = Number(yearStr);
  const endMonthIndex = Number(monthPart) - 1;

  const months = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(endYear, endMonthIndex - i, 1));
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const label = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
    months.push({ key: `${y}-${m}`, label: `${label} ${String(y).slice(-2)}` });
  }
  return months;
}

module.exports = {
  getCurrentMonth,
  isValidMonth,
  getMonthDateRange,
  getRecentMonths,
};
