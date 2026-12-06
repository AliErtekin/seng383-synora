import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import { mondayOf, toDateString } from '../dates.js';
import WeekPicker from './WeekPicker.jsx';

export default function Statistics({ childId }) {
  const [week, setWeek] = useState(toDateString(mondayOf()));
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let current = true; setError(''); setStats(null);
    api(`/children/${childId}/stats?weekStart=${encodeURIComponent(week)}`)
      .then((r) => { if (current) setStats(r); }).catch((e) => { if (current) setError(e.message); });
    return () => { current = false; };
  }, [childId, week]);
  return <section className="card">
    <div className="card-head"><h2>Weekly statistics</h2><WeekPicker week={week} onChange={setWeek} /></div>
    <p className="muted">Tasks are counted by their due date in the selected week.</p>
    {error && <p className="error" role="alert">{error}</p>}
    {!stats && !error && <p>Loading statistics…</p>}
    {stats && (stats.total === 0 ? <p>No tasks in this week.</p> : <>
      <p role="status">{stats.completed} of {stats.total} tasks completed ({stats.percentage}%)</p>
      <table className="data-table"><caption>Completion by development area</caption><thead><tr><th>Area</th><th>Completed</th><th>Total</th><th>Rate</th></tr></thead>
        <tbody>{stats.areas.map((a) => <tr key={a.area}><th scope="row">{a.area}</th><td>{a.completed}</td><td>{a.total}</td><td>{a.percentage}%</td></tr>)}</tbody></table>
    </>)}
  </section>;
}
