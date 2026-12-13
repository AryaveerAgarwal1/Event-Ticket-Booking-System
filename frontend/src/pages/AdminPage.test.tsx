import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../components/Toast';
import { jsonResponse, mockApi } from '../test/http';
import { makeEvent } from '../test/fixtures';
import { AdminPage } from './AdminPage';

const renderPage = () =>
  render(
    <MemoryRouter>
      <ToastProvider>
        <AdminPage />
      </ToastProvider>
    </MemoryRouter>,
  );

describe('<AdminPage />', () => {
  afterEach(() => vi.restoreAllMocks());

  it('lists all events, including past ones, with stats', async () => {
    const fetchMock = mockApi({
      'GET /api/events/search': [
        makeEvent(1, { name: 'Sold Out Show', seatsAvailable: 0 }),
        makeEvent(2, { name: 'Old Gig', startsAt: '2020-01-01T00:00:00.000Z' }),
      ],
    });
    renderPage();

    const table = await screen.findByRole('table');
    expect(within(table).getByText('Sold Out Show')).toBeInTheDocument();
    expect(within(table).getByText('Old Gig')).toBeInTheDocument();
    expect(within(table).getByText('Past')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/events/search?includePast=true', expect.anything());
  });

  it('adds seats to an event', async () => {
    const event = makeEvent(1, { name: 'Jazz', seatsAvailable: 0 });
    mockApi({
      'GET /api/events/search': [event],
      'POST /api/events/1/add-seats': () => jsonResponse(200, { ...event, seatsAvailable: 25 }),
    });
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Add seats to Jazz' }));
    await userEvent.click(screen.getByRole('button', { name: '+25' }));
    await userEvent.click(screen.getByRole('button', { name: /^add seats$/i }));

    expect(await within(screen.getByRole('table')).findByText('25')).toBeInTheDocument();
  });

  it('only sends changed fields when editing', async () => {
    const event = makeEvent(1, { name: 'Jazz' });
    const fetchMock = mockApi({
      'GET /api/events/search': [event],
      'PUT /api/events/1': () => jsonResponse(200, { ...event, name: 'Late Jazz' }),
    });
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Edit Jazz' }));
    const name = screen.getByLabelText(/event name/i);
    await userEvent.clear(name);
    await userEvent.type(name, 'Late Jazz');
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    expect(await screen.findByText('Late Jazz')).toBeInTheDocument();
    const [, init] = fetchMock.mock.calls.at(-1)!;
    expect(JSON.parse(String(init!.body))).toEqual({ name: 'Late Jazz' });
  });

  it('deletes an event after confirmation', async () => {
    mockApi({
      'GET /api/events/search': [makeEvent(1, { name: 'Jazz' })],
      'DELETE /api/events/1': () => jsonResponse(204, null),
    });
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Delete Jazz' }));
    await userEvent.click(screen.getByRole('button', { name: /delete event/i }));

    expect(await screen.findByText(/no events yet/i)).toBeInTheDocument();
  });
});
