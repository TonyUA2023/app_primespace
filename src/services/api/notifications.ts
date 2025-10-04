// =====================================================
// FILE: src/services/api/notifications.ts - VERSIÓN CORREGIDA
// =====================================================

import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// MEJORA: Importa el tipo 'Subscription' para un código más seguro

// (El resto de tu código inicial no cambia)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export interface NotificationData {
  appointmentId?: number;
  customerId?: number;
  type: 'new_appointment' | 'status_change' | 'reminder' | 'general';
  title: string;
  message: string;
  [key: string]: any;
}

class NotificationService {
  // MEJORA: Se usan tipos específicos en lugar de 'any'
  private notificationListener: Notifications.Subscription | null = null;
  private responseListener: Notifications.Subscription | null = null;
  private isInitialized: boolean = false;

  // ... (Toda tu función initialize y las demás permanecen igual) ...
  
  /**
   * Initialize notification service
   */
  async initialize(): Promise<string | null> {
    try {
      if (this.isInitialized) {
        console.log('🔔 Notification service already initialized');
        return this.getExistingToken();
      }

      // Request permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      
      if (finalStatus !== 'granted') {
        console.log('❌ Push notification permissions not granted');
        return null;
      }

      // Get Expo push token
      let token = null;
      if (Device.isDevice) {
        try {
          const tokenData = await Notifications.getExpoPushTokenAsync({
            projectId: Constants.expoConfig?.extra?.eas?.projectId
          });
          token = tokenData.data;
        } catch (error) {
          console.error('Error getting push token:', error);
          // Continue without token
        }
      } else {
        // Development token for simulator
        token = `LocalToken_${Date.now()}`;
        console.log('📱 Using development token for simulator');
      }

      // Setup Android notification channel
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('appointments', {
          name: 'Appointments',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#6366f1',
          sound: 'default',
          enableLights: true,
          enableVibrate: true,
        });
      }

      this.isInitialized = true;
      console.log('✅ Notification service initialized');
      return token;
      
    } catch (error) {
      console.error('❌ Error initializing notifications:', error);
      return null;
    }
  }

  /**
   * Get existing push token if available
   */
  private async getExistingToken(): Promise<string | null> {
    try {
      if (Device.isDevice) {
        const tokenData = await Notifications.getExpoPushTokenAsync({
          projectId: Constants.expoConfig?.extra?.eas?.projectId
        });
        return tokenData.data;
      }
      return `LocalToken_${Date.now()}`;
    } catch (error) {
      console.error('Error getting existing token:', error);
      return null;
    }
  }

  /**
   * Send local notification with validation
   */
  async sendLocalNotification(data: NotificationData): Promise<void> {
    try {
      // Validate required fields
      const notificationTitle = data.title || 'Notification';
      const notificationBody = data.message || data.title || 'You have a new notification';

      console.log('📤 Sending local notification:', {
        title: notificationTitle,
        body: notificationBody,
        type: data.type
      });

      const content: Notifications.NotificationContentInput = {
        title: notificationTitle,
        body: notificationBody,
        data: {
          appointmentId: data.appointmentId,
          customerId: data.customerId,
          type: data.type,
          ...data,
        } as any,
        sound: true,
        priority: Notifications.AndroidNotificationPriority.HIGH,
        badge: 1,
      };

      await Notifications.scheduleNotificationAsync({
        content,
        trigger: null, // Send immediately
      });

      console.log('✅ Local notification sent successfully');
      
    } catch (error) {
      console.error('❌ Error sending local notification:', error);
      throw error;
    }
  }

  /**
   * Schedule notification with validation
   */
  async scheduleNotification(data: NotificationData, date: Date): Promise<string | null> {
    try {
      // Validate future date
      const now = new Date();
      if (date <= now) {
        console.warn('⚠️ Cannot schedule notification in the past');
        return null;
      }

      // Ensure valid strings
      const notificationTitle = data.title || 'Reminder';
      const notificationBody = data.message || `Reminder: ${data.title}` || 'You have a scheduled reminder';

      console.log('⏰ Scheduling notification for:', date.toISOString());

      const content: Notifications.NotificationContentInput = {
        title: notificationTitle,
        body: notificationBody,
        data: {
          appointmentId: data.appointmentId,
          customerId: data.customerId,
          type: data.type,
          scheduledFor: date.toISOString(),
          ...data,
        } as any,
        sound: true,
        priority: Notifications.AndroidNotificationPriority.HIGH,
        badge: 1,
      };

      const notificationId = await Notifications.scheduleNotificationAsync({
        content,
        trigger: date,
      });

      console.log('✅ Notification scheduled with ID:', notificationId);
      return notificationId;
      
    } catch (error) {
      console.error('❌ Error scheduling notification:', error);
      return null;
    }
  }

  /**
   * Setup notification listeners
   */
  setupNotificationListeners(
    onReceived: (notification: Notifications.Notification) => void,
    onResponse: (response: Notifications.NotificationResponse) => void
  ): () => void {
    // Remove existing listeners if any
    this.removeListeners();

    // Listener for notifications received while app is in foreground
    this.notificationListener = Notifications.addNotificationReceivedListener(notification => {
      console.log('📨 Notification received in foreground');
      onReceived(notification);
    });

    // Listener for when user interacts with notification
    this.responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('👆 User interacted with notification');
      onResponse(response);
    });

    // Return cleanup function
    return () => this.removeListeners();
  }


  // ========================================================
  // AQUÍ ESTÁ LA FUNCIÓN CORREGIDA
  // ========================================================
  /**
   * Remove notification listeners
   */
  private removeListeners(): void {
    if (this.notificationListener) {
      // Forma correcta: llamar a .remove() en el objeto de suscripción
      this.notificationListener.remove();
      this.notificationListener = null;
    }
    if (this.responseListener) {
      // Forma correcta: llamar a .remove() en el objeto de suscripción
      this.responseListener.remove();
      this.responseListener = null;
    }
  }
  // ========================================================

  /**
   * Clear notification badge
   */
  async clearBadgeCount(): Promise<void> {
    try {
      await Notifications.setBadgeCountAsync(0);
      console.log('🔔 Badge cleared');
    } catch (error) {
      console.error('Error clearing badge:', error);
    }
  }

  /**
   * Update badge count
   */
  async updateBadgeCount(count: number): Promise<void> {
    try {
      const validCount = Math.max(0, Math.floor(count));
      await Notifications.setBadgeCountAsync(validCount);
      console.log(`🔔 Badge updated to ${validCount}`);
    } catch (error) {
      console.error('Error updating badge count:', error);
    }
  }

  /**
   * Cancel scheduled notification
   */
  async cancelScheduledNotification(notificationId: string): Promise<void> {
    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
      console.log('❌ Cancelled scheduled notification:', notificationId);
    } catch (error) {
      console.error('Error cancelling notification:', error);
    }
  }

  /**
   * Cancel all scheduled notifications
   */
  async cancelAllScheduledNotifications(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      console.log('❌ Cancelled all scheduled notifications');
    } catch (error) {
      console.error('Error cancelling all notifications:', error);
    }
  }

  /**
   * Get all scheduled notifications
   */
  async getScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
    try {
      const notifications = await Notifications.getAllScheduledNotificationsAsync();
      return notifications;
    } catch (error) {
      console.error('Error getting scheduled notifications:', error);
      return [];
    }
  }

  async sendTestNotification(): Promise<void> {
    try {
      console.log('📤 Sending TEST local notification...');

      const testData: NotificationData = {
        type: 'general',
        title: '✅ Notificación de Prueba',
        message: '¡Si puedes ver esto, las notificaciones locales funcionan!',
      };

      // Reutilizamos el método que ya existe para enviar la notificación
      await this.sendLocalNotification(testData);

    } catch (error) {
      console.error('❌ Error sending TEST notification:', error);
      // Lanza el error para que el componente que lo llamó (ProfileScreen) pueda manejarlo
      throw error;
    }
  }

  /**
   * Check if notifications are enabled
   */
  async areNotificationsEnabled(): Promise<boolean> {
    try {
      const { status } = await Notifications.getPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('Error checking notification permissions:', error);
      return false;
    }
  }
}

// Export singleton instance
export const notificationService = new NotificationService();
export default notificationService;