// =====================================================
// FILE: src/constants/index.ts (UPDATED WITH SEATTLE TIMEZONE)
// =====================================================

export * from './colors';
export * from './theme';

// =====================================================
// APP & API CONFIGURATION
// =====================================================

export const APP_CONFIG = {
  name: 'Prime Space Cleaning',
  version: '1.0.0',
  description: 'Professional cleaning services management app',
  // UPDATED: Seattle timezone configuration
  timezone: 'America/Los_Angeles', // Seattle/Pacific Time
  businessHours: {
    start: '08:00',
    end: '18:00',
  },
} as const;

export const API_CONFIG = {
  // IMPORTANTE: Asegúrate de que esta URL coincida exactamente con tu servidor de desarrollo
  // Ejemplos:
  // 'http://192.168.1.100:8000/api' (IP local)
  // 'http://localhost:8000/api' (localhost)
  // 'https://your-domain.com/api' (producción)
  baseURL: process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.100:8000/api',
  timeout: 30000, // 30 segundos
} as const;

// =====================================================
// TIMEZONE CONFIGURATION (NEW)
// =====================================================

export const TIMEZONE_CONFIG = {
  // Seattle/Pacific Time zone
  timezone: 'America/Los_Angeles',
  displayName: 'Pacific Time',
  shortName: 'PT',
  businessHours: {
    start: 8, // 8 AM
    end: 18,  // 6 PM
    format: '24hour',
  },
  // Notification settings
  reminderHours: 1, // Send reminder 1 hour before appointment
  upcomingHours: 2, // Consider appointment "upcoming" if within 2 hours
} as const;

// =====================================================
// API ENDPOINTS (SINCRONIZADOS CON api.php)
// =====================================================

export const ENDPOINTS = {
  // --- Auth ---
  LOGIN: '/auth/login',
  LOGOUT: '/auth/logout',
  ME: '/auth/me',
  REFRESH: '/auth/refresh',

  // --- Dashboard ---
  DASHBOARD_STATS: '/dashboard/stats',
  DASHBOARD_MOBILE: '/dashboard/mobile',
  UPCOMING_APPOINTMENTS: '/dashboard/upcoming',

  // --- Appointments (FIXED) ---
  APPOINTMENTS: '/appointments', // GET (all), POST (create)
  APPOINTMENTS_TODAY: '/appointments/today', // GET
  APPOINTMENT_DETAIL: (id: number | string) => `/appointments/${id}`, // GET (one), PUT, DELETE
  APPOINTMENT_UPDATE_STATUS: (id: number | string) => `/appointments/${id}/status`, // PATCH

  // --- Customers ---
  CUSTOMERS: '/customers', // GET (all), POST (create)
  CUSTOMER_DETAIL: (id: number | string) => `/customers/${id}`, // GET (one), PUT
  CUSTOMERS_SEARCH: '/customers/search', // GET with ?q=...
  CUSTOMER_ADD_ADDRESS: (id: number | string) => `/customers/${id}/addresses`, // POST

  // --- Services (Admin CRUD) ---
  // Service Categories
  SERVICE_CATEGORIES: '/services/categories', // GET (all), POST (create)
  SERVICE_CATEGORY_DETAIL: (id: number | string) => `/services/categories/${id}`, // GET (one), PUT, DELETE

  // Services
  SERVICES: '/services', // GET (all), POST (create)
  SERVICE_DETAIL: (id: number | string) => `/services/${id}`, // GET (one), PUT, DELETE

  // Service Addons
  SERVICE_ADDONS: '/services/addons', // GET (all), POST (create)
  SERVICE_ADDON_DETAIL: (id: number | string) => `/services/addons/${id}`, // GET (one), PUT, DELETE

  // --- Mobile Specific ---
  MOBILE_APPOINTMENTS_BY_STATUS: (status: string) => `/mobile/appointments/status/${status}`, // GET
  MOBILE_APPOINTMENT_STATUSES: '/mobile/appointment-statuses', // GET
  MOBILE_APPOINTMENTS_BY_DATE_RANGE: '/mobile/appointments/date-range', // GET with params

  // --- Public endpoints (para booking web) ---
  PUBLIC_CATEGORIES: '/public/services/categories',
  PUBLIC_SERVICES_BY_CATEGORY: (categoryId: number) => `/public/services/category/${categoryId}`,
  PUBLIC_ADDONS: '/public/services/addons',
  PUBLIC_CALCULATE_PRICE: '/public/services/calculate-price',
  PUBLIC_QUICK_ESTIMATE: '/public/services/quick-estimate',
  PUBLIC_BOOK_APPOINTMENT: '/public/appointments/book',
  PUBLIC_CREATE_CUSTOMER: '/public/customers',

} as const;

// =====================================================
// STATUS CONFIGURATION (UPDATED WITH TIMEZONE CONTEXT)
// =====================================================

export const STATUS_CONFIG = {
  pending: { 
    color: '#f59e0b', 
    backgroundColor: '#fef3c7',
    label: 'Pending',
    icon: 'time-outline',
    nextStates: ['confirmed', 'cancelled'],
    // UPDATED: Timezone-aware actions
    canBeScheduled: true,
    requiresConfirmation: true,
  },
  confirmed: { 
    color: '#3b82f6', 
    backgroundColor: '#dbeafe',
    label: 'Confirmed',
    icon: 'checkmark-circle-outline',
    nextStates: ['in_progress', 'cancelled', 'rescheduled'],
    canBeScheduled: true,
    requiresReminder: true, // UPDATED: Enable reminders for confirmed appointments
  },
  in_progress: { 
    color: '#8b5cf6', 
    backgroundColor: '#e0e7ff',
    label: 'In Progress',
    icon: 'play-circle-outline',
    nextStates: ['completed', 'no_show'],
    canBeScheduled: false,
    isActive: true, // UPDATED: Track active status
  },
  completed: { 
    color: '#10b981', 
    backgroundColor: '#d1fae5',
    label: 'Completed',
    icon: 'checkmark-done-outline',
    nextStates: [], // Terminal state
    canBeScheduled: false,
    isTerminal: true,
    affectsRevenue: true, // UPDATED: Track revenue impact
  },
  cancelled: { 
    color: '#ef4444', 
    backgroundColor: '#fee2e2',
    label: 'Cancelled',
    icon: 'close-circle-outline',
    nextStates: [], // Terminal state
    canBeScheduled: false,
    isTerminal: true,
    requiresCancellationReason: true, // UPDATED: Require reason
  },
  rescheduled: { 
    color: '#f97316', 
    backgroundColor: '#fed7aa',
    label: 'Rescheduled',
    icon: 'refresh-outline',
    nextStates: ['confirmed', 'cancelled'],
    canBeScheduled: true,
    requiresNewDateTime: true, // UPDATED: Require new date/time
  },
  no_show: { 
    color: '#6b7280', 
    backgroundColor: '#f1f5f9',
    label: 'No Show',
    icon: 'alert-circle-outline',
    nextStates: [], // Terminal state
    canBeScheduled: false,
    isTerminal: true,
    affectsCustomerRecord: true, // UPDATED: Track no-show impact
  },
} as const;

// =====================================================
// PAYMENT STATUS CONFIGURATION (ENHANCED)
// =====================================================

export const PAYMENT_STATUS_CONFIG = {
  pending: { 
    color: '#f59e0b', 
    backgroundColor: '#fef3c7',
    label: 'Payment Pending',
    icon: 'card-outline',
    isComplete: false,
  },
  paid: { 
    color: '#10b981', 
    backgroundColor: '#d1fae5',
    label: 'Paid',
    icon: 'checkmark-circle',
    isComplete: true,
    affectsRevenue: true, // UPDATED
  },
  partial: { 
    color: '#f97316', 
    backgroundColor: '#fed7aa',
    label: 'Partial Payment',
    icon: 'pie-chart-outline',
    isComplete: false,
    requiresFollowUp: true, // UPDATED
  },
  refunded: { 
    color: '#6b7280', 
    backgroundColor: '#f1f5f9',
    label: 'Refunded',
    icon: 'return-up-back-outline',
    isComplete: true,
    affectsRevenue: true,
    isNegative: true, // UPDATED
  },
  failed: { 
    color: '#ef4444', 
    backgroundColor: '#fee2e2',
    label: 'Payment Failed',
    icon: 'close-circle',
    isComplete: false,
    requiresRetry: true, // UPDATED
  },
} as const;

// =====================================================
// PROPERTY TYPES (ENHANCED)
// =====================================================

export const PROPERTY_TYPES = [
  { 
    value: 'apartment', 
    label: 'Apartment', 
    icon: 'business-outline',
    // UPDATED: Default values for Seattle market
    defaultDuration: 120, // 2 hours
    priceModifier: 1.0,
  },
  { 
    value: 'house', 
    label: 'House', 
    icon: 'home-outline',
    defaultDuration: 180, // 3 hours
    priceModifier: 1.2,
  },
  { 
    value: 'condo', 
    label: 'Condo', 
    icon: 'layers-outline',
    defaultDuration: 150, // 2.5 hours
    priceModifier: 1.1,
  },
  { 
    value: 'office', 
    label: 'Office', 
    icon: 'briefcase-outline',
    defaultDuration: 240, // 4 hours
    priceModifier: 1.3,
  },
  { 
    value: 'other', 
    label: 'Other', 
    icon: 'ellipsis-horizontal',
    defaultDuration: 120, // 2 hours
    priceModifier: 1.0,
  },
] as const;

// =====================================================
// VALIDATION PATTERNS (ENHANCED WITH TIMEZONE)
// =====================================================

export const VALIDATION_PATTERNS = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone: /^\+?[\d\s\-\(\)]{10,}$/,
  zipCode: /^\d{5}(-\d{4})?$/,
  time: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/,
  // UPDATED: Seattle-specific patterns
  seattleZipCode: /^9(8[0-9]{3}|9[0-4][0-9]{2})$/, // Seattle area zip codes
  businessHours: /^(0[8-9]|1[0-7]):[0-5][0-9]$/, // 8 AM to 5:59 PM
} as const;

// =====================================================
// DEFAULT VALUES (UPDATED WITH SEATTLE TIMEZONE)
// =====================================================

export const DEFAULTS = {
  pagination: {
    per_page: 20,
    page: 1,
  },
  appointment: {
    // UPDATED: Use Seattle timezone
    timezone: TIMEZONE_CONFIG.timezone,
    tax_rate: 0.10, // UPDATED: 10% tax rate for Seattle area
    estimated_duration_minutes: 120,
    reminder_hours: TIMEZONE_CONFIG.reminderHours,
    // UPDATED: Business hours in Seattle timezone
    earliest_time: '08:00',
    latest_time: '18:00',
  },
  customer: {
    preferred_contact: 'both' as const,
    is_active: true,
    // UPDATED: Seattle area defaults
    state: 'WA',
    timezone: TIMEZONE_CONFIG.timezone,
  },
  service: {
    estimated_duration_minutes: 120,
    is_active: true,
    requires_property_info: false,
    // UPDATED: Seattle market defaults
    base_tax_rate: 0.10,
  },
  // UPDATED: Seattle-specific defaults
  location: {
    city: 'Seattle',
    state: 'WA',
    country: 'US',
    timezone: TIMEZONE_CONFIG.timezone,
    currency: 'USD',
  },
} as const;

// =====================================================
// DATE AND TIME FORMATS (NEW - SEATTLE TIMEZONE)
// =====================================================

export const DATE_TIME_FORMATS = {
  // API formats (always send in Seattle timezone)
  api: {
    date: 'YYYY-MM-DD',
    time: 'HH:mm:ss',
    datetime: 'YYYY-MM-DD HH:mm:ss',
    iso: 'YYYY-MM-DDTHH:mm:ss.SSSZ',
  },
  // Display formats for users
  display: {
    date: 'ddd, MMM D',
    time: 'h:mm A',
    datetime: 'ddd, MMM D [at] h:mm A',
    shortDate: 'MMM D',
    fullDate: 'dddd, MMMM Do, YYYY',
    timeWithTimezone: 'h:mm A [PT]',
  },
  // Relative formats
  relative: {
    today: 'Today',
    tomorrow: 'Tomorrow',
    yesterday: 'Yesterday',
    thisWeek: 'ddd',
    other: 'MMM D',
  },
} as const;

// =====================================================
// NOTIFICATION CONFIGURATION (NEW)
// =====================================================

export const NOTIFICATION_CONFIG = {
  // Reminder settings
  reminders: {
    enabled: true,
    defaultHours: 1, // 1 hour before appointment
    businessHoursOnly: true, // Only send during business hours
    timezone: TIMEZONE_CONFIG.timezone,
  },
  // Status change notifications
  statusUpdates: {
    enabled: true,
    immediate: ['confirmed', 'cancelled', 'rescheduled'],
    delayed: ['completed'], // Send after small delay
  },
  // Badge counts
  badges: {
    enabled: true,
    includeToday: true,
    includePending: true,
    includeUpcoming: true,
  },
} as const;

// =====================================================
// SEATTLE MARKET SPECIFIC CONSTANTS (NEW)
// =====================================================

export const SEATTLE_CONFIG = {
  // Market-specific settings
  market: {
    name: 'Seattle Metro Area',
    timezone: TIMEZONE_CONFIG.timezone,
    currency: 'USD',
    taxRate: 0.10, // 10% for Seattle area
    // Common Seattle neighborhoods for validation/autocomplete
    neighborhoods: [
      'Capitol Hill', 'Fremont', 'Ballard', 'Queen Anne', 
      'South Lake Union', 'Wallingford', 'Greenwood', 
      'Phinney Ridge', 'Magnolia', 'Belltown'
    ],
  },
  // Service area zip codes
  serviceArea: {
    primaryZips: [
      '98101', '98102', '98103', '98104', '98105', '98106', '98107', '98108',
      '98109', '98112', '98115', '98116', '98117', '98118', '98119', '98121',
      '98122', '98125', '98126', '98133', '98134', '98136', '98144', '98145',
      '98146', '98154', '98164', '98174', '98177', '98178', '98195', '98199'
    ],
    // Extended service area (with additional fees)
    extendedZips: [
      '98001', '98003', '98004', '98005', '98006', '98007', '98008', '98009',
      '98011', '98014', '98019', '98023', '98024', '98027', '98028', '98029',
      '98033', '98034', '98038', '98039', '98040', '98052', '98053', '98056',
      '98057', '98058', '98059', '98065', '98074', '98075', '98077', '98092'
    ],
  },
} as const;

// =====================================================
// TIME SLOT CONFIGURATION (NEW)
// =====================================================

export const TIME_SLOT_CONFIG = {
  // Available appointment slots (Seattle timezone)
  businessHours: {
    start: 8,  // 8 AM PT
    end: 18,   // 6 PM PT
    interval: 30, // 30-minute intervals
  },
  // Popular time slots
  popularSlots: [
    '09:00', '10:00', '11:00', // Morning
    '13:00', '14:00', '15:00', // Afternoon
  ],
  // Weekend availability
  weekend: {
    enabled: true,
    start: 9,  // 9 AM PT
    end: 17,   // 5 PM PT
    interval: 60, // 1-hour intervals
  },
  // Blocked times (lunch break, etc.)
  blockedTimes: [
    { start: '12:00', end: '13:00', reason: 'Lunch Break' },
  ],
} as const;

// =====================================================
// APP COLORS (Re-exported for convenience)
// =====================================================

export const AppColors = {
  // Primary colors
  primary: '#6366f1',
  primaryLight: '#e0e7ff',
  primaryDark: '#4338ca',
  secondary: '#8b5cf6',
  accent: '#f59e0b',

  // Background colors
  background: '#f8fafc',
  surface: '#ffffff',
  surfaceVariant: '#f1f5f9',

  // Text colors
  text: '#1e293b',
  textSecondary: '#64748b',
  textLight: '#94a3b8',
  textMuted: '#cbd5e1',

  // Status colors (mapped to STATUS_CONFIG)
  pending: '#f59e0b',
  confirmed: '#3b82f6',
  inProgress: '#8b5cf6',
  completed: '#10b981',
  cancelled: '#ef4444',
  rescheduled: '#f97316',
  noShow: '#6b7280',

  // Semantic colors
  success: '#10b981',
  successLight: '#d1fae5',
  warning: '#f59e0b',
  warningLight: '#fef3c7',
  error: '#ef4444',
  errorLight: '#fee2e2',
  info: '#3b82f6',
  infoLight: '#dbeafe',

  // Neutral colors
  white: '#ffffff',
  black: '#000000',
  border: '#e2e8f0',
} as const;

// =====================================================
// UTILITY FUNCTIONS FOR TIMEZONE (NEW)
// =====================================================

/**
 * Helper functions that can be used throughout the app
 */
export const TIMEZONE_UTILS = {
  /**
   * Get current Seattle time display
   */
  getCurrentTimeDisplay: () => {
    const now = new Date();
    return now.toLocaleTimeString('en-US', {
      timeZone: TIMEZONE_CONFIG.timezone,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  },

  /**
   * Check if current Seattle time is within business hours
   */
  isBusinessHours: () => {
    const now = new Date();
    const seattleTime = new Date(now.toLocaleString('en-US', { 
      timeZone: TIMEZONE_CONFIG.timezone 
    }));
    const hour = seattleTime.getHours();
    return hour >= TIMEZONE_CONFIG.businessHours.start && 
           hour < TIMEZONE_CONFIG.businessHours.end;
  },

  /**
   * Get timezone abbreviation (PST/PDT)
   */
  getTimezoneAbbr: () => {
    const now = new Date();
    const isDST = now.toLocaleDateString('en-US', { 
      timeZone: TIMEZONE_CONFIG.timezone,
      timeZoneName: 'short' 
    }).includes('PDT');
    return isDST ? 'PDT' : 'PST';
  },
} as const;