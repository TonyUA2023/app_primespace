// =====================================================
// FILE: src/hooks/useBackendPolling.ts
// Real-time polling for new appointments from backend/web
// =====================================================

import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { notificationService } from '../services/api/notifications';
import { TimezoneService } from '../services/api/timezone';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchAppointments } from '../store/slices/appointmentSlice';
import {
    addNotification,
    incrementBadge,
} from '../store/slices/notificationSlice';
import type { Appointment } from '../types';

// Configuration
const POLLING_INTERVAL = 30000; // 30 seconds
const API_CHECK_ENDPOINT = '/admin/appointments/check-new';

export interface BackendAppointment extends Appointment {
  source?: 'web' | 'backend' | 'api';
  created_via?: string;
  is_new?: boolean;
}

export const useBackendPolling = (screenFocused: boolean = false) => {
  const dispatch = useAppDispatch();
  const { isAuthenticated, token } = useAppSelector(state => state.auth);
  const appointments = useAppSelector(state => state.appointments.appointments);
  
  const [newAppointments, setNewAppointments] = useState<BackendAppointment[]>([]);
  const [isPolling, setIsPolling] = useState(false);
  
  const pollingInterval = useRef<NodeJS.Timeout | null>(null);
  const lastCheckTime = useRef<Date>(new Date());
  const processedIds = useRef<Set<number>>(new Set());
  const lastKnownIds = useRef<Set<number>>(new Set());
  const appState = useRef(AppState.currentState);

  // Initialize known appointment IDs
  useEffect(() => {
    const currentIds = new Set(appointments.map(apt => apt.id));
    lastKnownIds.current = currentIds;
  }, [appointments]);

  // Check for new appointments from backend
  const checkForNewAppointments = useCallback(async () => {
    if (!isAuthenticated || !token) {
      console.log('⏭ Skipping backend check - not authenticated');
      return [];
    }

    try {
      const apiUrl = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.18.30:8000/api';
      
      // Method 1: Check via dedicated endpoint (if available)
      try {
        const response = await fetch(`${apiUrl}${API_CHECK_ENDPOINT}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
            'X-Last-Check': lastCheckTime.current.toISOString(),
          },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data?.appointments?.length > 0) {
            return processBackendAppointments(data.data.appointments);
          }
        }
      } catch {
        // Endpoint might not exist, fall back to method 2
      }

      // Method 2: Compare with current appointments list
      const allAppointmentsResponse = await fetch(`${apiUrl}/admin/appointments?per_page=20&sort=created_at&order=desc`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (allAppointmentsResponse.ok) {
        const data = await allAppointmentsResponse.json();
        if (data.success && data.data?.appointments) {
          const backendAppointments = data.data.appointments;
          
          // Find new appointments not in our last known set
          const newAppts = backendAppointments.filter((apt: Appointment) => 
            !lastKnownIds.current.has(apt.id) && 
            !processedIds.current.has(apt.id)
          );
          
          if (newAppts.length > 0) {
            console.log(`🆕 Found ${newAppts.length} new appointments from backend`);
            return processBackendAppointments(newAppts);
          }
        }
      }

      return [];
    } catch (error) {
      // Silent fail for network errors in polling
      if (!error.message?.includes('Network request failed')) {
        console.error('Error checking backend appointments:', error);
      }
      return [];
    } finally {
      lastCheckTime.current = new Date();
    }
  }, [isAuthenticated, token]);

  // Process new appointments from backend
  const processBackendAppointments = useCallback((backendAppts: Appointment[]): BackendAppointment[] => {
    const processed: BackendAppointment[] = [];
    
    for (const apt of backendAppts) {
      if (processedIds.current.has(apt.id)) continue;
      
      // Mark as processed
      processedIds.current.add(apt.id);
      lastKnownIds.current.add(apt.id);
      
      // Add source info
      const backendApt: BackendAppointment = {
        ...apt,
        source: 'backend',
        is_new: true,
      };
      
      processed.push(backendApt);
      
      // Create notification
      const serviceName = apt.services?.[0]?.service?.display_name || 
                         apt.appointmentServices?.[0]?.service?.display_name || 
                         'Service';
      const customerName = apt.customer?.full_name || 'Customer';
      const appointmentDate = TimezoneService.formatDate(apt.appointment_date);
      const appointmentTime = TimezoneService.formatTime(apt.start_time || '09:00');
      
      // Add to Redux notifications
      dispatch(addNotification({
        appointmentId: apt.id,
        customerId: apt.customer?.id,
        type: 'new_appointment',
        title: '🎉 New Booking from Web!',
        message: `${customerName} booked ${serviceName} for ${appointmentDate} at ${appointmentTime}`,
        data: {
          source: 'backend',
          appointment: apt,
        },
      }));
      
      // Send local notification if app is not active
      if (appState.current !== 'active') {
        notificationService.sendLocalNotification({
          appointmentId: apt.id,
          customerId: apt.customer?.id,
          type: 'new_appointment',
          title: '🎉 New Booking!',
          message: `${customerName} booked ${serviceName}`,
        });
      }
      
      console.log(`✅ Processed new appointment #${apt.id} from ${customerName}`);
    }
    
    // Increment badge for new appointments
    if (processed.length > 0) {
      dispatch(incrementBadge());
      
      // Refresh appointments list
      dispatch(fetchAppointments({}));
    }
    
    return processed;
  }, [dispatch]);

  // Start polling
  const startPolling = useCallback(() => {
    if (pollingInterval.current || !isAuthenticated) return;
    
    console.log('🔄 Starting backend polling...');
    setIsPolling(true);
    
    // Initial check
    checkForNewAppointments().then(newAppts => {
      if (newAppts.length > 0) {
        setNewAppointments(prev => [...newAppts, ...prev]);
      }
    });
    
    // Setup interval
    pollingInterval.current = setInterval(async () => {
      if (appState.current === 'active') {
        const newAppts = await checkForNewAppointments();
        if (newAppts.length > 0) {
          setNewAppointments(prev => [...newAppts, ...prev]);
        }
      }
    }, POLLING_INTERVAL);
  }, [isAuthenticated, checkForNewAppointments]);

  // Stop polling
  const stopPolling = useCallback(() => {
    if (pollingInterval.current) {
      clearInterval(pollingInterval.current);
      pollingInterval.current = null;
    }
    setIsPolling(false);
    console.log('⏸ Backend polling stopped');
  }, []);

  // Clear new appointments
  const clearNewAppointments = useCallback(() => {
    setNewAppointments([]);
  }, []);

  // Mark appointment as viewed
  const markAsViewed = useCallback((appointmentId: number) => {
    setNewAppointments(prev => prev.filter(apt => apt.id !== appointmentId));
  }, []);

  // Get count of new appointments
  const getNewCount = useCallback(() => {
    return newAppointments.length;
  }, [newAppointments]);

  // Check if appointment is new
  const isAppointmentNew = useCallback((appointmentId: number) => {
    return newAppointments.some(apt => apt.id === appointmentId);
  }, [newAppointments]);

  // Setup app state listener
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      appState.current = nextAppState;
      
      if (nextAppState === 'active' && screenFocused) {
        // Resume polling when app becomes active
        if (!pollingInterval.current) {
          startPolling();
        }
        // Immediate check
        checkForNewAppointments().then(newAppts => {
          if (newAppts.length > 0) {
            setNewAppointments(prev => [...newAppts, ...prev]);
          }
        });
      } else if (nextAppState === 'background') {
        // Stop polling when app goes to background
        stopPolling();
      }
    });

    return () => subscription?.remove();
  }, [screenFocused, startPolling, stopPolling, checkForNewAppointments]);

  // Auto start/stop based on screen focus
  useEffect(() => {
    if (screenFocused && isAuthenticated) {
      startPolling();
    } else {
      stopPolling();
    }

    return () => {
      stopPolling();
    };
  }, [screenFocused, isAuthenticated, startPolling, stopPolling]);

  // Cleanup processed IDs periodically
  useEffect(() => {
    const cleanupInterval = setInterval(() => {
      // Keep only last 100 processed IDs
      if (processedIds.current.size > 100) {
        const idsArray = Array.from(processedIds.current);
        const recentIds = idsArray.slice(-50);
        processedIds.current = new Set(recentIds);
      }
    }, 5 * 60 * 1000); // Every 5 minutes

    return () => clearInterval(cleanupInterval);
  }, []);

  return {
    newAppointments,
    isPolling,
    clearNewAppointments,
    markAsViewed,
    getNewCount,
    isAppointmentNew,
    checkNow: checkForNewAppointments,
  };
};

// Hook for use in Appointments screen
export const useAppointmentsPolling = () => {
  const [isFocused, setIsFocused] = useState(false);
  
  // Track screen focus
  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => setIsFocused(false);
    }, [])
  );
  
  return useBackendPolling(isFocused);
};