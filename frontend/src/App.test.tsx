import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './auth/AuthContext';
import { ToastProvider } from './components/Toast';
import { mockApi, signIn } from './test/http';

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  );

describe('routing and access control', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('sends anonymous visitors to the login page', () => {
    renderAt('/bookings');

    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  });

  it('keeps regular users out of the admin console', async () => {
    signIn('user');
    mockApi({ 'GET /api/events': [] });
    renderAt('/admin');

    expect(await screen.findByRole('heading', { name: /what's on/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /manage events/i })).not.toBeInTheDocument();
  });

  it('shows the admin console and its nav link to admins', async () => {
    signIn('admin');
    mockApi({ 'GET /api/events/search': [] });
    renderAt('/admin');

    expect(await screen.findByRole('heading', { name: /manage events/i })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /manage events/i }).length).toBeGreaterThan(0);
  });

  it('logs out from the navigation bar', async () => {
    signIn('user');
    mockApi({ 'GET /api/events': [] });
    renderAt('/');

    await userEvent.click(await screen.findByRole('button', { name: /log out/i }));

    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    expect(localStorage.getItem('frontrow.auth')).toBeNull();
  });

  it('logs the user out when the API rejects their token', async () => {
    signIn('user');
    mockApi({ 'GET /api/events': () => new Response(JSON.stringify({ error: { code: 'INVALID_TOKEN', message: 'Invalid or expired token' } }), { status: 401 }) });
    renderAt('/');

    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  });
});
