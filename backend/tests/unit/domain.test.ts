import { fromCents, hasAtMostTwoDecimals, toCents } from '../../src/domain/money';
import { hasStarted } from '../../src/domain/event';

describe('money helpers', () => {
  it.each([
    [0.1 + 0.2, 30],
    [1499.99, 149999],
    [19.995, 2000],
  ])('converts %p to %p cents', (amount, cents) => {
    expect(toCents(amount)).toBe(cents);
  });

  it('converts cents back to a decimal amount', () => {
    expect(fromCents(149999)).toBe(1499.99);
  });

  it.each([
    [10, true],
    [10.5, true],
    [10.55, true],
    [10.555, false],
  ])('hasAtMostTwoDecimals(%p) is %p', (amount, expected) => {
    expect(hasAtMostTwoDecimals(amount)).toBe(expected);
  });
});

describe('hasStarted', () => {
  const event = { startsAt: '2030-01-01T10:00:00.000Z' };

  it('is false before the start time', () => {
    expect(hasStarted(event, new Date('2030-01-01T09:59:59.999Z'))).toBe(false);
  });

  it('is true exactly at, and after, the start time', () => {
    expect(hasStarted(event, new Date('2030-01-01T10:00:00.000Z'))).toBe(true);
    expect(hasStarted(event, new Date('2030-01-02T00:00:00.000Z'))).toBe(true);
  });
});
