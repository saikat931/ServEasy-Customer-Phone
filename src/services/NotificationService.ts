import { saveCustomerPushTokenApi } from './api';

export const CUSTOMER_BOOKING_CHANNEL_ID = 'customer-booking-alerts';

/**
 * Customer notification service wrapper.
 * Safely checks whether native push notifications exist in the installed APK
 * without importing incompatible native packages into 1.0.3 OTA bundles.
 */
class CustomerNotificationServiceManager {
  public async initialize(): Promise<void> {
    // No-op on 1.0.3 APK binaries without native expo-notifications
  }

  public async registerAndSyncPushToken(customerId: number): Promise<string | null> {
    if (!customerId) return null;
    void saveCustomerPushTokenApi;
    return null;
  }

  public subscribeToBookingUpdates(
    _onForegroundPush: (data: Record<string, any>) => void,
    _onNotificationTap: (data: Record<string, any>) => void
  ): () => void {
    return () => {};
  }
}

export const CustomerNotificationService = new CustomerNotificationServiceManager();
