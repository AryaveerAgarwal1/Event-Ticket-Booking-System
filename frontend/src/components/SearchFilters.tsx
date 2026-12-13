import { CATEGORIES, type EventSearch } from '../api/types';
import { categoryStyle } from '../lib/categories';
import { SearchIcon, SlidersIcon } from './Icons';
import { useState } from 'react';

interface SearchFiltersProps {
  value: EventSearch;
  onChange: (next: EventSearch) => void;
}

export const EMPTY_SEARCH: EventSearch = {
  name: '', venue: '', category: '', dateFrom: '', dateTo: '', minPrice: '', maxPrice: '', includePast: false,
};

export const isEmptySearch = (s: EventSearch) =>
  !s.name?.trim() && !s.venue?.trim() && !s.category && !s.dateFrom && !s.dateTo && !s.minPrice && !s.maxPrice && !s.includePast;

/** Search box + category chips + an expandable panel of advanced filters. */
export function SearchFilters({ value, onChange }: SearchFiltersProps) {
  const [showMore, setShowMore] = useState(Boolean(value.venue || value.dateFrom || value.dateTo || value.minPrice || value.maxPrice));
  const set = <K extends keyof EventSearch>(key: K, v: EventSearch[K]) => onChange({ ...value, [key]: v });
  const text = (key: 'name' | 'venue' | 'dateFrom' | 'dateTo' | 'minPrice' | 'maxPrice') => ({
    value: value[key] ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(key, e.target.value),
  });

  return (
    <section aria-label="Search and filter events" className="card p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search by event name</span>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-soft" />
          <input type="search" placeholder="Search events by name…" className="field rounded-full py-3 pl-11 text-base" {...text('name')} />
        </label>
        <div className="flex gap-2">
          <button type="button" className={`btn ${showMore ? 'btn-dark' : 'btn-ghost'}`} onClick={() => setShowMore((s) => !s)} aria-expanded={showMore} aria-controls="more-filters">
            <SlidersIcon /> Filters
          </button>
          {!isEmptySearch(value) && (
            <button type="button" className="btn btn-ghost" onClick={() => onChange(EMPTY_SEARCH)}>
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0" role="group" aria-label="Category">
        <Chip active={!value.category} onClick={() => set('category', '')}>All</Chip>
        {CATEGORIES.map((c) => (
          <Chip key={c} active={value.category === c} onClick={() => set('category', value.category === c ? '' : c)}>
            <span aria-hidden="true">{categoryStyle[c].glyph}</span> {c}
          </Chip>
        ))}
      </div>

      {showMore && (
        <div id="more-filters" className="mt-5 grid gap-4 border-t border-dashed border-ink/15 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="f-venue" className="field-label">Venue</label>
            <input id="f-venue" className="field" placeholder="e.g. Mumbai" {...text('venue')} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="f-from" className="field-label">From</label>
              <input id="f-from" type="date" className="field px-2.5" {...text('dateFrom')} />
            </div>
            <div>
              <label htmlFor="f-to" className="field-label">To</label>
              <input id="f-to" type="date" className="field px-2.5" {...text('dateTo')} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="f-min" className="field-label">Min ₹</label>
              <input id="f-min" type="number" min={0} inputMode="decimal" className="field" placeholder="0" {...text('minPrice')} />
            </div>
            <div>
              <label htmlFor="f-max" className="field-label">Max ₹</label>
              <input id="f-max" type="number" min={0} inputMode="decimal" className="field" placeholder="Any" {...text('maxPrice')} />
            </div>
          </div>
          <label className="flex cursor-pointer items-center gap-3 self-end rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-sm">
            <input type="checkbox" className="size-4 accent-coral" checked={Boolean(value.includePast)} onChange={(e) => set('includePast', e.target.checked)} />
            Include past events
          </label>
        </div>
      )}
    </section>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium capitalize transition ${
        active ? 'bg-ink text-paper' : 'border border-ink/10 bg-white text-ink-soft hover:border-ink/30 hover:text-ink'
      }`}
    >
      {children}
    </button>
  );
}
