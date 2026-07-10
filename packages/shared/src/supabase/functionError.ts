// Edge Functions return a JSON `{ error: string }` body on failure; parse it
// out so callers see the real reason instead of a generic HTTP message.
export async function extractFunctionErrorMessage(fnError: unknown, fallback: string): Promise<string> {
  const context = (fnError as { context?: Response })?.context;
  if (context && typeof context.json === 'function') {
    try {
      const body = await context.json();
      if (body?.error) return body.error;
    } catch {
      // response body wasn't JSON - fall through to fallback
    }
  }
  return (fnError as { message?: string })?.message || fallback;
}
