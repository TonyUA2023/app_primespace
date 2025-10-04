// =====================================================
// FILE: src/services/backgroundNotifications.ts (UPDATED VERSION)
// Compatible with Expo Go for development
// =====================================================

import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AppState, AppStateStatus } from 'react-native';
import { fetchAppointments } from '../store/slices/appointmentSlice';
import {
  addNotification,
  handleReceivedNotification,
  incrementBadge
} from '../store/slices/notificationSlice';
import { store } from '../store/store';
import { notificationService } from './api/notifications';

// Check if we're running in Expo Go
const isExpoGo = Constants.appOwnership === 'expo';

// Background notification payload interface
export interface BackgroundNotificationPayload {
  id: string;
  type: 'new_appointment' | 'status_change' | 'reminder' | 'general';
  title: string;
  message: string;
  appointmentId?: number;
  customerId?: number;
  data?: any;
  createdAt?: string;
}

// Simplified notification manager that works in Expo Go
class BackgroundNotificationManager {
  private isInitialized = false;
  private appStateSubscription: any = null;
  private notificationCheckInterval: NodeJS.Timeout | null = null;
  private lastCheckTime: Date = new Date();
  private notificationListeners: (() => void)[] = [];

  /**
   * Initialize the background notification manager
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.log('📱 Background notification manager already initialized');
      return;
    }

    try {
      console.log(isExpoGo 
        ? '📱 Initializing notifications for Expo Go (limited functionality)' 
        : '📱 Initializing full notification system');

      // Listen for app state changes
      this.appStateSubscription = AppState.addEventListener('change', this.handleAppStateChange);

      // Setup notification listeners for when app is active
      this.setupActiveNotificationListeners();

      // For Expo Go, use a simple interval instead of background fetch
      if (isExpoGo) {
        this.setupExpoGoFallback();
      } else {
        // Try to setup background fetch for production builds
        await this.setupBackgroundFetch();
      }

      this.isInitialized = true;
      console.log('✅ Background notification manager initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize background notifications:', error);
      // Continue initialization even if background fetch fails
      this.isInitialized = true;
    }
  }

  /**
   * Setup fallback for Expo Go (no background fetch)
   */
  private setupExpoGoFallback(): void {
    console.log('📱 Using Expo Go fallback - notifications will be checked when app becomes active');
    
    // Set up a timer that checks while app is active (for development only)
    this.notificationCheckInterval = setInterval(async () => {
      if (AppState.currentState === 'active') {
        const now = new Date();
        // Only check every 2 minutes to avoid spam
        if (now.getTime() - this.lastCheckTime.getTime() > 2 * 60 * 1000) {
          await this.checkForNotifications();
          this.lastCheckTime = now;
        }
      }
    }, 2 * 60 * 1000); // Every 2 minutes when active
  }

  /**
   * Setup background fetch for production builds
   */
  private async setupBackgroundFetch(): Promise<void> {
    try {
      // Dynamic import to avoid issues in Expo Go
      const BackgroundFetch = await import('expo-background-fetch');
      const TaskManager = await import('expo-task-manager');

      const BACKGROUND_FETCH_TASK = 'background-notification-fetch';

      // Define background task
      TaskManager.defineTask(BACKGROUND_FETCH_TASK, async () => {
        console.log('🔄 Background fetch executed');
        try {
          await this.checkForNotifications();
          return BackgroundFetch.BackgroundFetchResult.NewData;
        } catch (error) {
          console.error('❌ Background fetch error:', error);
          return BackgroundFetch.BackgroundFetchResult.Failed;
        }
      });

      // Register background fetch
      await BackgroundFetch.registerTaskAsync(BACKGROUND_FETCH_TASK, {
        minimumInterval: 15 * 60 * 1000, // 15 minutes
        stopOnTerminate: false,
        startOnBoot: true,
      });

      console.log('✅ Background fetch registered successfully');
    } catch (error) {
      console.error('⚠️ Failed to setup background fetch:', error);
      console.log('📱 Falling back to app-active checking only');
    }
  }

  /**
   * Handle app state changes
   */
  private handleAppStateChange = (nextAppState: AppStateStatus): void => {
    console.log('📱 App state changed to:', nextAppState);
    
    if (nextAppState === 'active') {
      this.handleAppBecameActive();
    } else if (nextAppState === 'background') {
      this.handleAppWentToBackground();
    }
  };

  /**
   * Handle app becoming active
   */
  private async handleAppBecameActive(): Promise<void> {
    try {
      console.log('✅ App became active - checking for updates');
      
      // Clear badge when app becomes active
      await notificationService.clearBadgeCount();
      
      // Check for new notifications
      await this.checkForNotifications();
      
      // Refresh appointments if authenticated
      const state = store.getState();
      if (state.auth.isAuthenticated) {
        store.dispatch(fetchAppointments({}));
      }
      
      console.log('✅ App active refresh completed');
    } catch (error) {
      console.error('❌ Error handling app became active:', error);
    }
  }

  /**
   * Handle app going to background
   */
  private async handleAppWentToBackground(): Promise<void> {
    try {
      // Update badge when app goes to background
      const notificationState = store.getState().notifications;
      await notificationService.updateBadgeCount(notificationState.badge);
      
      console.log('📱 App went to background - badge updated:', notificationState.badge);
    } catch (error) {
      console.error('❌ Error handling app went to background:', error);
    }
  }

  /**
   * Check for new notifications from backend
   */
  async checkForNotifications(): Promise<void> {
    try {
      const authState = store.getState().auth;
      
      if (!authState.isAuthenticated || !authState.token) {
        console.log('⏭️ Not authenticated, skipping notification check');
        return;
      }

      const apiUrl = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.18.30:8000/api';
      
      console.log('🔍 Checking for new notifications...');
      
      const response = await fetch(`${apiUrl}/admin/notifications/pending`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${authState.token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        
        if (data.success && data.data && Array.isArray(data.data) && data.data.length > 0) {
          console.log(`📨 Found ${data.data.length} new notifications`);
          
          // Process each notification
          for (const notificationData of data.data) {
            await this.processBackgroundNotification(notificationData);
          }
        } else {
          console.log('📭 No new notifications');
        }
      } else if (response.status === 404) {
        // Endpoint might not exist yet, which is fine
        console.log('📭 Notification endpoint not available');
      } else {
        console.warn('⚠️ Failed to fetch notifications:', response.status, response.statusText);
      }
    } catch (error) {
      // Don't log network errors in development as they're expected
      if (!error.message?.includes('Network request failed')) {
        console.error('❌ Error checking for notifications:', error);
      }
    }
  }

  /**
   * Process a background notification
   */
  private async processBackgroundNotification(data: BackgroundNotificationPayload): Promise<void> {
    try {
      console.log('📬 Processing notification:', data.type);

      // Add to Redux store
      store.dispatch(addNotification({
        appointmentId: data.appointmentId,
        customerId: data.customerId,
        type: data.type,
        title: data.title,
        message: data.message,
        data: data.data,
      }));
      
      // If app is not active, show local notification and increment badge
      if (AppState.currentState !== 'active') {
        // Send local notification
        await notificationService.sendLocalNotification({
          appointmentId: data.appointmentId,
          customerId: data.customerId,
          type: data.type,
          title: data.title,
          message: data.message,
        });
        
        // Increment badge
        store.dispatch(incrementBadge());
      }
      
      console.log('✅ Notification processed successfully:', data.type);
    } catch (error) {
      console.error('❌ Error processing notification:', error);
    }
  }

  /**
   * Setup notification listeners for when app is active
   */
  private setupActiveNotificationListeners(): void {
    // Listen for notifications received while app is active
    const notificationListener = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log('📨 Notification received while active:', notification.request.content.title);
        
        const data = notification.request.content.data;
        if (data) {
          store.dispatch(handleReceivedNotification(notification));
        }
      }
    );

    // Listen for notification taps
    const responseListener = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        console.log('👆 Notification tapped:', response.notification.request.content.title);
        this.handleNotificationTap(response.notification.request.content.data);
      }
    );

    // Store listeners for cleanup
    this.notificationListeners.push(
      () => Notifications.removeNotificationSubscription(notificationListener),
      () => Notifications.removeNotificationSubscription(responseListener)
    );

    console.log('✅ Active notification listeners setup');
  }

  /**
   * Handle notification tap
   */
  private handleNotificationTap(data: any): void {
    if (data?.appointmentId) {
      console.log('🔗 Should navigate to appointment:', data.appointmentId);
      // TODO: Implement navigation logic here
      // You can dispatch a navigation action or use a navigation service
      
      // Clear badge since user interacted
      notificationService.clearBadgeCount();
    }
  }

  /**
   * Manual check for notifications (for testing)
   */
  async performManualCheck(): Promise<void> {
    console.log('🔄 Performing manual notification check...');
    await this.checkForNotifications();
  }

  /**
   * Get current status
   */
  getStatus(): {
    isInitialized: boolean;
    isExpoGo: boolean;
    hasBackgroundFetch: boolean;
    lastCheckTime: Date;
  } {
    return {
      isInitialized: this.isInitialized,
      isExpoGo,
      hasBackgroundFetch: !isExpoGo,
      lastCheckTime: this.lastCheckTime,
    };
  }

  /**
   * Check if manager is active
   */
  isActive(): boolean {
    return this.isInitialized;
  }

  /**
   * Cleanup and stop the manager
   */
  cleanup(): void {
    console.log('🧹 Cleaning up background notification manager...');
    
    // Remove app state listener
    if (this.appStateSubscription) {
      this.appStateSubscription.remove();
      this.appStateSubscription = null;
    }
    
    // Clear check interval
    if (this.notificationCheckInterval) {
      clearInterval(this.notificationCheckInterval);
      this.notificationCheckInterval = null;
    }
    
    // Remove notification listeners
    this.notificationListeners.forEach(cleanup => cleanup());
    this.notificationListeners = [];
    
    this.isInitialized = false;
    console.log('✅ Background notification manager cleaned up');
  }
}

// Export singleton instance
export const backgroundNotificationManager = new BackgroundNotificationManager();
export default backgroundNotificationManager;