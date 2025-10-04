import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { servicesService } from '../../services/api/services';
import type {
  CreateServiceAddonData,
  CreateServiceCategoryData,
  CreateServiceData,
  Service,
  ServiceAddon,
  ServiceCategory,
  UpdateServiceAddonData,
  UpdateServiceCategoryData,
  UpdateServiceData,
} from '../../types';

// =====================================================
// STATE INTERFACE
// =====================================================
interface ServiceState {
  categories: ServiceCategory[];
  services: Service[];
  addons: ServiceAddon[];
  isLoading: boolean;
  isSubmitting: boolean; // For CUD operations
  error: string | null;
}

const initialState: ServiceState = {
  categories: [],
  services: [],
  addons: [],
  isLoading: false,
  isSubmitting: false,
  error: null,
};

// =====================================================
// ASYNC THUNKS - SERVICE CATEGORIES
// =====================================================
export const fetchAllCategories = createAsyncThunk('services/fetchAllCategories', async (_, { rejectWithValue }) => {
  try {
    const response = await servicesService.getAllCategories();
    if (response.success && response.data) return response.data;
    return rejectWithValue(response.message || 'Failed to fetch categories.');
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message);
  }
});

export const createCategory = createAsyncThunk('services/createCategory', async (data: CreateServiceCategoryData, { rejectWithValue }) => {
  try {
    const response = await servicesService.createCategory(data);
    if (response.success && response.data) return response.data;
    return rejectWithValue(response.message || 'Failed to create category.');
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.errors || error.message);
  }
});

export const updateCategory = createAsyncThunk('services/updateCategory', async ({ id, data }: { id: number; data: UpdateServiceCategoryData }, { rejectWithValue }) => {
  try {
    const response = await servicesService.updateCategory(id, data);
    if (response.success && response.data) return response.data;
    return rejectWithValue(response.message || 'Failed to update category.');
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.errors || error.message);
  }
});

export const deleteCategory = createAsyncThunk('services/deleteCategory', async (id: number, { rejectWithValue }) => {
  try {
    await servicesService.deleteCategory(id);
    return id; // Return id for removal from state
  } catch (error: any) {
    return rejectWithValue(error.response?.data?.message || error.message);
  }
});


// =====================================================
// ASYNC THUNKS - SERVICES
// =====================================================
export const fetchAllServices = createAsyncThunk('services/fetchAllServices', async (_, { rejectWithValue }) => {
    try {
      const response = await servicesService.getAllServices();
      if (response.success && response.data) return response.data;
      return rejectWithValue(response.message || 'Failed to fetch services.');
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
});

export const createService = createAsyncThunk('services/createService', async (data: CreateServiceData, { rejectWithValue }) => {
    try {
      const response = await servicesService.createService(data);
      if (response.success && response.data) return response.data;
      return rejectWithValue(response.message || 'Failed to create service.');
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.errors || error.message);
    }
});

export const updateService = createAsyncThunk('services/updateService', async ({ id, data }: { id: number; data: UpdateServiceData }, { rejectWithValue }) => {
    try {
      const response = await servicesService.updateService(id, data);
      if (response.success && response.data) return response.data;
      return rejectWithValue(response.message || 'Failed to update service.');
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.errors || error.message);
    }
});

export const deleteService = createAsyncThunk('services/deleteService', async (id: number, { rejectWithValue }) => {
    try {
      await servicesService.deleteService(id);
      return id;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
});

// =====================================================
// ASYNC THUNKS - SERVICE ADDONS
// =====================================================
export const fetchAllAddons = createAsyncThunk('services/fetchAllAddons', async (_, { rejectWithValue }) => {
    try {
      const response = await servicesService.getAllAddons();
      if (response.success && response.data) return response.data;
      return rejectWithValue(response.message || 'Failed to fetch addons.');
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
});

export const createAddon = createAsyncThunk('services/createAddon', async (data: CreateServiceAddonData, { rejectWithValue }) => {
    try {
      const response = await servicesService.createAddon(data);
      if (response.success && response.data) return response.data;
      return rejectWithValue(response.message || 'Failed to create addon.');
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.errors || error.message);
    }
});

export const updateAddon = createAsyncThunk('services/updateAddon', async ({ id, data }: { id: number; data: UpdateServiceAddonData }, { rejectWithValue }) => {
    try {
      const response = await servicesService.updateAddon(id, data);
      if (response.success && response.data) return response.data;
      return rejectWithValue(response.message || 'Failed to update addon.');
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.errors || error.message);
    }
});

export const deleteAddon = createAsyncThunk('services/deleteAddon', async (id: number, { rejectWithValue }) => {
    try {
      await servicesService.deleteAddon(id);
      return id;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message);
    }
});


// =====================================================
// SLICE DEFINITION
// =====================================================
const serviceSlice = createSlice({
  name: 'services',
  initialState,
  reducers: {
    clearServiceError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Shared pending/rejected states for fetching
    const fetchActions = [fetchAllCategories, fetchAllServices, fetchAllAddons];
    fetchActions.forEach(action => {
        builder
            .addCase(action.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })
            .addCase(action.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload as string;
            });
    });

    // Shared pending/rejected states for submitting (CUD)
    const submitActions = [createCategory, updateCategory, deleteCategory, createService, updateService, deleteService, createAddon, updateAddon, deleteAddon];
    submitActions.forEach(action => {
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
    
    // Fulfilled states
    builder
      // Categories
      .addCase(fetchAllCategories.fulfilled, (state, action: PayloadAction<ServiceCategory[]>) => {
        state.isLoading = false;
        state.categories = action.payload;
      })
      .addCase(createCategory.fulfilled, (state, action: PayloadAction<ServiceCategory>) => {
        state.isSubmitting = false;
        state.categories.push(action.payload);
      })
      .addCase(updateCategory.fulfilled, (state, action: PayloadAction<ServiceCategory>) => {
        state.isSubmitting = false;
        const index = state.categories.findIndex((c) => c.id === action.payload.id);
        if (index !== -1) state.categories[index] = action.payload;
      })
      .addCase(deleteCategory.fulfilled, (state, action: PayloadAction<number>) => {
        state.isSubmitting = false;
        state.categories = state.categories.filter((c) => c.id !== action.payload);
      })
      // Services
      .addCase(fetchAllServices.fulfilled, (state, action: PayloadAction<Service[]>) => {
        state.isLoading = false;
        state.services = action.payload;
      })
      .addCase(createService.fulfilled, (state, action: PayloadAction<Service>) => {
        state.isSubmitting = false;
        state.services.push(action.payload);
      })
      .addCase(updateService.fulfilled, (state, action: PayloadAction<Service>) => {
        state.isSubmitting = false;
        const index = state.services.findIndex((s) => s.id === action.payload.id);
        if (index !== -1) state.services[index] = action.payload;
      })
      .addCase(deleteService.fulfilled, (state, action: PayloadAction<number>) => {
        state.isSubmitting = false;
        state.services = state.services.filter((s) => s.id !== action.payload);
      })
      // Addons
      .addCase(fetchAllAddons.fulfilled, (state, action: PayloadAction<ServiceAddon[]>) => {
        state.isLoading = false;
        state.addons = action.payload;
      })
      .addCase(createAddon.fulfilled, (state, action: PayloadAction<ServiceAddon>) => {
        state.isSubmitting = false;
        state.addons.push(action.payload);
      })
      .addCase(updateAddon.fulfilled, (state, action: PayloadAction<ServiceAddon>) => {
        state.isSubmitting = false;
        const index = state.addons.findIndex((a) => a.id === action.payload.id);
        if (index !== -1) state.addons[index] = action.payload;
      })
      .addCase(deleteAddon.fulfilled, (state, action: PayloadAction<number>) => {
        state.isSubmitting = false;
        state.addons = state.addons.filter((a) => a.id !== action.payload);
      });
  },
});

export const { clearServiceError } = serviceSlice.actions;
export default serviceSlice.reducer;
