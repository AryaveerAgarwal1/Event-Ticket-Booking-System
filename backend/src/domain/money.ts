/**
 * Money is stored as integer cents (paise) to avoid floating-point drift,
 * and exposed over the API as a decimal number with at most two places.
 */
export const toCents = (amount: number): number => Math.round(amount * 100);

export const fromCents = (cents: number): number => cents / 100;

/** True when `amount` has no more than two decimal places. */
export const hasAtMostTwoDecimals = (amount: number): boolean =>
  Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-7;
