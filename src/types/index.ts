// =====================================================
// FILE: src/types/index.ts (ACTUALIZADO)
// =====================================================

// =====================================================
// APPOINTMENT TYPES (FIXED - ALL OPTIONAL WHERE NEEDED)
// =====================================================
export type AppointmentStatus = 
  | 'pending'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'rescheduled'
  | 'no_show';

export type PaymentStatus = 
  | 'pending'
  | 'paid'
  | 'partial'
  | 'refunded'
  | 'failed';

export type PaymentMethod = 
  | 'cash'
  | 'card'
  | 'online'
  | 'check';

export type PropertyType = 
  | 'apartment'
  | 'house'
  | 'condo'
  | 'office'
  | 'other';

// NUEVO: Interfaz para los modificadores de precio
export interface AppointmentPriceModifier {
  id: number;
  appointment_id?: number;
  modifier_type: string;
  modifier_value: string;
  quantity: number;
  total_price: string;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

// FIXED: Main Appointment interface with proper null safety
export interface Appointment {
  id: number;
  customer_id?: number;
  address_id?: number;
  
  // CRITICAL: Make date fields nullable to handle backend inconsistencies
  appointment_date?: string | null;
  formatted_date?: string | null;
  start_time?: string | null;
  formatted_time?: string | null;
  end_time?: string | null;
  timezone?: string | null;
  
  // Status fields - these should always be present but make them safer
  status: AppointmentStatus;
  status_label?: string;
  payment_status?: PaymentStatus;
  payment_status_label?: string;
  payment_method?: PaymentMethod;
  property_type?: PropertyType;
  
  // Property details - can be nested or flat
  property_details?: {
    bedrooms?: number;
    bathrooms?: number;
    square_feet?: number;
    floors?: number;
  };
  bedrooms?: number;
  bathrooms?: number;
  square_feet?: number;
  floors?: number;
  
  // Pricing - can be nested or flat, all nullable
  pricing?: {
    subtotal?: string;
    tax_rate?: number;
    tax_amount?: string;
    total_amount?: string;
    formatted_total?: string;
  };
  subtotal?: string | null;
  tax_rate?: number | null;
  tax_amount?: string | null;
  total_amount?: string | null;
  
  // Notes and instructions
  customer_notes?: string | null;
  admin_notes?: string | null;
  special_instructions?: string | null;
  cancellation_reason?: string | null;
  
  // Related entities - all optional since they might not be loaded
  customer?: {
    id: number;
    full_name?: string;
    first_name?: string;
    last_name?: string;
    email?: string;
    phone?: string;
  } | null;
  
  address?: {
    id: number;
    full_address?: string;
    short_address?: string;
    address_line_1?: string;
    address_line_2?: string;
    city?: string;
    state?: string;
    zip_code?: string;
    apartment_number?: string;
  } | null;
  
  assigned_admin?: {
    id: number;
    name?: string;
    full_name?: string;
    email?: string;
  } | null;
  
  assignedAdmin?: {
    id: number;
    name?: string;
    full_name?: string;
    email?: string;
  } | null;
  
  // Services can be in different formats depending on backend response
  services?: AppointmentService[] | null;
  appointmentServices?: AppointmentService[] | null;
  addons?: AppointmentAddon[] | null;
  appointmentAddons?: AppointmentAddon[] | null;
  
  // NUEVO: Relación de modificadores de precio
  appointmentPriceModifiers?: AppointmentPriceModifier[] | null;
  
  status_history?: AppointmentStatusHistory[] | null;
  
  // Metadata - optional since it might not always be computed
  metadata?: {
    is_today?: boolean;
    is_upcoming?: boolean;
    duration_estimate?: number;
    total_services_count?: number;
    can_be_cancelled?: boolean;
    can_be_rescheduled?: boolean;
    is_editable?: boolean;
    source?: 'web' | 'phone' | 'admin';
  } | null;
  
  // Timestamps - these should always be present but make them safer
  created_at?: string;
  updated_at?: string;
  confirmed_at?: string | null;
}

export interface AppointmentService {
  id: number;
  appointment_id?: number;
  service_id?: number;
  quantity?: number;
  unit_price?: string;
  total_price?: string;
  formatted_total?: string;
  notes?: string | null;
  service?: {
    id: number;
    name?: string;
    display_name?: string;
    description?: string;
    base_price?: number;
    estimated_duration_minutes?: number;
    category?: {
      id: number;
      name?: string;
      display_name?: string;
    };
  } | null;
  created_at?: string;
}

export interface AppointmentAddon {
  id: number;
  appointment_id?: number;
  addon_id?: number;
  quantity?: number;
  unit_price?: string;
  total_price?: string;
  formatted_total?: string;
  notes?: string | null;
  addon?: {
    id: number;
    name?: string;
    display_name?: string;
    description?: string;
    price_type: 'fixed' | 'per_item' | 'per_floor' | 'percentage';
    price_value: number;
  } | null;
  created_at?: string;
}

export interface AppointmentStatusHistory {
  id: number;
  appointment_id?: number;
  old_status?: AppointmentStatus | null;
  new_status: AppointmentStatus;
  change_reason?: string | null;
  status_change_description?: string;
  changed_at?: string;
  formatted_changed_at?: string;
  changed_by?: {
    id: number;
    name?: string;
    full_name?: string;
  } | null;
  changed_by_admin_id?: number | null;
  changedByAdmin?: {
    id: number;
    name?: string;
    full_name?: string;
  } | null;
}

// Form interfaces for creating/updating appointments
export interface CreateAppointmentData {
  customer_id: number;
  address_id: number;
  appointment_date: string; // "YYYY-MM-DD"
  start_time: string; // "HH:MM" or "HH:MM:SS"
  end_time?: string;
  timezone?: string;
  service_ids?: number[];
  services?: Array<{
    service_id: number;
    quantity?: number;
    notes?: string;
  }>;
  addon_ids?: Array<{
    id: number;
    quantity: number;
  }>;
  addons?: Array<{
    addon_id: number;
    quantity?: number;
    notes?: string;
  }>;
  property_type?: PropertyType;
  property_details?: {
    bedrooms: number;
    bathrooms: number;
    square_feet?: number;
    floors?: number;
  };
  customer_notes?: string;
  admin_notes?: string;
  special_instructions?: string;
}

export type UpdateAppointmentData = Partial<CreateAppointmentData>;

// Status update specific interface
export interface UpdateAppointmentStatusData {
  status: AppointmentStatus;
  change_reason?: string;
  admin_notes?: string;
}

// List/filter interfaces
export interface AppointmentListParams {
  status?: string;
  date_from?: string;
  date_to?: string;
  admin_id?: number;
  customer_id?: number;
  search?: string;
  per_page?: number;
  page?: number;
  sort_by?: 'date_asc' | 'date_desc' | 'status' | 'customer';
}

// =====================================================
// AUTH TYPES
// =====================================================
export interface Admin {
  id: number;
  username: string;
  full_name: string;
  email: string;
  role: 'super_admin' | 'manager' | 'operator';
  is_active: boolean;
  last_login: string | null;
  permissions: {
    is_super_admin: boolean;
    is_manager: boolean;
    can_manage_appointments: boolean;
  };
  created_at: string;
  updated_at: string;
}

export interface LoginForm {
  username: string;
  password: string;
}

// =====================================================
// CUSTOMER TYPES
// =====================================================
export interface Customer {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone: string;
  preferred_contact: 'email' | 'phone' | 'both';
  is_active: boolean;
  addresses?: CustomerAddress[];
  default_address?: CustomerAddress;
  stats: {
    total_appointments: number;
    total_spent: string;
    formatted_total_spent: string;
    has_active_appointments: boolean;
  };
  member_since: string;
  created_at: string;
  updated_at: string;
}

export interface CustomerAddress {
  id: number;
  customer_id: number;
  address_line_1: string;
  address_line_2?: string;
  city: string;
  state: string;
  zip_code: string;
  apartment_number?: string;
  building_info?: string;
  access_instructions?: string;
  full_address: string;
  short_address: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

// Form data interfaces for CRUD operations
export interface CreateCustomerData {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  preferred_contact?: 'email' | 'phone' | 'both';
  is_active?: boolean;
  address_line_1?: string;
  address_line_2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  apartment_number?: string;
  building_info?: string;
  access_instructions?: string;
}

export interface UpdateCustomerData {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  preferred_contact?: 'email' | 'phone' | 'both';
  is_active?: boolean;
}

export interface CreateCustomerAddressData {
  address_line_1: string;
  address_line_2?: string;
  city: string;
  state: string;
  zip_code: string;
  apartment_number?: string;
  building_info?: string;
  access_instructions?: string;
  is_default?: boolean;
}

export interface UpdateCustomerAddressData {
  address_line_1?: string;
  address_line_2?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  apartment_number?: string;
  building_info?: string;
  access_instructions?: string;
  is_default?: boolean;
}

// Search and filter interfaces
export interface CustomerSearchParams {
  q?: string;
  is_active?: boolean;
  has_appointments?: boolean;
  preferred_contact?: 'email' | 'phone' | 'both';
  created_after?: string;
  created_before?: string;
}

export interface CustomerListParams extends CustomerSearchParams {
  page?: number;
  per_page?: number;
  sort_by?: 'name' | 'email' | 'created_at' | 'total_appointments' | 'total_spent';
  sort_direction?: 'asc' | 'desc';
}

// =====================================================
// SERVICE TYPES
// =====================================================
export interface ServiceCategory {
  id: number;
  name: string;
  display_name: string;
  description: string;
  icon?: string;
  sort_order: number;
  is_active: boolean;
  services?: Service[];
  applicableAddons?: ServiceAddon[];
  created_at: string;
  updated_at: string;
}

export interface Service {
  id: number;
  category_id: number;
  name: string;
  display_name: string;
  description: string;
  base_price: number;
  estimated_duration_minutes: number;
  is_active: boolean;
  requires_property_info: boolean;
  formatted_price: string;
  duration_hours: string;
  category?: ServiceCategory;
  created_at: string;
  updated_at: string;
}

export interface ServiceAddon {
  id: number;
  name: string;
  display_name: string;
  description: string;
  price_type: 'fixed' | 'per_item' | 'percentage' | 'per_floor';
  price_value: number;
  max_quantity: number;
  is_active: boolean;
  applies_to_category_id?: number | null;
  formatted_price: string;
  price_description: string;
  category?: ServiceCategory;
  created_at: string;
  updated_at: string;
}

// Interfaces para Formularios
export interface CreateServiceCategoryData {
  name: string;
  display_name: string;
  description: string;
  icon?: string;
  sort_order?: number;
  is_active?: boolean;
}
export type UpdateServiceCategoryData = Partial<CreateServiceCategoryData>;

export interface CreateServiceData {
  category_id: number;
  name: string;
  display_name: string;
  description: string;
  base_price: number;
  estimated_duration_minutes: number;
  is_active?: boolean;
  requires_property_info?: boolean;
}
export type UpdateServiceData = Partial<CreateServiceData>;

export interface CreateServiceAddonData {
  name: string;
  display_name: string;
  description: string;
  price_type: 'fixed' | 'per_item' | 'percentage' | 'per_floor';
  price_value: number;
  max_quantity?: number;
  is_active?: boolean;
  applies_to_category_id?: number | null;
}
export type UpdateServiceAddonData = Partial<CreateServiceAddonData>;

// =====================================================
// DASHBOARD TYPES
// =====================================================
export interface DashboardStats {
  today: {
    total_appointments: number;
    completed: number;
    pending: number;
    confirmed: number;
    revenue: string;
    completion_rate: number;
  };
  week: {
    total_appointments: number;
    revenue: string;
    avg_appointment_value: string;
  };
  month: {
    total_appointments: number;
    revenue: string;
    new_customers: number;
  };
  generated_at: string;
  period_labels: {
    today: string;
    week: string;
    month: string;
  };
}

// =====================================================
// API RESPONSE TYPES
// =====================================================
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  errors?: Record<string, string[]>;
}

export interface PaginatedResponse<T = any> {
  success: boolean;
  message?: string;
  data: {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
  };
}

// =====================================================
// UTILITY TYPES FOR NULL SAFETY
// =====================================================

// Helper function to safely access appointment_date
export function getAppointmentDate(appointment: Appointment): string {
  return appointment?.appointment_date || 'Unknown Date';
}

// Helper function to safely access customer name
export function getCustomerName(appointment: Appointment): string {
  return appointment?.customer?.full_name || 'Unknown Customer';
}

// Helper function to safely access formatted time
export function getFormattedTime(appointment: Appointment): string {
  return appointment?.formatted_time || appointment?.start_time || 'Time TBD';
}

// Helper function to safely access total amount
export function getTotalAmount(appointment: Appointment): string {
  return appointment?.pricing?.formatted_total || 
         (appointment?.pricing?.total_amount ? `$${appointment.pricing.total_amount}` : '') ||
         (appointment?.total_amount ? `$${appointment.total_amount}` : '') ||
         '$0.00';
}

// Helper function to safely access address
export function getShortAddress(appointment: Appointment): string {
  return appointment?.address?.short_address || 
         appointment?.address?.full_address || 
         'Address not available';
}