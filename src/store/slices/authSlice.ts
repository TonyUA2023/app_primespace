// =====================================================
// FILE: src/store/slices/authSlice.ts (CORREGIDO)
// =====================================================

import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { authService } from '../../services/api/auth';
import type { Admin, LoginForm } from '../../types';
import { storage } from '../../utils/storage';

interface AuthState {
  admin: Admin | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  admin: null,
  token: null,
  isAuthenticated: false,
  isLoading: false, // Cambiar a false inicialmente
  error: null,
};

// Login
export const loginAsync = createAsyncThunk(
  'auth/login',
  async (credentials: LoginForm, { rejectWithValue }) => {
    try {
      const response = await authService.login(credentials);
      
      if (response.success && response.data) {
        const { admin, token } = response.data;
        
        // Guardar en storage
        await storage.setToken(token);
        await storage.setUser(admin);
        
        return { admin, token };
      } else {
        return rejectWithValue(response.message || 'Login failed');
      }
    } catch (error: any) {
      const message = error.response?.data?.message || error.message || 'Network error';
      return rejectWithValue(message);
    }
  }
);

// Logout
export const logoutAsync = createAsyncThunk(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      await authService.logout();
    } catch (error) {
      // Continuar con logout local aunque falle el servidor
      console.warn('Server logout failed, proceeding with local logout');
    } finally {
      await storage.clear();
    }
    return true;
  }
);

// Verificar autenticación existente
export const checkAuthAsync = createAsyncThunk(
  'auth/checkAuth',
  async (_, { rejectWithValue }) => {
    try {
      const token = await storage.getToken();
      const userData = await storage.getUser();
      
      if (!token || !userData) {
        return rejectWithValue('No saved authentication found');
      }

      // Verificar que el token siga siendo válido
      const response = await authService.me();
      
      if (response.success && response.data) {
        const admin = response.data.admin;
        await storage.setUser(admin); // Actualizar datos del usuario
        return { admin, token };
      } else {
        await storage.clear();
        return rejectWithValue('Invalid token');
      }
    } catch (error: any) {
      await storage.clear();
      return rejectWithValue('Token validation failed');
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    // Para manejar logout inmediato sin async
    logout: (state) => {
      state.admin = null;
      state.token = null;
      state.isAuthenticated = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Login
    builder
      .addCase(loginAsync.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginAsync.fulfilled, (state, action) => {
        state.isLoading = false;
        state.admin = action.payload.admin;
        state.token = action.payload.token;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(loginAsync.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
        state.isAuthenticated = false;
        state.admin = null;
        state.token = null;
      });

    // Logout
    builder
      .addCase(logoutAsync.fulfilled, (state) => {
        state.admin = null;
        state.token = null;
        state.isAuthenticated = false;
        state.isLoading = false;
        state.error = null;
      });

    // Check auth
    builder
      .addCase(checkAuthAsync.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(checkAuthAsync.fulfilled, (state, action) => {
        state.isLoading = false;
        state.admin = action.payload.admin;
        state.token = action.payload.token;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(checkAuthAsync.rejected, (state) => {
        state.isLoading = false;
        state.isAuthenticated = false;
        state.admin = null;
        state.token = null;
      });
  },
});

export const { clearError, setLoading, logout } = authSlice.actions;
export default authSlice.reducer;