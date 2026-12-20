import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatMonthLabel, shiftMonth } from '../utils/format';

export default function MonthPicker({ month, onChange }) {
  return (
    <div className="month-picker" aria-label="Select month">
      <button
        type="button"
        className="btn-icon"
        onClick={() => onChange(shiftMonth(month, -1))}
        aria-label="Previous month"
      >
        <ChevronLeft size={16} />
      </button>
      <span className="month-picker-label">{formatMonthLabel(month)}</span>
      <button
        type="button"
        className="btn-icon"
        onClick={() => onChange(shiftMonth(month, 1))}
        aria-label="Next month"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
