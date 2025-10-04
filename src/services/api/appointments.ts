// =====================================================
// FILE: src/services/api/appointments.ts (FIXED VERSION)
// =====================================================

import { ENDPOINTS } from '@/src/constants';
import type {
  ApiResponse,
  Appointment,
  AppointmentStatus,
  CreateAppointmentData,
  PaginatedResponse,
  UpdateAppointmentData,
} from '@/src/types';
import { apiClient, apiRequestWithRetry } from './client';

// Define un tipo más específico para los parámetros de getAll
interface AppointmentListParams {
  status?: string;
  date_from?: string;
  date_to?: string;
  admin_id?: number;
  search?: string;
  per_page?: number;
  page?: number;
}

// Define un tipo para los datos de actualización de estado
interface UpdateStatusData {
  status: AppointmentStatus;
  change_reason?: string;
  admin_notes?: string;
}

export const appointmentService = {
  /**
   * Obtiene una lista paginada de citas con filtros opcionales.
   */
  async getAll(params?: AppointmentListParams): Promise<PaginatedResponse<Appointment>> {
    try {
      console.log('📞 appointmentService.getAll - Starting request with params:', params);
      
      // Usar retry para requests que pueden fallar por timeout
      const response = await apiRequestWithRetry(
        () => apiClient.get(ENDPOINTS.APPOINTMENTS, { 
          params,
          timeout: 30000 // Timeout específico para este endpoint
        }),
        2, // 2 reintentos
        2000 // 2 segundos de delay inicial
      );
      
      console.log('📦 appointmentService.getAll - Backend response:', {
        success: response?.success,
        hasData: !!response?.data,
        dataStructure: response?.data ? Object.keys(response.data) : 'no data',
        appointmentsCount: response?.data?.data?.length || 'no array'
      });

      if (response && response.success && response.data) {
        // Validar que la estructura de respuesta sea correcta
        if (!response.data.data || !Array.isArray(response.data.data)) {
          throw new Error('Invalid response structure: data.data is not an array');
        }
        
        // Validar campos de paginación
        const pagination = {
          current_page: response.data.current_page || 1,
          last_page: response.data.last_page || 1,
          per_page: response.data.per_page || 15,
          total: response.data.total || 0,
        };
        
        console.log('✅ appointmentService.getAll - Validated response:', {
          appointmentsCount: response.data.data.length,
          pagination
        });
        
        return {
          ...response,
          data: {
            ...response.data,
            ...pagination
          }
        };
      }

      throw new Error(response?.message || 'Invalid response from server');
      
    } catch (error: any) {
      console.error('🚨 appointmentService.getAll - Error:', {
        message: error.message,
        type: error.type,
        status: error.status,
        isTimeout: error.type === 'TIMEOUT',
        isNetworkError: error.type === 'NETWORK_ERROR'
      });
      
      // Proporcionar errores más descriptivos
      if (error.type === 'TIMEOUT') {
        throw new Error('The request is taking too long. Please try again.');
      }
      
      if (error.type === 'NETWORK_ERROR') {
        throw new Error('Network connection error. Please check your internet connection.');
      }
      
      throw error;
    }
  },

  /**
   * Obtiene una cita específica por su ID.
   */
  async getById(id: number): Promise<ApiResponse<Appointment>> {
    try {
      console.log(`📞 appointmentService.getById(${id}) - Starting request`);
      
      const response = await apiRequestWithRetry(
        () => apiClient.get(ENDPOINTS.APPOINTMENT_DETAIL(id)),
        1 // Solo 1 reintento para requests específicos
      );
      
      if (response && response.success) {
        console.log(`✅ appointmentService.getById(${id}) - Success`);
        return response;
      }
      
      throw new Error(response?.message || 'Failed to fetch appointment details');
      
    } catch (error: any) {
      console.error(`🚨 appointmentService.getById(${id}) - Error:`, error);
      throw error;
    }
  },

  /**
   * Crea una nueva cita.
   */
  async create(data: CreateAppointmentData): Promise<ApiResponse<Appointment>> {
    try {
      console.log('📞 appointmentService.create - Starting request with data:', data);
      
      const response = await apiClient.post(ENDPOINTS.APPOINTMENTS, data);
      
      if (response && response.success) {
        console.log('✅ appointmentService.create - Success');
        return response;
      }
      
      throw new Error(response?.message || 'Failed to create appointment');
      
    } catch (error: any) {
      console.error('🚨 appointmentService.create - Error:', error);
      throw error;
    }
  },
  
  /**
   * Actualiza una cita existente.
   */
  async update(id: number, data: UpdateAppointmentData): Promise<ApiResponse<Appointment>> {
    try {
      console.log(`📞 appointmentService.update(${id}) - Starting request with data:`, data);
      
      const response = await apiClient.put(ENDPOINTS.APPOINTMENT_DETAIL(id), data);
      
      if (response && response.success) {
        console.log(`✅ appointmentService.update(${id}) - Success`);
        return response;
      }
      
      throw new Error(response?.message || 'Failed to update appointment');
      
    } catch (error: any) {
      console.error(`🚨 appointmentService.update(${id}) - Error:`, error);
      throw error;
    }
  },

  /**
   * Actualiza el estado de una cita.
   * FIXED: Ahora usa la estructura correcta de datos que espera el backend.
   */
  async updateStatus(id: number, data: UpdateStatusData): Promise<ApiResponse<Appointment>> {
    try {
      console.log(`📞 appointmentService.updateStatus(${id}) - Starting request with:`, {
        status: data.status,
        change_reason: data.change_reason,
        endpoint: ENDPOINTS.APPOINTMENT_UPDATE_STATUS(id)
      });
      
      // FIXED: Estructura de datos corregida para el backend Laravel
      const payload = {
        status: data.status,
        change_reason: data.change_reason || `Status changed to ${data.status}`,
      };
      
      console.log('📤 appointmentService.updateStatus - Sending payload:', payload);
      
      const response = await apiClient.patch(ENDPOINTS.APPOINTMENT_UPDATE_STATUS(id), payload);
      
      console.log('📦 appointmentService.updateStatus - Response received:', {
        success: response?.success,
        hasData: !!response?.data,
        message: response?.message
      });
      
      if (response && response.success) {
        console.log(`✅ appointmentService.updateStatus(${id}) - Success`);
        return response;
      }
      
      throw new Error(response?.message || 'Failed to update appointment status');
      
    } catch (error: any) {
      console.error(`🚨 appointmentService.updateStatus(${id}) - Error:`, {
        message: error.message,
        status: error.response?.status,
        responseData: error.response?.data
      });
      throw error;
    }
  },
  
  /**
   * Elimina (cancela) una cita.
   */
  async delete(id: number): Promise<ApiResponse<null>> {
    try {
      console.log(`📞 appointmentService.delete(${id}) - Starting request`);
      
      const response = await apiClient.delete(ENDPOINTS.APPOINTMENT_DETAIL(id));
      
      if (response && response.success) {
        console.log(`✅ appointmentService.delete(${id}) - Success`);
        return response;
      }
      
      throw new Error(response?.message || 'Failed to delete appointment');
      
    } catch (error: any) {
      console.error(`🚨 appointmentService.delete(${id}) - Error:`, error);
      throw error;
    }
  },

  // --- Mobile Specific Methods ---

  /**
   * Obtiene las citas para el día de hoy.
   */
  async getToday(): Promise<ApiResponse<Appointment[]>> {
    try {
      console.log('📞 appointmentService.getToday - Starting request');
      
      const response = await apiRequestWithRetry(
        () => apiClient.get(ENDPOINTS.APPOINTMENTS_TODAY)
      );
      
      if (response && response.success) {
        console.log('✅ appointmentService.getToday - Success');
        return response;
      }
      
      throw new Error(response?.message || 'Failed to fetch today\'s appointments');
      
    } catch (error: any) {
      console.error('🚨 appointmentService.getToday - Error:', error);
      throw error;
    }
  },

  /**
   * (Mobile) Obtiene citas filtradas por un estado específico.
   */
  async getByStatus(status: string): Promise<ApiResponse<Appointment[]>> {
    try {
      console.log(`📞 appointmentService.getByStatus(${status}) - Starting request`);
      
      const response = await apiRequestWithRetry(
        () => apiClient.get(ENDPOINTS.MOBILE_APPOINTMENTS_BY_STATUS(status))
      );
      
      if (response && response.success) {
        console.log(`✅ appointmentService.getByStatus(${status}) - Success`);
        return response;
      }
      
      throw new Error(response?.message || `Failed to fetch appointments with status: ${status}`);
      
    } catch (error: any) {
      console.error(`🚨 appointmentService.getByStatus(${status}) - Error:`, error);
      throw error;
    }
  },

  /**
   * Obtener citas por rango de fechas (útil para filtros de calendario).
   */
  async getByDateRange(startDate: string, endDate: string): Promise<ApiResponse<Appointment[]>> {
    try {
      console.log(`📞 appointmentService.getByDateRange - Dates: ${startDate} to ${endDate}`);
      
      const response = await apiRequestWithRetry(
        () => apiClient.get(ENDPOINTS.MOBILE_APPOINTMENTS_BY_DATE_RANGE, {
          params: { start_date: startDate, end_date: endDate }
        })
      );
      
      if (response && response.success) {
        console.log('✅ appointmentService.getByDateRange - Success');
        return response;
      }
      
      throw new Error(response?.message || 'Failed to fetch appointments by date range');
      
    } catch (error: any) {
      console.error('🚨 appointmentService.getByDateRange - Error:', error);
      throw error;
    }
  },

  /**
   * Obtener estados de cita disponibles para filtros.
   */
  async getAvailableStatuses(): Promise<ApiResponse<Array<{
    value: string;
    label: string;
    color: string;
  }>>> {
    try {
      console.log('📞 appointmentService.getAvailableStatuses - Starting request');
      
      const response = await apiClient.get(ENDPOINTS.MOBILE_APPOINTMENT_STATUSES);
      
      if (response && response.success) {
        console.log('✅ appointmentService.getAvailableStatuses - Success');
        return response;
      }
      
      throw new Error(response?.message || 'Failed to fetch available statuses');
      
    } catch (error: any) {
      console.error('🚨 appointmentService.getAvailableStatuses - Error:', error);
      throw error;
    }
  },
};