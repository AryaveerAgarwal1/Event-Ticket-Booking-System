import { useCallback, useEffect, useMemo, useState } from 'react';
import { eventsApi } from '../api/endpoints';
import type { EventInput, EventItem } from '../api/types';
import { AddSeatsDialog } from '../components/AddSeatsDialog';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EventFormDialog } from '../components/EventFormDialog';
import { EditIcon, PlusIcon, SeatIcon, TrashIcon } from '../components/Icons';
import { EmptyState, ErrorBanner } from '../components/States';
import { useToast } from '../components/Toast';
import { categoryStyle } from '../lib/categories';
import { hasStarted } from '../lib/eventStatus';
import { errorMessage, formatDateTime, formatPrice } from '../lib/format';
import { useNow } from '../lib/useDebounced';

type DialogState =
  | { kind: 'create' }
  | { kind: 'edit'; event: EventItem }
  | { kind: 'seats'; event: EventItem }
  | { kind: 'delete'; event: EventItem }
  | null;

/** Admin console: every event (past included) with create / edit / add seats / delete. */
export function AdminPage() {
  const notify = useToast();
  const now = useNow();
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [filter, setFilter] = useState('');

  const load = useCallback(async () => {
    setError(null);
    try {
      setEvents(await eventsApi.search({ includePast: true }));
    } catch (err) {
      setError(errorMessage(err));
      setEvents([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const replace = (updated: EventItem) => setEvents((list) => list?.map((e) => (e.id === updated.id ? updated : e)) ?? null);
  const close = () => setDialog(null);

  const create = async (input: EventInput) => {
    const created = await eventsApi.create(input);
    await load();
    close();
    notify(`Created ${created.name}.`);
  };
  const update = (event: EventItem) => async (input: EventInput) => {
    // Only send what changed, so the API's partial-update semantics are respected.
    const changes = Object.fromEntries(Object.entries(input).filter(([k, v]) => event[k as keyof EventItem] !== v)) as Partial<EventInput>;
    if (Object.keys(changes).length === 0) return close();
    replace(await eventsApi.update(event.id, changes));
    close();
    notify('Changes saved.');
  };
  const addSeats = (event: EventItem) => async (seats: number) => {
    replace(await eventsApi.addSeats(event.id, seats));
    close();
    notify(`Added ${seats} seats to ${event.name}.`);
  };
  const remove = (event: EventItem) => async () => {
    await eventsApi.remove(event.id);
    setEvents((list) => list?.filter((e) => e.id !== event.id) ?? null);
    close();
    notify(`Deleted ${event.name}.`, 'info');
  };

  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return (events ?? []).filter((e) => !q || `${e.name} ${e.code} ${e.venue}`.toLowerCase().includes(q));
  }, [events, filter]);

  const stats = useMemo(() => {
    const list = events ?? [];
    return {
      upcoming: list.filter((e) => !hasStarted(e, now)).length,
      soldOut: list.filter((e) => !hasStarted(e, now) && e.seatsAvailable === 0).length,
      seats: list.filter((e) => !hasStarted(e, now)).reduce((sum, e) => sum + e.seatsAvailable, 0),
    };
  }, [events, now]);

  return (
    <div className="space-y-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-coral">Admin</p>
          <h1 className="mt-1 text-4xl font-extrabold tracking-tight sm:text-5xl">Manage events</h1>
        </div>
        <button type="button" className="btn btn-primary self-start" onClick={() => setDialog({ kind: 'create' })}>
          <PlusIcon /> New event
        </button>
      </header>

      <dl className="grid grid-cols-3 gap-3 sm:gap-4">
        {[
          ['Upcoming events', stats.upcoming],
          ['Sold out', stats.soldOut],
          ['Seats on sale', stats.seats.toLocaleString('en-IN')],
        ].map(([label, value]) => (
          <div key={label} className="card px-4 py-4 sm:px-5">
            <dt className="text-xs font-semibold tracking-wide text-ink-soft uppercase">{label}</dt>
            <dd className="mt-1 font-display text-3xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>

      {error && <ErrorBanner message={error} onRetry={load} />}

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-ink/10 px-4 py-3 sm:px-5">
          <h2 className="text-lg font-bold">All events</h2>
          <input type="search" className="field max-w-60 py-2" placeholder="Filter by name, code, venue" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter events" />
        </div>

        {events !== null && visible.length === 0 ? (
          <div className="p-5"><EmptyState title={events.length ? 'No events match' : 'No events yet'}>Create one with “New event”.</EmptyState></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-left text-sm">
              <thead className="bg-paper-deep/60 text-xs tracking-wide text-ink-soft uppercase">
                <tr>
                  <th className="px-5 py-3 font-semibold">Event</th>
                  <th className="px-3 py-3 font-semibold">When</th>
                  <th className="px-3 py-3 text-right font-semibold">Price</th>
                  <th className="px-3 py-3 text-right font-semibold">Seats</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {visible.map((e) => {
                  const past = hasStarted(e, now);
                  return (
                    <tr key={e.id} className={past ? 'text-ink-soft' : ''}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <span className={`size-2.5 shrink-0 rounded-full ${categoryStyle[e.category].stub}`} aria-hidden="true" />
                          <div>
                            <p className="font-semibold text-ink">{e.name}</p>
                            <p className="font-mono text-[11px]">{e.code} · <span className="font-sans capitalize">{e.category}</span> · {e.venue}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        {formatDateTime(e.startsAt)}
                        {past && <span className="ml-2 rounded-full bg-ink/10 px-2 py-0.5 text-[11px] font-semibold">Past</span>}
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">{formatPrice(e.price)}</td>
                      <td className="px-3 py-3 text-right">
                        <span className={e.seatsAvailable === 0 ? 'font-semibold text-rose' : ''}>{e.seatsAvailable === 0 ? 'Sold out' : e.seatsAvailable.toLocaleString('en-IN')}</span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1">
                          <IconButton label={`Add seats to ${e.name}`} onClick={() => setDialog({ kind: 'seats', event: e })}><SeatIcon /></IconButton>
                          <IconButton label={`Edit ${e.name}`} onClick={() => setDialog({ kind: 'edit', event: e })}><EditIcon /></IconButton>
                          <IconButton label={`Delete ${e.name}`} danger onClick={() => setDialog({ kind: 'delete', event: e })}><TrashIcon /></IconButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {events === null && (
                  <tr><td colSpan={5} className="px-5 py-10 text-center text-ink-soft">Loading events…</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {dialog?.kind === 'create' && <EventFormDialog onSubmit={create} onClose={close} />}
      {dialog?.kind === 'edit' && <EventFormDialog event={dialog.event} onSubmit={update(dialog.event)} onClose={close} />}
      {dialog?.kind === 'seats' && <AddSeatsDialog event={dialog.event} onSubmit={addSeats(dialog.event)} onClose={close} />}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title={`Delete ${dialog.event.name}?`}
          message="The event and all of its bookings will be removed permanently. This can't be undone."
          confirmLabel="Delete event"
          onConfirm={remove(dialog.event)}
          onClose={close}
        />
      )}
    </div>
  );
}

function IconButton({ label, onClick, danger, children }: { label: string; onClick: () => void; danger?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className={`rounded-full p-2 transition ${danger ? 'text-rose hover:bg-rose/10' : 'text-ink-soft hover:bg-ink/5 hover:text-ink'}`}>
      {children}
    </button>
  );
}
