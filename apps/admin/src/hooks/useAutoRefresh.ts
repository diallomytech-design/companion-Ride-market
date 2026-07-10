import { useEffect, useRef } from 'react';

// Consolidates the "keep this admin page's data current" boilerplate that
// was being hand-rolled per page (Dashboard, Trips, ...): fetches on mount,
// on a fixed interval, and whenever the browser tab regains focus. Not true
// real-time push - that would require admin pages to read Supabase directly
// (new RLS policies granting broad admin access) instead of through the
// service-role API routes they use today. A short poll is the pragmatic
// middle ground: near-real-time without that architecture change.
export function useAutoRefresh(load: (isManualRefresh?: boolean) => void, intervalMs = 15_000) {
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    loadRef.current();

    const interval = setInterval(() => loadRef.current(), intervalMs);
    const onFocus = () => loadRef.current();
    window.addEventListener('focus', onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intervalMs]);
}
