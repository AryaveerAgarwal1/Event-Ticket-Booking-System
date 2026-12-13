import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingsApi } from '../api/endpoints';
import type { Booking } from '../api/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ClockIcon, PinIcon } from '../components/Icons';
import { EmptyState, ErrorBanner } from '../components/States';
import { useToast } from '../components/Toast';
import { categoryStyle } from '../lib/categories';
import { hasStarted } from '../lib/eventStatus';
import { dateParts, errorMessage, formatDateTime, formatMoney } from '../lib/format';
import { useNow } from '../lib/useDebounced';

/** The logged-in user's bookings, split into upcoming and history, with cancellation. */
export function MyBookingsPage() {
  const notify = useToast();
  const now = useNow();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<Booking | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setBookings(await bookingsApi.mine());
    } catch (err) {
      setError(errorMessage(err));
      setBookings([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cancel = async () => {
    if (!cancelling) return;
    const updated = await bookingsApi.cancel(cancelling.id);
    setBookings((list) => list?.map((b) => (b.id === updated.id ? updated : b)) ?? null);
    setCancelling(null);
    notify(`Cancelled — ${updated.tickets} ticket${updated.tickets === 1 ? '' : 's'} released.`);
  };

  // A booking is "upcoming" while it is confirmed and the event has not started (live clock).
  const isActive = (b: Booking) => b.status === 'confirmed' && !hasStarted(b.event, now);
  const active = bookings?.filter(isActive) ?? [];
  const history = bookings?.filter((b) => !isActive(b)) ?? [];

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">My bookings</h1>
        <p className="mt-2 text-ink-soft">
          {bookings === null ? 'Loading…' : `${active.length} upcoming · ${history.length} past or cancelled`}
        </p>
      </header>

      {error && <ErrorBanner message={error} onRetry={load} />}

      {bookings !== null && bookings.length === 0 && !error && (
        <EmptyState title="No bookings yet">
          <p>When you book tickets they will show up here.</p>
          <Link to="/" className="btn btn-primary mt-5">
            Browse events
          </Link>
        </EmptyState>
      )}

      {active.length > 0 && (
        <section aria-labelledby="upcoming-heading" className="space-y-4">
          <h2 id="upcoming-heading" className="text-xl font-bold">Upcoming</h2>
          {active.map((b) => (
            <BookingStub key={b.id} booking={b} canCancel={b.canCancel && !hasStarted(b.event, now)} onCancel={() => setCancelling(b)} />
          ))}
        </section>
      )}

      {history.length > 0 && (
        <section aria-labelledby="history-heading" className="space-y-4">
          <h2 id="history-heading" className="text-xl font-bold">History</h2>
          {history.map((b) => (
            <BookingStub key={b.id} booking={b} canCancel={false} onCancel={() => {}} />
          ))}
        </section>
      )}

      {cancelling && (
        <ConfirmDialog
          title="Cancel this booking?"
          message={
            <>
              Your {cancelling.tickets} ticket{cancelling.tickets === 1 ? '' : 's'} for <strong className="text-ink">{cancelling.event.name}</strong> will be
              released. This can&apos;t be undone.
            </>
          }
          confirmLabel="Cancel booking"
          onConfirm={cancel}
          onClose={() => setCancelling(null)}
        />
      )}
    </div>
  );
}

function BookingStub({ booking, canCancel, onCancel }: { booking: Booking; canCancel: boolean; onCancel: () => void }) {
  const { day, month } = dateParts(booking.event.startsAt);
  const cancelled = booking.status === 'cancelled';
  const look = categoryStyle[booking.event.category];

  return (
    <article className="ticket-shadow animate-rise">
      <div className={`stub flex overflow-hidden rounded-2xl bg-white ${cancelled ? 'opacity-70' : ''}`}>
        <div className={`flex w-28 shrink-0 flex-col items-center justify-center py-5 ${cancelled ? 'bg-ink/40 text-white' : `${look.stub} ${look.onStub}`}`}>
          <span className="font-display text-4xl leading-none font-extrabold">{day}</span>
          <span className="mt-1 text-xs font-semibold tracking-wider">{month}</span>
        </div>
        <div className="flex flex-1 flex-col gap-4 border-l-2 border-dashed border-ink/10 p-5 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge booking={booking} />
              <span className="font-mono text-[11px] text-ink-soft">#{String(booking.id).padStart(5, '0')} · {booking.event.code}</span>
            </div>
            <h3 className={`mt-1 truncate text-lg font-bold ${cancelled ? 'line-through decoration-ink/30' : ''}`}>{booking.event.name}</h3>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
              <span className="flex items-center gap-1.5"><ClockIcon /> {formatDateTime(booking.event.startsAt)}</span>
              <span className="flex items-center gap-1.5"><PinIcon /> {booking.event.venue}</span>
            </div>
            <p className="mt-2 text-xs text-ink-soft">
              Booked {formatDateTime(booking.bookedAt)}
              {booking.cancelledAt && ` · cancelled ${formatDateTime(booking.cancelledAt)}`}
            </p>
          </div>
          <div className="flex items-center justify-between gap-5 sm:flex-col sm:items-end">
            <div className="text-left sm:text-right">
              <p className="font-display text-2xl font-bold">{formatMoney(booking.totalPrice)}</p>
              <p className="text-xs text-ink-soft">{booking.tickets} × {formatMoney(booking.totalPrice / booking.tickets)}</p>
            </div>
            {canCancel && (
              <button type="button" className="btn btn-ghost py-2 text-rose hover:border-rose/50" onClick={onCancel}>
                Cancel
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function StatusBadge({ booking }: { booking: Booking }) {
  if (booking.status === 'cancelled') {
    return <span className="rounded-full bg-ink/10 px-2.5 py-0.5 text-xs font-semibold text-ink-soft">Cancelled</span>;
  }
  return booking.canCancel ? (
    <span className="rounded-full bg-grass/10 px-2.5 py-0.5 text-xs font-semibold text-grass">Confirmed</span>
  ) : (
    <span className="rounded-full bg-sun/20 px-2.5 py-0.5 text-xs font-semibold text-amber-800">Event started</span>
  );
}
