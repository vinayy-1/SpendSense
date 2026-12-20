const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/**
 * Escapes a single CSV cell value and neutralizes spreadsheet formula injection.
 */
function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  let text = String(value);
  if (FORMULA_PREFIX.test(text)) {
    text = `'${text}`;
  }
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * Serializes an array of objects to CSV using an ordered column specification.
 */
function toCsv(rows, columns) {
  const header = columns.map((col) => escapeCsvCell(col.label)).join(',');
  const lines = rows.map((row) =>
    columns.map((col) => escapeCsvCell(typeof col.value === 'function' ? col.value(row) : row[col.key])).join(',')
  );
  return [header, ...lines].join('\r\n');
}

module.exports = { escapeCsvCell, toCsv };
