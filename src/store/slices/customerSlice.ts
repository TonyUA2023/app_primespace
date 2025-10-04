// =====================================================
// FILE: src/store/slices/customerSlice.ts
// =====================================================

import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { customerService } from '../../services/api/customers';
import type {
  CreateCustomerAddressData,
  CreateCustomerData,
  Customer,
  CustomerAddress,
  CustomerListParams,
  PaginatedResponse,
  UpdateCustomerData
} from '../../types';

// =====================================================
// STATE INTERFACE
// =====================================================
interface CustomerState {
  customers: Customer[];
  searchResults: Customer[];
  currentCustomer: Customer | null;
  selectedCustomerAddresses: CustomerAddress[];
  
  // Pagination
  pagination: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
  } | null;
  
  // Loading states
  isLoading: boolean;
  isSearching: boolean;
  isSubmitting: boolean; // For CUD operations
  isLoadingAddresses: boolean;
  
  // Error states
  error: string | null;
}

const initialState: CustomerState = {
  customers: [],
  searchResults: [],
  currentCustomer: null,
  selectedCustomerAddresses: [],
  
  pagination: null,
  
  isLoading: false,
  isSearching: false,
  isSubmitting: false,
  isLoadingAddresses: false,
  
  error: null,
};

// =====================================================
// ASYNC THUNKS - CUSTOMER CRUD
// =====================================================

export const fetchCustomers = createAsyncThunk(
  'customers/fetchAll',
  async (params?: CustomerListParams, { rejectWithValue }) => {
    try {
      console.log('🔍 fetchCustomers - Starting request with params:', params);
      
      const response = await customerService.getAll(params);
      
      console.log('📦 fetchCustomers - Full API response:', JSON.stringify(response, null, 2));
      
      if (response?.success && response?.data) {
        console.log('✅ fetchCustomers - Success! Data structure:', {
          hasData: !!response.data,
          dataKeys: Object.keys(response.data),
          customersArray: response.data.data,
          customersCount: response.data.data?.length,
          pagination: {
            current_page: response.data.current_page,
            total: response.data.total
          }
        });
        
        return response.data;
      }
      
      console.log('❌ fetchCustomers - API returned success=false:', response?.message);
      return rejectWithValue(response?.message || 'Failed to fetch customers');
      
    } catch (error: any) {
      console.log('🚨 fetchCustomers - Caught error:', error);
      console.log('🚨 fetchCustomers - Error message:', error.message);
      console.log('🚨 fetchCustomers - Error response:', error.response?.data);
      console.log('🚨 fetchCustomers - Error status:', error.response?.status);
      
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
      return rejectWithValue(errorMessage);
    }
  }
);

export const searchCustomers = createAsyncThunk(
  'customers/search',
  async (query: string, { rejectWithValue }) => {
    try {
      console.log('🔍 searchCustomers - Starting search with query:', query);
      
      const response = await customerService.search(query);
      
      console.log('📦 searchCustomers - API response:', response);
      
      if (response?.success && response?.data) {
        console.log('✅ searchCustomers - Success! Found customers:', response.data.length);
        return response.data;
      }
      
      console.log('❌ searchCustomers - API returned success=false:', response?.message);
      return rejectWithValue(response?.message || 'Failed to search customers');
      
    } catch (error: any) {
      console.log('🚨 searchCustomers - Error:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Search failed';
      return rejectWithValue(errorMessage);
    }
  }
);

export const fetchCustomerById = createAsyncThunk(
  'customers/fetchById',
  async (id: number, { rejectWithValue }) => {
    try {
      const response = await customerService.getById(id);
      if (response?.success && response?.data) {
        return response.data;
      }
      return rejectWithValue(response?.message || 'Failed to fetch customer');
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to fetch customer';
      return rejectWithValue(errorMessage);
    }
  }
);

export const createCustomer = createAsyncThunk(
  'customers/create',
  async (data: CreateCustomerData, { rejectWithValue }) => {
    try {
      const response = await customerService.create(data);
      if (response?.success && response?.data) {
        return response.data;
      }
      return rejectWithValue(response?.message || 'Failed to create customer');
    } catch (error: any) {
      const errorMessage = error.response?.data?.errors || error.response?.data?.message || error.message || 'Failed to create customer';
      return rejectWithValue(errorMessage);
    }
  }
);

export const updateCustomer = createAsyncThunk(
  'customers/update',
  async ({ id, data }: { id: number; data: UpdateCustomerData }, { rejectWithValue }) => {
    try {
      const response = await customerService.update(id, data);
      if (response?.success && response?.data) {
        return response.data;
      }
      return rejectWithValue(response?.message || 'Failed to update customer');
    } catch (error: any) {
      const errorMessage = error.response?.data?.errors || error.response?.data?.message || error.message || 'Failed to update customer';
      return rejectWithValue(errorMessage);
    }
  }
);

export const deleteCustomer = createAsyncThunk(
  'customers/delete',
  async (id: number, { rejectWithValue }) => {
    try {
      await customerService.delete(id);
      return id; // Return id for removal from state
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to delete customer';
      return rejectWithValue(errorMessage);
    }
  }
);

// =====================================================
// ASYNC THUNKS - CUSTOMER ADDRESSES
// =====================================================

export const fetchCustomerAddresses = createAsyncThunk(
  'customers/fetchAddresses',
  async (customerId: number, { rejectWithValue }) => {
    try {
      const response = await customerService.getAddresses(customerId);
      if (response?.success && response?.data) {
        return { customerId, addresses: response.data };
      }
      return rejectWithValue(response?.message || 'Failed to fetch addresses');
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to fetch addresses';
      return rejectWithValue(errorMessage);
    }
  }
);

export const addCustomerAddress = createAsyncThunk(
  'customers/addAddress',
  async ({ customerId, data }: { customerId: number; data: CreateCustomerAddressData }, { rejectWithValue }) => {
    try {
      const response = await customerService.addAddress(customerId, data);
      if (response?.success && response?.data) {
        return response.data;
      }
      return rejectWithValue(response?.message || 'Failed to add address');
    } catch (error: any) {
      const errorMessage = error.response?.data?.errors || error.response?.data?.message || error.message || 'Failed to add address';
      return rejectWithValue(errorMessage);
    }
  }
);

// =====================================================
// SLICE DEFINITION
// =====================================================
const customerSlice = createSlice({
  name: 'customers',
  initialState,
  reducers: {
    setCurrentCustomer: (state, action: PayloadAction<Customer | null>) => {
      state.currentCustomer = action.payload;
    },
    
    clearSearchResults: (state) => {
      state.searchResults = [];
    },
    
    clearError: (state) => {
      state.error = null;
    },
    
    updateCustomerInList: (state, action: PayloadAction<Customer>) => {
      const index = state.customers.findIndex(c => c.id === action.payload.id);
      if (index !== -1) {
        state.customers[index] = action.payload;
      }
    },
  },
  extraReducers: (builder) => {
    // FETCH CUSTOMERS
    builder
      .addCase(fetchCustomers.pending, (state) => {
        console.log('🔄 Redux: fetchCustomers.pending');
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchCustomers.fulfilled, (state, action: PayloadAction<PaginatedResponse<Customer>['data']>) => {
        console.log('✅ Redux: fetchCustomers.fulfilled with payload:', action.payload);
        console.log('✅ Redux: Customers data:', action.payload?.data);
        console.log('✅ Redux: Pagination data:', {
          current_page: action.payload?.current_page,
          total: action.payload?.total
        });
        
        state.isLoading = false;
        state.customers = action.payload?.data || [];
        state.pagination = action.payload ? {
          current_page: action.payload.current_page,
          last_page: action.payload.last_page,
          per_page: action.payload.per_page,
          total: action.payload.total,
          from: action.payload.from || 0,
          to: action.payload.to || 0,
        } : null;
        
        console.log('✅ Redux: Final state - customers count:', state.customers.length);
      })
      .addCase(fetchCustomers.rejected, (state, action) => {
        console.log('❌ Redux: fetchCustomers.rejected with error:', action.payload);
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // SEARCH CUSTOMERS
    builder
      .addCase(searchCustomers.pending, (state) => {
        state.isSearching = true;
        state.error = null;
      })
      .addCase(searchCustomers.fulfilled, (state, action: PayloadAction<Customer[]>) => {
        state.isSearching = false;
        state.searchResults = action.payload || [];
      })
      .addCase(searchCustomers.rejected, (state, action) => {
        state.isSearching = false;
        state.error = action.payload as string;
      });

    // OTHER ACTIONS (unchanged)
    builder
      .addCase(fetchCustomerById.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchCustomerById.fulfilled, (state, action: PayloadAction<Customer>) => {
        state.isLoading = false;
        state.currentCustomer = action.payload;
      })
      .addCase(fetchCustomerById.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      });

    // CUD Operations
    const submitActions = [createCustomer, updateCustomer, deleteCustomer, addCustomerAddress];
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

    // Address loading
    builder
      .addCase(fetchCustomerAddresses.pending, (state) => {
        state.isLoadingAddresses = true;
        state.error = null;
      })
      .addCase(fetchCustomerAddresses.rejected, (state, action) => {
        state.isLoadingAddresses = false;
        state.error = action.payload as string;
      });

    // CREATE, UPDATE, DELETE fulfilled states
    builder
      .addCase(createCustomer.fulfilled, (state, action: PayloadAction<Customer>) => {
        state.isSubmitting = false;
        state.customers.unshift(action.payload);
        if (state.pagination) {
          state.pagination.total += 1;
        }
      })
      .addCase(updateCustomer.fulfilled, (state, action: PayloadAction<Customer>) => {
        state.isSubmitting = false;
        const index = state.customers.findIndex(c => c.id === action.payload.id);
        if (index !== -1) {
          state.customers[index] = action.payload;
        }
        if (state.currentCustomer?.id === action.payload.id) {
          state.currentCustomer = action.payload;
        }
      })
      .addCase(deleteCustomer.fulfilled, (state, action: PayloadAction<number>) => {
        state.isSubmitting = false;
        state.customers = state.customers.filter(c => c.id !== action.payload);
        if (state.currentCustomer?.id === action.payload) {
          state.currentCustomer = null;
        }
        if (state.pagination) {
          state.pagination.total -= 1;
        }
      })
      
      // Address management
      .addCase(fetchCustomerAddresses.fulfilled, (state, action) => {
        state.isLoadingAddresses = false;
        const { customerId, addresses } = action.payload;
        state.selectedCustomerAddresses = addresses;
        
        const customerIndex = state.customers.findIndex(c => c.id === customerId);
        if (customerIndex !== -1) {
          state.customers[customerIndex].addresses = addresses;
        }
        
        if (state.currentCustomer?.id === customerId) {
          state.currentCustomer.addresses = addresses;
        }
      })
      .addCase(addCustomerAddress.fulfilled, (state, action: PayloadAction<CustomerAddress>) => {
        state.isSubmitting = false;
        const newAddress = action.payload;
        const customerId = newAddress.customer_id;
        
        state.selectedCustomerAddresses.push(newAddress);
        
        const customerIndex = state.customers.findIndex(c => c.id === customerId);
        if (customerIndex !== -1) {
          if (!state.customers[customerIndex].addresses) {
            state.customers[customerIndex].addresses = [];
          }
          state.customers[customerIndex].addresses!.push(newAddress);
          
          if (newAddress.is_default || state.customers[customerIndex].addresses!.length === 1) {
            state.customers[customerIndex].default_address = newAddress;
          }
        }
        
        if (state.currentCustomer?.id === customerId) {
          if (!state.currentCustomer.addresses) {
            state.currentCustomer.addresses = [];
          }
          state.currentCustomer.addresses.push(newAddress);
          
          if (newAddress.is_default || state.currentCustomer.addresses.length === 1) {
            state.currentCustomer.default_address = newAddress;
          }
        }
      });
  },
});

export const { 
  setCurrentCustomer, 
  clearSearchResults, 
  clearError, 
  updateCustomerInList 
} = customerSlice.actions;

export default customerSlice.reducer;