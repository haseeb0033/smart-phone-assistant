import { useEffect, useRef, useState } from 'react';
import { calendarEvent } from '../calendar';

export default function Tools({ tool, messages, close, complete }) {
  const dialog = useRef(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { dialog.current.showModal(); }, []);
  const history = tool === 'history';
  const results = messages.filter(m => m.id !== 'welcome' &&
    m.text?.toLowerCase().includes(query.trim().toLowerCase())).reverse();

  function download(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    try {
      const text = calendarEvent(data.get('title'), data.get('date'), crypto.randomUUID());
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
      link.download = 'reminder.ics';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      complete();
    } catch (err) {
      setError(err.message);
    }
  }

  return <dialog className="tools" ref={dialog} onCancel={close} aria-labelledby="tool-title">
    <button className="icon-button" style={{float:'right'}} onClick={close} aria-label="Close">×</button>
    <h2 id="tool-title">{history ? 'Search history' : 'Calendar reminder'}</h2>
    {history ? <>
      <input type="search" aria-label="Search messages" placeholder="Search this conversation" value={query} onChange={e => setQuery(e.target.value)} />
      <p role="status">{results.length} matches · On this device</p>
      {results.map(m => <article key={m.id}><small>{m.role === 'user' ? 'You' : 'Assistant'} · {m.time}</small><div dir="auto">{m.text}</div></article>)}
    </> : <form onSubmit={download}>
      <label>Event title<input name="title" required maxLength={200} defaultValue={tool.reminder} /></label>
      <label>Local date and time<input type="datetime-local" name="date" required /></label>
      <p>{tool.time && 'Requested: ' + tool.time + '. '}Choose the exact time in {Intl.DateTimeFormat().resolvedOptions().timeZone}. Import the file into your calendar for a five-minute alert.</p>
      {error && <p role="alert">{error}</p>}
      <button className="confirm-button">Download .ics</button>
    </form>}
  </dialog>;
}
