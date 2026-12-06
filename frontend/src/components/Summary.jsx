import React, { useState } from 'react';
import { api } from '../api.js';
import { mondayOf, toDateString, tzOffsetMinutes } from '../dates.js';
import WeekPicker from './WeekPicker.jsx';

export default function Summary({ childId, user }) {
  const [week, setWeek] = useState(toDateString(mondayOf()));
  const [summary, setSummary] = useState(null);
  const [record, setRecord] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const base = `/children/${childId}/summaries`;
  async function generate() {
    setError(''); setBusy(true); setSummary(null); setRecord(null);
    try {
      const r = await api(base, { method: 'POST', body: { weekStart: week, tz: tzOffsetMinutes(new Date(`${week}T12:00:00`)) } });
      setSummary(r.summary);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  async function feedback(value) {
    setBusy(true); setError('');
    try { const r = await api(`${base}/${summary.id}/feedback`, { method: 'PUT', body: { feedback: value } }); setSummary(r.summary); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  async function openSource(e, source) {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const result = await api(source.path);
      setRecord({ ...source, value: result[source.type] });
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <section className="card">
    <div className="card-head"><h2>Weekly AI summary</h2><WeekPicker disabled={busy} week={week} onChange={(value) => { setWeek(value); setSummary(null); setRecord(null); }} /></div>
    <p className="muted">A summary of authorized records for your role. A person reviews the information and makes decisions.</p>
    <button disabled={busy} onClick={generate}>{busy ? 'Working…' : 'Generate summary'}</button>
    {error && <p className="error" role="alert">{error}</p>}
    {summary && <section aria-label="Generated summary">
      <p><span className="pill">AI-generated</span> <span className="muted">{summary.provider === 'mock' ? 'Demo / mock mode' : 'Gemini'} · {summary.readerRole}</span></p>
      <p className="record-text" data-testid="summary-text">{summary.text}</p>
      <h3>Source records</h3>
      {!summary.sources.length && <p>No sources for an empty week.</p>}
      <ul>{summary.sources.map((s) => <li key={`${s.type}:${s.id}`}><a href={`#source-${s.type}-${s.id}`} onClick={(e) => openSource(e, s)}>{s.label}</a></li>)}</ul>
      {user.role === 'parent' && <div className="actions">
        <button className="secondary" disabled={busy} onClick={() => feedback('helpful')}>Helpful</button>
        <button className="secondary" disabled={busy} onClick={() => feedback('incorrect')}>Incorrect</button>
        {summary.feedback && <p role="status">Feedback saved: {summary.feedback}</p>}
      </div>}
    </section>}
    {record && <section className="source-record" aria-label="Source record" id={`source-${record.type}-${record.id}`}>
      <h3>Source record: {record.label}</h3>
      <p className="record-text">{record.value.title || record.value.text}</p>
      <p>{record.value.dueDate || record.value.startsAt || record.value.observedOn} {record.value.status}</p>
      <button className="secondary" onClick={() => setRecord(null)}>Close source</button>
    </section>}
  </section>;
}
