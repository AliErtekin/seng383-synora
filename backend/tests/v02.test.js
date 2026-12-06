const { family } = require('./helpers');
const { MAX_FILE_BYTES } = require('../src/routes/documents');

let f;
beforeEach(() => { f = family(); });
afterEach(() => { f.db.close(); });
const pdf = Buffer.from('%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF');
const observation = { observedOn: '2026-11-30', text: 'Read a short synthetic story.' };
function addTask(childId, due, area, status) {
  return Number(f.db.prepare(`INSERT INTO tasks (child_id, assigned_by_user_id, title, development_area, due_date, status)
    VALUES (?, ?, 'Synthetic task', ?, ?, ?)`).run(childId, f.ids.parent, area, due, status).lastInsertRowid);
}

describe('M5 observation ownership and editing', () => {
  test('a specialist creates and edits; parent can read and only the author can edit', async () => {
    const base = `/api/children/${f.childId}/observations`;
    const created = await f.as('teacher').post(base, observation).expect(201);
    const id = created.body.observation.id;
    expect(created.body.observation.editedAt).toBeNull();
    await f.as('parent').get(`${base}/${id}`).expect(200);
    await f.as('parent').post(base, observation).expect(403);
    await f.as('parent').patch(`${base}/${id}`, { text: 'No' }).expect(403);
    f.db.prepare('INSERT INTO specialist_links (child_id, specialist_user_id, specialist_type) VALUES (?, ?, ?)')
      .run(f.childId, f.ids.stranger, 'Teacher');
    await f.as('stranger').patch(`${base}/${id}`, { text: 'No' }).expect(403);
    const edited = await f.as('teacher').patch(`${base}/${id}`, { text: 'Finished the synthetic story.' }).expect(200);
    expect(edited.body.observation.editedAt).toMatch(/^\d{4}-/);
    expect(edited.body.observation.text).toBe('Finished the synthetic story.');
    expect((await f.as('parent').get(base)).body.observations).toHaveLength(1);
    for (const body of [{ text: '' }, { observedOn: '2026-02-30' }, { text: 'a'.repeat(4001) }]) {
      await f.as('teacher').patch(`${base}/${id}`, body).expect(400);
    }
    for (const body of [{}, { ...observation, observedOn: 'bad' }, { ...observation, text: 7 }]) {
      await f.as('teacher').post(base, body).expect(400);
    }
    await f.as('teacher').get(`${base}/bad`).expect(400);
    await f.as('teacher').patch(`${base}/bad`, observation).expect(400);
    await f.as('teacher').get(`${base}/999`).expect(404);
    await f.as('teacher').patch(`${base}/999`, observation).expect(404);
    await f.as('otherParent').get(`/api/children/${f.otherChildId}/observations/${id}`).expect(404);
  });
});

describe('M6 file validation and authorization', () => {
  test('uploads byte-detected types, lists metadata and returns the same bytes for view/download', async () => {
    const base = `/api/children/${f.childId}/documents`;
    const created = await f.as('parent').post(base).attach('file', pdf, { filename: 'exercise.pdf', contentType: 'text/plain' }).expect(201);
    const d = created.body.document;
    expect(d).toMatchObject({ name: 'exercise.pdf', type: 'application/pdf', uploader: { displayName: 'parent' } });
    expect((await f.as('teacher').get(base)).body.documents).toHaveLength(1);
    const content = await f.as('teacher').get(`${base}/${d.id}/content`).expect(200);
    expect(content.headers['content-type']).toContain('application/pdf');
    expect(content.headers['content-disposition']).toContain('inline;');
    expect(content.body).toEqual(pdf);
    expect((await f.as('parent').get(`${base}/${d.id}/content?download=true`)).headers['content-disposition']).toContain('attachment;');
    const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==', 'base64');
    await f.as('teacher').post(base).attach('file', image, 'synthetic.png').expect(201);
    await f.as('parent').post(base).attach('file', Buffer.from('<script>bad</script>'), 'fake.pdf').expect(415);
    await f.as('parent').post(base).expect(400);
    await f.as('parent').post(base).attach('file', Buffer.alloc(0), 'empty.pdf').expect(400);
    await f.as('parent').post(base).attach('other', pdf, 'wrong.pdf').expect(400);
    await f.as('parent').post(base).attach('file', Buffer.alloc(MAX_FILE_BYTES + 1, 1), 'large.pdf').expect(413);
    await f.as('parent').get(`${base}/bad/content`).expect(400);
    await f.as('parent').get(`${base}/999/content`).expect(404);
    await f.as('otherParent').get(`/api/children/${f.otherChildId}/documents/${d.id}/content`).expect(404);
    f.db.prepare('DELETE FROM specialist_links WHERE child_id = ?').run(f.childId);
    await f.as('teacher').get(`${base}/${d.id}/content`).expect(403);
  });
});

describe('M7 selected week and family isolation', () => {
  test('computes total and per-area rates, excludes Sunday before/Monday after and another child', async () => {
    addTask(f.childId, '2026-11-30', 'language', 'completed');
    addTask(f.childId, '2026-12-06', 'language', 'pending');
    addTask(f.childId, '2026-12-02', 'motor', 'completed');
    addTask(f.childId, '2026-11-29', 'motor', 'pending');
    addTask(f.childId, '2026-12-07', 'motor', 'pending');
    addTask(f.otherChildId, '2026-12-02', 'motor', 'pending');
    const r = await f.as('parent').get(`/api/children/${f.childId}/stats?weekStart=2026-11-30`).expect(200);
    expect(r.body).toMatchObject({ total: 3, completed: 2, percentage: 67 });
    expect(r.body.areas).toEqual([{ area: 'language', total: 2, completed: 1, percentage: 50 },
      { area: 'motor', total: 1, completed: 1, percentage: 100 }]);
    expect((await f.as('teacher').get(`/api/children/${f.childId}/stats?weekStart=2026-12-14`)).body)
      .toMatchObject({ total: 0, percentage: null, areas: [] });
    for (const week of ['', '2026-02-30', '2026-12-01']) {
      await f.as('parent').get(`/api/children/${f.childId}/stats?weekStart=${week}`).expect(400);
    }
  });
});

describe('M8 role, source, feedback and provider boundary', () => {
  test('separate role summaries include only selected child/week and source links work', async () => {
    const task = addTask(f.childId, '2026-12-01', 'language', 'completed');
    addTask(f.childId, '2026-12-07', 'motor', 'pending');
    addTask(f.otherChildId, '2026-12-01', 'motor', 'pending');
    const obs = await f.as('teacher').post(`/api/children/${f.childId}/observations`, observation);
    f.db.prepare('INSERT INTO events (child_id, created_by_user_id, title, starts_at) VALUES (?, ?, ?, ?)')
      .run(f.childId, f.ids.parent, 'At local Monday midnight', '2026-11-29T21:00:00.000Z');
    f.db.prepare('INSERT INTO events (child_id, created_by_user_id, title, starts_at) VALUES (?, ?, ?, ?)')
      .run(f.childId, f.ids.parent, 'Following week event', '2026-12-06T21:00:00.000Z');
    const base = `/api/children/${f.childId}/summaries`;
    const parent = (await f.as('parent').post(base, { weekStart: '2026-11-30', tz: 180 }).expect(201)).body.summary;
    expect(parent).toMatchObject({ provider: 'mock', readerRole: 'parent', label: 'AI-generated', feedback: null });
    expect(parent.text).toContain('Your weekly overview');
    expect(parent.text).not.toContain('Following week event');
    expect(parent.sources).toHaveLength(3);
    expect(parent.sources.map((s) => `${s.type}:${s.id}`)).toContain(`task:${task}`);
    expect(parent.sources.map((s) => `${s.type}:${s.id}`)).toContain(`observation:${obs.body.observation.id}`);
    for (const source of parent.sources) await f.as('parent').get(`/api${source.path}`).expect(200);
    const professional = (await f.as('teacher').post(base, { weekStart: '2026-11-30' })).body.summary;
    expect(professional.text).toContain('Specialist record review');
    expect(professional.text).toContain('[language]');
    const saved = await f.as('parent').put(`${base}/${parent.id}/feedback`, { feedback: 'helpful' }).expect(200);
    expect(saved.body.summary.feedback).toBe('helpful');
    expect((await f.as('parent').get(`${base}/${parent.id}`)).body.summary.feedback).toBe('helpful');
    await f.as('teacher').put(`${base}/${professional.id}/feedback`, { feedback: 'helpful' }).expect(403);
    await f.as('parent').put(`${base}/${professional.id}/feedback`, { feedback: 'helpful' }).expect(404);
    await f.as('parent').put(`${base}/${parent.id}/feedback`, { feedback: 'other' }).expect(400);
    await f.as('parent').put(`${base}/bad/feedback`, { feedback: 'helpful' }).expect(400);
    await f.as('parent').get(`${base}/bad`).expect(400);
    await f.as('teacher').get(`${base}/${parent.id}`).expect(404);
    for (const body of [{}, { weekStart: '2026-12-01' }, { weekStart: '2026-11-30', tz: 9999 }]) {
      await f.as('parent').post(base, body).expect(400);
    }
    const empty = (await f.as('parent').post(base, { weekStart: '2026-12-14' })).body.summary;
    expect(empty.sources).toEqual([]);
    expect(empty.text).toContain('No records');
  });

  test('rejects fabricated source IDs; rechecks a specialist link after awaiting provider', async () => {
    f.db.close();
    f = family({ summaryAdapter: async () => ({ provider: 'gemini', sourceIds: ['task:999999'] }) });
    const base = `/api/children/${f.childId}/summaries`;
    await f.as('parent').post(base, { weekStart: '2026-11-30' }).expect(503);
    expect(f.db.prepare('SELECT COUNT(*) AS n FROM ai_summaries').get().n).toBe(0);
    const { createApp } = require('../src/app');
    const request = require('supertest');
    const { signToken } = require('../src/auth');
    const app = createApp(f.db, { summaryAdapter: async () => {
      f.db.prepare('DELETE FROM specialist_links WHERE child_id = ?').run(f.childId);
      return { provider: 'mock', sourceIds: [] };
    } });
    await request(app).post(base).set('Authorization', `Bearer ${signToken({ id: f.ids.teacher, role: 'specialist' })}`)
      .send({ weekStart: '2026-11-30' }).expect(403);
  });
});

describe('every new child route enforces role and current membership', () => {
  test.each(['observations', 'documents', 'stats?weekStart=2026-11-30', 'summaries/1'])('%s', async (suffix) => {
    const url = `/api/children/${f.childId}/${suffix}`;
    await f.agent.get(url).expect(401);
    for (const who of ['child', 'otherParent', 'stranger']) await f.as(who).get(url).expect(403);
    f.db.prepare('DELETE FROM specialist_links WHERE child_id = ?').run(f.childId);
    await f.as('teacher').get(url).expect(403);
  });
});
