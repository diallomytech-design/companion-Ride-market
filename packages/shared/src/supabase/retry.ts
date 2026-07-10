// React Native's very first network request after app launch (or after a
// WiFi/cell handoff) can fail with a bare `TypeError: Network request
// failed` before the OS networking stack has fully warmed up, even though
// the exact same request succeeds an instant later - this is a device/OS
// timing quirk, not a real server/validation error, so it's safe to retry
// transparently rather than surfacing it to the user.
function isTransientNetworkError(error: unknown): boolean {
  return error instanceof TypeError && /network request failed/i.test(error.message);
}

export async function withNetworkRetry<T>(
  fn: () => Promise<T>,
  { retries = 1, delayMs = 500 }: { retries?: number; delayMs?: number } = {}
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= retries || !isTransientNetworkError(error)) throw error;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}
