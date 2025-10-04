// =====================================================
// FILE: src/services/api/client.ts (UPDATED WITH TIMEOUT FIX)
// =====================================================

import { API_CONFIG } from '@/src/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios, { AxiosInstance } from 'axios';

// Configuración mejorada de timeouts
const createApiClient = (): AxiosInstance => {
  const client = axios.create({
    baseURL: API_CONFIG.baseURL,
    timeout: 30000, // Aumentado a 30 segundos
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    // Configuración adicional para mejor manejo de errores
    validateStatus: (status) => status < 500, // No rechazar automáticamente 4xx
  });

  // Request interceptor - agregar token de autenticación
  client.interceptors.request.use(
    async (config) => {
      try {
        const token = await AsyncStorage.getItem('auth_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        
        // Log detallado para debug
        console.log('📤 API Request:', {
          method: config.method?.toUpperCase(),
          url: config.url,
          baseURL: config.baseURL,
          timeout: config.timeout,
          params: config.params,
          hasAuth: !!token
        });
        
        return config;
      } catch (error) {
        console.error('❌ Error getting auth token:', error);
        return config;
      }
    },
    (error) => {
      console.error('❌ Request interceptor error:', error);
      return Promise.reject(error);
    }
  );

  // Response interceptor - manejo mejorado de respuestas
  client.interceptors.response.use(
    (response) => {
      console.log('📦 API Response:', {
        status: response.status,
        url: response.config.url,
        dataStructure: response.data ? Object.keys(response.data) : 'no data',
        hasSuccess: response.data?.success,
        hasError: !!response.data?.error || !!response.data?.message && !response.data?.success
      });

      // Verificar si la respuesta tiene la estructura esperada
      if (response.data && typeof response.data === 'object') {
        return response.data;
      }

      // Si no tiene la estructura esperada, devolver un wrapper
      return {
        success: response.status >= 200 && response.status < 300,
        data: response.data,
        message: response.statusText
      };
    },
    async (error) => {
      console.error('❌ API Error:', {
        message: error.message,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        url: error.config?.url,
        timeout: error.config?.timeout,
        isTimeout: error.code === 'ECONNABORTED',
        isNetworkError: !error.response && error.request,
      });

      // Manejo específico de timeouts
      if (error.code === 'ECONNABORTED') {
        return Promise.reject({
          message: 'Request timeout. Please check your connection and try again.',
          type: 'TIMEOUT',
          originalError: error
        });
      }

      // Manejo específico de errores de red
      if (!error.response && error.request) {
        return Promise.reject({
          message: 'Network error. Please check your connection.',
          type: 'NETWORK_ERROR',
          originalError: error
        });
      }

      // Manejo de errores HTTP
      if (error.response) {
        // 401 - Token expirado
        if (error.response.status === 401) {
          try {
            await AsyncStorage.removeItem('auth_token');
            await AsyncStorage.removeItem('user_data');
            // Aquí podrías agregar lógica para redirigir al login
          } catch (storageError) {
            console.error('Error clearing auth data:', storageError);
          }
        }

        return Promise.reject({
          message: error.response.data?.message || `HTTP ${error.response.status}`,
          status: error.response.status,
          data: error.response.data,
          type: 'HTTP_ERROR',
          originalError: error
        });
      }

      return Promise.reject({
        message: error.message || 'Unknown error occurred',
        type: 'UNKNOWN_ERROR',
        originalError: error
      });
    }
  );

  return client;
};

export const apiClient = createApiClient();

// Helper function para requests con retry automático
export const apiRequestWithRetry = async <T = any>(
  requestFn: () => Promise<T>,
  maxRetries: number = 2,
  delay: number = 1000
): Promise<T> => {
  let lastError: any;
  
  for (let i = 0; i <= maxRetries; i++) {
    try {
      return await requestFn();
    } catch (error: any) {
      lastError = error;
      
      // No reintentar en ciertos casos
      if (
        error.type === 'HTTP_ERROR' && 
        [401, 403, 404, 422].includes(error.status)
      ) {
        throw error;
      }
      
      // Si es el último intento, lanzar el error
      if (i === maxRetries) {
        throw error;
      }
      
      // Esperar antes del siguiente intento
      console.log(`🔄 Retrying request in ${delay}ms (attempt ${i + 2}/${maxRetries + 1})`);
      await new Promise(resolve => setTimeout(resolve, delay));
      delay *= 1.5; // Backoff exponencial
    }
  }
  
  throw lastError;
};