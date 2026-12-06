import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import { toDateString } from '../dates.js';

export default function Observations({ childId, user }) {
  const [items, setItems] = useState([]);
  const [date, setDate] = useState(toDateString(new Date()));
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const base = `/children/${childId}/observations`;

  useEffect(() => {
    let current = true;
    api(base).then((r) => { if (current) setItems(r.observations); })
      .catch((e) => { if (current) setError(e.message); }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [base]);

  function cancel() { setEditing(null); setText(''); setDate(toDateString(new Date())); }
  async function save(e) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const { observation } = await api(editing ? `${base}/${editing}` : base,
        { method: editing ? 'PATCH' : 'POST', body: { observedOn: date, text } });
      setItems((previous) => editing ? previous.map((r) => r.id === editing ? observation : r) : [observation, ...previous]);
      cancel();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <section className="card">
    <h2>Specialist observations</h2>
    {error && <p className="error" role="alert">{error}</p>}
    {loading ? <p>Loading observations…</p> : items.length === 0 && <p>No observations yet.</p>}
    <ul className="list" aria-label="Observations">{items.map((o) => <li className="row" key={o.id} data-testid="observation">
      <div><strong>{o.observedOn}</strong> · {o.author.displayName} {o.editedAt && <span className="pill">Edited</span>}
        <p className="record-text">{o.text}</p></div>
      {user.role === 'specialist' && o.author.id === user.id && <button className="secondary" type="button" onClick={() => {
        setEditing(o.id); setDate(o.observedOn); setText(o.text);
      }}>Edit observation</button>}
    </li>)}</ul>
    {user.role === 'specialist' && <form onSubmit={save} className="form-row">
      <h3>{editing ? 'Edit observation' : 'Add observation'}</h3>
      <label>Observation date<input required type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <label className="wide">Observation text<textarea required maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <button disabled={busy || loading} type="submit">{busy ? 'Saving…' : editing ? 'Save changes' : 'Add observation'}</button>
      {editing && <button type="button" className="secondary" onClick={cancel}>Cancel editing</button>}
    </form>}
  </section>;
}
