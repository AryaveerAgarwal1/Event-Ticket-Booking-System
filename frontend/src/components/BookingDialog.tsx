import { useState } from 'react';
import type { EventItem } from '../api/types';
import { errorMessage, formatDateTime, formatMoney, seatsLabel } from '../lib/format';
import { MinusIcon, PlusIcon } from './Icons';
import { Modal } from './Modal';

interface BookingDialogProps {
  event: EventItem;
  onConfirm: (tickets: number) => Promise<unknown>;
  onClose: () => void;
}

/** Validates a ticket count the same way the API does. */
export function ticketCountError(raw: string, seatsAvailable: number): string | null {
  if (raw.trim() === '') return 'Enter how many tickets you need';
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) return 'Tickets must be a whole number of at least 1';
  if (n > seatsAvailable) return `Only ${seatsLabel(seatsAvailable)} available`;
  return null;
}

/** Lets the user pick a ticket count and confirm a booking. */
export function BookingDialog({ event, onConfirm, onClose }: BookingDialogProps) {
  const [raw, setRaw] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const validation = ticketCountError(raw, event.seatsAvailable);
  const tickets = validation ? 0 : Number(raw);
  const current = Number(raw) || 0;

  const step = (delta: number) => {
    setServerError(null);
    setRaw(String(Math.min(event.seatsAvailable, Math.max(1, current + delta))));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (validation) return;
    setSubmitting(true);
    setServerError(null);
    try {
      await onConfirm(tickets);
    } catch (err) {
      setServerError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title={event.name} subtitle={`${formatDateTime(event.startsAt)} · ${event.venue}`} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <label htmlFor="ticket-count" className="field-label">
          Tickets
        </label>
        <div className="flex items-center gap-3">
          <button type="button" className="btn btn-ghost size-11 rounded-full p-0" onClick={() => step(-1)} disabled={current <= 1} aria-label="Decrease quantity">
            <MinusIcon />
          </button>
          <input
            id="ticket-count"
            type="number"
            inputMode="numeric"
            min={1}
            max={event.seatsAvailable}
            step={1}
            value={raw}
            onChange={(e) => {
              setServerError(null);
              setRaw(e.target.value);
            }}
            aria-invalid={Boolean(validation)}
            aria-describedby="ticket-help"
            className="field w-24 text-center font-display text-2xl font-bold"
          />
          <button type="button" className="btn btn-ghost size-11 rounded-full p-0" onClick={() => step(1)} disabled={current >= event.seatsAvailable} aria-label="Increase quantity">
            <PlusIcon />
          </button>
        </div>
        <p id="ticket-help" className={validation ? 'field-error' : 'mt-1 text-xs text-ink-soft'}>
          {validation ?? `${seatsLabel(event.seatsAvailable)} available · ${formatMoney(event.price)} each`}
        </p>

        <div className="mt-6 flex items-center justify-between rounded-2xl bg-white px-4 py-3">
          <span className="text-sm text-ink-soft">Total</span>
          <span className="font-display text-2xl font-bold">{formatMoney(event.price * tickets)}</span>
        </div>

        {serverError && (
          <p role="alert" className="mt-4 rounded-xl bg-rose/10 px-3 py-2 text-sm font-medium text-rose">
            {serverError}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={Boolean(validation) || submitting}>
            {submitting ? 'Booking…' : 'Confirm booking'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
