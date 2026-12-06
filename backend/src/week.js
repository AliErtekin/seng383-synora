const { isValidDate } = require('./routes/events');

// Dates without times are local calendar dates. Events use the viewer's UTC offset.
function selectWeek(weekStart, tz = 0) {
  if (!isValidDate(weekStart) || new Date(`${weekStart}T00:00:00Z`).getUTCDay() !== 1) {
    return { error: 'weekStart must be a Monday in the form YYYY-MM-DD' };
  }
  if (!Number.isInteger(tz) || Math.abs(tz) > 840) return { error: 'Invalid UTC offset in minutes' };
  const start = Date.parse(`${weekStart}T00:00:00Z`);
  const end = start + 7 * 86400000;
  return {
    weekStart,
    weekEnd: new Date(end).toISOString().slice(0, 10),
    from: new Date(start - tz * 60000).toISOString(),
    to: new Date(end - tz * 60000).toISOString(),
  };
}

module.exports = { selectWeek };
