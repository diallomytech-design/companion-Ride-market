import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { updatePushToken } from '@companion/shared';

// Required or foreground notifications are silently suppressed by default.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Fire-and-forget: registering a push token is a background nicety, never a
// blocking requirement. Permission denial or any failure here is logged and
// swallowed, not surfaced to the user - the app must work identically
// whether or not this succeeds.
export function usePushNotificationRegistration(userId: string | null) {
  useEffect(() => {
    if (!userId) return;

    const register = async () => {
      try {
        if (!Device.isDevice) return; // simulators/emulators can't receive real push

        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;
        if (existingStatus !== 'granted') {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }
        if (finalStatus !== 'granted') return;

        const projectId = Constants.expoConfig?.extra?.eas?.projectId;
        if (!projectId) return;

        const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
        await updatePushToken(userId, token);
      } catch (error) {
        console.error('Push notification registration failed:', error);
      }
    };

    register();
  }, [userId]);
}
