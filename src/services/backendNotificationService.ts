// =====================================================
// FILE: src/services/backendNotificationService.ts
// Real-time notification service for backend appointments
// =====================================================

import { AppState, AppStateStatus } from 'react-native';
import { fetchAppointments } from '../store/slices/appointmentSlice';
import {
  addNotification,
  incrementBadge,
  setBadgeCount,
} from '../store/slices/notificationSlice';
import { store } from '../store/store';
import type { Appointment } from '../types';
import { notificationService } from './api/notifications';
import { TimezoneService } from './api/timezone';

// Configuration
const POLLING_INTERVAL = 30000; // 30 seconds
const IMMEDIATE_CHECK_DELAY = 5000; // 5 seconds for immediate checks
const MAX_RETRY_ATTEMPTS = 3;
const RETRY_DELAY = 5000;

// Interface for backend notification data
export interface BackendNotification {
  id: string;
  type: 'new_appointment' | 'appointment_update' | 'status_change' | 'cancellation';
  appointmentId: number;
  appointment?: Appointment;
  message: string;
  createdAt: string;
  priority: 'high' | 'normal' | 'low';
  metadata?: {
    source: 'web' | 'backend' | 'api';
    customerName?: string;
    serviceName?: string;
    appointmentDate?: string;
    appointmentTime?: string;
    previousStatus?: string;
    newStatus?: string;
  };
}

// Service class for backend notifications
class BackendNotificationService {
  private pollingInterval: NodeJS.Timeout | null = null;
  private isPolling = false;
  private lastCheckTime: Date | null = null;
  private retryCount = 0;
  private isInitialized = false;
  private appStateSubscription: any = null;
  private processedNotificationIds = new Set<string>();
  private webSocketConnection: WebSocket | null = null;
  private useWebSocket = false; // Can be enabled if WebSocket server is available

  /**
   * Initialize the service
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.log('📱 Backend notification service already initialized');
      return;
    }

    try {
      console.log('🚀 Initializing backend notification service...');
      
      // Setup app state listener
      this.setupAppStateListener();
      
      // Try to establish WebSocket connection if enabled
      if (this.useWebSocket) {
        await this.connectWebSocket();
      }
      
      // Start polling as fallback or primary method
      this.startPolling();
      
      // Mark as initialized
      this.isInitialized = true;
      this.lastCheckTime = new Date();
      
      console.log('✅ Backend notification service initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize backend notification service:', error);
      throw error;
    }
  }

  /**
   * Setup app state listener
   */
  private setupAppStateListener(): void {
    this.appStateSubscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        // App became active - check immediately
        this.checkForNotificationsImmediately();
      } else if (nextAppState === 'background') {
        // App went to background - pause polling
        this.pausePolling();
      }
    });
  }

  /**
   * Connect to WebSocket for real-time updates (optional)
   */
  private async connectWebSocket(): Promise<void> {
    try {
      const authState = store.getState().auth;
      if (!authState.token) return;

      const wsUrl = process.env.EXPO_PUBLIC_WS_URL || 'ws://192.168.18.30:8000/ws';
      
      this.webSocketConnection = new WebSocket(`${wsUrl}/notifications?token=${authState.token}`);
      
      this.webSocketConnection.onopen = () => {
        console.log('🔌 WebSocket connected for real-time notifications');
      };
      
      this.webSocketConnection.onmessage = (event) => {
        try {
          const notification = JSON.parse(event.data);
          this.handleRealtimeNotification(notification);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };
      
      this.webSocketConnection.onerror = (error) => {
        console.error('WebSocket error:', error);
        // Fall back to polling
        this.startPolling();
      };
      
      this.webSocketConnection.onclose = () => {
        console.log('WebSocket closed - falling back to polling');
        this.webSocketConnection = null;
        this.startPolling();
      };
    } catch (error) {
      console.log('WebSocket not available - using polling');
    }
  }

  /**
   * Handle real-time notification from WebSocket
   */
  private async handleRealtimeNotification(data: any): Promise<void> {
    try {
      // Process as backend notification
      const notification: BackendNotification = {
        id: data.id || `ws_${Date.now()}`,
        type: data.type || 'new_appointment',
        appointmentId: data.appointmentId,
        appointment: data.appointment,
        message: data.message,
        createdAt: data.createdAt || new Date().toISOString(),
        priority: data.priority || 'normal',
        metadata: data.metadata,
      };
      
      await this.processNotification(notification);
    } catch (error) {
      console.error('Error handling realtime notification:', error);
    }
  }

  /**
   * Start polling for notifications
   */
  private startPolling(): void {
    if (this.isPolling) return;
    
    console.log('🔄 Starting notification polling...');
    this.isPolling = true;
    
    // Initial check
    this.checkForNotifications();
    
    // Setup interval
    this.pollingInterval = setInterval(() => {
      if (AppState.currentState === 'active') {
        this.checkForNotifications();
      }
    }, POLLING_INTERVAL);
  }

  /**
   * Pause polling
   */
  private pausePolling(): void {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
    this.isPolling = false;
    console.log('⏸ Polling paused');
  }

  /**
   * Resume polling
   */
  private resumePolling(): void {
    if (!this.isPolling) {
      this.startPolling();
    }
  }

  /**
   * Check for notifications immediately
   */
  async checkForNotificationsImmediately(): Promise<void> {
    // Debounce immediate checks
    const now = new Date();
    if (this.lastCheckTime && (now.getTime() - this.lastCheckTime.getTime() < IMMEDIATE_CHECK_DELAY)) {
      return;
    }
    
    await this.checkForNotifications();
  }

  /**
   * Check for new notifications from backend
   */
  async checkForNotifications(): Promise<void> {
    const authState = store.getState().auth;
    
    if (!authState.isAuthenticated || !authState.token) {
      console.log('⏭ Skipping notification check - not authenticated');
      return;
    }

    try {
      console.log('🔍 Checking for backend notifications...');
      
      const apiUrl = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.18.30:8000/api';
      
      // Build request with last check time
      const params = new URLSearchParams();
      if (this.lastCheckTime) {
        params.append('since', this.lastCheckTime.toISOString());
      }
      params.append('source', 'mobile');
      
      const response = await fetch(`${apiUrl}/admin/notifications/pending?${params}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${authState.token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          console.log('🔐 Authentication expired - stopping polling');
          this.pausePolling();
          return;
        }
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      
      if (data.success && data.data) {
        const { notifications = [], newAppointments = [], statusChanges = [] } = data.data;
        
        // Process new appointments
        if (newAppointments.length > 0) {
          console.log(`📥 Found ${newAppointments.length} new appointments from backend`);
          await this.processNewAppointments(newAppointments);
        }
        
        // Process status changes
        if (statusChanges.length > 0) {
          console.log(`🔄 Found ${statusChanges.length} status changes`);
          await this.processStatusChanges(statusChanges);
        }
        
        // Process general notifications
        if (notifications.length > 0) {
          console.log(`📨 Found ${notifications.length} general notifications`);
          for (const notification of notifications) {
            await this.processNotification(notification);
          }
        }
        
        // Update badge count if provided
        if (typeof data.data.totalUnread === 'number') {
          store.dispatch(setBadgeCount(data.data.totalUnread));
        }
      }
      
      // Update last check time
      this.lastCheckTime = new Date();
      this.retryCount = 0;
      
    } catch (error: any) {
      // Don't log network errors in development
      if (!error.message?.includes('Network request failed')) {
        console.error('❌ Error checking notifications:', error);
        
        // Implement retry logic
        this.retryCount++;
        if (this.retryCount < MAX_RETRY_ATTEMPTS) {
          console.log(`🔄 Retrying in ${RETRY_DELAY / 1000} seconds... (attempt ${this.retryCount}/${MAX_RETRY_ATTEMPTS})`);
          setTimeout(() => this.checkForNotifications(), RETRY_DELAY);
        }
      }
    }
  }

  /**
   * Process new appointments from backend/web
   */
  private async processNewAppointments(appointments: Appointment[]): Promise<void> {
    for (const appointment of appointments) {
      try {
        // Check if already processed
        const notificationId = `new_apt_${appointment.id}`;
        if (this.processedNotificationIds.has(notificationId)) {
          continue;
        }
        
        // Get service name
        const serviceName = this.getServiceName(appointment);
        const customerName = appointment.customer?.full_name || 'Customer';
        const appointmentDate = TimezoneService.formatDate(appointment.appointment_date);
        const appointmentTime = TimezoneService.formatTime(appointment.start_time || '09:00');
        
        // Create notification data
        const notificationData = {
          appointmentId: appointment.id,
          customerId: appointment.customer?.id,
          type: 'new_appointment' as const,
          title: '🎉 New Booking!',
          message: `${customerName} booked ${serviceName} for ${appointmentDate} at ${appointmentTime}`,
          data: {
            source: 'backend',
            appointment,
            timestamp: new Date().toISOString(),
          },
        };
        
        // Add to Redux store
        store.dispatch(addNotification(notificationData));
        
        // Send local notification if app is not active
        if (AppState.currentState !== 'active') {
          await notificationService.sendLocalNotification({
            ...notificationData,
            type: 'new_appointment',
          });
        }
        
        // Increment badge
        store.dispatch(incrementBadge());
        
        // Mark as processed
        this.processedNotificationIds.add(notificationId);
        
        // Refresh appointments list
        store.dispatch(fetchAppointments({}));
        
        console.log(`✅ Processed new appointment #${appointment.id} from ${customerName}`);
        
      } catch (error) {
        console.error(`Error processing appointment ${appointment.id}:`, error);
      }
    }
  }

  /**
   * Process status changes
   */
  private async processStatusChanges(changes: any[]): Promise<void> {
    for (const change of changes) {
      try {
        const notificationId = `status_${change.appointmentId}_${change.newStatus}`;
        if (this.processedNotificationIds.has(notificationId)) {
          continue;
        }
        
        const notificationData = {
          appointmentId: change.appointmentId,
          type: 'status_change' as const,
          title: '📝 Appointment Updated',
          message: `Appointment #${change.appointmentId} status changed to ${change.newStatus}`,
          data: {
            previousStatus: change.previousStatus,
            newStatus: change.newStatus,
            changedAt: change.changedAt,
          },
        };
        
        // Add to Redux store
        store.dispatch(addNotification(notificationData));
        
        // Send local notification if app is not active
        if (AppState.currentState !== 'active') {
          await notificationService.sendLocalNotification({
            ...notificationData,
            type: 'status_change',
          });
        }
        
        // Mark as processed
        this.processedNotificationIds.add(notificationId);
        
        console.log(`✅ Processed status change for appointment #${change.appointmentId}`);
        
      } catch (error) {
        console.error(`Error processing status change:`, error);
      }
    }
  }

  /**
   * Process a single notification
   */
  private async processNotification(notification: BackendNotification): Promise<void> {
    try {
      // Check if already processed
      if (this.processedNotificationIds.has(notification.id)) {
        return;
      }
      
      // Add to Redux store
      store.dispatch(addNotification({
        appointmentId: notification.appointmentId,
        type: notification.type,
        title: this.getNotificationTitle(notification),
        message: notification.message,
        data: notification.metadata,
      }));
      
      // Send local notification if app is not active and priority is high
      if (AppState.currentState !== 'active' && notification.priority === 'high') {
        await notificationService.sendLocalNotification({
          appointmentId: notification.appointmentId,
          type: notification.type,
          title: this.getNotificationTitle(notification),
          message: notification.message,
        });
      }
      
      // Mark as processed
      this.processedNotificationIds.add(notification.id);
      
      // Increment badge for high priority
      if (notification.priority === 'high') {
        store.dispatch(incrementBadge());
      }
      
      console.log(`✅ Processed notification: ${notification.type}`);
      
    } catch (error) {
      console.error('Error processing notification:', error);
    }
  }

  /**
   * Get notification title based on type
   */
  private getNotificationTitle(notification: BackendNotification): string {
    switch (notification.type) {
      case 'new_appointment':
        return '🎉 New Booking!';
      case 'appointment_update':
        return '📝 Appointment Updated';
      case 'status_change':
        return '🔄 Status Changed';
      case 'cancellation':
        return '❌ Appointment Cancelled';
      default:
        return '📬 New Notification';
    }
  }

  /**
   * Get service name from appointment
   */
  private getServiceName(appointment: Appointment): string {
    const services = appointment.services || appointment.appointmentServices || [];
    if (services.length === 0) return 'Service';
    
    const mainService = services[0];
    return mainService?.service?.display_name || 
           mainService?.service?.name || 
           'Service';
  }

  /**
   * Clear processed notifications (cleanup)
   */
  clearProcessedNotifications(): void {
    // Keep only last 100 processed IDs
    if (this.processedNotificationIds.size > 100) {
      const idsArray = Array.from(this.processedNotificationIds);
      const recentIds = idsArray.slice(-50);
      this.processedNotificationIds = new Set(recentIds);
    }
  }

  /**
   * Get service status
   */
  getStatus(): {
    isInitialized: boolean;
    isPolling: boolean;
    lastCheckTime: Date | null;
    processedCount: number;
    hasWebSocket: boolean;
  } {
    return {
      isInitialized: this.isInitialized,
      isPolling: this.isPolling,
      lastCheckTime: this.lastCheckTime,
      processedCount: this.processedNotificationIds.size,
      hasWebSocket: this.webSocketConnection !== null,
    };
  }

  /**
   * Cleanup and stop the service
   */
  cleanup(): void {
    console.log('🧹 Cleaning up backend notification service...');
    
    // Stop polling
    this.pausePolling();
    
    // Close WebSocket
    if (this.webSocketConnection) {
      this.webSocketConnection.close();
      this.webSocketConnection = null;
    }
    
    // Remove app state listener
    if (this.appStateSubscription) {
      this.appStateSubscription.remove();
      this.appStateSubscription = null;
    }
    
    // Clear processed IDs
    this.processedNotificationIds.clear();
    
    // Reset state
    this.isInitialized = false;
    this.lastCheckTime = null;
    this.retryCount = 0;
    
    console.log('✅ Backend notification service cleaned up');
  }
}

// Export singleton instance
export const backendNotificationService = new BackendNotificationService();
export default backendNotificationService;