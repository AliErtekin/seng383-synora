const express = require('express');
const multer = require('multer');
const path = require('path');
const { requireSession, requireRole } = require('../auth');
const { requireChildAccess, parseId } = require('../access');

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const SELECT = `SELECT documents.id, child_id, file_name, mime_type, uploaded_at, uploaded_by_user_id,
  users.display_name AS uploader_name FROM documents JOIN users ON users.id = uploaded_by_user_id`;
function toDocument(r) {
  return { id: r.id, name: r.file_name, type: r.mime_type, uploadedAt: r.uploaded_at,
    uploader: { id: r.uploaded_by_user_id, displayName: r.uploader_name } };
}
function detectType(b) {
  if (b.subarray(0, 5).toString() === '%PDF-') return 'application/pdf';
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (b.length >= 3 && b[0] === 255 && b[1] === 216 && b[2] === 255) return 'image/jpeg';
  if (['GIF87a', 'GIF89a'].includes(b.subarray(0, 6).toString())) return 'image/gif';
  if (b.length >= 12 && b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  return null;
}

function documentsRouter(db) {
  const router = express.Router({ mergeParams: true });
  router.use(requireSession, requireRole('parent', 'specialist'), requireChildAccess(db));
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_FILE_BYTES, files: 1, fields: 0 } }).single('file');

  router.get('/', (req, res) => res.json({ documents: db.prepare(
    `${SELECT} WHERE child_id = ? ORDER BY uploaded_at DESC, documents.id DESC`
  ).all(req.child.id).map(toDocument) }));

  router.post('/', (req, res) => upload(req, res, (err) => {
    if (err) return res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400)
      .json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'File must be at most 5 MiB' : 'Upload one file using the file field' });
    if (!req.file || !req.file.size) return res.status(400).json({ error: 'A non-empty file is required' });
    const type = detectType(req.file.buffer);
    if (!type) return res.status(415).json({ error: 'Only PDF, PNG, JPEG, GIF or WebP files are accepted' });
    const name = path.basename(req.file.originalname.replace(/\\/g, '/')).replace(/[\x00-\x1f\x7f]/g, '').slice(0, 180) || 'document';
    const result = db.prepare(`INSERT INTO documents (child_id, uploaded_by_user_id, file_name, mime_type, contents, uploaded_at)
      VALUES (?, ?, ?, ?, ?, ?)`).run(req.child.id, req.user.id, name, type, req.file.buffer, new Date().toISOString());
    const row = db.prepare(`${SELECT} WHERE documents.id = ?`).get(result.lastInsertRowid);
    return res.status(201).json({ document: toDocument(row) });
  }));

  router.get('/:documentId/content', (req, res) => {
    const id = parseId(req.params.documentId);
    if (!id) return res.status(400).json({ error: 'Invalid document ID' });
    const row = db.prepare('SELECT * FROM documents WHERE id = ? AND child_id = ?').get(id, req.child.id);
    if (!row) return res.status(404).json({ error: 'Document not found' });
    const mode = req.query.download === 'true' ? 'attachment' : 'inline';
    res.set({ 'Content-Type': row.mime_type, 'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'none'; sandbox",
      'Content-Disposition': `${mode}; filename*=UTF-8''${encodeURIComponent(row.file_name)}` });
    return res.send(row.contents);
  });
  return router;
}

module.exports = { documentsRouter, detectType, MAX_FILE_BYTES };
