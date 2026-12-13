import { apiRequest } from './client';
import type { AuthResponse, Booking, EventInput, EventItem, EventSearch } from './types';

export const authApi = {
  register: (body: { name: string; email: string; password: string }) =>
    apiRequest<AuthResponse>('/api/auth/register', { method: 'POST', body }),
  login: (body: { email: string; password: string }) =>
    apiRequest<AuthResponse>('/api/auth/login', { method: 'POST', body }),
};

/** Converts a local calendar date (YYYY-MM-DD) to the ISO instant at the start or end of that day. */
const localDayBound = (date: string, edge: 'start' | 'end') =>
  new Date(`${date}T${edge === 'start' ? '00:00:00.000' : '23:59:59.999'}`).toISOString();

export const toSearchParams = (search: EventSearch): URLSearchParams => {
  const params = new URLSearchParams();
  const text = (key: string, value?: string) => {
    if (value && value.trim()) params.set(key, value.trim());
  };
  text('name', search.name);
  text('venue', search.venue);
  text('category', search.category);
  text('minPrice', search.minPrice);
  text('maxPrice', search.maxPrice);
  if (search.dateFrom) params.set('dateFrom', localDayBound(search.dateFrom, 'start'));
  if (search.dateTo) params.set('dateTo', localDayBound(search.dateTo, 'end'));
  if (search.includePast) params.set('includePast', 'true');
  return params;
};

export const eventsApi = {
  listUpcoming: () => apiRequest<EventItem[]>('/api/events'),
  search: (search: EventSearch) => apiRequest<EventItem[]>(`/api/events/search?${toSearchParams(search)}`),
  create: (body: EventInput) => apiRequest<EventItem>('/api/events', { method: 'POST', body }),
  update: (id: number, body: Partial<EventInput>) => apiRequest<EventItem>(`/api/events/${id}`, { method: 'PUT', body }),
  remove: (id: number) => apiRequest<void>(`/api/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: number, seats: number) =>
    apiRequest<EventItem>(`/api/events/${id}/add-seats`, { method: 'POST', body: { seats } }),
  book: (id: number, tickets: number) =>
    apiRequest<Booking>(`/api/events/${id}/book`, { method: 'POST', body: { tickets } }),
};

export const bookingsApi = {
  mine: () => apiRequest<Booking[]>('/api/bookings/me'),
  cancel: (id: number) => apiRequest<Booking>(`/api/bookings/${id}/cancel`, { method: 'POST' }),
};
