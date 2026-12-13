import type { EventItem } from '../api/types';
import { categoryStyle } from '../lib/categories';
import { bookingAvailability } from '../lib/eventStatus';
import { dateParts, formatPrice, seatsLabel } from '../lib/format';
import { PinIcon } from './Icons';

interface EventCardProps {
  event: EventItem;
  /** Injected so availability is deterministic in tests and refreshes on a timer in the app. */
  now: Date;
  onBook: (event: EventItem) => void;
  style?: React.CSSProperties;
}

const LOW_SEATS = 10;

/** An upcoming event rendered as a punched ticket, with a Book action. */
export function EventCard({ event, now, onBook, style }: EventCardProps) {
  const { canBook, reason } = bookingAvailability(event, now);
  const { day, month, weekday, time } = dateParts(event.startsAt);
  const look = categoryStyle[event.category];

  const buttonLabel = reason === 'started' ? 'Event started' : reason === 'sold-out' ? 'Sold out' : 'Book tickets';

  return (
    <article className="ticket-shadow animate-rise" style={style}>
      <div className={`ticket flex h-full flex-col overflow-hidden rounded-[1.4rem] bg-white ${canBook ? '' : 'opacity-90'}`}>
        {/* Stub: date + category */}
        <div className={`relative flex h-[7.25rem] items-end justify-between px-5 pb-4 ${look.onStub} ${look.stub} ${canBook ? '' : 'grayscale-[0.6]'}`}>
          <span aria-hidden="true" className="pointer-events-none absolute -top-6 -right-2 font-display text-[7.5rem] leading-none opacity-15 select-none">
            {look.glyph}
          </span>
          <div className="flex items-end gap-3">
            <span className="font-display text-5xl leading-[0.85] font-extrabold">{day}</span>
            <span className="pb-0.5 text-xs leading-tight font-semibold tracking-wider">
              {month}
              <br />
              <span className="font-normal opacity-85">
                {weekday} · {time}
              </span>
            </span>
          </div>
          <span className="rounded-full bg-white/25 px-2.5 py-1 text-[11px] font-semibold tracking-wider uppercase backdrop-blur">
            {event.category}
          </span>
        </div>

        {/* Perforation */}
        <div aria-hidden="true" className="mx-4 border-t-2 border-dashed border-ink/10" />

        <div className="flex flex-1 flex-col gap-3 px-5 pt-4 pb-5">
          <div>
            <p className="font-mono text-[11px] tracking-wider text-ink-soft">{event.code}</p>
            <h3 className="mt-0.5 text-xl leading-tight font-bold text-balance">{event.name}</h3>
            <p className="mt-1.5 flex items-start gap-1.5 text-sm text-ink-soft">
              <PinIcon className="mt-0.5 size-4 shrink-0" />
              <span>{event.venue}</span>
            </p>
          </div>

          <div className="mt-auto flex items-end justify-between gap-3 pt-2">
            <div>
              <p className="font-display text-2xl font-bold">{formatPrice(event.price)}</p>
              <p className={`text-xs font-medium ${event.seatsAvailable > 0 && event.seatsAvailable <= LOW_SEATS ? 'text-coral' : 'text-ink-soft'}`}>
                {event.seatsAvailable > 0 ? `${seatsLabel(event.seatsAvailable)} left` : 'No seats left'}
              </p>
            </div>
            <button type="button" className="btn btn-primary" disabled={!canBook} onClick={() => onBook(event)}>
              {buttonLabel}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
