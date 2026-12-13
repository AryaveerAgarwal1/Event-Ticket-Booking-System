import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookingDialog } from './BookingDialog';
import type { EventItem } from '../api/types';

const event: EventItem = {
  id: 3,
  code: 'JAZZ',
  name: 'Jazz Evening',
  venue: 'Blue Frog',
  category: 'concert',
  startsAt: '2030-01-10T14:00:00.000Z',
  price: 500,
  seatsAvailable: 4,
};

describe('<BookingDialog />', () => {
  it('lets the user choose a ticket count and shows the running total', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<BookingDialog event={event} onConfirm={onConfirm} onClose={() => {}} />);

    await userEvent.click(screen.getByRole('button', { name: /increase/i }));
    await userEvent.click(screen.getByRole('button', { name: /increase/i }));

    expect(screen.getByLabelText(/tickets/i)).toHaveValue(3);
    expect(screen.getByText(/1,500\.00/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /confirm/i }));
    expect(onConfirm).toHaveBeenCalledWith(3);
  });

  it('does not allow more tickets than seats available', async () => {
    render(<BookingDialog event={event} onConfirm={vi.fn()} onClose={() => {}} />);

    const input = screen.getByLabelText(/tickets/i);
    await userEvent.clear(input);
    await userEvent.type(input, '9');

    expect(screen.getByText(/only 4 seats/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /confirm/i })).toBeDisabled();
  });

  it('shows the error returned by the server', async () => {
    const onConfirm = vi.fn().mockRejectedValue(new Error('This event is sold out'));
    render(<BookingDialog event={event} onConfirm={onConfirm} onClose={() => {}} />);

    await userEvent.click(screen.getByRole('button', { name: /confirm/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('This event is sold out');
  });
});
