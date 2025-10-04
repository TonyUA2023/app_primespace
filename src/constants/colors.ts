// =====================================================
// FILE: src/constants/colors.ts (ACTUALIZADO)
// =====================================================

export const Colors = {
  // Primary brand colors (Rosa y Celeste)
  primary: '#ec4899',        // Rosa vibrante
  primaryLight: '#f472b6',   // Rosa claro
  primaryDark: '#be185d',    // Rosa oscuro
  
  secondary: '#06b6d4',      // Celeste
  secondaryLight: '#22d3ee', // Celeste claro
  secondaryDark: '#0891b2',  // Celeste oscuro
  
  // Gradients
  gradientStart: '#ec4899',  // Rosa
  gradientEnd: '#06b6d4',    // Celeste
  
  // Status colors
  pending: '#f59e0b',
  confirmed: '#3b82f6',
  inProgress: '#8b5cf6',
  completed: '#10b981',
  cancelled: '#ef4444',
  rescheduled: '#f97316',
  noShow: '#6b7280',
  
  // Neutral colors
  white: '#ffffff',
  black: '#000000',
  gray50: '#f9fafb',
  gray100: '#f3f4f6',
  gray200: '#e5e7eb',
  gray300: '#d1d5db',
  gray400: '#9ca3af',
  gray500: '#6b7280',
  gray600: '#4b5563',
  gray700: '#374151',
  gray800: '#1f2937',
  gray900: '#111827',
  
  // Semantic colors
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#06b6d4',
  
  // Background colors
  background: '#f8fafc',
  surface: '#ffffff',
  card: '#ffffff',
  
  // Text colors
  text: '#111827',
  textSecondary: '#6b7280',
  textLight: '#9ca3af',
  textInverse: '#ffffff',
  
  // Border colors
  border: '#e5e7eb',
  borderLight: '#f3f4f6',
  borderDark: '#d1d5db',
} as const;