import { FormEvent, useState } from 'react';
import api from '../lib/api';

export default function AdminPage() {
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('');
  const [totalSeats, setTotalSeats] = useState(10);
  const [message, setMessage] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage('');
    try {
      await api.post('/admin/shows', {
        title,
        type: 'clinic',
        start_time: startTime,
        total_seats: totalSeats,
      });
      setMessage('Show created');
    } catch (_err) {
      setMessage('Failed to create show');
    }
  }

  return (
    <div className="space-y-4 max-w-md">
      <h1 className="text-xl font-semibold mb-2">Admin - Create Show</h1>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-1">
          <label className="block text-sm">Title</label>
          <input
            className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-sm"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <label className="block text-sm">Start time</label>
          <input
            type="datetime-local"
            className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-sm"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <label className="block text-sm">Total seats</label>
          <input
            type="number"
            className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-sm"
            value={totalSeats}
            onChange={(e) => setTotalSeats(Number(e.target.value))}
          />
        </div>
        <button
          type="submit"
          className="mt-2 rounded bg-emerald-600 px-3 py-1 text-sm font-medium hover:bg-emerald-500"
        >
          Create show
        </button>
      </form>
      {message && <div className="text-sm text-slate-300">{message}</div>}
    </div>
  );
}
