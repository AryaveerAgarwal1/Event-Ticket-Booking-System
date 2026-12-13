import { useState } from 'react';
import { CATEGORIES, type Category, type EventInput, type EventItem } from '../api/types';
import { errorMessage, toLocalInputValue } from '../lib/format';
import { Modal } from './Modal';

interface EventFormDialogProps {
  /** When given, the form edits this event; otherwise it creates a new one. */
  event?: EventItem;
  onSubmit: (input: EventInput) => Promise<unknown>;
  onClose: () => void;
}

type FormValues = Record<'code' | 'name' | 'venue' | 'category' | 'startsAt' | 'price' | 'seatsAvailable', string>;
type FormErrors = Partial<Record<keyof FormValues, string>>;

const initialValues = (event?: EventItem): FormValues => ({
  code: event?.code ?? '',
  name: event?.name ?? '',
  venue: event?.venue ?? '',
  category: event?.category ?? 'concert',
  startsAt: event ? toLocalInputValue(event.startsAt) : '',
  price: event ? String(event.price) : '',
  seatsAvailable: event ? String(event.seatsAvailable) : '',
});

/**
 * Client-side checks mirroring the API's validation, for instant feedback.
 * `unchangedStartsAt` is the form value of an edited event's original start: it is not
 * re-checked against "now", so past events can still have other details corrected.
 */
export function validateEventForm(v: FormValues, now = new Date(), unchangedStartsAt?: string): FormErrors {
  const errors: FormErrors = {};
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{1,31}$/.test(v.code.trim())) errors.code = '2–32 letters, digits, “-” or “_”';
  if (!v.name.trim()) errors.name = 'Name is required';
  if (!v.venue.trim()) errors.venue = 'Venue is required';
  if (!v.startsAt) errors.startsAt = 'Pick a date and time';
  else if (v.startsAt !== unchangedStartsAt && new Date(v.startsAt).getTime() <= now.getTime()) errors.startsAt = 'Must be in the future';
  if (!/^\d+(\.\d{1,2})?$/.test(v.price.trim())) errors.price = 'A non-negative amount with up to 2 decimals';
  if (!/^\d+$/.test(v.seatsAvailable.trim())) errors.seatsAvailable = 'A whole number, 0 or more';
  return errors;
}

/** Admin form to create or edit an event. */
export function EventFormDialog({ event, onSubmit, onClose }: EventFormDialogProps) {
  const [values, setValues] = useState<FormValues>(() => initialValues(event));
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const field = (key: keyof FormValues) => ({
    id: `ev-${key}`,
    value: values[key],
    'aria-invalid': Boolean(errors[key]),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setValues((v) => ({ ...v, [key]: e.target.value })),
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const originalStart = event ? toLocalInputValue(event.startsAt) : undefined;
    const found = validateEventForm(values, new Date(), originalStart);
    setErrors(found);
    setServerError(null);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      await onSubmit({
        code: values.code.trim(),
        name: values.name.trim(),
        venue: values.venue.trim(),
        category: values.category as Category,
        // datetime-local has minute precision; keep the exact original instant when untouched.
        startsAt: event && values.startsAt === originalStart ? event.startsAt : new Date(values.startsAt).toISOString(),
        price: Number(values.price),
        seatsAvailable: Number(values.seatsAvailable),
      });
    } catch (err) {
      setServerError(errorMessage(err));
      setSubmitting(false);
    }
  };

  const Error = ({ name }: { name: keyof FormValues }) => (errors[name] ? <p className="field-error">{errors[name]}</p> : null);

  return (
    <Modal title={event ? `Edit ${event.name}` : 'New event'} subtitle={event ? `Event code ${event.code}` : 'Add an event to the catalogue.'} onClose={onClose} size="lg">
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="ev-name" className="field-label">Event name</label>
          <input className="field" {...field('name')} />
          <Error name="name" />
        </div>
        <div>
          <label htmlFor="ev-code" className="field-label">Event code</label>
          <input className="field font-mono uppercase" placeholder="ROCK-2030" {...field('code')} />
          <Error name="code" />
        </div>
        <div>
          <label htmlFor="ev-category" className="field-label">Category</label>
          <select className="field capitalize" {...field('category')}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="ev-venue" className="field-label">Venue</label>
          <input className="field" {...field('venue')} />
          <Error name="venue" />
        </div>
        <div>
          <label htmlFor="ev-startsAt" className="field-label">Date &amp; time</label>
          <input type="datetime-local" className="field" {...field('startsAt')} />
          <Error name="startsAt" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="ev-price" className="field-label">Price ₹</label>
            <input type="number" min={0} step="0.01" inputMode="decimal" className="field" {...field('price')} />
            <Error name="price" />
          </div>
          <div>
            <label htmlFor="ev-seatsAvailable" className="field-label">Seats</label>
            <input type="number" min={0} step={1} inputMode="numeric" className="field" {...field('seatsAvailable')} />
            <Error name="seatsAvailable" />
          </div>
        </div>

        {serverError && (
          <p role="alert" className="rounded-xl bg-rose/10 px-3 py-2 text-sm font-medium text-rose sm:col-span-2">
            {serverError}
          </p>
        )}

        <div className="flex justify-end gap-3 sm:col-span-2">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving…' : event ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
