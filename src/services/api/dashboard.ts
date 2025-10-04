// =====================================================
// FILE: src/services/api/dashboard.ts
// =====================================================

import { ENDPOINTS } from '@/src/constants';
import type { ApiResponse, Appointment, Customer, DashboardStats } from '@/src/types';
import { apiClient } from './client';

export const dashboardService = {
  async getStats(): Promise<ApiResponse<DashboardStats>> {
    return apiClient.get(ENDPOINTS.DASHBOARD_STATS);
  },

  async getMobileData(): Promise<ApiResponse<{
    today_appointments: Appointment[];
    quick_stats: {
      pending_count: number;
      today_revenue: number;
      week_appointments: number;
    };
    recent_customers: Customer[];
  }>> {
    return apiClient.get(ENDPOINTS.DASHBOARD_MOBILE);
  },

  async getUpcoming(): Promise<ApiResponse<Appointment[]>> {
    return apiClient.get(ENDPOINTS.UPCOMING_APPOINTMENTS);
  },
};