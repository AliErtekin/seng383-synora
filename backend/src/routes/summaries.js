const express = require('express');
const { requireSession, requireRole } = require('../auth');
const { requireChildAccess, canAccessChild, parseId } = require('../access');
const { selectWeek } = require('../week');
const { generateSelection, validateSelection, renderSummary } = require('../summary');

function weeklyRecords(db, childId, week) {
  const tasks = db.prepare('SELECT * FROM tasks WHERE child_id = ? AND due_date >= ? AND due_date < ? ORDER BY due_date, id')
    .all(childId, week.weekStart, week.weekEnd).map((r) => ({ key: `task:${r.id}`, type: 'task', id: r.id,
      title: r.title, status: r.status, area: r.development_area, dueDate: r.due_date }));
  const events = db.prepare('SELECT * FROM events WHERE child_id = ? AND starts_at >= ? AND starts_at < ? ORDER BY starts_at, id')
    .all(childId, week.from, week.to).map((r) => ({ key: `event:${r.id}`, type: 'event', id: r.id, title: r.title, startsAt: r.starts_at }));
  const observations = db.prepare('SELECT * FROM observations WHERE child_id = ? AND observed_on >= ? AND observed_on < ? ORDER BY observed_on, id')
    .all(childId, week.weekStart, week.weekEnd).map((r) => ({ key: `observation:${r.id}`, type: 'observation', id: r.id,
      observedOn: r.observed_on, text: r.text }));
  return [...tasks, ...events, ...observations];
}

function toSummary(r) {
  return { id: r.id, weekStart: r.week_start, text: r.summary_text, sources: JSON.parse(r.source_refs_json),
    provider: r.provider, readerRole: r.reader_role, feedback: r.feedback, createdAt: r.created_at, label: 'AI-generated' };
}

function summariesRouter(db, adapter = generateSelection) {
  const router = express.Router({ mergeParams: true });
  router.use(requireSession, requireRole('parent', 'specialist'), requireChildAccess(db));
  const find = (req, id) => db.prepare('SELECT * FROM ai_summaries WHERE id = ? AND child_id = ? AND requested_by_user_id = ?')
    .get(id, req.child.id, req.user.id);

  router.post('/', async (req, res) => {
    const { weekStart, tz = 0 } = req.body || {};
    const week = selectWeek(weekStart, tz);
    if (week.error) return res.status(400).json({ error: week.error });
    const records = weeklyRecords(db, req.child.id, week);
    if (records.length > 500) return res.status(422).json({ error: 'Too many records for one summary' });
    try {
      const output = await adapter({ role: req.user.role, records });
      // A specialist may have been unlinked while awaiting the provider.
      const child = db.prepare('SELECT * FROM child_profiles WHERE id = ?').get(req.child.id);
      if (!child || !canAccessChild(db, req.user, child)) return res.status(403).json({ error: 'You do not have access to this child' });
      const selected = validateSelection(output, records);
      const sources = selected.map((r) => ({ type: r.type, id: r.id,
        label: `${r.type} #${r.id}`, path: `/children/${req.child.id}/${r.type === 'task' ? 'tasks' : r.type === 'event' ? 'events' : 'observations'}/${r.id}` }));
      const result = db.prepare(`INSERT INTO ai_summaries
        (child_id, requested_by_user_id, reader_role, week_start, summary_text, source_refs_json, provider, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(req.child.id, req.user.id, req.user.role, weekStart,
        renderSummary(req.user.role, selected, weekStart), JSON.stringify(sources), output.provider, new Date().toISOString());
      return res.status(201).json({ summary: toSummary(find(req, result.lastInsertRowid)) });
    } catch (err) {
      // Logged on the server only (never the API key); the client gets a generic message.
      if (process.env.NODE_ENV !== 'test') console.error(`AI summary failed: ${err.message}`);
      return res.status(503).json({ error: 'Summary unavailable. Check the backend AI configuration or try again.' });
    }
  });

  router.get('/:summaryId', (req, res) => {
    const id = parseId(req.params.summaryId);
    if (!id) return res.status(400).json({ error: 'Invalid summary ID' });
    const row = find(req, id);
    return row ? res.json({ summary: toSummary(row) }) : res.status(404).json({ error: 'Summary not found' });
  });

  router.put('/:summaryId/feedback', requireRole('parent'), (req, res) => {
    const id = parseId(req.params.summaryId);
    if (!id) return res.status(400).json({ error: 'Invalid summary ID' });
    if (!['helpful', 'incorrect'].includes(req.body?.feedback)) return res.status(400).json({ error: 'Feedback must be helpful or incorrect' });
    const row = find(req, id);
    if (!row) return res.status(404).json({ error: 'Summary not found' });
    db.prepare('UPDATE ai_summaries SET feedback = ? WHERE id = ?').run(req.body.feedback, id);
    return res.json({ summary: toSummary(find(req, id)) });
  });
  return router;
}

module.exports = { summariesRouter, weeklyRecords };
