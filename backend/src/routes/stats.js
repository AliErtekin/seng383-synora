const express = require('express');
const { requireSession, requireRole } = require('../auth');
const { requireChildAccess } = require('../access');
const { selectWeek } = require('../week');

function completion(rows) {
  const total = rows.length;
  const completed = rows.filter((r) => r.status === 'completed').length;
  return { total, completed, percentage: total ? Math.round(completed * 100 / total) : null };
}

function statsRouter(db) {
  const router = express.Router({ mergeParams: true });
  router.use(requireSession, requireRole('parent', 'specialist'), requireChildAccess(db));
  router.get('/', (req, res) => {
    const week = selectWeek(req.query.weekStart);
    if (week.error) return res.status(400).json({ error: week.error });
    const tasks = db.prepare('SELECT status, development_area FROM tasks WHERE child_id = ? AND due_date >= ? AND due_date < ?')
      .all(req.child.id, week.weekStart, week.weekEnd);
    const areas = [...new Set(tasks.map((t) => t.development_area))].sort();
    return res.json({ weekStart: week.weekStart, weekEnd: week.weekEnd, ...completion(tasks),
      areas: areas.map((area) => ({ area, ...completion(tasks.filter((t) => t.development_area === area)) })) });
  });
  return router;
}

module.exports = { statsRouter };
