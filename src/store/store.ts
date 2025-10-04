// =====================================================
// FILE: src/store/store.ts - COMPLETE FIXED VERSION
// =====================================================

import AsyncStorage from '@react-native-async-storage/async-storage';
import { configureStore } from '@reduxjs/toolkit';
import { combineReducers } from 'redux';
import {
  FLUSH,
  PAUSE,
  PERSIST,
  persistReducer,
  persistStore,
  PURGE,
  REGISTER,
  REHYDRATE,
} from 'redux-persist';

// Import all your slices
import appointmentReducer from './slices/appointmentSlice';
import authReducer from './slices/authSlice';
import customerReducer from './slices/customerSlice';
import dashboardReducer from './slices/dashboardSlice';
import notificationReducer from './slices/notificationSlice';
import serviceReducer from './slices/serviceSlice';

// Root reducer configuration
const rootReducer = combineReducers({
  auth: authReducer,
  appointments: appointmentReducer,
  customers: customerReducer,
  services: serviceReducer,
  dashboard: dashboardReducer,
  notifications: notificationReducer,
});

// Persist configuration
const persistConfig = {
  key: 'root',
  storage: AsyncStorage,
  whitelist: ['auth'], // Only persist auth state
  blacklist: ['notifications', 'appointments', 'customers', 'services', 'dashboard'], // Don't persist these
};

// Create persisted reducer
const persistedReducer = persistReducer(persistConfig, rootReducer);

// Configure store with middleware
export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignore redux-persist actions
        ignoredActions: [
          FLUSH,
          REHYDRATE,
          PAUSE,
          PERSIST,
          PURGE,
          REGISTER,
          // Ignore notification actions with non-serializable data
          'notifications/sendLocal/fulfilled',
          'notifications/sendLocal/pending',
          'notifications/sendLocal/rejected',
          'notifications/scheduleReminder/fulfilled',
          'notifications/scheduleReminder/pending',
          'notifications/scheduleReminder/rejected',
          'notifications/scheduleAppointmentReminder/fulfilled',
          'notifications/scheduleAppointmentReminder/pending',
          'notifications/scheduleAppointmentReminder/rejected',
          'notifications/initializeNotifications/fulfilled',
        ],
        // Ignore specific paths in actions
        ignoredActionPaths: [
          'payload.scheduleTime',
          'payload.data.scheduleTime',
          'meta.arg.scheduleTime',
          'payload.reminderTime',
          'meta.arg.reminderTime',
          'payload.date',
          'meta.arg.date',
        ],
        // Ignore specific paths in state
        ignoredPaths: [
          'notifications.scheduledReminders',
          'notifications.lastScheduledDate',
        ],
      },
    }),
  devTools: __DEV__, // Enable Redux DevTools in development
});

// Create persistor
export const persistor = persistStore(store);

// Export types
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;