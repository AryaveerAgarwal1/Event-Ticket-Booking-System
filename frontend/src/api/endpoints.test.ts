import { toSearchParams } from './endpoints';

describe('toSearchParams', () => {
  it('omits empty filters', () => {
    expect(toSearchParams({ name: '  ', venue: '', category: '' }).toString()).toBe('');
  });

  it('trims text filters and passes categories and prices through', () => {
    const params = toSearchParams({ name: ' rock ', category: 'concert', minPrice: '100', maxPrice: '500' });

    expect(params.get('name')).toBe('rock');
    expect(params.get('category')).toBe('concert');
    expect(params.get('minPrice')).toBe('100');
    expect(params.get('maxPrice')).toBe('500');
  });

  it('expands local calendar dates to the start and end of that local day', () => {
    const params = toSearchParams({ dateFrom: '2030-01-10', dateTo: '2030-01-12' });

    expect(params.get('dateFrom')).toBe(new Date(2030, 0, 10, 0, 0, 0, 0).toISOString());
    expect(params.get('dateTo')).toBe(new Date(2030, 0, 12, 23, 59, 59, 999).toISOString());
  });

  it('only sends includePast when set', () => {
    expect(toSearchParams({ includePast: false }).has('includePast')).toBe(false);
    expect(toSearchParams({ includePast: true }).get('includePast')).toBe('true');
  });
});
