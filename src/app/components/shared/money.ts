// Formats a naira amount for messages. Templates use the currency pipe instead.
export const naira = (value: number | null | undefined): string =>
  typeof value === 'number' ? `₦${value.toLocaleString('en-NG')}` : '—';
