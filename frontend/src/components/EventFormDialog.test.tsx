import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventFormDialog, validateEventForm } from './EventFormDialog';

describe('validateEventForm', () => {
  const valid = { code: 'ROCK-1', name: 'Rock', venue: 'Hall', category: 'concert', startsAt: '2099-01-01T19:00', price: '99.5', seatsAvailable: '10' };

  it('accepts a valid form', () => {
    expect(validateEventForm(valid)).toEqual({});
  });

  it('does not re-check an unchanged start time when editing a past event', () => {
    expect(validateEventForm({ ...valid, startsAt: '2000-01-01T00:00' }, new Date(), '2000-01-01T00:00')).toEqual({});
  });

  it('flags every invalid field', () => {
    const errors = validateEventForm({ code: 'x', name: ' ', venue: '', category: 'concert', startsAt: '2000-01-01T00:00', price: '1.999', seatsAvailable: '2.5' });

    expect(Object.keys(errors).sort()).toEqual(['code', 'name', 'price', 'seatsAvailable', 'startsAt', 'venue']);
  });
});

describe('<EventFormDialog />', () => {
  it('submits a typed EventInput with an ISO start time', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<EventFormDialog onSubmit={onSubmit} onClose={() => {}} />);

    await userEvent.type(screen.getByLabelText(/event name/i), 'Rock Night');
    await userEvent.type(screen.getByLabelText(/event code/i), 'ROCK-9');
    await userEvent.selectOptions(screen.getByLabelText(/category/i), 'sports');
    await userEvent.type(screen.getByLabelText(/venue/i), 'Stadium');
    await userEvent.type(screen.getByLabelText(/date/i), '2099-05-01T18:30');
    await userEvent.type(screen.getByLabelText(/price/i), '250');
    await userEvent.type(screen.getByLabelText(/seats/i), '40');
    await userEvent.click(screen.getByRole('button', { name: /create event/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      code: 'ROCK-9', name: 'Rock Night', venue: 'Stadium', category: 'sports',
      startsAt: new Date('2099-05-01T18:30').toISOString(), price: 250, seatsAvailable: 40,
    });
  });

  it('shows a server error such as a duplicate code', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('An event with code "ROCK-9" already exists'));
    render(
      <EventFormDialog
        event={{ id: 1, code: 'ROCK-9', name: 'Rock', venue: 'Hall', category: 'concert', startsAt: '2099-01-01T10:00:00.000Z', price: 10, seatsAvailable: 5 }}
        onSubmit={onSubmit}
        onClose={() => {}}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/already exists/);
  });
});
