import { notificationService } from '@/src/services/api';
import { TimezoneService } from '@/src/services/api/timezone';
import { backgroundNotificationManager } from '@/src/services/backgroundNotifications';
import { useCallback, useEffect } from 'react';
import { AppState, AppStateStatus } from 'react-native';
//import { useAppDispatch, useAppSelector } from '../store/hooks';
import { useAppDispatch, useAppSelector } from '@/src/store/hooks';
import {
  markAllAsRead,
  resetAppointmentsBadge,
  scheduleAppointmentReminder,
  selectBadgeCount,
  selectNotifications,
  selectUnreadCount,
  sendLocalNotification
} from '@/src/store/slices/notificationSlice';
import type { Appointment, AppointmentStatus } from '@/src/types';

export const useNotifications = () => {
  const dispatch = useAppDispatch();
  const badgeCount = useAppSelector(selectBadgeCount);
  const unreadCount = useAppSelector(selectUnreadCount);
  const notifications = useAppSelector(selectNotifications);

  // Initialize notifications and background services - FIXED
  useEffect(() => {
    let mounted = true;
    
    const initializeNotifications = async () => {
      try {
        console.log('Initializing notifications and background services...');
        
        // Initialize notification service
        const token = await notificationService.initialize();
        console.log('Notification service initialized:', token ? token.substring(0, 30) + '...' : 'No token');
        
        // FIXED: Check if setupNotificationListeners exists before calling
        if (typeof notificationService.setupNotificationListeners === 'function') {
          // Setup listeners for when app is active
          notificationService.setupNotificationListeners(
            // On notification received
            (notification) => {
              console.log('Notification received via listener:', notification.request.content.title);
            },
            // On notification tapped
            (response) => {
              console.log('Notification tapped via listener:', response.notification.request.content.title);
            }
          );
          console.log('Notification listeners setup successfully');
        } else {
          console.warn('setupNotificationListeners not available - continuing without listeners');
        }
        
        // Initialize background notification manager
        await backgroundNotificationManager.initialize();
        console.log('Background notification manager initialized');
        
        console.log('All notification services initialized successfully');
      } catch (error) {
        console.error('Error initializing notifications:', error);
        // Don't prevent app from working if notifications fail
      }
    };

    if (mounted) {
      initializeNotifications();
    }

    return () => {
      mounted = false;
      try {
        backgroundNotificationManager.cleanup();
      } catch (error) {
        console.error('Error cleaning up notification manager:', error);
      }
    };
  }, []);

  // Handle app state changes for badge management
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      console.log('App state changed to:', nextAppState);
      
      if (nextAppState === 'active') {
        // When app becomes active, check for notifications
        try {
          backgroundNotificationManager.checkForNotifications();
        } catch (error) {
          console.error('Error checking for notifications on app active:', error);
        }
      } else if (nextAppState === 'background') {
        // Update badge count when app goes to background
        try {
          notificationService.updateBadgeCount(badgeCount);
        } catch (error) {
          console.error('Error updating badge count:', error);
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [badgeCount]);

  // NOTIFICATION ACTIONS

  // Send notification for new appointment
  const notifyNewAppointment = useCallback(async (appointment: Appointment) => {
    try {
      if (!appointment?.customer?.full_name || !appointment?.appointment_date) {
        console.warn('Invalid appointment data for notification:', appointment);
        return;
      }

      const notificationData = notificationService.createNewAppointmentNotification(
        appointment,
        appointment.customer
      );

      // Send local notification
      await dispatch(sendLocalNotification(notificationData));
      
      // Schedule reminder if appointment is confirmed
      if (appointment.status === 'confirmed' && shouldScheduleReminder(appointment)) {
        await scheduleReminder(appointment);
      }

      console.log('New appointment notification sent:', appointment.id);
    } catch (error) {
      console.error('Failed to notify new appointment:', error);
    }
  }, [dispatch]);

  // Send notification for status change
  const notifyStatusChange = useCallback(async (appointment: Appointment, oldStatus: AppointmentStatus) => {
    try {
      if (!appointment?.customer?.full_name || !appointment?.status) {
        console.warn('Invalid appointment data for status notification:', appointment);
        return;
      }

      const notificationData = notificationService.createStatusChangeNotification(
        appointment,
        appointment.customer,
        oldStatus,
        appointment.status
      );

      // Send local notification
      await dispatch(sendLocalNotification(notificationData));

      // If status changed to cancelled, cancel any scheduled reminders
      if (appointment.status === 'cancelled') {
        try {
          await notificationService.cancelAppointmentNotifications(appointment.id);
        } catch (error) {
          console.error('Error cancelling appointment notifications:', error);
        }
      }

      console.log(`Status change notification sent: ${oldStatus} -> ${appointment.status}`);
    } catch (error) {
      console.error('Failed to notify status change:', error);
    }
  }, [dispatch]);

  // Schedule appointment reminder
  const scheduleReminder = useCallback(async (appointment: Appointment) => {
    try {
      if (!shouldScheduleReminder(appointment)) {
        console.log('Appointment not eligible for reminder:', appointment.id);
        return;
      }

      const serviceName = appointment.services?.[0]?.service?.display_name || 
                         appointment.appointmentServices?.[0]?.service?.display_name || 
                         'Cleaning Service';

      await dispatch(scheduleAppointmentReminder({
        appointmentId: appointment.id,
        appointmentDate: appointment.appointment_date!,
        appointmentTime: appointment.start_time!,
        customerName: appointment.customer?.full_name!,
        serviceName,
      }));

      console.log('Reminder scheduled for appointment:', appointment.id);
    } catch (error) {
      console.error('Failed to schedule reminder:', error);
    }
  }, [dispatch]);

  // Check if appointment should have a reminder scheduled
  const shouldScheduleReminder = useCallback((appointment: Appointment): boolean => {
    if (!appointment?.appointment_date || !appointment?.start_time || !appointment?.customer?.full_name) {
      return false;
    }

    // Only schedule reminders for confirmed appointments
    if (appointment.status !== 'confirmed') {
      return false;
    }

    try {
      // Check if appointment is in the future
      const appointmentDateTime = TimezoneService.createDateTime(
        appointment.appointment_date,
        appointment.start_time
      );
      
      const now = TimezoneService.getCurrentSeattleTime();
      const reminderTime = appointmentDateTime.clone().subtract(1, 'hour');
      
      // Only schedule if reminder time is in the future
      return reminderTime.isAfter(now);
    } catch (error) {
      console.warn('Error checking reminder eligibility:', error);
      return false;
    }
  }, []);

  // BADGE MANAGEMENT

  // Clear badge count for appointments screen
  const clearAppointmentsBadge = useCallback(() => {
    try {
      dispatch(resetAppointmentsBadge());
      notificationService.clearBadgeCount();
      console.log('Appointments badge cleared');
    } catch (error) {
      console.error('Error clearing appointments badge:', error);
    }
  }, [dispatch]);

  // Clear all notifications and badges
  const clearAllNotifications = useCallback(async () => {
    try {
      dispatch(markAllAsRead());
      await notificationService.clearAllNotifications();
      console.log('All notifications cleared');
    } catch (error) {
      console.error('Error clearing all notifications:', error);
    }
  }, [dispatch]);

  // Manually refresh notifications from backend
  const refreshNotifications = useCallback(async () => {
    try {
      await backgroundNotificationManager.checkForNotifications();
      console.log('Notifications refreshed');
    } catch (error) {
      console.error('Failed to refresh notifications:', error);
    }
  }, []);

  // UTILITY FUNCTIONS

  // Send a test notification (for debugging)
  const sendTestNotification = useCallback(async () => {
    try {
      await notificationService.sendTestNotification();
      console.log('Test notification sent');
    } catch (error) {
      console.error('Failed to send test notification:', error);
      throw error; // Re-throw so UI can show error
    }
  }, []);

  // Check if notifications are enabled and initialized
  const areNotificationsEnabled = useCallback(async (): Promise<boolean> => {
    try {
      return await notificationService.areNotificationsEnabled();
    } catch (error) {
      console.error('Error checking notification status:', error);
      return false;
    }
  }, []);

  return {
    // State
    notifications,
    badgeCount,
    unreadCount,

    // Actions
    notifyNewAppointment,
    notifyStatusChange,
    scheduleReminder,
    shouldScheduleReminder,

    // Badge management
    clearAppointmentsBadge,
    clearAllNotifications,

    // Utility
    refreshNotifications,
    sendTestNotification,
    areNotificationsEnabled,
  };
};