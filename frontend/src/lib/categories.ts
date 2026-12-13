import type { Category } from '../api/types';

/** Visual identity per category: stub colour and a small glyph. */
export const categoryStyle: Record<Category, { stub: string; chip: string; glyph: string }> = {
  concert: { stub: 'bg-coral', chip: 'bg-coral/10 text-coral', glyph: '♪' },
  conference: { stub: 'bg-teal', chip: 'bg-teal/10 text-teal', glyph: '◆' },
  sports: { stub: 'bg-grass', chip: 'bg-grass/10 text-grass', glyph: '●' },
  theatre: { stub: 'bg-plum', chip: 'bg-plum/10 text-plum', glyph: '☾' },
  comedy: { stub: 'bg-sun', chip: 'bg-sun/15 text-amber-700', glyph: '✦' },
  festival: { stub: 'bg-rose', chip: 'bg-rose/10 text-rose', glyph: '✺' },
  workshop: { stub: 'bg-sky', chip: 'bg-sky/10 text-sky', glyph: '▲' },
  other: { stub: 'bg-ink/70', chip: 'bg-ink/10 text-ink', glyph: '■' },
};
