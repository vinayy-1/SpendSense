import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { escapeCsvCell, toCsv } = require('../src/utils/csv');
const { computeBudgetStatus } = require('../src/utils/budget');
const { isValidMonth, getMonthDateRange, getRecentMonths } = require('../src/utils/date');

describe('CSV utility', () => {
  it('escapes commas, quotes, and newlines safely', () => {
    expect(escapeCsvCell('Lunch, cafe')).toBe('"Lunch, cafe"');
    expect(escapeCsvCell('Note "urgent"')).toBe('"Note ""urgent"""');
    expect(escapeCsvCell('Line1\nLine2')).toBe('"Line1\nLine2"');
  });

  it('neutralizes spreadsheet formula injection', () => {
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell('+1+2')).toBe("'+1+2");
    expect(escapeCsvCell('-cmd')).toBe("'-cmd");
    expect(escapeCsvCell('@evil')).toBe("'@evil");
  });

  it('serializes rows to CSV with headers', () => {
    const csv = toCsv(
      [{ title: 'Coffee', amount: 4.5 }],
      [
        { label: 'Title', key: 'title' },
        { label: 'Amount', value: (r) => r.amount.toFixed(2) },
      ]
    );
    expect(csv).toBe('Title,Amount\r\nCoffee,4.50');
  });
});

describe('Budget status utility', () => {
  it('classifies spending as on_track below 80%', () => {
    const result = computeBudgetStatus(150, 300);
    expect(result.percentage).toBe(50);
    expect(result.remaining).toBe(150);
    expect(result.status).toBe('on_track');
  });

  it('classifies spending as warning between 80% and 99.9%', () => {
    const result = computeBudgetStatus(240, 300);
    expect(result.percentage).toBe(80);
    expect(result.status).toBe('warning');
  });

  it('classifies spending as exceeded at or above 100%', () => {
    const result = computeBudgetStatus(350, 300);
    expect(result.percentage).toBe(116.7);
    expect(result.remaining).toBe(-50);
    expect(result.status).toBe('exceeded');
  });
});

describe('Date utility', () => {
  it('validates YYYY-MM format strictly', () => {
    expect(isValidMonth('2026-04')).toBe(true);
    expect(isValidMonth('2026-13')).toBe(false);
    expect(isValidMonth('2026-00')).toBe(false);
    expect(isValidMonth('26-04')).toBe(false);
  });

  it('builds UTC inclusive start and exclusive end month bounds', () => {
    const { start, end } = getMonthDateRange('2026-12');
    expect(start.toISOString()).toBe('2026-12-01T00:00:00.000Z');
    expect(end.toISOString()).toBe('2027-01-01T00:00:00.000Z');
  });

  it('returns ordered recent months spanning year boundaries', () => {
    const months = getRecentMonths('2026-02', 4);
    expect(months.map((m) => m.key)).toEqual(['2025-11', '2025-12', '2026-01', '2026-02']);
  });
});
