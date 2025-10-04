// =====================================================
// FILE: src/store/slices/appointmentSlice.ts (FIXED VERSION)
// =====================================================

import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { appointmentService } from '../../services/api/appointments';
import type {
  Appointment, // El tipo 'Appointment' ahora incluye los modificadores de precio
  AppointmentStatus,
  CreateAppointmentData,
  UpdateAppointmentData
} from '../../types';
// =====================================================
// UTILITY FUNCTION: Validate and clean appointments
// =====================================================
const validateAndCleanAppointments = (appointments: any[]): Appointment[] => {
  if (!Array.isArray(appointments)) {
    console.error('❌ Invalid appointments data: not an array');
    return [];
  }

  return appointments.filter((apt): apt is Appointment => {
    // Check if appointment exists and has required fields
    if (!apt || typeof apt !== 'object') {
      console.warn('⚠️ Null or invalid appointment found, filtering out');
      return false;
    }

    // Check for required fields
    if (!apt.id || typeof apt.id !== 'number') {
      console.warn('⚠️ Appointment missing valid ID:', apt);
      return false;
    }

    // Check for appointment_date (required for most operations)
    if (!apt.appointment_date) {
      console.warn(`⚠️ Appointment ${apt.id} missing appointment_date, filtering out`);
      return false;
    }

    // Validate appointment_date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(apt.appointment_date)) {
      console.warn(`⚠️ Appointment ${apt.id} has invalid date format:`, apt.appointment_date);
      return false;
    }

    // Check for valid status
    if (!apt.status || typeof apt.status !== 'string') {
      console.warn(`⚠️ Appointment ${apt.id} missing valid status:`, apt.status);
      return false;
    }

    return true;
  });
};

// =====================================================
// STATE INTERFACE
// =====================================================
interface AppointmentState {
  appointments: Appointment[];
  currentAppointment: Appointment | null;
  
  // Pagination
  pagination: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  } | null;

  // Loading states
  isLoading: boolean;
  isSubmitting: boolean; // For CUD operations

  // Error state
  error: string | null;
  
  // Meta
  lastUpdated: string | null;
  lastFetchParams: any | null; // Para debug
}

const initialState: AppointmentState = {
  appointments: [],
  currentAppointment: null,
  pagination: null,
  isLoading: false,
  isSubmitting: false,
  error: null,
  lastUpdated: null,
  lastFetchParams: null,
};

// =====================================================
// ASYNC THUNKS - APPOINTMENT CRUD
// =====================================================

// Fetch paginated appointments
export const fetchAppointments = createAsyncThunk(
  'appointments/fetchAll',
  async (params: any = {}, { rejectWithValue }) => {
    try {
      console.log('🔄 Redux: fetchAppointments.pending - params:', params);
      
      const response = await appointmentService.getAll(params);
      
      console.log('📦 Redux: fetchAppointments - API response received:', {
        success: response?.success,
        hasData: !!response?.data,
        appointmentsCount: response?.data?.data?.length,
        paginationInfo: {
          current_page: response?.data?.current_page,
          total: response?.data?.total,
          last_page: response?.data?.last_page,
          per_page: response?.data?.per_page
        }
      });

      if (response.success && response.data) {
        // ENHANCED: Validate and clean appointments before returning
        if (!Array.isArray(response.data.data)) {
          console.error('❌ Invalid response structure: data.data is not an array');
          return rejectWithValue('Invalid response structure from server');
        }

        // Clean and validate appointments
        const cleanAppointments = validateAndCleanAppointments(response.data.data);
        console.log(`✅ Cleaned appointments: ${response.data.data.length} -> ${cleanAppointments.length}`);

        return {
          ...response.data,
          data: cleanAppointments, // Use cleaned data
          _fetchParams: params, // Para debug
          _timestamp: new Date().toISOString()
        };
      }
      
      return rejectWithValue(response.message || 'Failed to fetch appointments');
      
    } catch (error: any) {
      console.error('❌ Redux: fetchAppointments.rejected - error:', {
        message: error.message,
        type: error.type,
        status: error.status
      });
      
      // Devolver mensajes de error más amigables
      let errorMessage = 'Failed to load appointments';
      
      if (error.message?.includes('timeout') || error.message?.includes('taking too long')) {
        errorMessage = 'Request timeout. Please check your connection and try again.';
      } else if (error.message?.includes('Network') || error.message?.includes('connection')) {
        errorMessage = 'Network error. Please check your internet connection.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      return rejectWithValue(errorMessage);
    }
  }
);

// Fetch a single appointment by ID
export const fetchAppointmentById = createAsyncThunk(
  'appointments/fetchById',
  async (id: number, { rejectWithValue }) => {
    try {
      const response = await appointmentService.getById(id);
      if (response.success && response.data) {
        // Validate single appointment
        const validAppointments = validateAndCleanAppointments([response.data]);
        if (validAppointments.length === 0) {
          return rejectWithValue('Invalid appointment data received');
        }
        return validAppointments[0];
      }
      return rejectWithValue(response.message || 'Appointment not found');
    } catch (error: any) {
      console.error(`❌ fetchAppointmentById(${id}) error:`, error);
      return rejectWithValue(error.message || 'Network error');
    }
  }
);

// Create a new appointment
export const createAppointment = createAsyncThunk(
  'appointments/create',
  async (data: CreateAppointmentData, { rejectWithValue }) => {
    try {
      const response = await appointmentService.create(data);
      if (response.success && response.data) {
        // Validate created appointment
        const validAppointments = validateAndCleanAppointments([response.data]);
        if (validAppointments.length === 0) {
          return rejectWithValue('Invalid appointment data returned after creation');
        }
        return validAppointments[0];
      }
      return rejectWithValue(response.message || 'Failed to create appointment');
    } catch (error: any) {
      const errorMessage = error.message || 'Failed to create appointment';
      return rejectWithValue(errorMessage);
    }
  }
);

// Update an existing appointment
export const updateAppointment = createAsyncThunk(
  'appointments/update',
  async ({ id, data }: { id: number; data: UpdateAppointmentData }, { rejectWithValue }) => {
    try {
      const response = await appointmentService.update(id, data);
      if (response.success && response.data) {
        // Validate updated appointment
        const validAppointments = validateAndCleanAppointments([response.data]);
        if (validAppointments.length === 0) {
          return rejectWithValue('Invalid appointment data returned after update');
        }
        return validAppointments[0];
      }
      return rejectWithValue(response.message || 'Failed to update appointment');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update appointment');
    }
  }
);

// FIXED: Update appointment status with proper error handling
export const updateAppointmentStatus = createAsyncThunk(
  'appointments/updateStatus',
  async (payload: { 
    id: number; 
    status: AppointmentStatus; 
    change_reason?: string;
    admin_notes?: string; 
  }, { rejectWithValue, getState }) => {
    try {
      // DEFENSIVE: Validate payload
      if (!payload.id || !payload.status) {
        console.error('❌ updateAppointmentStatus: Invalid payload', payload);
        return rejectWithValue('Invalid update parameters');
      }

      // DEFENSIVE: Check if appointment exists in current state
      const state = getState() as any;
      const existingAppointment = state.appointments.appointments.find((apt: Appointment) => apt.id === payload.id);
      if (!existingAppointment) {
        console.warn(`⚠️ Appointment ${payload.id} not found in current state`);
      }

      console.log(`🔄 Redux: updateAppointmentStatus - Payload:`, payload);
      
      const response = await appointmentService.updateStatus(payload.id, {
        status: payload.status,
        change_reason: payload.change_reason || `Status changed to ${payload.status} by admin`,
        admin_notes: payload.admin_notes,
      });
      
      if (response.success && response.data) {
        // ENHANCED: Validate updated appointment
        const validAppointments = validateAndCleanAppointments([response.data]);
        if (validAppointments.length === 0) {
          console.error('❌ Invalid appointment data returned after status update');
          return rejectWithValue('Invalid appointment data returned after update');
        }
        
        console.log(`✅ Redux: updateAppointmentStatus - Success for appointment ${payload.id}`);
        return validAppointments[0];
      }
      
      return rejectWithValue(response.message || 'Failed to update status');
    } catch (error: any) {
      console.error(`🚨 Redux: updateAppointmentStatus - Error:`, error);
      return rejectWithValue(error.message || 'Network error');
    }
  }
);

// Delete (cancel) an appointment
export const deleteAppointment = createAsyncThunk(
  'appointments/delete',
  async (id: number, { rejectWithValue }) => {
    try {
      await appointmentService.delete(id);
      return id; // Return id for removal from state
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to delete appointment');
    }
  }
);

// NEW: Fetch appointments today specifically
export const fetchTodayAppointments = createAsyncThunk(
  'appointments/fetchToday',
  async (_, { rejectWithValue }) => {
    try {
      const response = await appointmentService.getToday();
      if (response.success && response.data) {
        // Validate appointments
        const cleanAppointments = validateAndCleanAppointments(response.data);
        return cleanAppointments;
      }
      return rejectWithValue(response.message || 'Failed to fetch today\'s appointments');
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch today\'s appointments');
    }
  }
);

// NEW: Fetch appointments by status
export const fetchAppointmentsByStatus = createAsyncThunk(
  'appointments/fetchByStatus',
  async (status: string, { rejectWithValue }) => {
    try {
      const response = await appointmentService.getByStatus(status);
      if (response.success && response.data) {
        // Validate appointments
        const cleanAppointments = validateAndCleanAppointments(response.data);
        return cleanAppointments;
      }
      return rejectWithValue(response.message || `Failed to fetch ${status} appointments`);
    } catch (error: any) {
      return rejectWithValue(error.message || `Failed to fetch ${status} appointments`);
    }
  }
);

// =====================================================
// SLICE DEFINITION
// =====================================================
const appointmentSlice = createSlice({
  name: 'appointments',
  initialState,
  reducers: {
    setCurrentAppointment: (state, action: PayloadAction<Appointment | null>) => {
      // ENHANCED: Validate appointment before setting
      if (action.payload) {
        const validAppointments = validateAndCleanAppointments([action.payload]);
        state.currentAppointment = validAppointments.length > 0 ? validAppointments[0] : null;
      } else {
        state.currentAppointment = null;
      }
    },
    
    clearError: (state) => {
      state.error = null;
    },
    
    // Nuevo: limpiar appointments (útil para cambios de filtros)
    clearAppointments: (state) => {
      state.appointments = [];
      state.pagination = null;
    },

    // NEW: Update appointment in list locally (optimistic update)
    updateAppointmentInList: (state, action: PayloadAction<Appointment>) => {
      // ENHANCED: Validate appointment before updating
      const validAppointments = validateAndCleanAppointments([action.payload]);
      if (validAppointments.length > 0) {
        const appointment = validAppointments[0];
        const index = state.appointments.findIndex(apt => apt.id === appointment.id);
        if (index !== -1) {
          state.appointments[index] = appointment;
        }
      }
    },
  },
  extraReducers: (builder) => {
    // --- Fetch Appointments (List) ---
    builder
      .addCase(fetchAppointments.pending, (state, action) => {
        console.log('🔄 Redux: fetchAppointments.pending');
        state.isLoading = true;
        state.error = null;
        state.lastFetchParams = action.meta.arg;
      })
      .addCase(fetchAppointments.fulfilled, (state, action) => {
        console.log('✅ Redux: fetchAppointments.fulfilled with payload:', {
          appointmentsCount: action.payload?.data?.length,
          pagination: {
            current_page: action.payload?.current_page,
            total: action.payload?.total,
            last_page: action.payload?.last_page,
            per_page: action.payload?.per_page
          },
          fetchParams: action.payload?._fetchParams,
          timestamp: action.payload?._timestamp
        });
        
        state.isLoading = false;
        
        // ENHANCED: Double-check data validity
        if (action.payload?.data && Array.isArray(action.payload.data)) {
          // Additional validation layer
          const finalAppointments = validateAndCleanAppointments(action.payload.data);
          state.appointments = finalAppointments;
          
          console.log(`✅ Final appointments stored: ${finalAppointments.length}`);
        } else {
          console.error('❌ Invalid response structure: data.data is not an array');
          state.appointments = [];
        }
        
        // Asignar paginación con valores por defecto seguros
        state.pagination = {
          current_page: action.payload?.current_page || 1,
          last_page: action.payload?.last_page || 1,
          per_page: action.payload?.per_page || 15,
          total: action.payload?.total || 0,
        };
        
        state.lastUpdated = new Date().toISOString();
        
        console.log('✅ Redux: Final state after fetchAppointments:', {
          appointmentsCount: state.appointments.length,
          pagination: state.pagination
        });
      })
      .addCase(fetchAppointments.rejected, (state, action) => {
        console.log('❌ Redux: fetchAppointments.rejected with error:', action.payload);
        state.isLoading = false;
        state.error = action.payload as string;
        // No limpiar appointments existentes en caso de error
      });

    // --- Fetch Appointment by ID (Detail) ---
    builder
      .addCase(fetchAppointmentById.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAppointmentById.fulfilled, (state, action: PayloadAction<Appointment>) => {
        state.isLoading = false;
        state.currentAppointment = action.payload;
      })
      .addCase(fetchAppointmentById.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // --- CUD Operations (Create, Update, Delete, UpdateStatus) ---
    const cudActions = [createAppointment, updateAppointment, deleteAppointment, updateAppointmentStatus];
    cudActions.forEach(action => {
      builder
        .addCase(action.pending, (state) => {
          state.isSubmitting = true;
          state.error = null;
        })
        .addCase(action.rejected, (state, action) => {
          state.isSubmitting = false;
          state.error = action.payload as string;
        });
    });

    // --- Fulfilled States for CUD ---
    builder
      .addCase(createAppointment.fulfilled, (state, action: PayloadAction<Appointment>) => {
        state.isSubmitting = false;
        // Agrega la nueva cita al principio de la lista
        state.appointments.unshift(action.payload);
        if (state.pagination) {
          state.pagination.total += 1;
        }
      })
      .addCase(updateAppointment.fulfilled, (state, action: PayloadAction<Appointment>) => {
        state.isSubmitting = false;
        const index = state.appointments.findIndex(apt => apt.id === action.payload.id);
        if (index !== -1) {
          state.appointments[index] = action.payload;
        }
        if (state.currentAppointment?.id === action.payload.id) {
          state.currentAppointment = action.payload;
        }
      })
      .addCase(updateAppointmentStatus.fulfilled, (state, action: PayloadAction<Appointment>) => {
        console.log('✅ Redux: updateAppointmentStatus.fulfilled - Updated appointment:', action.payload.id);
        state.isSubmitting = false;
        
        // Actualizar en la lista principal
        const index = state.appointments.findIndex(apt => apt.id === action.payload.id);
        if (index !== -1) {
          console.log('✅ Redux: Updated appointment in list at index:', index);
          state.appointments[index] = action.payload;
        }
        
        // Actualizar currentAppointment si coincide
        if (state.currentAppointment?.id === action.payload.id) {
          state.currentAppointment = action.payload;
        }
        
        state.lastUpdated = new Date().toISOString();
      })
      .addCase(deleteAppointment.fulfilled, (state, action: PayloadAction<number>) => {
        state.isSubmitting = false;
        state.appointments = state.appointments.filter(apt => apt.id !== action.payload);
        if (state.currentAppointment?.id === action.payload) {
          state.currentAppointment = null;
        }
        if (state.pagination) {
          state.pagination.total -= 1;
        }
      })

    // --- NEW: Handle mobile-specific endpoints ---
      .addCase(fetchTodayAppointments.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchTodayAppointments.fulfilled, (state, action: PayloadAction<Appointment[]>) => {
        state.isLoading = false;
        state.appointments = action.payload;
        state.pagination = {
          current_page: 1,
          last_page: 1,
          per_page: action.payload.length,
          total: action.payload.length,
        };
        state.lastUpdated = new Date().toISOString();
      })
      .addCase(fetchTodayAppointments.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      .addCase(fetchAppointmentsByStatus.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchAppointmentsByStatus.fulfilled, (state, action: PayloadAction<Appointment[]>) => {
        state.isLoading = false;
        state.appointments = action.payload;
        state.pagination = {
          current_page: 1,
          last_page: 1,
          per_page: action.payload.length,
          total: action.payload.length,
        };
        state.lastUpdated = new Date().toISOString();
      })
      .addCase(fetchAppointmentsByStatus.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });
  },
});

export const {
  setCurrentAppointment,
  clearError,
  clearAppointments,
  updateAppointmentInList,
} = appointmentSlice.actions;

export default appointmentSlice.reducer;