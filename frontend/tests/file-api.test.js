import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { api, documentBlob, setToken, setUnauthorizedHandler } from '../src/api.js';

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());
test('multipart preserves browser boundary and sends the JWT', async () => {
  setToken('synthetic-token');
  const fetch = vi.fn(async () => ({ ok: true, status: 201, json: async () => ({ document: { id: 1 } }) }));
  vi.stubGlobal('fetch', fetch);
  const form = new FormData(); form.append('file', new File(['%PDF-1.4'], 'test.pdf'));
  await api('/children/1/documents', { method: 'POST', body: form });
  expect(fetch.mock.calls[0][1]).toMatchObject({ body: form, headers: { Authorization: 'Bearer synthetic-token' } });
  expect(fetch.mock.calls[0][1].headers['Content-Type']).toBeUndefined();
});
test('binary downloads enforce JWT errors and never put a token in the URL', async () => {
  setToken('synthetic-token');
  const unauthorized = vi.fn(); setUnauthorizedHandler(unauthorized);
  const fetch = vi.fn().mockResolvedValueOnce({ ok: true, blob: async () => new Blob(['safe']) })
    .mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ error: 'Expired token' }) })
    .mockRejectedValueOnce(new Error('offline'));
  vi.stubGlobal('fetch', fetch);
  expect(await documentBlob('/children/1/documents/1/content')).toBeInstanceOf(Blob);
  expect(fetch.mock.calls[0][0]).not.toContain('token');
  await expect(documentBlob('/children/1/documents/1/content')).rejects.toThrow('Expired token');
  expect(unauthorized).toHaveBeenCalled();
  await expect(documentBlob('/children/1/documents/1/content')).rejects.toThrow('Cannot reach');
});
