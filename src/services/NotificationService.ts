import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { saveCustomerPushTokenApi } from './api';

export const CUSTOMER_BOOKING_CHANNEL_ID = 'customer-booking-alerts';

function getNotificationsModule(): typeof import('expo-notifications') | null {
  try {
    return require('expo-notifications');
  } catch {
    // Gracefully fall back if an older binary APK doesn't include expo-notifications native code
    return null;
  }
}

async function ensureCustomerAlertsChannel(
  Notifications: typeof import('expo-notifications')
): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(CUSTOMER_BOOKING_CHANNEL_ID, {
      name: 'Booking Status Updates',
      description: 'Notifies you when a provider accepts, declines, or when an awaiting request expires.',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 350, 200, 350],
      enableVibrate: true,
      showBadge: true,
      sound: 'default',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  } catch (err) {
    console.warn('[CustomerNotificationService] Failed to set notification channel:', err);
  }
}

async function ensureNotificationPermission(
  Notifications: typeof import('expo-notifications')
): Promise<boolean> {
  try {
    const perms = await Notifications.getPermissionsAsync();
    if (perms.granted || perms.status === 'granted') {
      return true;
    }
    if (perms.canAskAgain !== false) {
      const req = await Notifications.requestPermissionsAsync();
      return Boolean(req.granted || req.status === 'granted');
    }
  } catch (err) {
    console.warn('[CustomerNotificationService] Permission check failed:', err);
  }
  return false;
}

class CustomerNotificationServiceManager {
  private isInitialized = false;

  /**
   * Configure foreground notification presentation, Android alert channel, and OS permissions.
   */
  public async initialize(): Promise<void> {
    const Notifications = getNotificationsModule();
    if (!Notifications) return;

    try {
      if (!this.isInitialized) {
        this.isInitialized = true;
        Notifications.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: true,
            shouldSetBadge: true,
          }),
        });
      }
      await ensureCustomerAlertsChannel(Notifications);
      await ensureNotificationPermission(Notifications);
    } catch (err) {
      console.warn('[CustomerNotificationService] Init error:', err);
    }
  }

  /**
   * Request/verify push permissions, obtain the Expo push token, and sync it to site_user.expo_push_token.
   */
  public async registerAndSyncPushToken(customerId: number): Promise<string | null> {
    if (!customerId) return null;
    const Notifications = getNotificationsModule();
    if (!Notifications || !Notifications.getExpoPushTokenAsync) return null;

    try {
      await ensureCustomerAlertsChannel(Notifications);
      const granted = await ensureNotificationPermission(Notifications);
      if (!granted) return null;

      const projectId =
        Constants?.expoConfig?.extra?.eas?.projectId ||
        Constants?.easConfig?.projectId ||
        'f8663a44-0e11-488b-a7f1-b7e5a502e95d';

      const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId });
      const token = tokenRes?.data;
      if (token) {
        await saveCustomerPushTokenApi(customerId, token);
        return token;
      }
    } catch (err) {
      console.warn('[CustomerNotificationService] Push token sync unavailable:', err);
    }
    return null;
  }

  /**
   * Subscribe to foreground push receipts and notification taps (including cold starts).
   */
  public subscribeToBookingUpdates(
    onForegroundPush: (data: Record<string, any>) => void,
    onNotificationTap: (data: Record<string, any>) => void
  ): () => void {
    const Notifications = getNotificationsModule();
    if (!Notifications) return () => {};

    let isDisposed = false;
    (async () => {
      try {
        const lastResponse =
          (Notifications.getLastNotificationResponseAsync
            ? await Notifications.getLastNotificationResponseAsync()
            : Notifications.getLastNotificationResponse?.()) ?? null;
        const lastData = lastResponse?.notification?.request?.content?.data as Record<string, any> | undefined;
        if (!isDisposed && lastData && (lastData.actionTab === 'bookings' || lastData.type === 'booking_status_update')) {
          onNotificationTap(lastData);
          if (Notifications.clearLastNotificationResponseAsync) {
            await Notifications.clearLastNotificationResponseAsync();
          } else {
            Notifications.clearLastNotificationResponse?.();
          }
        }
      } catch (_) {}
    })();

    let fgSub: { remove: () => void } | null = null;
    let tapSub: { remove: () => void } | null = null;

    try {
      if (Notifications.addNotificationReceivedListener) {
        fgSub = Notifications.addNotificationReceivedListener((notification) => {
          const data = notification?.request?.content?.data as Record<string, any> | undefined;
          if (data && (data.actionTab === 'bookings' || data.type === 'booking_status_update')) {
            onForegroundPush(data);
          }
        });
      }
      if (Notifications.addNotificationResponseReceivedListener) {
        tapSub = Notifications.addNotificationResponseReceivedListener((response) => {
          const data = response?.notification?.request?.content?.data as Record<string, any> | undefined;
          if (data && (data.actionTab === 'bookings' || data.type === 'booking_status_update')) {
            onNotificationTap(data);
          }
        });
      }
    } catch (err) {
      console.warn('[CustomerNotificationService] Listener error:', err);
    }

    return () => {
      isDisposed = true;
      try { fgSub?.remove(); } catch (_) {}
      try { tapSub?.remove(); } catch (_) {}
    };
  }
}

export const CustomerNotificationService = new CustomerNotificationServiceManager();
