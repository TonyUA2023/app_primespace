// =====================================================
// FILE: src/hooks/useNotifications.ts (VERSIÓN CORREGIDA)
// Con validación de fechas y manejo de errores mejorado
// =====================================================

import { useCallback, useEffect, useRef } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';
import { notificationService } from '../services/api/notifications';
import { TimezoneService } from '../services/api/timezone';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  addNotification,
  clearError,
  initializeNotifications,
  markAllAsRead,
  resetAppointmentsBadge,
  scheduleAppointmentReminder,
  selectBadgeCount,
  selectNotifications,
  selectUnreadCount,
  sendLocalNotification,
  setBadgeCount,
} from '../store/slices/notificationSlice';
import type { Appointment, AppointmentStatus } from '../types';

// Helper functions
const getMainServiceName = (appointment: Appointment): string => {
  const services = appointment.services || appointment.appointmentServices || [];
  if (services.length === 0) return 'Servicio de Limpieza';
  
  const mainService = services[0];
  return mainService?.service?.display_name || mainService?.service?.name || 'Servicio de Limpieza';
};

export const useNotifications = () => {
  const dispatch = useAppDispatch();
  const badgeCount = useAppSelector(selectBadgeCount);
  const unreadCount = useAppSelector(selectUnreadCount);
  const notifications = useAppSelector(selectNotifications);
  
  // Refs para tracking de estado
  const isInitialized = useRef(false);
  const notificationListeners = useRef<(() => void) | null>(null);

  // Inicializar servicio de notificaciones
  useEffect(() => {
    let mounted = true;
    
    const initializeNotificationSystem = async () => {
      if (isInitialized.current) return;
      
      try {
        console.log('🚀 Inicializando sistema de notificaciones...');
        
        // Inicializar en Redux
        const result = await dispatch(initializeNotifications()).unwrap();
        console.log('✅ Servicio de notificaciones inicializado');
        
        // Configurar listeners si están disponibles
        if (typeof notificationService.setupNotificationListeners === 'function') {
          const cleanup = notificationService.setupNotificationListeners(
            // Cuando se recibe notificación con app activa
            (notification) => {
              console.log('📨 Notificación recibida:', notification.request.content.title);
              handleReceivedNotification(notification);
            },
            // Cuando se toca la notificación
            (response) => {
              console.log('👆 Notificación tocada:', response.notification.request.content.title);
              handleNotificationTapped(response);
            }
          );
          
          notificationListeners.current = cleanup;
          console.log('✅ Listeners de notificación configurados');
        }
        
        isInitialized.current = true;
        console.log('🎉 Sistema de notificaciones completamente inicializado');
        
      } catch (error) {
        console.error('❌ Error al inicializar sistema de notificaciones:', error);
        dispatch(clearError());
      }
    };

    if (mounted) {
      initializeNotificationSystem();
    }

    return () => {
      mounted = false;
      
      // Limpiar listeners
      if (notificationListeners.current) {
        notificationListeners.current();
        notificationListeners.current = null;
      }
      
      isInitialized.current = false;
    };
  }, [dispatch]);

  // Manejar cambios de estado de la app para gestión de badge
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      console.log('📱 Estado de app cambió a:', nextAppState);
      
      if (nextAppState === 'active') {
        // Limpiar badge cuando la app está activa
        if (Platform.OS === 'ios') {
          notificationService.clearBadgeCount?.();
        }
      } else if (nextAppState === 'background') {
        // Actualizar badge cuando la app va a background
        if (Platform.OS === 'ios') {
          notificationService.updateBadgeCount?.(badgeCount);
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [badgeCount]);

  // Manejar notificaciones recibidas
  const handleReceivedNotification = useCallback((notification: any) => {
    try {
      const { title, body, data } = notification.request.content;
      
      // Agregar al store de Redux
      dispatch(addNotification({
        appointmentId: data?.appointmentId,
        customerId: data?.customerId,
        type: data?.type || 'general',
        title: title || 'Nueva Notificación',
        message: body || '',
        data: data || {},
      }));
      
      // Actualizar badge
      dispatch(setBadgeCount(badgeCount + 1));
      
    } catch (error) {
      console.error('❌ Error manejando notificación recibida:', error);
    }
  }, [dispatch, badgeCount]);

  // Manejar toque en notificación
  const handleNotificationTapped = useCallback((response: any) => {
    try {
      const { data } = response.notification.request.content;
      
      // Manejar navegación basada en tipo de notificación
      if (data?.type === 'new_appointment' || data?.type === 'status_change') {
        console.log('🔗 Debería navegar a cita:', data?.appointmentId);
      }
      
    } catch (error) {
      console.error('❌ Error manejando toque en notificación:', error);
    }
  }, []);

  // ACCIONES DE NOTIFICACIÓN

  // Notificar nueva cita
  const notifyNewAppointment = useCallback(async (appointment: Appointment) => {
    try {
      if (!appointment?.customer?.full_name || !appointment?.appointment_date) {
        console.warn('⚠️ Datos de cita inválidos para notificación:', appointment);
        return;
      }

      const serviceName = getMainServiceName(appointment);
      const formattedDate = TimezoneService.formatDate(appointment.appointment_date);
      const formattedTime = TimezoneService.formatTime(appointment.start_time || '09:00');

      const notificationData = {
        appointmentId: appointment.id,
        customerId: appointment.customer.id,
        type: 'new_appointment' as const,
        title: '🎉 Nueva Cita Reservada',
        message: `${appointment.customer.full_name} reservó ${serviceName} para ${formattedDate} a las ${formattedTime}`,
        data: {
          appointmentId: appointment.id,
          customerId: appointment.customer.id,
          type: 'new_appointment',
          serviceType: serviceName,
          appointmentDate: appointment.appointment_date,
          startTime: appointment.start_time,
        },
      };

      // Agregar al store de Redux
      dispatch(addNotification(notificationData));
      
      // Enviar notificación local
      await dispatch(sendLocalNotification({
        title: notificationData.title,
        body: notificationData.message,
        data: notificationData.data,
      }));

      // Actualizar badge
      dispatch(setBadgeCount(badgeCount + 1));

      console.log('✅ Notificación de nueva cita enviada:', notificationData.title);
      
    } catch (error) {
      console.error('❌ Error al enviar notificación de nueva cita:', error);
    }
  }, [dispatch, badgeCount]);

  // Notificar cambio de estado
  const notifyStatusChange = useCallback(async (appointment: Appointment, oldStatus: AppointmentStatus) => {
    try {
      if (!appointment?.customer?.full_name || !appointment?.status) {
        console.warn('⚠️ Datos de cita inválidos para notificación de cambio de estado:', appointment);
        return;
      }

      const serviceName = getMainServiceName(appointment);
      const formattedDate = TimezoneService.formatDate(appointment.appointment_date);
      const formattedTime = TimezoneService.formatTime(appointment.start_time || '09:00');

      // Generar mensaje apropiado basado en el estado
      const statusMessages = {
        confirmed: `Tu cita de ${serviceName} para ${formattedDate} a las ${formattedTime} ha sido confirmada`,
        cancelled: `Tu cita de ${serviceName} para ${formattedDate} a las ${formattedTime} ha sido cancelada`,
        in_progress: `Tu servicio de ${serviceName} ha comenzado`,
        completed: `Tu servicio de ${serviceName} ha sido completado. ¡Gracias por elegirnos!`,
        rescheduled: `Tu cita de ${serviceName} ha sido reprogramada`,
        no_show: `Te extrañamos. Por favor contáctanos para reprogramar tu cita de ${serviceName}`,
      };

      const statusTitles = {
        confirmed: '✅ Cita Confirmada',
        cancelled: '❌ Cita Cancelada',
        in_progress: '🔄 Servicio Iniciado',
        completed: '✨ Servicio Completado',
        rescheduled: '📅 Cita Reprogramada',
        no_show: '⚠️ Cita Perdida',
      };

      const message = statusMessages[appointment.status] || `Tu cita ha sido actualizada a ${appointment.status}`;
      const title = statusTitles[appointment.status] || 'Actualización de Cita';

      const notificationData = {
        appointmentId: appointment.id,
        customerId: appointment.customer.id,
        type: 'status_change' as const,
        title,
        message,
        data: {
          appointmentId: appointment.id,
          customerId: appointment.customer.id,
          type: 'status_change',
          newStatus: appointment.status,
          oldStatus,
          serviceType: serviceName,
          appointmentDate: appointment.appointment_date,
          startTime: appointment.start_time,
        },
      };

      // Agregar al store de Redux
      dispatch(addNotification(notificationData));
      
      // Enviar notificación local
      await dispatch(sendLocalNotification({
        title: notificationData.title,
        body: notificationData.message,
        data: notificationData.data,
      }));

      // Actualizar badge
      dispatch(setBadgeCount(badgeCount + 1));

      console.log('✅ Notificación de cambio de estado enviada:', notificationData.title);
      
    } catch (error) {
      console.error('❌ Error al enviar notificación de cambio de estado:', error);
    }
  }, [dispatch, badgeCount]);

  // Programar recordatorio de cita (CORREGIDO)
  const scheduleReminder = useCallback(async (appointment: Appointment, reminderTime?: Date) => {
    try {
      if (!appointment?.customer?.full_name || !appointment?.appointment_date || !appointment?.start_time) {
        console.warn('⚠️ Datos de cita inválidos para recordatorio:', appointment);
        return false;
      }

      // Validar y crear fecha de la cita
      let appointmentDateTime;
      try {
        appointmentDateTime = TimezoneService.createDateTime(appointment.appointment_date, appointment.start_time);
      } catch (error) {
        console.error('❌ Error creando fecha de cita:', error);
        return false;
      }

      // Calcular tiempo del recordatorio (2 horas antes por defecto)
      let scheduleTime = reminderTime;
      if (!scheduleTime) {
        scheduleTime = appointmentDateTime.subtract(2, 'hours').toDate();
      }

      // Validaciones de fecha
      const now = new Date();
      
      // No programar recordatorios para el pasado
      if (scheduleTime <= now) {
        console.log('⏰ Tiempo de recordatorio es pasado, saltando programación');
        return false;
      }

      // No programar recordatorios muy lejanos (más de 30 días)
      const maxDate = new Date();
      maxDate.setDate(maxDate.getDate() + 30);
      if (scheduleTime > maxDate) {
        console.log('⏰ Recordatorio demasiado lejano en el futuro, saltando');
        return false;
      }

      // Verificar que la fecha sea válida
      if (isNaN(scheduleTime.getTime())) {
        console.error('❌ Fecha de recordatorio inválida');
        return false;
      }

      // Programar el recordatorio
      const result = await dispatch(scheduleAppointmentReminder({
        appointment,
        reminderTime: scheduleTime,
      })).unwrap();

      if (result) {
        console.log('✅ Recordatorio de cita programado para:', scheduleTime.toISOString());
        return true;
      }

      return false;
      
    } catch (error) {
      console.error('❌ Error al programar recordatorio de cita:', error);
      return false;
    }
  }, [dispatch]);

  // Limpiar badge de citas
  const clearAppointmentsBadge = useCallback(() => {
    try {
      dispatch(resetAppointmentsBadge());
      if (Platform.OS === 'ios') {
        notificationService.clearBadgeCount?.();
      }
      console.log('🔔 Badge de citas limpiado');
    } catch (error) {
      console.error('❌ Error al limpiar badge de citas:', error);
    }
  }, [dispatch]);

  // Verificar si se debe programar recordatorio (CORREGIDO)
  const shouldScheduleReminder = useCallback((appointment: Appointment): boolean => {
    try {
      if (!appointment?.appointment_date || !appointment?.start_time) {
        return false;
      }

      // Solo para citas confirmadas
      if (appointment.status !== 'confirmed') {
        return false;
      }

      // Verificar que la fecha sea válida
      let appointmentDateTime;
      try {
        appointmentDateTime = TimezoneService.createDateTime(appointment.appointment_date, appointment.start_time);
      } catch {
        return false;
      }

      const now = TimezoneService.getCurrentSeattleTime();
      
      // Solo programar recordatorios para citas futuras
      if (appointmentDateTime.isBefore(now)) {
        return false;
      }

      // No programar recordatorios para citas muy cercanas (menos de 2 horas)
      const hoursUntilAppointment = appointmentDateTime.diff(now, 'hours');
      if (hoursUntilAppointment < 2) {
        return false;
      }

      return true;
    } catch (error) {
      console.error('❌ Error verificando si se debe programar recordatorio:', error);
      return false;
    }
  }, []);

  // Enviar notificación general
  const sendNotification = useCallback(async (
    title: string,
    message: string,
    type: string = 'general',
    data: any = {}
  ) => {
    try {
      const notificationData = {
        type: type as any,
        title,
        message,
        data,
      };

      // Agregar al store de Redux
      dispatch(addNotification(notificationData));
      
      // Enviar notificación local
      await dispatch(sendLocalNotification({
        title,
        body: message,
        data,
      }));

      // Actualizar badge
      dispatch(setBadgeCount(badgeCount + 1));

      console.log('✅ Notificación general enviada:', title);
      
    } catch (error) {
      console.error('❌ Error al enviar notificación general:', error);
    }
  }, [dispatch, badgeCount]);

  // Marcar todas las notificaciones como leídas
  const markAllNotificationsAsRead = useCallback(() => {
    try {
      dispatch(markAllAsRead());
      dispatch(setBadgeCount(0));
      if (Platform.OS === 'ios') {
        notificationService.clearBadgeCount?.();
      }
      console.log('📖 Todas las notificaciones marcadas como leídas');
    } catch (error) {
      console.error('❌ Error al marcar todas las notificaciones como leídas:', error);
    }
  }, [dispatch]);

  // Obtener estadísticas de notificaciones
  const getNotificationStats = useCallback(() => {
    const stats = {
      total: notifications.length,
      unread: unreadCount,
      byType: {} as Record<string, number>,
      recent: notifications.slice(0, 5), // Últimas 5 notificaciones
    };

    // Contar por tipo
    notifications.forEach(notification => {
      const type = notification.type || 'general';
      stats.byType[type] = (stats.byType[type] || 0) + 1;
    });

    return stats;
  }, [notifications, unreadCount]);

  // Verificar citas vencidas y enviar notificaciones
  const checkOverdueAppointments = useCallback(async (appointments: Appointment[]) => {
    try {
      const now = TimezoneService.getCurrentSeattleTime();
      
      const overdueAppointments = appointments.filter(appointment => {
        if (!appointment.appointment_date || !appointment.start_time) return false;
        if (appointment.status !== 'confirmed') return false;
        
        try {
          const appointmentDateTime = TimezoneService.createDateTime(appointment.appointment_date, appointment.start_time);
          // Considerar citas vencidas si pasaron 15 minutos del inicio
          const overdueThreshold = appointmentDateTime.add(15, 'minutes');
          return now.isAfter(overdueThreshold);
        } catch {
          return false;
        }
      });

      for (const appointment of overdueAppointments) {
        const serviceName = getMainServiceName(appointment);
        await sendNotification(
          '⚠️ Cita Vencida',
          `La cita de ${appointment.customer?.full_name} para ${serviceName} está vencida`,
          'overdue_appointment',
          {
            appointmentId: appointment.id,
            customerId: appointment.customer?.id,
            serviceType: serviceName,
          }
        );
      }

      if (overdueAppointments.length > 0) {
        console.log(`⚠️ Encontradas ${overdueAppointments.length} citas vencidas`);
      }
      
    } catch (error) {
      console.error('❌ Error al verificar citas vencidas:', error);
    }
  }, [sendNotification]);

  return {
    // Estado
    notifications,
    badgeCount,
    unreadCount,
    
    // Acciones
    notifyNewAppointment,
    notifyStatusChange,
    scheduleReminder,
    clearAppointmentsBadge,
    shouldScheduleReminder,
    sendNotification,
    markAllNotificationsAsRead,
    
    // Utilidades
    getNotificationStats,
    checkOverdueAppointments,
  };
};   