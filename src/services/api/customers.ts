// =====================================================
// FILE: src/services/api/customers.ts (FINAL)
// =====================================================

import { ENDPOINTS } from '@/src/constants';
import type {
  ApiResponse,
  CreateCustomerAddressData,
  CreateCustomerData,
  Customer,
  CustomerAddress,
  CustomerListParams,
  PaginatedResponse,
  UpdateCustomerData
} from '@/src/types';
import { apiClient } from './client';

export const customerService = {
  /**
   * Fetch paginated list of customers with optional filters
   */
  async getAll(params?: CustomerListParams): Promise<PaginatedResponse<Customer>> {
    try {
      console.log('🔍 customerService.getAll - Starting request with params:', params);
      
      // El apiClient ahora retorna directamente la estructura del backend
      const response = await apiClient.get(ENDPOINTS.CUSTOMERS, { params });
      
      console.log('📦 customerService.getAll - Backend response:', {
        success: response?.success,
        hasData: !!response?.data,
        dataStructure: response?.data ? Object.keys(response.data) : 'no data',
        customersCount: response?.data?.data?.length || 'no array'
      });

      // El backend devuelve: { success: true, data: { data: [...], current_page: 1, ... } }
      if (response && response.success && response.data) {
        return response; // Retornar toda la respuesta para mantener la estructura PaginatedResponse
      }

      throw new Error(response?.message || 'Invalid response structure from server');
      
    } catch (error: any) {
      console.error('🚨 customerService.getAll - Error:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
      throw error;
    }
  },

  /**
   * Search customers by name, email, or phone
   */
  async search(query: string): Promise<ApiResponse<Customer[]>> {
    try {
      console.log('🔍 customerService.search - Searching for:', query);
      
      const response = await apiClient.get(ENDPOINTS.CUSTOMERS_SEARCH, { 
        params: { q: query } 
      });
      
      console.log('📦 customerService.search - Response:', response);

      if (response && response.success) {
        return response;
      }

      throw new Error(response?.message || 'Search failed');
      
    } catch (error: any) {
      console.error('🚨 customerService.search - Error:', error);
      throw error;
    }
  },

  /**
   * Get customer by ID with full details
   */
  async getById(id: number): Promise<ApiResponse<Customer>> {
    try {
      const response = await apiClient.get(`${ENDPOINTS.CUSTOMERS}/${id}`);

      if (response && response.success) {
        return response;
      }

      throw new Error(response?.message || 'Failed to fetch customer');
      
    } catch (error: any) {
      console.error('🚨 customerService.getById - Error:', error);
      throw error;
    }
  },

  /**
   * Create a new customer
   */
  async create(data: CreateCustomerData): Promise<ApiResponse<Customer>> {
    try {
      const response = await apiClient.post(ENDPOINTS.CUSTOMERS, data);

      if (response && response.success) {
        return response;
      }

      throw new Error(response?.message || 'Failed to create customer');
      
    } catch (error: any) {
      console.error('🚨 customerService.create - Error:', error);
      throw error;
    }
  },

  /**
   * Update customer
   */
  async update(id: number, data: UpdateCustomerData): Promise<ApiResponse<Customer>> {
    try {
      const response = await apiClient.put(`${ENDPOINTS.CUSTOMERS}/${id}`, data);

      if (response && response.success) {
        return response;
      }

      throw new Error(response?.message || 'Failed to update customer');
      
    } catch (error: any) {
      console.error('🚨 customerService.update - Error:', error);
      throw error;
    }
  },

  /**
   * Delete customer
   */
  async delete(id: number): Promise<ApiResponse<null>> {
    try {
      const response = await apiClient.delete(`${ENDPOINTS.CUSTOMERS}/${id}`);

      if (response && response.success) {
        return response;
      }

      throw new Error(response?.message || 'Failed to delete customer');
      
    } catch (error: any) {
      console.error('🚨 customerService.delete - Error:', error);
      throw error;
    }
  },

  /**
   * Get customer addresses
   */
  async getAddresses(customerId: number): Promise<ApiResponse<CustomerAddress[]>> {
    try {
      const response = await apiClient.get(`${ENDPOINTS.CUSTOMERS}/${customerId}/addresses`);

      if (response && response.success) {
        return response;
      }

      throw new Error(response?.message || 'Failed to fetch addresses');
      
    } catch (error: any) {
      console.error('🚨 customerService.getAddresses - Error:', error);
      throw error;
    }
  },

  /**
   * Add customer address
   */
  async addAddress(customerId: number, data: CreateCustomerAddressData): Promise<ApiResponse<CustomerAddress>> {
    try {
      const response = await apiClient.post(`${ENDPOINTS.CUSTOMERS}/${customerId}/addresses`, data);

      if (response && response.success) {
        return response;
      }

      throw new Error(response?.message || 'Failed to add address');
      
    } catch (error: any) {
      console.error('🚨 customerService.addAddress - Error:', error);
      throw error;
    }
  },
};