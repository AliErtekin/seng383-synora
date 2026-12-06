const express = require('express');
const { requireSession, requireRole } = require('../auth');
const { requireChildAccess, parseId } = require('../access');
const { isValidDate } = require('./events');

const SELECT = `SELECT observations.*, users.display_name AS author_name
  FROM observations JOIN users ON users.id = observations.author_user_id`;
function toObservation(r) {
  return { id: r.id, observedOn: r.observed_on, text: r.text, editedAt: r.edited_at,
    author: { id: r.author_user_id, displayName: r.author_name } };
}

function observationsRouter(db) {
  const router = express.Router({ mergeParams: true });
  router.use(requireSession, requireRole('parent', 'specialist'), requireChildAccess(db));
  const find = (childId, id) => db.prepare(`${SELECT} WHERE observations.child_id = ? AND observations.id = ?`).get(childId, id);

  router.get('/', (req, res) => res.json({ observations: db.prepare(
    `${SELECT} WHERE child_id = ? ORDER BY observed_on DESC, observations.id DESC`
  ).all(req.child.id).map(toObservation) }));

  router.get('/:observationId', (req, res) => {
    const id = parseId(req.params.observationId);
    if (!id) return res.status(400).json({ error: 'Invalid observation ID' });
    const row = find(req.child.id, id);
    return row ? res.json({ observation: toObservation(row) }) : res.status(404).json({ error: 'Observation not found' });
  });

  router.post('/', requireRole('specialist'), (req, res) => {
    const { observedOn, text } = req.body || {};
    if (!isValidDate(observedOn) || typeof text !== 'string' || !text.trim() || text.length > 4000) {
      return res.status(400).json({ error: 'A valid observation date and text (1–4000 characters) are required' });
    }
    const result = db.prepare('INSERT INTO observations (child_id, author_user_id, observed_on, text) VALUES (?, ?, ?, ?)')
      .run(req.child.id, req.user.id, observedOn, text.trim());
    return res.status(201).json({ observation: toObservation(find(req.child.id, result.lastInsertRowid)) });
  });

  router.patch('/:observationId', requireRole('specialist'), (req, res) => {
    const id = parseId(req.params.observationId);
    if (!id) return res.status(400).json({ error: 'Invalid observation ID' });
    const row = find(req.child.id, id);
    if (!row) return res.status(404).json({ error: 'Observation not found' });
    if (row.author_user_id !== req.user.id) return res.status(403).json({ error: 'Only the author can edit this observation' });
    const { observedOn = row.observed_on, text = row.text } = req.body || {};
    if (!isValidDate(observedOn) || typeof text !== 'string' || !text.trim() || text.length > 4000) {
      return res.status(400).json({ error: 'A valid observation date and text (1–4000 characters) are required' });
    }
    db.prepare('UPDATE observations SET observed_on = ?, text = ?, edited_at = ? WHERE id = ?')
      .run(observedOn, text.trim(), new Date().toISOString(), id);
    return res.json({ observation: toObservation(find(req.child.id, id)) });
  });
  return router;
}

module.exports = { observationsRouter };
