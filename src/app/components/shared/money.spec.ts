import { naira } from './money';

describe('naira', () => {
  it('formats a whole amount with the naira sign', () => {
    expect(naira(5000)).toBe('₦5,000');
  });

  it('returns a dash when the value is missing', () => {
    expect(naira(null)).toBe('—');
    expect(naira(undefined)).toBe('—');
  });
});
