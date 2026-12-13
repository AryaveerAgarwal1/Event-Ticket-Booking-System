import type { Category } from '../api/types';

/** Visual identity per category: stub colour and a small glyph. */
export const categoryStyle: Record<Category, { stub: string; chip: string; glyph: string; onStub: string }> = {
  concert: { stub: 'bg-coral', chip: 'bg-coral/10 text-coral', glyph: '♪', onStub: 'text-white' },
  conference: { stub: 'bg-teal', chip: 'bg-teal/10 text-teal', glyph: '◆', onStub: 'text-white' },
  sports: { stub: 'bg-grass', chip: 'bg-grass/10 text-grass', glyph: '●', onStub: 'text-white' },
  theatre: { stub: 'bg-plum', chip: 'bg-plum/10 text-plum', glyph: '☾', onStub: 'text-white' },
  comedy: { stub: 'bg-sun', chip: 'bg-sun/15 text-amber-700', glyph: '✦', onStub: 'text-ink' },
  festival: { stub: 'bg-rose', chip: 'bg-rose/10 text-rose', glyph: '✺', onStub: 'text-white' },
  workshop: { stub: 'bg-sky', chip: 'bg-sky/10 text-sky', glyph: '▲', onStub: 'text-white' },
  other: { stub: 'bg-ink/70', chip: 'bg-ink/10 text-ink', glyph: '■', onStub: 'text-white' },
};
