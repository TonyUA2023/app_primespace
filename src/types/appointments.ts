// =====================================================
// FILE: src/types/appointment.ts - Extended Types for Appointments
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

// Extended appointment interface that matches your backend structure
export interface Appointment {
  id: number;
  customer_id: number;
  address_id: number;
  appointment_date: string;
  formatted_date?: string;
  start_time: string;
  formatted_time?: string;
  end_time?: string;
  timezone?: string;
  status: AppointmentStatus;
  status_label?: string;
  payment_status: PaymentStatus;
  payment_status_label?: string;
  payment_method?: PaymentMethod;
  property_type?: PropertyType;
  
  // Property details - may be nested or flat depending on backend response
  property_details?: {
    bedrooms: number;
    bathrooms: number;
    square_feet?: number;
    floors: number;
  };
  bedrooms?: number;
  bathrooms?: number;
  square_feet?: number;
  floors?: number;
  
  // Pricing - may be nested or flat
  pricing?: {
    subtotal: string;
    tax_rate: number;
    tax_amount: string;
    total_amount: string;
    formatted_total: string;
  };
  subtotal?: string;
  tax_rate?: number;
  tax_amount?: string;
  total_amount?: string;
  
  // Notes and instructions
  customer_notes?: string;
  admin_notes?: string;
  special_instructions?: string;
  cancellation_reason?: string;
  
  // Related entities
  customer?: {
    id: number;
    full_name: string;
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
  };
  
  address?: {
    id: number;
    full_address: string;
    short_address: string;
    address_line_1: string;
    address_line_2?: string;
    city: string;
    state: string;
    zip_code: string;
    apartment_number?: string;
  };
  
  assigned_admin?: {
    id: number;
    name: string;
    full_name: string;
    email: string;
  };
  assignedAdmin?: {
    id: number;
    name: string;
    full_name: string;
    email: string;
  };
  
  services?: AppointmentService[];
  appointmentServices?: AppointmentService[];
  addons?: AppointmentAddon[];
  appointmentAddons?: AppointmentAddon[];
  status_history?: AppointmentStatusHistory[];
  
  // Metadata (computed fields)
  metadata?: {
    is_today: boolean;
    is_upcoming: boolean;
    duration_estimate: number;
    total_services_count: number;
    can_be_cancelled: boolean;
    can_be_rescheduled: boolean;
    is_editable: boolean;
    source: 'web' | 'phone' | 'admin';
  };
  
  // Timestamps
  created_at: string;
  updated_at: string;
  confirmed_at?: string;
}

export interface AppointmentService {
  id: number;
  appointment_id: number;
  service_id: number;
  quantity: number;
  unit_price: string;
  total_price: string;
  formatted_total?: string;
  notes?: string;
  service?: {
    id: number;
    name: string;
    display_name: string;
    description?: string;
    base_price: number;
    estimated_duration_minutes: number;
    category?: {
      id: number;
      name: string;
      display_name: string;
    };
  };
  created_at: string;
}

export interface AppointmentAddon {
  id: number;
  appointment_id: number;
  addon_id: number;
  quantity: number;
  unit_price: string;
  total_price: string;
  formatted_total?: string;
  notes?: string;
  addon?: {
    id: number;
    name: string;
    display_name: string;
    description?: string;
    price_type: 'fixed' | 'per_item' | 'per_floor' | 'percentage';
    price_value: number;
  };
  created_at: string;
}

export interface AppointmentStatusHistory {
  id: number;
  appointment_id: number;
  old_status?: AppointmentStatus;
  new_status: AppointmentStatus;
  change_reason?: string;
  status_change_description?: string;
  changed_at: string;
  formatted_changed_at?: string;
  changed_by?: {
    id: number;
    name: string;
    full_name: string;
  };
  changed_by_admin_id?: number;
  changedByAdmin?: {
    id: number;
    name: string;
    full_name: string;
  };
}

// Form interfaces for creating/updating appointments
export interface CreateAppointmentData {
  customer_id: number;
  address_id: number;
  appointment_date: string; // "YYYY-MM-DD"
  start_time: string; // "HH:MM" or "HH:MM:SS"
  end_time?: string;
  timezone?: string;
  service_ids?: number[]; // Array of service IDs
  services?: Array<{
    service_id: number;
    quantity?: number;
    notes?: string;
  }>;
  addon_ids?: Array<{
    id: number;
    quantity: number;
  }>; // Array of addon IDs with quantity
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

// Status flow configuration
export interface AppointmentStatusFlow {
  [key: string]: {
    color: string;
    backgroundColor: string;
    label: string;
    icon: string;
    nextStates: AppointmentStatus[];
    isTerminal?: boolean;
  };
}

// Calendar/scheduling interfaces
export interface AppointmentTimeSlot {
  start_time: string;
  end_time: string;
  is_available: boolean;
  appointment_id?: number;
}

export interface AppointmentCalendarDay {
  date: string;
  formatted_date: string;
  is_today: boolean;
  appointments: Appointment[];
  available_slots: AppointmentTimeSlot[];
  total_appointments: number;
  total_revenue: number;
}

// Stats and analytics
export interface AppointmentStats {
  total: number;
  by_status: Record<AppointmentStatus, number>;
  today: {
    total: number;
    completed: number;
    pending: number;
    confirmed: number;
    in_progress: number;
    revenue: number;
  };
  week: {
    total: number;
    revenue: number;
    avg_appointment_value: number;
  };
  month: {
    total: number;
    revenue: number;
    completion_rate: number;
  };
}

// Service booking flow (for public API)
export interface ServiceBookingData {
  services: Array<{
    service_id: number;
    quantity?: number;
  }>;
  addons?: Array<{
    addon_id: number;
    quantity: number;
  }>;
  property_info: {
    type: PropertyType;
    bedrooms: number;
    bathrooms: number;
    square_feet?: number;
    floors?: number;
  };
  customer_info: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    preferred_contact?: 'email' | 'phone' | 'both';
  };
  address_info: {
    address_line_1: string;
    address_line_2?: string;
    city: string;
    state: string;
    zip_code: string;
    apartment_number?: string;
    building_info?: string;
    access_instructions?: string;
  };
  appointment_info: {
    preferred_date: string;
    preferred_time: string;
    timezone?: string;
    special_instructions?: string;
  };
}

// Price calculation
export interface PriceCalculationRequest {
  services: Array<{
    service_id: number;
    quantity?: number;
  }>;
  addons?: Array<{
    addon_id: number;
    quantity: number;
  }>;
  property_info?: {
    type?: PropertyType;
    bedrooms?: number;
    bathrooms?: number;
    square_feet?: number;
    floors?: number;
  };
}

export interface PriceCalculationResponse {
  services_subtotal: number;
  addons_subtotal: number;
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
  formatted_total: string;
  breakdown: {
    services: Array<{
      service_id: number;
      name: string;
      quantity: number;
      unit_price: number;
      total_price: number;
    }>;
    addons: Array<{
      addon_id: number;
      name: string;
      quantity: number;
      unit_price: number;
      total_price: number;
    }>;
  };
  estimated_duration: number; // in minutes
}