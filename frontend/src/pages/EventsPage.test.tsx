import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthContext';
import { ToastProvider } from '../components/Toast';
import { jsonResponse, mockApi, signIn } from '../test/http';
import { makeEvent } from '../test/fixtures';
import { EventsPage } from './EventsPage';

const renderPage = () =>
  render(
    <MemoryRouter>
      <AuthProvider>
        <ToastProvider>
          <EventsPage />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  );

describe('<EventsPage />', () => {
  beforeEach(() => signIn());
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('lists upcoming events from GET /api/events', async () => {
    mockApi({ 'GET /api/events': [makeEvent(1, { name: 'Rock Night' }), makeEvent(2, { name: 'DevCon' })] });
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'DevCon' })).toBeInTheDocument();
    expect(screen.getByText(/2 upcoming events/i)).toBeInTheDocument();
  });

  it('switches to the search endpoint when filters are applied', async () => {
    const fetchMock = mockApi({
      'GET /api/events/search': [makeEvent(3, { name: 'IPL Final', category: 'sports' })],
      'GET /api/events': [makeEvent(1)],
    });
    renderPage();
    await screen.findByRole('heading', { name: 'Event 1' });

    await userEvent.click(screen.getByRole('button', { name: /sports/i }));
    await userEvent.type(screen.getByPlaceholderText(/search events/i), 'final');

    expect(await screen.findByRole('heading', { name: 'IPL Final' })).toBeInTheDocument();
    await waitFor(() =>
      expect(fetchMock).toHaveBeenLastCalledWith('/api/events/search?name=final&category=sports', expect.anything()),
    );
    expect(screen.getByRole('heading', { name: /search results/i })).toBeInTheDocument();
  });

  it('books tickets and updates the seats shown on the card', async () => {
    const event = makeEvent(1, { name: 'Rock Night', seatsAvailable: 5, price: 200 });
    const fetchMock = mockApi({
      'GET /api/events': [event],
      'POST /api/events/1/book': () =>
        jsonResponse(201, { id: 9, tickets: 2, totalPrice: 400, status: 'confirmed', event: { ...event, seatsAvailable: 3 } }),
    });
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: /book tickets/i }));
    const dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: /increase/i }));
    await userEvent.click(within(dialog).getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByText(/3 seats left/i)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText(/booked 2 tickets for rock night/i)).toBeInTheDocument();
    const [, init] = fetchMock.mock.calls.at(-1)!;
    expect(JSON.parse(String(init!.body))).toEqual({ tickets: 2 });
  });

  it('shows an empty state and an error banner with retry', async () => {
    mockApi({ 'GET /api/events': () => jsonResponse(500, { error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } }) });
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });
});
