import React from 'react';
import { addDays } from '../dates.js';
import { toDateString } from '../dates.js';

export default function WeekPicker({ week, onChange, disabled = false }) {
  function move(days) { onChange(toDateString(addDays(new Date(`${week}T12:00:00`), days))); }
  return <div className="week-nav">
    <button className="secondary" disabled={disabled || !week} type="button" aria-label="Previous week" onClick={() => move(-7)}>‹</button>
    <label>Week starting (Monday)<input disabled={disabled} type="date" value={week} onChange={(e) => onChange(e.target.value)} /></label>
    <button className="secondary" disabled={disabled || !week} type="button" aria-label="Next week" onClick={() => move(7)}>›</button>
  </div>;
}
