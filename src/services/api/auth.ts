// =====================================================
// FILE: src/services/api/auth.ts (SIMPLIFICADO)
// =====================================================

import type { Admin, ApiResponse, LoginForm } from '../../types';
import { apiClient } from './client';

export const authService = {
  async login(credentials: LoginForm): Promise<ApiResponse<{ admin: Admin; token: string }>> {
    return apiClient.post('/auth/login', credentials);
  },

  async logout(): Promise<ApiResponse> {
    return apiClient.post('/auth/logout');
  },

  async me(): Promise<ApiResponse<{ admin: Admin }>> {
    return apiClient.get('/auth/me');
  },

  async refresh(): Promise<ApiResponse<{ token: string }>> {
    return apiClient.post('/auth/refresh');
  },
};