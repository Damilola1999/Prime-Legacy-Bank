import { HttpErrorsTs } from './http-errors';

describe('HttpErrorsTs', () => {
  it('returns the server message from error.message', () => {
    expect(HttpErrorsTs({ error: { message: 'Invalid PIN' } })).toBe('Invalid PIN');
  });

  it('falls back to error.error when message is missing', () => {
    expect(HttpErrorsTs({ error: { error: 'Account frozen' } })).toBe('Account frozen');
  });

  it('shows a network message when status is 0', () => {
    expect(HttpErrorsTs({ status: 0 })).toBe(
      'Cannot reach the server. Check your connection and try again.',
    );
  });

  it('uses the default fallback when nothing useful is returned', () => {
    expect(HttpErrorsTs(new Error('boom'))).toBe('Something went wrong. Please try again.');
  });

  it('uses a custom fallback when one is given', () => {
    expect(HttpErrorsTs(null, 'Invalid email or password.')).toBe('Invalid email or password.');
  });
});
