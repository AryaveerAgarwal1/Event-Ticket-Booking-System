export type Role = 'user' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'comedy', 'festival', 'workshop', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface EventItem {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: Category;
  /** ISO-8601 UTC timestamp. */
  startsAt: string;
  price: number;
  seatsAvailable: number;
}

export type EventInput = Omit<EventItem, 'id'>;

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  status: 'confirmed' | 'cancelled';
  bookedAt: string;
  cancelledAt: string | null;
  canCancel: boolean;
  event: EventItem;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface EventSearch {
  name?: string;
  venue?: string;
  category?: Category | '';
  dateFrom?: string;
  dateTo?: string;
  minPrice?: string;
  maxPrice?: string;
  includePast?: boolean;
}
