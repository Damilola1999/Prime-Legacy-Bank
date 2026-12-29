// Turns an HttpClient error into a message we can show the user.
export function HttpErrorsTs(
  err: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  const e = err as { status?: number; error?: { message?: unknown; error?: unknown } };
  if (e?.status === 0) {
    return 'Cannot reach the server. Check your connection and try again.';
  }
  const message = e?.error?.message ?? e?.error?.error;
  return typeof message === 'string' ? message : fallback;
}
