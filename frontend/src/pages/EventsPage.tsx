import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { eventsApi } from '../api/endpoints';
import type { EventItem, EventSearch } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { BookingDialog } from '../components/BookingDialog';
import { EventCard } from '../components/EventCard';
import { EMPTY_SEARCH, SearchFilters, isEmptySearch } from '../components/SearchFilters';
import { CardSkeleton, EmptyState, ErrorBanner } from '../components/States';
import { useToast } from '../components/Toast';
import { errorMessage } from '../lib/format';
import { useDebounced, useNow } from '../lib/useDebounced';

/** Dashboard: upcoming events with search/filter and booking. */
export function EventsPage() {
  const { user } = useAuth();
  const notify = useToast();
  const now = useNow();
  const [search, setSearch] = useState<EventSearch>(EMPTY_SEARCH);
  const query = useDebounced(search, 300);
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState<EventItem | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setEvents(isEmptySearch(query) ? await eventsApi.listUpcoming() : await eventsApi.search(query));
    } catch (err) {
      setError(errorMessage(err));
      setEvents([]);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  const confirmBooking = async (tickets: number) => {
    if (!booking) return;
    const result = await eventsApi.book(booking.id, tickets);
    setEvents((list) => list?.map((e) => (e.id === result.event.id ? result.event : e)) ?? null);
    setBooking(null);
    notify(`Booked ${tickets} ticket${tickets === 1 ? '' : 's'} for ${result.event.name}.`);
  };

  const filtered = !isEmptySearch(search);

  return (
    <div className="space-y-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-coral">Hi {user?.name?.split(' ')[0]} 👋</p>
          <h1 className="mt-1 text-4xl font-extrabold tracking-tight sm:text-5xl">
            {filtered ? 'Search results' : "What's on"}
          </h1>
          <p className="mt-2 text-ink-soft">
            {events === null
              ? 'Loading events…'
              : `${events.length} ${filtered ? 'matching' : 'upcoming'} event${events.length === 1 ? '' : 's'}`}
          </p>
        </div>
        <Link to="/bookings" className="btn btn-ghost self-start sm:self-auto">
          View my bookings →
        </Link>
      </header>

      <SearchFilters value={search} onChange={setSearch} />

      {error && <ErrorBanner message={error} onRetry={load} />}

      {events === null ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : events.length === 0 && !error ? (
        <EmptyState title={filtered ? 'No events match those filters' : 'No upcoming events yet'}>
          {filtered ? 'Try widening the date or price range, or reset the filters.' : 'Check back soon — new events are added all the time.'}
        </EmptyState>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event, i) => (
            <EventCard key={event.id} event={event} now={now} onBook={setBooking} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }} />
          ))}
        </div>
      )}

      {booking && <BookingDialog event={booking} onConfirm={confirmBooking} onClose={() => setBooking(null)} />}
    </div>
  );
}
