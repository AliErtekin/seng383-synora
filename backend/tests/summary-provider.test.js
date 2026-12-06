const { generateSelection, validateSelection, renderSummary, PROMPTS } = require('../src/summary');
const { detectType } = require('../src/routes/documents');

const records = [{ key: 'task:1', id: 1, type: 'task', title: 'Read a story', status: 'completed', area: 'language', dueDate: '2026-12-01' }];
const original = { key: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL };
afterEach(() => {
  for (const [name, value] of [['GEMINI_API_KEY', original.key], ['GEMINI_MODEL', original.model]]) {
    if (value === undefined) delete process.env[name]; else process.env[name] = value;
  }
});

test('Gemini receives the correct role prompt and only the caller-supplied records; key is sent in a header', async () => {
  process.env.GEMINI_API_KEY = 'test-not-a-real-key'; process.env.GEMINI_MODEL = 'configured-test-model';
  for (const role of ['parent', 'specialist']) {
    const fetchImpl = jest.fn(async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '{"sourceIds":["task:1"]}' }] } }] }) }));
    const output = await generateSelection({ role, records, mode: 'gemini', fetchImpl });
    expect(validateSelection(output, records)).toEqual(records);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/models/configured-test-model:generateContent');
    expect(init.headers['x-goog-api-key']).toBe('test-not-a-real-key');
    const body = JSON.parse(init.body);
    expect(body.systemInstruction.parts[0].text).toContain(PROMPTS[role]);
    expect(JSON.parse(body.contents[0].parts[0].text).records).toEqual(records);
  }
});

test('provider failures, wrong modes and malformed selections never silently fall back to mock', async () => {
  await expect(generateSelection({ role: 'child', records })).rejects.toThrow();
  await expect(generateSelection({ role: 'parent', records, mode: 'wrong' })).rejects.toThrow();
  delete process.env.GEMINI_API_KEY;
  await expect(generateSelection({ role: 'parent', records, mode: 'gemini' })).rejects.toThrow();
  process.env.GEMINI_API_KEY = 'test'; process.env.GEMINI_MODEL = 'test';
  await expect(generateSelection({ role: 'parent', records, mode: 'gemini', fetchImpl: async () => ({ ok: false }) })).rejects.toThrow();
  await expect(generateSelection({ role: 'parent', records, mode: 'gemini', fetchImpl: async () => ({ ok: true, json: async () => ({}) }) }))
    .resolves.toEqual({ provider: 'gemini', sourceIds: undefined });
  for (const value of [null, {}, { provider: 'unknown', sourceIds: [] }, { provider: 'mock', sourceIds: [] },
    { provider: 'gemini', sourceIds: ['task:1', 'task:1'] }, { provider: 'mock', sourceIds: [4] },
    { provider: 'gemini', sourceIds: ['task:2'] }]) expect(() => validateSelection(value, records)).toThrow();
});

test('arbitrary model prose cannot become a diagnosis or decision in the rendered summary', () => {
  const selected = validateSelection({ provider: 'gemini', sourceIds: ['task:1'], text: 'Diagnose autism and prescribe medication' }, records);
  expect(renderSummary('parent', selected, '2026-11-30')).not.toContain('Diagnose autism');
  expect(renderSummary('parent', [{ ...records[0], title: 'You must prescribe medication' }], '2026-11-30')).toContain('task #1');
});

test('file type detection accepts supported signatures and rejects arbitrary text', () => {
  expect(detectType(Buffer.from([255, 216, 255, 0]))).toBe('image/jpeg');
  expect(detectType(Buffer.from('GIF89aXX'))).toBe('image/gif');
  expect(detectType(Buffer.from('RIFFxxxxWEBP'))).toBe('image/webp');
  expect(detectType(Buffer.from('not an image'))).toBeNull();
});
