import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useSessionStore } from '../store/session.store';

// Locks the app whenever it leaves the foreground (if the user has app lock
// enabled) - RootNavigator renders AppLockScreen instead of the app while
// isLocked is true. Re-authentication itself (the actual Face ID/passcode
// prompt) happens in AppLockScreen's own mount effect, not here, so there's
// only one place that ever calls LocalAuthentication.authenticateAsync().
// No grace period: every background/foreground transition re-locks, matching
// a straightforward "always locked when not in use" promise.
export function useAppLockGate() {
  const appLockEnabled = useSessionStore((s) => s.appLockEnabled);
  const lock = useSessionStore((s) => s.lock);
  const appState = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    if (!appLockEnabled) return;

    const subscription = AppState.addEventListener('change', (nextState) => {
      if (appState.current.match(/active/) && nextState.match(/inactive|background/)) {
        lock();
      }
      appState.current = nextState;
    });

    return () => subscription.remove();
  }, [appLockEnabled, lock]);
}
