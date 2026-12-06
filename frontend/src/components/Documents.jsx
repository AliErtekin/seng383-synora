import React, { useEffect, useState } from 'react';
import { api, documentBlob } from '../api.js';

export default function Documents({ childId }) {
  const [items, setItems] = useState([]);
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const base = `/children/${childId}/documents`;

  useEffect(() => {
    let current = true;
    api(base).then((r) => { if (current) setItems(r.documents); }).catch((e) => { if (current) setError(e.message); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [base]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);

  async function upload(e) {
    e.preventDefault(); if (!file) return;
    setError(''); setBusy(true);
    const form = e.currentTarget;
    try {
      const body = new FormData(); body.append('file', file);
      const { document } = await api(base, { method: 'POST', body });
      setItems((previous) => [document, ...previous]); setFile(null); form.reset();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function open(item, download) {
    setError(''); setBusy(true);
    try {
      const blob = await documentBlob(`${base}/${item.id}/content${download ? '?download=true' : ''}`);
      const url = URL.createObjectURL(blob);
      if (download) {
        const a = document.createElement('a'); a.href = url; a.download = item.name; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else setPreview({ ...item, url });
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <section className="card">
    <h2>Documents</h2>
    {error && <p className="error" role="alert">{error}</p>}
    <p className="muted">PDF, PNG, JPEG, GIF or WebP · at most 5 MiB. Visible to the parent and currently linked specialists.</p>
    <form onSubmit={upload} className="form-row">
      <label>Document file<input type="file" required accept="application/pdf,image/png,image/jpeg,image/gif,image/webp" onChange={(e) => setFile(e.target.files[0] || null)} /></label>
      <button disabled={busy || loading || !file} type="submit">Upload document</button>
    </form>
    {loading ? <p>Loading documents…</p> : !items.length && <p>No documents yet.</p>}
    <ul className="list" aria-label="Documents">{items.map((d) => <li key={d.id} className="row">
      <div><strong>{d.name}</strong><div className="muted small">{d.type} · {d.uploader.displayName} · {new Date(d.uploadedAt).toLocaleDateString()}</div></div>
      <div className="actions"><button className="secondary" disabled={busy} onClick={() => open(d, false)}>View {d.name}</button>
        <button className="secondary" disabled={busy} onClick={() => open(d, true)}>Download {d.name}</button></div>
    </li>)}</ul>
    {preview && <section aria-label="Document preview"><div className="card-head"><h3>{preview.name}</h3>
      <button className="secondary" onClick={() => setPreview(null)}>Close preview</button></div>
      {preview.type === 'application/pdf' ? <iframe title="Document preview" src={preview.url} /> : <img className="document-image" alt={preview.name} src={preview.url} />}
    </section>}
  </section>;
}
