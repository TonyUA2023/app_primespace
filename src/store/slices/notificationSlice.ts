// =====================================================
// FILE: src/store/slices/notificationSlice.ts (VERSIÓN CON SOLUCIÓN COMPLETA)
// Hecho por Gemini para solucionar el registro de tokens en el backend.
// =====================================================

import { notificationService, type NotificationData } from '@/src/services/api/notifications';
import { TimezoneService } from '@/src/services/api/timezone';
import { createAsyncThunk, createSelector, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Platform } from 'react-native'; // <--- IMPORTANTE: Añadir esta línea
import type { RootState } from '../store';

// =====================================================
// INTERFACES
// =====================================================

export interface AppNotification {
  id: string;
  appointmentId?: number;
  customerId?: number;
  type: 'new_appointment' | 'status_change' | 'reminder' | 'general';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  scheduledFor?: string;
  data?: any;
}

interface NotificationState {
  notifications: AppNotification[];
  unreadCount: number;
  badge: number;
  expoPushToken: string | null;
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
}

const initialState: NotificationState = {
  notifications: [],
  unreadCount: 0,
  badge: 0,
  expoPushToken: null,
  isInitialized: false,
  isLoading: false,
  error: null,
};

// =====================================================
// ASYNC THUNKS
// =====================================================

// ===============================================================================
// VERSIÓN CORREGIDA Y MEJORADA DE initializeNotifications
// Esta función ahora se encarga de registrar el token en el backend de Laravel.
// ===============================================================================
export const initializeNotifications = createAsyncThunk<
  string | null,
  void,
  { state: RootState }
>(
  'notifications/initialize',
  async (_, { getState, rejectWithValue }) => {
    try {
      console.log('🔔 [Thunk] Iniciando servicio de notificaciones...');
      // 1. Obtenemos el token de Expo desde el servicio local
      const pushToken = await notificationService.initialize();

      if (!pushToken) {
        console.warn('⚠️ [Thunk] No se pudo obtener el push token. Se omite el registro en el backend.');
        return null;
      }
      
      console.log(`✅ [Thunk] Push Token obtenido: ${pushToken.substring(0, 30)}...`);

      // 2. Obtenemos el token de autenticación del usuario desde el estado de Redux
      const { token: authToken } = getState().auth;

      if (!authToken) {
        console.warn('⚠️ [Thunk] No se encontró token de autenticación. No se puede registrar el push token en el backend.');
        // Devolvemos el token local para que al menos se guarde en el estado de la app
        return pushToken;
      }

      // 3. Preparamos y ejecutamos la llamada a la API de Laravel para registrar el token
      const apiUrl = process.env.EXPO_PUBLIC_API_URL;
      const endpoint = `${apiUrl}/admin/push-token`;
      
      console.log(`📡 [Thunk] Registrando push token en el backend: ${endpoint}`);

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          token: pushToken,
          platform: Platform.OS, // Envía 'ios' o 'android'
          device_info: {
             platform: Platform.OS,
             version: Platform.Version.toString(),
          }
        }),
      });

      const data = await response.json();

      // 4. Manejamos la respuesta de la API
      if (!response.ok || !data.success) {
        console.error('❌ [Thunk] Falló el registro del push token en el backend.', data);
        return rejectWithValue(data.message || 'Error registrando el token en la API');
      }

      console.log('✅ [Thunk] ¡Push token registrado exitosamente en el backend!');
      return pushToken;

    } catch (error: any) {
      console.error('🚨 [Thunk] Error crítico durante la inicialización de notificaciones:', error);
      return rejectWithValue(error.message || 'Error desconocido');
    }
  }
);


// Enviar notificación local con validación completa
export const sendLocalNotification = createAsyncThunk(
  'notifications/sendLocal',
  async (data: {
    title: string;
    body?: string;
    data?: any;
    scheduleTime?: Date;
  }, { dispatch }) => {
    try {
      // Asegurar que body nunca sea undefined
      const notificationBody = data.body || data.data?.message || data.title || 'Notification';
      
      const notificationData: NotificationData = {
        appointmentId: data.data?.appointmentId,
        customerId: data.data?.customerId,
        type: data.data?.type || 'general',
        title: data.title || 'Notification',
        message: notificationBody,
      };
      
      // Si hay una fecha programada y es futura, programar la notificación
      if (data.scheduleTime && data.scheduleTime > new Date()) {
        await notificationService.scheduleNotification(notificationData, data.scheduleTime);
      } else {
        // Enviar notificación inmediata
        await notificationService.sendLocalNotification(notificationData);
      }
      
      // Crear notificación para el estado local
      const notification: AppNotification = {
        id: `local_${Date.now()}`,
        appointmentId: notificationData.appointmentId,
        customerId: notificationData.customerId,
        type: notificationData.type,
        title: notificationData.title,
        message: notificationData.message,
        isRead: false,
        createdAt: TimezoneService.getCurrentSeattleTime().toISOString(),
        scheduledFor: data.scheduleTime?.toISOString(),
        data: {
          ...data.data,
          scheduleTime: data.scheduleTime?.toISOString(),
        },
      };
      
      return notification;
    } catch (error: any) {
      console.error('Error in sendLocalNotification:', error);
      throw new Error(error.message || 'Failed to send notification');
    }
  }
);

// Programar recordatorio de cita con validación completa
export const scheduleAppointmentReminder = createAsyncThunk(
  'notifications/scheduleReminder',
  async (payload: {
    appointment: any;
    reminderTime: Date;
  }) => {
    try {
      const { appointment, reminderTime } = payload;
      
      // Validar que la fecha sea futura
      if (reminderTime <= new Date()) {
        console.log('Cannot schedule reminder in the past');
        return null;
      }
      
      // Validar que la fecha no sea demasiado lejana (máximo 30 días)
      const maxDate = new Date();
      maxDate.setDate(maxDate.getDate() + 30);
      if (reminderTime > maxDate) {
        console.log('Reminder date too far in the future');
        return null;
      }
      
      const customerName = appointment.customer?.full_name || 'Cliente';
      const serviceName = appointment.services?.[0]?.service?.display_name || 
                         appointment.appointmentServices?.[0]?.service?.display_name || 
                         'Servicio';
      const appointmentTime = TimezoneService.formatTime(appointment.start_time || '09:00');
      
      const message = `Recordatorio: Tienes ${serviceName} para ${customerName} a las ${appointmentTime}`;
      
      const notificationData: NotificationData = {
        appointmentId: appointment.id,
        customerId: appointment.customer?.id,
        type: 'reminder',
        title: '⏰ Recordatorio de Cita',
        message,
      };
      
      const notificationId = await notificationService.scheduleNotification(
        notificationData,
        reminderTime
      );
      
      if (!notificationId) {
        throw new Error('Failed to schedule reminder');
      }
      
      return {
        notificationId,
        scheduledFor: reminderTime.toISOString(),
        appointmentId: appointment.id,
      };
    } catch (error: any) {
      console.error('Error in scheduleAppointmentReminder:', error);
      return null;
    }
  }
);

// =====================================================
// SLICE DEFINITION
// =====================================================

const notificationSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    // Agregar notificación al estado
    addNotification: (state, action: PayloadAction<Omit<AppNotification, 'id' | 'createdAt'>>) => {
      const notification: AppNotification = {
        id: `app_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        createdAt: new Date().toISOString(),
        isRead: false,
        ...action.payload,
      };
      
      state.notifications.unshift(notification);
      state.unreadCount += 1;
      state.badge = state.unreadCount;
      
      console.log('📨 Notification added to state:', notification.title);
    },

    // Marcar notificación como leída
    markAsRead: (state, action: PayloadAction<string>) => {
      const notification = state.notifications.find(n => n.id === action.payload);
      if (notification && !notification.isRead) {
        notification.isRead = true;
        state.unreadCount = Math.max(0, state.unreadCount - 1);
        state.badge = state.unreadCount;
      }
    },

    // Marcar todas como leídas
    markAllAsRead: (state) => {
      state.notifications.forEach(notification => {
        notification.isRead = true;
      });
      state.unreadCount = 0;
      state.badge = 0;
    },

    // Eliminar notificación
    removeNotification: (state, action: PayloadAction<string>) => {
      const index = state.notifications.findIndex(n => n.id === action.payload);
      if (index !== -1) {
        const notification = state.notifications[index];
        if (!notification.isRead) {
          state.unreadCount = Math.max(0, state.unreadCount - 1);
          state.badge = state.unreadCount;
        }
        state.notifications.splice(index, 1);
      }
    },

    // Limpiar todas las notificaciones
    clearAllNotifications: (state) => {
      state.notifications = [];
      state.unreadCount = 0;
      state.badge = 0;
    },

    // Actualizar badge count manualmente
    setBadgeCount: (state, action: PayloadAction<number>) => {
      state.badge = Math.max(0, action.payload);
    },

    // Incrementar badge
    incrementBadge: (state) => {
      state.badge += 1;
    },

    // Limpiar error
    clearError: (state) => {
      state.error = null;
    },

    // Manejar notificación recibida desde Expo
    handleReceivedNotification: (state, action: PayloadAction<any>) => {
      const expoNotification = action.payload;
      
      // Crear notificación para el estado si no existe
      const existingNotification = state.notifications.find(
        n => n.appointmentId === expoNotification.request?.content?.data?.appointmentId
      );
      
      if (!existingNotification) {
        const notification: AppNotification = {
          id: `expo_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          appointmentId: expoNotification.request?.content?.data?.appointmentId,
          customerId: expoNotification.request?.content?.data?.customerId,
          type: expoNotification.request?.content?.data?.type || 'general',
          title: expoNotification.request?.content?.title || 'New Notification',
          message: expoNotification.request?.content?.body || '',
          isRead: false,
          createdAt: new Date().toISOString(),
          data: expoNotification.request?.content?.data,
        };
        
        state.notifications.unshift(notification);
        state.unreadCount += 1;
        state.badge = state.unreadCount;
      }
    },

    // Marcar notificaciones de appointment como vistas
    markAppointmentNotificationsAsViewed: (state, action: PayloadAction<number>) => {
      const appointmentId = action.payload;
      
      state.notifications.forEach(notification => {
        if (notification.appointmentId === appointmentId && !notification.isRead) {
          notification.isRead = true;
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
      });
      
      state.badge = state.unreadCount;
      
      console.log(`📖 Marked all notifications for appointment ${appointmentId} as read`);
    },

    // Reset del badge solo para appointments
    resetAppointmentsBadge: (state) => {
      let appointmentNotificationCount = 0;
      
      state.notifications.forEach(notification => {
        if ((notification.type === 'new_appointment' || 
             notification.type === 'status_change') && 
            !notification.isRead) {
          appointmentNotificationCount++;
        }
      });
      
      console.log(`📋 ${appointmentNotificationCount} appointment notifications pending review`);
    },

    // Marcar una notificación específica como vista en lista
    markAsViewedInList: (state, action: PayloadAction<string>) => {
      const notification = state.notifications.find(n => n.id === action.payload);
      if (notification && !notification.data?.viewedInList) {
        if (!notification.data) notification.data = {};
        notification.data.viewedInList = true;
        
        console.log(`👁️ Notification ${action.payload} marked as viewed in list`);
      }
    },

    // Limpiar notificaciones antiguas
    cleanOldAppointmentNotifications: (state) => {
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      
      const toRemove = state.notifications.filter(n => 
        (n.type === 'new_appointment' || n.type === 'status_change') &&
        n.isRead &&
        n.createdAt < oneDayAgo
      );
      
      toRemove.forEach(notification => {
        const index = state.notifications.findIndex(n => n.id === notification.id);
        if (index !== -1) {
          state.notifications.splice(index, 1);
        }
      });
      
      console.log(`🧹 Cleaned ${toRemove.length} old appointment notifications`);
    },
  },
  
  extraReducers: (builder) => {
    // Initialize Notifications
    builder
      .addCase(initializeNotifications.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(initializeNotifications.fulfilled, (state, action) => {
        state.isLoading = false;
        state.expoPushToken = action.payload;
        state.isInitialized = true;
        console.log('✅ Slice: Notificaciones inicializadas y token guardado.');
      })
      .addCase(initializeNotifications.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
        state.isInitialized = false; // Marcamos como no inicializado en caso de error grave
        console.error(`❌ Slice: Falló la inicialización de notificaciones: ${action.payload}`);
      });

    // Send Local Notification
    builder
      .addCase(sendLocalNotification.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(sendLocalNotification.fulfilled, (state, action) => {
        state.isLoading = false;
        state.notifications.unshift(action.payload);
        state.unreadCount += 1;
        state.badge = state.unreadCount;
      })
      .addCase(sendLocalNotification.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Failed to send notification';
      });

    // Schedule Appointment Reminder
    builder
      .addCase(scheduleAppointmentReminder.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(scheduleAppointmentReminder.fulfilled, (state, action) => {
        state.isLoading = false;
        if (action.payload) {
          console.log('⏰ Appointment reminder scheduled:', action.payload);
        }
      })
      .addCase(scheduleAppointmentReminder.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Failed to schedule reminder';
      });
  },
});

// =====================================================
// ACTIONS & EXPORT
// =====================================================

export const {
  addNotification,
  markAsRead,
  markAllAsRead,
  removeNotification,
  clearAllNotifications,
  setBadgeCount,
  incrementBadge,
  clearError,
  handleReceivedNotification,
  resetAppointmentsBadge,
  markAppointmentNotificationsAsViewed,
  markAsViewedInList,
  cleanOldAppointmentNotifications,
} = notificationSlice.actions;

// =====================================================
// SELECTORES BÁSICOS
// =====================================================

export const selectNotifications = (state: RootState) => state.notifications.notifications;
export const selectUnreadCount = (state: RootState) => state.notifications.unreadCount;
export const selectBadgeCount = (state: RootState) => state.notifications.badge;
export const selectExpoPushToken = (state: RootState) => state.notifications.expoPushToken;
export const selectIsNotificationsInitialized = (state: RootState) => state.notifications.isInitialized;

// =====================================================
// SELECTORES MEMOIZADOS (CORREGIDOS)
// =====================================================

// Selector memoizado para notificaciones no vistas de appointments
export const selectUnviewedAppointmentNotifications = createSelector(
  [selectNotifications],
  (notifications) => {
    return notifications.filter(n => 
      (n.type === 'new_appointment' || n.type === 'status_change') &&
      !n.isRead &&
      !n.data?.viewedInList
    );
  }
);

// Selector memoizado para IDs de appointments con notificaciones nuevas
export const selectAppointmentsWithNewNotifications = createSelector(
  [selectNotifications],
  (notifications) => {
    const appointmentIds = new Set<number>();
    
    notifications.forEach(n => {
      if (n.appointmentId && 
          !n.isRead && 
          (n.type === 'new_appointment' || n.type === 'status_change')) {
        appointmentIds.add(n.appointmentId);
      }
    });
    
    return Array.from(appointmentIds);
  }
);

// Selector memoizado para conteo por tipo
export const selectNotificationCountsByType = createSelector(
  [selectNotifications],
  (notifications) => {
    const counts = {
      new_appointment: 0,
      status_change: 0,
      reminder: 0,
      general: 0,
    };
    
    notifications.forEach(n => {
      if (!n.isRead) {
        // @ts-ignore
        counts[n.type]++;
      }
    });
    
    return counts;
  }
);

// Selector parametrizado para verificar notificaciones de una cita específica
export const makeSelectHasNewNotificationsForAppointment = () =>
  createSelector(
    [selectNotifications, (_: RootState, appointmentId: number) => appointmentId],
    (notifications, appointmentId) => {
      return notifications.some(n => 
        n.appointmentId === appointmentId &&
        !n.isRead &&
        (n.type === 'new_appointment' || n.type === 'status_change')
      );
    }
  );

// Selector parametrizado para obtener notificaciones por appointment ID
export const makeSelectNotificationsByAppointmentId = () =>
  createSelector(
    [selectNotifications, (_: RootState, appointmentId: number) => appointmentId],
    (notifications, appointmentId) => {
      return notifications.filter(n => n.appointmentId === appointmentId);
    }
  );

// Selector memoizado para notificaciones recientes
export const selectRecentNotifications = createSelector(
  [selectNotifications],
  (notifications) => {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    
    return notifications.filter(n => n.createdAt >= oneDayAgo);
  }
);

// Export reducer
export default notificationSlice.reducer;