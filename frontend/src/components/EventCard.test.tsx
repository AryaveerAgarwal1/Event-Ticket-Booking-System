import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventCard } from './EventCard';
import type { EventItem } from '../api/types';

const baseEvent: EventItem = {
  id: 7,
  code: 'ROCK-1',
  name: 'Rock Night',
  venue: 'Jio Garden, Mumbai',
  category: 'concert',
  startsAt: '2030-01-10T14:00:00.000Z',
  price: 1499.5,
  seatsAvailable: 25,
};

const now = new Date('2030-01-01T00:00:00.000Z');

describe('<EventCard />', () => {
  it('shows the event details', () => {
    render(<EventCard event={baseEvent} now={now} onBook={() => {}} />);

    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByText('Jio Garden, Mumbai')).toBeInTheDocument();
    expect(screen.getByText('ROCK-1')).toBeInTheDocument();
    expect(screen.getByText(/1,499\.50/)).toBeInTheDocument();
    expect(screen.getByText(/25 seats left/i)).toBeInTheDocument();
  });

  it('calls onBook with the event when "Book" is clicked', async () => {
    const onBook = vi.fn();
    render(<EventCard event={baseEvent} now={now} onBook={onBook} />);

    await userEvent.click(screen.getByRole('button', { name: /book/i }));

    expect(onBook).toHaveBeenCalledWith(baseEvent);
  });

  it('disables "Book" when the event is sold out', () => {
    render(<EventCard event={{ ...baseEvent, seatsAvailable: 0 }} now={now} onBook={() => {}} />);

    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('disables "Book" when the event has already started', () => {
    render(<EventCard event={baseEvent} now={new Date('2030-01-10T14:00:00.000Z')} onBook={() => {}} />);

    expect(screen.getByRole('button', { name: /started/i })).toBeDisabled();
  });
});
