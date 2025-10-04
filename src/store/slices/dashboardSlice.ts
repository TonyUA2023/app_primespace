// =====================================================
// FILE: src/store/slices/dashboardSlice.ts
// =====================================================

import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { dashboardService } from '../../services/api/dashboard';
import type { Appointment, Customer, DashboardStats } from '../../types';

interface DashboardState {
  stats: DashboardStats | null;
  todayAppointments: Appointment[];
  upcomingAppointments: Appointment[];
  recentCustomers: Customer[];
  isLoading: boolean;
  error: string | null;
}

const initialState: DashboardState = {
  stats: null,
  todayAppointments: [],
  upcomingAppointments: [],
  recentCustomers: [],
  isLoading: false,
  error: null,
};

export const fetchDashboardStats = createAsyncThunk(
  'dashboard/fetchStats',
  async (_, { rejectWithValue }) => {
    try {
      const response = await dashboardService.getStats();
      if (response.success) {
        return response.data;
      }
      return rejectWithValue(response.message);
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch dashboard stats');
    }
  }
);

export const fetchMobileData = createAsyncThunk(
  'dashboard/fetchMobileData',
  async (_, { rejectWithValue }) => {
    try {
      const response = await dashboardService.getMobileData();
      if (response.success) {
        return response.data;
      }
      return rejectWithValue(response.message);
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch mobile data');
    }
  }
);

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboardStats.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchDashboardStats.fulfilled, (state, action) => {
        state.isLoading = false;
        state.stats = action.payload;
      })
      .addCase(fetchDashboardStats.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchMobileData.fulfilled, (state, action) => {
        state.todayAppointments = action.payload.today_appointments;
        state.recentCustomers = action.payload.recent_customers;
      });
  },
});

export const { clearError } = dashboardSlice.actions;
export default dashboardSlice.reducer;