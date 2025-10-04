import { ENDPOINTS } from '@/src/constants';
import type {
  ApiResponse,
  CreateServiceAddonData,
  CreateServiceCategoryData,
  CreateServiceData,
  Service,
  ServiceAddon,
  ServiceCategory,
  UpdateServiceAddonData,
  UpdateServiceCategoryData,
  UpdateServiceData,
} from '@/src/types';
import { apiClient } from './client';

export const servicesService = {
  // =====================================================
  // MÉTODOS PÚBLICOS (Para la app de clientes)
  // =====================================================

  /**
   * Fetches all active service categories with their services.
   * NOTE: This hits the public endpoint, not the admin one.
   */
  async getPublicServiceCategories(): Promise<ApiResponse<ServiceCategory[]>> {
    return apiClient.get(`/public${ENDPOINTS.SERVICE_CATEGORIES}`);
  },

  /**
   * Fetches services for a specific category from the public endpoint.
   */
  async getPublicServicesByCategory(categoryId: number): Promise<ApiResponse<Service[]>> {
    // Note: The original endpoint structure was `/services/category/{id}`
    // Let's assume the public endpoint follows a similar pattern.
    return apiClient.get(`/public/services/category/${categoryId}`);
  },

  /**
   * Fetches all active service addons from the public endpoint, with optional category filtering.
   */
  async getPublicServiceAddons(categoryId?: number): Promise<ApiResponse<ServiceAddon[]>> {
    const params = categoryId ? { category_id: categoryId } : {};
    return apiClient.get(`/public${ENDPOINTS.SERVICE_ADDONS}`, { params });
  },

  // =====================================================
  // MÉTODOS DE ADMIN (Para la app de gestión)
  // =====================================================

  // --- Service Category CRUD ---

  getAllCategories: (): Promise<ApiResponse<ServiceCategory[]>> => {
    return apiClient.get(ENDPOINTS.SERVICE_CATEGORIES);
  },
  getCategory: (id: number | string): Promise<ApiResponse<ServiceCategory>> => {
    return apiClient.get(ENDPOINTS.SERVICE_CATEGORY_DETAIL(id));
  },
  createCategory: (data: CreateServiceCategoryData): Promise<ApiResponse<ServiceCategory>> => {
    return apiClient.post(ENDPOINTS.SERVICE_CATEGORIES, data);
  },
  updateCategory: (
    id: number | string,
    data: UpdateServiceCategoryData
  ): Promise<ApiResponse<ServiceCategory>> => {
    return apiClient.put(ENDPOINTS.SERVICE_CATEGORY_DETAIL(id), data);
  },
  deleteCategory: (id: number | string): Promise<ApiResponse<null>> => {
    return apiClient.delete(ENDPOINTS.SERVICE_CATEGORY_DETAIL(id));
  },

  // --- Service CRUD ---

  getAllServices: (): Promise<ApiResponse<Service[]>> => {
    return apiClient.get(ENDPOINTS.SERVICES);
  },
  getService: (id: number | string): Promise<ApiResponse<Service>> => {
    return apiClient.get(ENDPOINTS.SERVICE_DETAIL(id));
  },
  createService: (data: CreateServiceData): Promise<ApiResponse<Service>> => {
    return apiClient.post(ENDPOINTS.SERVICES, data);
  },
  updateService: (id: number | string, data: UpdateServiceData): Promise<ApiResponse<Service>> => {
    return apiClient.put(ENDPOINTS.SERVICE_DETAIL(id), data);
  },
  deleteService: (id: number | string): Promise<ApiResponse<null>> => {
    return apiClient.delete(ENDPOINTS.SERVICE_DETAIL(id));
  },

  // --- Service Addon CRUD ---

  getAllAddons: (): Promise<ApiResponse<ServiceAddon[]>> => {
    return apiClient.get(ENDPOINTS.SERVICE_ADDONS);
  },
  getAddon: (id: number | string): Promise<ApiResponse<ServiceAddon>> => {
    return apiClient.get(ENDPOINTS.SERVICE_ADDON_DETAIL(id));
  },
  createAddon: (data: CreateServiceAddonData): Promise<ApiResponse<ServiceAddon>> => {
    return apiClient.post(ENDPOINTS.SERVICE_ADDONS, data);
  },
  updateAddon: (id: number | string, data: UpdateServiceAddonData): Promise<ApiResponse<ServiceAddon>> => {
    return apiClient.put(ENDPOINTS.SERVICE_ADDON_DETAIL(id), data);
  },
  deleteAddon: (id: number | string): Promise<ApiResponse<null>> => {
    return apiClient.delete(ENDPOINTS.SERVICE_ADDON_DETAIL(id));
  },
};
