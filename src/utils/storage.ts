// =====================================================
// FILE: src/utils/storage.ts
// =====================================================

import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Admin } from '../types';

export const storage = {
  async setToken(token: string): Promise<void> {
    await AsyncStorage.setItem('auth_token', token);
  },

  async getToken(): Promise<string | null> {
    return AsyncStorage.getItem('auth_token');
  },

  async setUser(user: Admin): Promise<void> {
    await AsyncStorage.setItem('user_data', JSON.stringify(user));
  },

  async getUser(): Promise<Admin | null> {
    const userData = await AsyncStorage.getItem('user_data');
    return userData ? JSON.parse(userData) : null;
  },

  async clear(): Promise<void> {
    await AsyncStorage.multiRemove(['auth_token', 'user_data']);
  },
};
