import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../components/Toast';
import { MyBookingsPage } from './MyBookingsPage';
import type { Booking } from '../api/types';

const future = new Date(Date.now() + 7 * 86_400_000).toISOString();
const past = new Date(Date.now() - 7 * 86_400_000).toISOString();

const booking = (id: number, overrides: Partial<Booking>, eventOverrides: Partial<Booking['event']> = {}): Booking => ({
  id,
  userId: 1,
  eventId: id,
  tickets: 2,
  totalPrice: 1000,
  status: 'confirmed',
  bookedAt: past,
  cancelledAt: null,
  canCancel: true,
  event: { id, code: `E${id}`, name: `Event ${id}`, venue: 'Venue', category: 'concert', startsAt: future, price: 500, seatsAvailable: 10, ...eventOverrides },
  ...overrides,
});

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const renderPage = () =>
  render(
    <MemoryRouter>
      <ToastProvider>
        <MyBookingsPage />
      </ToastProvider>
    </MemoryRouter>,
  );

describe('<MyBookingsPage />', () => {
  afterEach(() => vi.restoreAllMocks());

  it('shows a Cancel button only on bookings that can still be cancelled', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(200, [
        booking(1, {}),
        booking(2, { status: 'cancelled', canCancel: false, cancelledAt: past }),
        booking(3, { canCancel: false }, { startsAt: past }),
      ]),
    );
    renderPage();

    const upcoming = await screen.findByRole('region', { name: /upcoming/i });
    expect(within(upcoming).getByText('Event 1')).toBeInTheDocument();
    expect(within(upcoming).getAllByRole('button', { name: /^cancel$/i })).toHaveLength(1);

    const history = screen.getByRole('region', { name: /history/i });
    expect(within(history).getByText('Event 2')).toBeInTheDocument();
    expect(within(history).getByText('Event 3')).toBeInTheDocument();
    expect(within(history).queryByRole('button', { name: /^cancel$/i })).not.toBeInTheDocument();
  });

  it('cancels a booking after confirmation and moves it to history', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse(200, [booking(1, {})]))
      .mockResolvedValueOnce(jsonResponse(200, booking(1, { status: 'cancelled', canCancel: false, cancelledAt: new Date().toISOString() })));
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: /^cancel$/i }));
    await userEvent.click(screen.getByRole('button', { name: /cancel booking/i }));

    const history = await screen.findByRole('region', { name: /history/i });
    expect(within(history).getByText('Cancelled')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith('/api/bookings/1/cancel', expect.objectContaining({ method: 'POST' }));
  });

  it('shows an empty state when there are no bookings', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(200, []));
    renderPage();

    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
  });
});
