import { useState } from 'react';
import type { EventItem } from '../api/types';
import { errorMessage, seatsLabel } from '../lib/format';
import { Modal } from './Modal';

interface AddSeatsDialogProps {
  event: EventItem;
  onSubmit: (seats: number) => Promise<unknown>;
  onClose: () => void;
}

const PRESETS = [10, 25, 50, 100];

/** Admin dialog to add capacity to an event. */
export function AddSeatsDialog({ event, onSubmit, onClose }: AddSeatsDialogProps) {
  const [raw, setRaw] = useState('50');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const n = Number(raw);
  const invalid = !/^\d+$/.test(raw.trim()) || n < 1;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (invalid) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit(n);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Modal title="Add seats" subtitle={`${event.name} · currently ${seatsLabel(event.seatsAvailable)} available`} onClose={onClose} size="sm">
      <form onSubmit={submit} noValidate>
        <label htmlFor="add-seats" className="field-label">Seats to add</label>
        <input id="add-seats" type="number" min={1} step={1} className="field font-display text-xl font-bold" value={raw} onChange={(e) => setRaw(e.target.value)} aria-invalid={invalid} />
        {invalid && <p className="field-error">Enter a whole number of at least 1</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button key={p} type="button" className="rounded-full border border-ink/15 bg-white px-3 py-1 text-sm font-medium hover:border-ink/40" onClick={() => setRaw(String(p))}>
              +{p}
            </button>
          ))}
        </div>
        {!invalid && <p className="mt-4 text-sm text-ink-soft">New total: <strong className="text-ink">{seatsLabel(event.seatsAvailable + n)}</strong></p>}
        {error && <p role="alert" className="mt-4 rounded-xl bg-rose/10 px-3 py-2 text-sm font-medium text-rose">{error}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={invalid || busy}>{busy ? 'Adding…' : 'Add seats'}</button>
        </div>
      </form>
    </Modal>
  );
}
