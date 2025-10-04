// =====================================================
// FILE: app/(tabs)/appointments.tsx (VERSIÓN FINAL CON DATOS ADICIONALES)
// =====================================================

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Button,
  Card,
  FAB,
  Modal,
  Portal,
  Searchbar,
  Text,
  TouchableRipple
} from 'react-native-paper';
import { useAppointmentsPolling } from '../../src/hooks/useBackendPolling';
import { useNotifications } from '../../src/hooks/useNotifications';
import { TimezoneService } from '../../src/services/api/timezone';
import { useAppDispatch, useAppSelector } from '../../src/store/hooks';
import {
  fetchAppointments,
  setCurrentAppointment,
  updateAppointmentStatus
} from '../../src/store/slices/appointmentSlice';
import {
  markAppointmentNotificationsAsViewed,
  resetAppointmentsBadge
} from '../../src/store/slices/notificationSlice';
import type { Appointment, AppointmentStatus } from '../../src/types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Tema mejorado
const theme = {
  colors: {
    primary: '#6366f1',
    primaryLight: '#e0e7ff',
    primaryDark: '#4338ca',
    secondary: '#8b5cf6',
    accent: '#f59e0b',
    background: '#f8fafc',
    surface: '#ffffff',
    surfaceVariant: '#f1f5f9',
    text: '#1e293b',
    textSecondary: '#64748b',
    textLight: '#94a3b8',
    textMuted: '#cbd5e1',
    border: '#e2e8f0',
    success: '#10b981',
    successLight: '#d1fae5',
    warning: '#f59e0b',
    warningLight: '#fef3c7',
    error: '#ef4444',
    errorLight: '#fee2e2',
    info: '#3b82f6',
    infoLight: '#dbeafe',
    pending: '#f59e0b',
    confirmed: '#3b82f6',
    inProgress: '#8b5cf6',
    completed: '#10b981',
    cancelled: '#ef4444',
    rescheduled: '#f97316',
    noShow: '#6b7280',
  },
  shadows: {
    small: {
      shadowColor: '#1e293b',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 2,
    },
    medium: {
      shadowColor: '#1e293b',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      elevation: 4,
    },
    large: {
      shadowColor: '#1e293b',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.15,
      shadowRadius: 16,
      elevation: 8,
    },
  },
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 },
  borderRadius: { sm: 6, md: 12, lg: 16, xl: 20, xxl: 24 },
  typography: {
    h1: { fontSize: 28, fontWeight: '800' as const, lineHeight: 36 },
    h2: { fontSize: 24, fontWeight: '700' as const, lineHeight: 32 },
    h3: { fontSize: 20, fontWeight: '600' as const, lineHeight: 28 },
    h4: { fontSize: 16, fontWeight: '600' as const, lineHeight: 24 },
    body1: { fontSize: 16, fontWeight: '400' as const, lineHeight: 24 },
    body2: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
    caption: { fontSize: 12, fontWeight: '400' as const, lineHeight: 16 },
  },
};

// Opciones de filtro
const FILTER_OPTIONS = [
  { value: 'all', label: 'Todas', icon: 'calendar-outline', count: 0 },
  { value: 'today', label: 'Hoy', icon: 'today-outline', count: 0 },
  { value: 'upcoming', label: 'Próximas', icon: 'trending-up-outline', count: 0 },
  { value: 'pending', label: 'Pendientes', icon: 'time-outline', count: 0 },
  { value: 'confirmed', label: 'Confirmadas', icon: 'checkmark-circle-outline', count: 0 },
  { value: 'in_progress', label: 'En Progreso', icon: 'play-circle-outline', count: 0 },
  { value: 'completed', label: 'Completadas', icon: 'checkmark-done-outline', count: 0 },
  { value: 'cancelled', label: 'Canceladas', icon: 'close-circle-outline', count: 0 },
];

const SORT_OPTIONS = [
  { value: 'date_desc', label: 'Más Recientes', icon: 'calendar-outline' },
  { value: 'date_asc', label: 'Más Antiguas', icon: 'calendar-reverse-outline' },
  { value: 'status', label: 'Por Estado', icon: 'funnel-outline' },
  { value: 'customer', label: 'Por Cliente', icon: 'person-outline' },
  { value: 'amount', label: 'Por Monto', icon: 'cash-outline' },
];

// =====================================================
// COMPONENTE: PUNTO ROJO PULSANTE
// =====================================================

const PulseDot = ({ size = 12 }: { size?: number }) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.5,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <View style={[styles.pulseDotContainer, { width: size, height: size }]}>
      <Animated.View
        style={[
          styles.pulseDotOuter,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            transform: [{ scale: pulseAnim }],
          },
        ]}
      />
      <View
        style={[
          styles.pulseDotInner,
          {
            width: size * 0.6,
            height: size * 0.6,
            borderRadius: (size * 0.6) / 2,
          },
        ]}
      />
    </View>
  );
};

// =====================================================
// HOOK: PROGRAMACIÓN DE RECORDATORIOS
// =====================================================

const useAppointmentReminders = () => {
  const dispatch = useAppDispatch();
  const { scheduleReminder } = useNotifications();
  const scheduledReminders = useRef<Set<string>>(new Set());

  const checkAndScheduleReminders = useCallback(async (appointments: Appointment[]) => {
    const now = TimezoneService.getCurrentSeattleTime();
    
    for (const appointment of appointments) {
      // Solo para citas confirmadas
      if (appointment.status !== 'confirmed') continue;
      
      // ID único del recordatorio
      const reminderId = `reminder_${appointment.id}_${appointment.appointment_date}`;
      
      // Saltar si ya está programado
      if (scheduledReminders.current.has(reminderId)) continue;
      
      try {
        const appointmentDateTime = TimezoneService.createDateTime(
          appointment.appointment_date,
          appointment.start_time || '09:00'
        );
        
        // Programar 2 horas antes de la cita
        const reminderTime = appointmentDateTime.subtract(2, 'hours');
        
        // Solo programar si el tiempo del recordatorio es futuro
        if (reminderTime.isAfter(now)) {
          await scheduleReminder(appointment, reminderTime.toDate());
          scheduledReminders.current.add(reminderId);
          
          console.log(`⏰ Recordatorio programado para cita #${appointment.id} a las ${reminderTime.format('h:mm A')}`);
        }
      } catch (error) {
        console.error(`Error al programar recordatorio para cita #${appointment.id}:`, error);
      }
    }
  }, [scheduleReminder]);

  return { checkAndScheduleReminders };
};

// =====================================================
// BANNER DE NUEVA CITA
// =====================================================

const NewAppointmentBanner = ({ 
  appointment, 
  onView, 
  onDismiss 
}: { 
  appointment: Appointment; 
  onView: () => void; 
  onDismiss: () => void; 
}) => {
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 20,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    // Auto-ocultar después de 8 segundos
    const timer = setTimeout(handleDismiss, 8000);
    return () => clearTimeout(timer);
  }, []);

  const handleDismiss = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => onDismiss());
  };

  return (
    <Animated.View
      style={[
        styles.newAppointmentBanner,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <LinearGradient
        colors={['#10b981', '#059669']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.bannerGradient}
      >
        <View style={styles.bannerContent}>
          <View style={styles.bannerLeft}>
            <PulseDot size={12} />
            <View style={styles.bannerTextContainer}>
              <Text style={styles.bannerTitle}>¡Nueva Reserva!</Text>
              <Text style={styles.bannerSubtitle}>
                {appointment.customer?.full_name} • {TimezoneService.formatDate(appointment.appointment_date)}
              </Text>
            </View>
          </View>
          <View style={styles.bannerActions}>
            <TouchableOpacity onPress={onView} style={styles.bannerViewButton}>
              <Text style={styles.bannerViewText}>Ver</Text>
              <Ionicons name="arrow-forward" size={16} color="#ffffff" />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleDismiss} style={styles.bannerCloseButton}>
              <Ionicons name="close" size={20} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>
    </Animated.View>
  );
};


// =====================================================
// COMPONENTE: MODAL DE DETALLE DE PRECIOS
// =====================================================
const PriceBreakdownModal = ({ 
  appointment, 
  visible, 
  onDismiss 
}: { 
  appointment: Appointment; 
  visible: boolean; 
  onDismiss: () => void; 
}) => {
  const renderPriceBreakdown = useCallback(() => {
    const service = appointment.appointmentServices?.[0];
    const addons = appointment.appointmentAddons || [];
    const modifiers = appointment.appointmentPriceModifiers || [];

    const items = [];

    // Servicio Principal
    if (service) {
      items.push({
        label: service.service?.display_name || 'Servicio Principal',
        value: Number(service.unit_price).toFixed(2),
        type: 'service',
      });
    }

    // Add-ons
    addons.forEach(addon => {
      items.push({
        label: `+ ${addon.addon?.display_name || 'Add-on'}`,
        value: Number(addon.total_price).toFixed(2),
        type: 'addon',
      });
    });

    // Modificadores de precio
    modifiers.forEach(modifier => {
      let label = '';
      switch (modifier.modifier_type) {
        case 'per_bedroom':
          label = `+ Ajuste por ${modifier.quantity} dormitorio(s)`;
          break;
        case 'per_bathroom':
          label = `+ Ajuste por ${modifier.quantity} baño(s)`;
          break;
        default:
          label = `+ Ajuste (${modifier.modifier_type})`;
          break;
      }
      items.push({
        label: label,
        value: Number(modifier.total_price).toFixed(2),
        type: 'modifier',
      });
    });

    // Subtotal
    const subtotal = Number(appointment.subtotal || 0).toFixed(2);
    items.push({ label: 'Subtotal', value: subtotal, type: 'subtotal' });

    // Impuestos
    const taxAmount = Number(appointment.tax_amount || 0).toFixed(2);
    const taxRate = Number(appointment.tax_rate || 0) * 100;
    items.push({ label: `Impuestos (${taxRate}%)`, value: taxAmount, type: 'tax' });

    // Total
    const totalAmount = Number(appointment.total_amount || 0).toFixed(2);
    items.push({ label: 'Total', value: totalAmount, type: 'total' });

    return items;
  }, [appointment]);

  const breakdownItems = renderPriceBreakdown();

  return (
    <Modal visible={visible} onDismiss={onDismiss} contentContainerStyle={styles.priceModalContainer}>
      <View style={styles.modalContent}>
        <Text style={styles.modalTitle}>Resumen de Precios</Text>
        <ScrollView>
          {breakdownItems.map((item, index) => (
            <View 
              key={index} 
              style={[
                styles.breakdownItem, 
                item.type === 'total' && styles.breakdownTotal,
                item.type === 'subtotal' && styles.breakdownSubtotal
              ]}
            >
              <Text style={styles.breakdownLabel}>{item.label}</Text>
              <Text style={styles.breakdownValue}>${item.value}</Text>
            </View>
          ))}
        </ScrollView>
        <Button mode="contained" onPress={onDismiss} style={styles.modalCloseButton}>Cerrar</Button>
      </View>
    </Modal>
  );
};


// =====================================================
// TARJETA DE CITA MEJORADA
// =====================================================

const AppointmentCard = ({ 
  appointment, 
  onView,
  onUpdateStatus,
  isCompact = false,
  isNew = false,
  onMarkAsViewed,
  onShowPriceBreakdown,
}: { 
  appointment: Appointment; 
  onView: () => void;
  onUpdateStatus: (id: number, status: AppointmentStatus, reason?: string) => void;
  isCompact?: boolean;
  isNew?: boolean;
  onMarkAsViewed?: () => void;
  onShowPriceBreakdown: () => void;
}) => {
  const [showNewDot, setShowNewDot] = useState(isNew);
  const scaleAnim = useRef(new Animated.Value(isNew ? 0.95 : 1)).current;

  useEffect(() => {
    setShowNewDot(isNew);
    if (isNew) {
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 20,
        friction: 7,
        useNativeDriver: true,
      }).start();
    }
  }, [isNew]);

  if (!appointment?.id || !appointment?.appointment_date) {
    return null;
  }

  const getStatusConfig = () => {
    const statusConfigs = {
      pending: {
        color: theme.colors.pending,
        backgroundColor: theme.colors.warningLight,
        label: 'Pendiente',
        icon: 'time-outline' as const,
      },
      confirmed: {
        color: theme.colors.confirmed,
        backgroundColor: theme.colors.infoLight,
        label: 'Confirmada',
        icon: 'checkmark-circle-outline' as const,
      },
      in_progress: {
        color: theme.colors.inProgress,
        backgroundColor: theme.colors.primaryLight,
        label: 'En Progreso',
        icon: 'play-circle-outline' as const,
      },
      completed: {
        color: theme.colors.completed,
        backgroundColor: theme.colors.successLight,
        label: 'Completada',
        icon: 'checkmark-done-outline' as const,
      },
      cancelled: {
        color: theme.colors.cancelled,
        backgroundColor: theme.colors.errorLight,
        label: 'Cancelada',
        icon: 'close-circle-outline' as const,
      },
      rescheduled: {
        color: theme.colors.rescheduled,
        backgroundColor: theme.colors.warningLight,
        label: 'Reprogramada',
        icon: 'refresh-outline' as const,
      },
      no_show: {
        color: theme.colors.noShow,
        backgroundColor: theme.colors.surfaceVariant,
        label: 'No Show',
        icon: 'alert-circle-outline' as const,
      }
    };
    
    return statusConfigs[appointment.status] || statusConfigs.pending;
  };

  const formatDate = useCallback((dateString: string) => {
    try {
      if (TimezoneService.isToday(dateString)) return 'HOY';
      if (TimezoneService.isTomorrow(dateString)) return 'MAÑANA';
      const date = new Date(dateString);
      return date.toLocaleDateString('es-ES', { 
        weekday: 'short',
        month: 'short', 
        day: 'numeric' 
      }).toUpperCase();
    } catch {
      return 'FECHA POR DEFINIR';
    }
  }, []);

  const formatTime = useCallback((timeString?: string) => {
    try {
      if (!timeString) return 'Hora por definir';
      return TimezoneService.formatTime(timeString);
    } catch {
      return 'Hora por definir';
    }
  }, []);

  const getServiceInfo = useMemo(() => {
    const services = appointment.services || appointment.appointmentServices || [];
    const mainService = services[0];
    
    return {
      name: mainService?.service?.display_name || 'Servicio de Limpieza',
      icon: 'home-outline' as const,
    };
  }, [appointment]);

  const getTotalAmount = useCallback(() => {
    try {
      const amount = appointment.pricing?.total_amount || appointment.total_amount || 0;
      return `$${Number(amount).toFixed(2)}`;
    } catch {
      return '$0.00';
    }
  }, [appointment]);

  const handleAction = (action: 'view' | 'confirm' | 'start') => {
    // Marcar como vista cuando se realiza cualquier acción
    if (showNewDot) {
      setShowNewDot(false);
      onMarkAsViewed?.();
    }

    switch (action) {
      case 'view':
        onView();
        break;
      case 'confirm':
        onUpdateStatus(appointment.id, 'confirmed', 'Confirmada via app');
        break;
      case 'start':
        onUpdateStatus(appointment.id, 'in_progress', 'Servicio iniciado');
        break;
    }
  };

  const statusConfig = getStatusConfig();
  
  const totalAddons = appointment.appointmentAddons?.length || 0;
  const bedrooms = appointment.bedrooms || 0;
  const bathrooms = Math.floor(appointment.bathrooms || 0);

  // VISTA COMPACTA
  if (isCompact) {
    return (
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <TouchableRipple onPress={() => handleAction('view')} rippleColor="rgba(99, 102, 241, 0.08)">
          <View style={[styles.compactCard, showNewDot && styles.newCompactCard]}>
            {/* Punto rojo de nueva cita */}
            {showNewDot && (
              <View style={styles.compactNewDot}>
                <PulseDot size={10} />
              </View>
            )}

            <View style={styles.compactRow}>
              <View style={[styles.compactStatusDot, { backgroundColor: statusConfig.color }]} />
              
              <View style={styles.compactInfo}>
                <Text style={styles.compactName} numberOfLines={1}>
                  {appointment.customer?.full_name || 'Cliente'}
                </Text>
                <Text style={styles.compactService} numberOfLines={1}>
                  {getServiceInfo.name}
                </Text>
              </View>

              <View style={styles.compactDateSection}>
                <Text style={styles.compactDateLarge}>{formatDate(appointment.appointment_date)}</Text>
                <Text style={styles.compactTime}>{formatTime(appointment.start_time)}</Text>
                <Text style={[styles.compactAmount, { color: theme.colors.success }]}>
                  {getTotalAmount()}
                </Text>
              </View>

              <TouchableOpacity style={styles.compactAction} onPress={() => handleAction('view')}>
                <Ionicons name="chevron-forward" size={20} color={theme.colors.textLight} />
              </TouchableOpacity>
            </View>
          </View>
        </TouchableRipple>
      </Animated.View>
    );
  }

  // VISTA DE TARJETA
  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Card style={[
        styles.appointmentCard,
        showNewDot && styles.newAppointmentCard,
      ]} elevation={0}>
        {/* Indicador de nueva cita */}
        {showNewDot && (
          <View style={styles.newDotBadge}>
            <PulseDot size={12} />
            <Text style={styles.newText}>NUEVA</Text>
          </View>
        )}

        <TouchableRipple onPress={() => handleAction('view')} rippleColor="rgba(99, 102, 241, 0.08)">
          <View style={styles.appointmentCardContent}>
            {/* Encabezado con fecha grande */}
            <View style={styles.dateHeader}>
              <View style={styles.dateDisplay}>
                <Text style={styles.dateLarge}>{formatDate(appointment.appointment_date)}</Text>
                <Text style={styles.timeLarge}>{formatTime(appointment.start_time)}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: statusConfig.backgroundColor }]}>
                <Ionicons name={statusConfig.icon} size={14} color={statusConfig.color} />
                <Text style={[styles.statusText, { color: statusConfig.color }]}>
                  {statusConfig.label}
                </Text>
              </View>
            </View>

            {/* Información del cliente y servicio */}
            <View style={styles.appointmentInfo}>
              <View style={styles.serviceIconContainer}>
                <View style={[styles.serviceIcon, { backgroundColor: theme.colors.primaryLight }]}>
                  <Ionicons name={getServiceInfo.icon} size={24} color={theme.colors.primary} />
                </View>
              </View>
              
              <View style={styles.appointmentDetails}>
                <Text style={styles.customerNameLarge} numberOfLines={1}>
                  {appointment.customer?.full_name || 'Cliente'}
                </Text>
                <Text style={styles.serviceName} numberOfLines={1}>
                  {getServiceInfo.name}
                </Text>
                <View style={styles.extraInfoRow}>
                  {bedrooms > 0 && (
                    <View style={styles.extraInfoBadge}>
                      <Ionicons name="bed-outline" size={14} color={theme.colors.textSecondary} />
                      <Text style={styles.extraInfoText}>{bedrooms}</Text>
                    </View>
                  )}
                  {bathrooms > 0 && (
                    <View style={styles.extraInfoBadge}>
                      <Ionicons name="water-outline" size={14} color={theme.colors.textSecondary} />
                      <Text style={styles.extraInfoText}>{bathrooms}</Text>
                    </View>
                  )}
                  {totalAddons > 0 && (
                    <View style={styles.extraInfoBadge}>
                      <Ionicons name="star-outline" size={14} color={theme.colors.textSecondary} />
                      <Text style={styles.extraInfoText}>+{totalAddons}</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.appointmentId}>
                  #{appointment.id.toString().padStart(4, '0')}
                </Text>
              </View>

              <View style={styles.amountSection}>
                <Text style={styles.amountLabel}>Monto</Text>
                <Text style={styles.amountValue}>{getTotalAmount()}</Text>
                <Button 
                  mode="text" 
                  compact 
                  onPress={onShowPriceBreakdown} 
                  labelStyle={styles.breakdownButtonLabel}
                >
                  Ver desglose
                </Button>
              </View>
            </View>

            {/* Ubicación */}
            <View style={styles.locationSection}>
              <Ionicons name="location" size={16} color={theme.colors.textSecondary} />
              <Text style={styles.locationText} numberOfLines={1}>
                {appointment.address?.short_address || 'Dirección por definir'}
              </Text>
            </View>

            {/* Acciones */}
            <View style={styles.quickActions}>
              <TouchableOpacity style={styles.viewDetailButton} onPress={() => handleAction('view')}>
                <Ionicons name="eye-outline" size={18} color={theme.colors.primary} />
                <Text style={styles.actionButtonText}>Ver Detalles</Text>
              </TouchableOpacity>
              
              {appointment.status === 'pending' && (
                <TouchableOpacity 
                  style={[styles.actionButton, styles.confirmButton]}
                  onPress={() => handleAction('confirm')}
                >
                  <Ionicons name="checkmark-circle-outline" size={18} color="#ffffff" />
                  <Text style={styles.confirmButtonText}>Confirmar</Text>
                </TouchableOpacity>
              )}
              
              {appointment.status === 'confirmed' && (
                <TouchableOpacity 
                  style={[styles.actionButton, styles.startButton]}
                  onPress={() => handleAction('start')}
                >
                  <Ionicons name="play-outline" size={18} color="#ffffff" />
                  <Text style={styles.startButtonText}>Iniciar</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </TouchableRipple>
      </Card>
    </Animated.View>
  );
};

// =====================================================
// PANTALLA PRINCIPAL DE CITAS
// =====================================================

export default function EnhancedAppointmentsScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { checkAndScheduleReminders } = useAppointmentReminders();
  
  // Integración con useAppointmentsPolling
  const {
    newAppointments: backendNewAppointments,
    isPolling,
    markAsViewed: markBackendAsViewed,
    isAppointmentNew,
    checkNow,
    clearNewAppointments
  } = useAppointmentsPolling();
  
  const { 
    appointments, 
    isLoading, 
    isSubmitting,
    error 
  } = useAppSelector(state => state.appointments);
  const { isAuthenticated } = useAppSelector(state => state.auth);
  
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date_desc');
  const [viewMode, setViewMode] = useState<'grid' | 'compact'>('grid');
  const [showSortModal, setShowSortModal] = useState(false);
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);
  const [showNewBanner, setShowNewBanner] = useState(false);
  const [latestNewAppointment, setLatestNewAppointment] = useState<Appointment | null>(null);
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [selectedAppointmentForPrice, setSelectedAppointmentForPrice] = useState<Appointment | null>(null);

  // Mostrar banner cuando lleguen nuevas citas del backend
  useEffect(() => {
    if (backendNewAppointments.length > 0) {
      const latest = backendNewAppointments[0];
      setLatestNewAppointment(latest);
      setShowNewBanner(true);
      
      // Auto-ocultar después de 10 segundos
      setTimeout(() => {
        setShowNewBanner(false);
      }, 10000);
    }
  }, [backendNewAppointments]);

  // Cargar citas al montar y enfocar
  useFocusEffect(
    useCallback(() => {
      if (isAuthenticated) {
        // Carga inicial
        loadAppointments().then(() => {
          setInitialLoadComplete(true);
          // Verificar nuevas citas inmediatamente después de cargar
          checkNow();
        });
        
        // Limpiar badge
        dispatch(resetAppointmentsBadge());
      }
      
      return () => {
        // Limpiar cuando se pierde el foco
      };
    }, [isAuthenticated])
  );

  // Programar recordatorios cuando cambien las citas
  useEffect(() => {
    if (appointments.length > 0) {
      checkAndScheduleReminders(appointments);
    }
  }, [appointments, checkAndScheduleReminders]);

  const loadAppointments = async () => {
    try {
      const params: any = { per_page: 50 };
      if (searchQuery.length >= 2) {
        params.search = searchQuery;
      }
      
      await dispatch(fetchAppointments(params)).unwrap();
    } catch (error) {
      console.error('Error al cargar citas:', error);
      if (!initialLoadComplete) {
        Alert.alert('Error', 'No se pudieron cargar las citas. Por favor intenta de nuevo.');
      }
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAppointments();
    await checkNow(); // También verificar nuevas citas del backend
    setRefreshing(false);
  };

  // Filtrado y ordenamiento mejorado con citas nuevas primero
  const { filteredAppointments, appointmentStats, filterOptionsWithCounts } = useMemo(() => {
    let filtered = [...(appointments || [])].filter(apt => apt?.id && apt?.appointment_date);
    
    // Aplicar filtros
    if (searchQuery.length >= 2) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(apt => 
        apt.customer?.full_name?.toLowerCase().includes(query) ||
        apt.services?.[0]?.service?.display_name?.toLowerCase().includes(query) ||
        apt.address?.full_address?.toLowerCase().includes(query)
      );
    }

    if (activeFilter !== 'all') {
      if (activeFilter === 'today') {
        const seattleToday = TimezoneService.toApiDateFormat(TimezoneService.getCurrentSeattleTime());
        filtered = filtered.filter(apt => apt.appointment_date === seattleToday);
      } else if (activeFilter === 'upcoming') {
        const now = TimezoneService.getCurrentSeattleTime();
        filtered = filtered.filter(apt => {
          try {
            const appointmentDateTime = TimezoneService.createDateTime(apt.appointment_date, apt.start_time || '09:00');
            return appointmentDateTime.isAfter(now) && ['pending', 'confirmed'].includes(apt.status);
          } catch {
            return false;
          }
        });
      } else {
        filtered = filtered.filter(apt => apt.status === activeFilter);
      }
    }

    // Ordenar con citas nuevas primero
    filtered.sort((a, b) => {
      const aIsNew = isAppointmentNew(a.id);
      const bIsNew = isAppointmentNew(b.id);
      
      if (aIsNew && !bIsNew) return -1;
      if (!aIsNew && bIsNew) return 1;
      
      switch (sortBy) {
        case 'date_desc':
          return new Date(b.appointment_date).getTime() - new Date(a.appointment_date).getTime();
        case 'date_asc':
          return new Date(a.appointment_date).getTime() - new Date(b.appointment_date).getTime();
        case 'status':
          return a.status.localeCompare(b.status);
        case 'customer':
          return (a.customer?.full_name || '').localeCompare(b.customer?.full_name || '');
        case 'amount':
          const amountA = Number(a.pricing?.total_amount || a.total_amount || 0);
          const amountB = Number(b.pricing?.total_amount || b.total_amount || 0);
          return amountB - amountA;
        default:
          return 0;
      }
    });

    // Calcular estadísticas
    const seattleToday = TimezoneService.toApiDateFormat(TimezoneService.getCurrentSeattleTime());
    const todayAppointments = appointments.filter(apt => apt.appointment_date === seattleToday);
    
    const stats = {
      total: appointments.length,
      today: todayAppointments.length,
      pending: appointments.filter(apt => apt.status === 'pending').length,
      confirmed: appointments.filter(apt => apt.status === 'confirmed').length,
      completed: appointments.filter(apt => apt.status === 'completed').length,
      inProgress: appointments.filter(apt => apt.status === 'in_progress').length,
      totalRevenue: appointments
        .filter(apt => apt.status === 'completed')
        .reduce((sum, apt) => sum + Number(apt.pricing?.total_amount || apt.total_amount || 0), 0),
    };

    // Actualizar contadores de filtros
    const updatedFilterOptions = FILTER_OPTIONS.map(option => {
      let count = 0;
      switch (option.value) {
        case 'all':
          count = appointments.length;
          break;
        case 'today':
          count = todayAppointments.length;
          break;
        case 'upcoming':
          const now = TimezoneService.getCurrentSeattleTime();
          count = appointments.filter(apt => {
            try {
              const appointmentDateTime = TimezoneService.createDateTime(apt.appointment_date, apt.start_time || '09:00');
              return appointmentDateTime.isAfter(now) && ['pending', 'confirmed'].includes(apt.status);
            } catch {
              return false;
            }
          }).length;
          break;
        default:
          count = appointments.filter(apt => apt.status === option.value).length;
      }
      return { ...option, count };
    });

    return {
      filteredAppointments: filtered,
      appointmentStats: stats,
      filterOptionsWithCounts: updatedFilterOptions,
    };
  }, [appointments, searchQuery, activeFilter, sortBy, isAppointmentNew]);

  const handleViewAppointment = (appointment: Appointment) => {
    if (!appointment?.id) {
      Alert.alert('Error', 'Datos de cita inválidos');
      return;
    }

    // Marcar como vista
    markBackendAsViewed(appointment.id);
    dispatch(markAppointmentNotificationsAsViewed(appointment.id));
    
    // Navegar
    dispatch(setCurrentAppointment(appointment));
    router.push(`/appointment-details/${appointment.id}`);
  };

  const handleUpdateStatus = async (id: number, status: AppointmentStatus, reason?: string) => {
    const currentAppointment = appointments.find(apt => apt.id === id);
    if (!currentAppointment) {
      Alert.alert('Error', 'Cita no encontrada');
      return;
    }

    // Marcar como vista cuando se actualiza el estado
    markBackendAsViewed(id);

    Alert.alert(
      'Confirmar Acción',
      `¿Estás seguro de ${status === 'confirmed' ? 'confirmar' : status === 'in_progress' ? 'iniciar' : 'actualizar'} esta cita?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: async () => {
            try {
              await dispatch(updateAppointmentStatus({
                id,
                status,
                change_reason: reason,
              })).unwrap();
              
              Alert.alert('Éxito', `Cita ${status === 'confirmed' ? 'confirmada' : status === 'in_progress' ? 'iniciada' : 'actualizada'} exitosamente`);
              
              // Recargar citas
              loadAppointments();
            } catch (error: any) {
              Alert.alert('Error', error || 'No se pudo actualizar el estado de la cita');
            }
          }
        }
      ]
    );
  };

  const handleShowPriceBreakdown = (appointment: Appointment) => {
    setSelectedAppointmentForPrice(appointment);
    setShowPriceModal(true);
  };

  const handleDismissPriceModal = () => {
    setShowPriceModal(false);
    setSelectedAppointmentForPrice(null);
  };

  const markAppointmentAsViewed = (appointmentId: number) => {
    markBackendAsViewed(appointmentId);
    dispatch(markAppointmentNotificationsAsViewed(appointmentId));
  };

  const handleNewAppointment = () => {
    Alert.alert('Nueva Cita', 'La funcionalidad de crear cita estará disponible pronto');
  };

  // Mostrar carga solo en la carga inicial
  if (isLoading && !initialLoadComplete && appointments.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[theme.typography.body1, styles.loadingText]}>
          Cargando citas...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={theme.colors.primary} />
      
      {/* Banner de nueva cita */}
      {showNewBanner && latestNewAppointment && (
        <NewAppointmentBanner
          appointment={latestNewAppointment}
          onView={() => {
            handleViewAppointment(latestNewAppointment);
            setShowNewBanner(false);
          }}
          onDismiss={() => setShowNewBanner(false)}
        />
      )}
      
      {/* Encabezado */}
      <LinearGradient 
        colors={[theme.colors.primary, theme.colors.secondary]} 
        start={{ x: 0, y: 0 }} 
        end={{ x: 1, y: 1 }} 
        style={styles.headerGradient}
      >
        <SafeAreaView>
          <View style={styles.headerContent}>
            <View style={styles.headerTitleSection}>
              <View style={styles.headerTitleRow}>
                <Text style={[theme.typography.h1, { color: '#ffffff' }]}>Citas</Text>
                {isPolling && (
                  <View style={styles.pollingIndicator}>
                    <ActivityIndicator size="small" color="#ffffff" />
                    <Text style={styles.pollingText}>Actualizando...</Text>
                  </View>
                )}
              </View>
              <Text style={[theme.typography.body2, { color: 'rgba(255,255,255,0.8)', marginTop: theme.spacing.xs }]}>
                {appointmentStats.total} total • {appointmentStats.pending} pendientes • {appointmentStats.today} hoy
              </Text>
            </View>
            
            <Searchbar 
              placeholder="Buscar citas..." 
              onChangeText={setSearchQuery} 
              value={searchQuery} 
              style={styles.searchBar} 
              inputStyle={styles.searchInput} 
            />

            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterContainer}
            >
              {filterOptionsWithCounts.map((filter) => (
                <TouchableOpacity
                  key={filter.value}
                  style={[
                    styles.filterPill,
                    activeFilter === filter.value && styles.filterPillActive
                  ]}
                  onPress={() => setActiveFilter(filter.value)}
                >
                  <Ionicons name={filter.icon as any} size={16} color={activeFilter === filter.value ? '#ffffff' : 'rgba(255,255,255,0.8)'} />
                  <Text style={[styles.filterPillText, { color: activeFilter === filter.value ? '#ffffff' : 'rgba(255,255,255,0.8)' }]}>
                    {filter.label}
                  </Text>
                  {filter.count > 0 && (
                    <View style={styles.filterBadge}>
                      <Text style={styles.filterBadgeText}>{filter.count}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </SafeAreaView>
      </LinearGradient>
      
      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false} 
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh} 
            colors={[theme.colors.primary]} 
          />
        }
      >
        {/* Selector de vista */}
        <View style={styles.viewModeContainer}>
          <TouchableOpacity 
            style={[styles.viewModeButton, viewMode === 'grid' && styles.viewModeActive]}
            onPress={() => setViewMode('grid')}
          >
            <Ionicons name="grid" size={18} color={viewMode === 'grid' ? theme.colors.primary : theme.colors.textLight} />
            <Text style={[styles.viewModeText, viewMode === 'grid' && { color: theme.colors.primary }]}>
              Vista Tarjeta
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.viewModeButton, viewMode === 'compact' && styles.viewModeActive]}
            onPress={() => setViewMode('compact')}
          >
            <Ionicons name="list" size={18} color={viewMode === 'compact' ? theme.colors.primary : theme.colors.textLight} />
            <Text style={[styles.viewModeText, viewMode === 'compact' && { color: theme.colors.primary }]}>
              Vista Lista
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.sortButton} onPress={() => setShowSortModal(true)}>
            <Ionicons name="funnel" size={18} color={theme.colors.textSecondary} />
            <Text style={styles.sortButtonText}>Ordenar</Text>
          </TouchableOpacity>
        </View>

        {/* Lista de citas */}
        <View style={styles.appointmentsList}>
          {isSubmitting && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="small" color={theme.colors.primary} />
              <Text style={styles.loadingOverlayText}>Actualizando...</Text>
            </View>
          )}

          {filteredAppointments.length > 0 ? (
            <View style={viewMode === 'compact' ? styles.compactList : styles.gridList}>
              {filteredAppointments.map((appointment) => (
                <AppointmentCard 
                  key={appointment.id} 
                  appointment={appointment} 
                  onView={() => handleViewAppointment(appointment)}
                  onUpdateStatus={handleUpdateStatus}
                  isCompact={viewMode === 'compact'}
                  isNew={isAppointmentNew(appointment.id)}
                  onMarkAsViewed={() => markAppointmentAsViewed(appointment.id)}
                  onShowPriceBreakdown={() => handleShowPriceBreakdown(appointment)}
                />
              ))}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="calendar-outline" size={48} color={theme.colors.textLight} />
              <Text style={styles.emptyTitle}>No se encontraron citas</Text>
              <Text style={styles.emptyDescription}>
                {searchQuery ? `No hay resultados para "${searchQuery}"` : 'Comienza creando tu primera cita'}
              </Text>
              {!searchQuery && (
                <Button mode="contained" onPress={handleNewAppointment} style={styles.emptyActionButton}>
                  Crear Cita
                </Button>
              )}
            </View>
          )}
        </View>
        
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* FAB */}
      <FAB 
        icon="plus" 
        style={styles.fab} 
        onPress={handleNewAppointment} 
        color="#ffffff" 
      />

      {/* Modal de ordenamiento */}
      <Portal>
        <Modal
          visible={showSortModal}
          onDismiss={() => setShowSortModal(false)}
          contentContainerStyle={styles.modalContainer}
        >
          <Text style={styles.modalTitle}>Ordenar Citas</Text>
          {SORT_OPTIONS.map((option) => (
            <TouchableOpacity
              key={option.value}
              style={[styles.modalOption, sortBy === option.value && styles.modalOptionActive]}
              onPress={() => {
                setSortBy(option.value);
                setShowSortModal(false);
              }}
            >
              <Ionicons name={option.icon as any} size={20} color={sortBy === option.value ? theme.colors.primary : theme.colors.textSecondary} />
              <Text style={[styles.modalOptionText, { color: sortBy === option.value ? theme.colors.primary : theme.colors.text }]}>
                {option.label}
              </Text>
              {sortBy === option.value && <Ionicons name="checkmark" size={20} color={theme.colors.primary} />}
            </TouchableOpacity>
          ))}
        </Modal>
      </Portal>

      {/* Modal de desglose de precios */}
      <Portal>
        {selectedAppointmentForPrice && (
          <PriceBreakdownModal 
            appointment={selectedAppointmentForPrice}
            visible={showPriceModal}
            onDismiss={handleDismissPriceModal}
          />
        )}
      </Portal>
    </View>
  );
}

// =====================================================
// ESTILOS
// =====================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },

  // Carga
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: theme.spacing.lg,
    color: theme.colors.textSecondary,
  },
  loadingOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.primaryLight,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.md,
  },
  loadingOverlayText: {
    marginLeft: theme.spacing.sm,
    color: theme.colors.primary,
    fontSize: 12,
  },

  // Encabezado
  headerGradient: {
    paddingBottom: theme.spacing.lg,
  },
  headerContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
  },
  headerTitleSection: {
    marginBottom: theme.spacing.lg,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pollingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.md,
  },
  pollingText: {
    color: '#ffffff',
    fontSize: 11,
    marginLeft: theme.spacing.xs,
    fontWeight: '600',
  },
  searchBar: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.md,
    elevation: 0,
  },
  searchInput: {
    fontSize: 14,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingRight: theme.spacing.lg,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.xl,
    marginRight: theme.spacing.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  filterPillActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: theme.spacing.xs,
  },
  filterBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: theme.spacing.xs,
  },
  filterBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },

  // Contenido
  content: {
    flex: 1,
  },
  appointmentsList: {
    paddingHorizontal: theme.spacing.lg,
  },

  // Selector de vista
  viewModeContainer: {
    flexDirection: 'row',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  viewModeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: theme.spacing.xs,
  },
  viewModeActive: {
    backgroundColor: theme.colors.primaryLight,
    borderColor: theme.colors.primary,
  },
  viewModeText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: theme.spacing.xs,
  },
  sortButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },

  // Listas
  gridList: {
    gap: theme.spacing.lg,
  },
  compactList: {
    gap: theme.spacing.sm,
  },

  // Tarjeta de cita (Vista Grid)
  appointmentCard: {
    borderRadius: theme.borderRadius.xl,
    backgroundColor: theme.colors.surface,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.medium,
  },
  newAppointmentCard: {
    borderWidth: 2,
    borderColor: theme.colors.error,
  },
  appointmentCardContent: {
    padding: theme.spacing.xl,
  },
  
  // Encabezado de fecha
  dateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  dateDisplay: {
    flex: 1,
  },
  dateLarge: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.primary,
    letterSpacing: 0.5,
  },
  timeLarge: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    marginTop: 2,
  },
  
  // Badge de estado
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.lg,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: theme.spacing.xs,
  },

  // Información de la cita
  appointmentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  serviceIconContainer: {
    marginRight: theme.spacing.md,
  },
  serviceIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appointmentDetails: {
    flex: 1,
  },
  customerNameLarge: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: 2,
  },
  serviceName: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: 2,
  },
  appointmentId: {
    fontSize: 12,
    color: theme.colors.textLight,
  },
  extraInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  extraInfoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    gap: theme.spacing.xs,
  },
  extraInfoText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  
  // Sección de monto
  amountSection: {
    alignItems: 'flex-end',
  },
  amountLabel: {
    fontSize: 11,
    color: theme.colors.textLight,
    marginBottom: 2,
  },
  amountValue: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.success,
  },
  breakdownButtonLabel: {
    fontSize: 10,
  },

  // Sección de ubicación
  locationSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.lg,
  },
  locationText: {
    flex: 1,
    marginLeft: theme.spacing.sm,
    fontSize: 13,
    color: theme.colors.textSecondary,
  },

  // Acciones
  quickActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  viewDetailButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.primaryLight,
    gap: theme.spacing.xs,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    gap: theme.spacing.xs,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  confirmButton: {
    backgroundColor: theme.colors.success,
  },
  confirmButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
  startButton: {
    backgroundColor: theme.colors.secondary,
  },
  startButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },

  // Tarjeta compacta
  compactCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    position: 'relative',
  },
  newCompactCard: {
    borderWidth: 2,
    borderColor: theme.colors.error,
  },
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  compactStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: theme.spacing.md,
  },
  compactInfo: {
    flex: 1,
  },
  compactName: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.text,
  },
  compactService: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  compactDateSection: {
    alignItems: 'flex-end',
    marginRight: theme.spacing.sm,
  },
  compactDateLarge: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.primary,
    letterSpacing: 0.3,
  },
  compactTime: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.text,
    marginTop: 2,
  },
  compactAmount: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  compactAction: {
    padding: theme.spacing.sm,
  },
  compactNewDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 10,
  },

  // Indicadores de nueva cita
  newDotBadge: {
    position: 'absolute',
    top: theme.spacing.md,
    right: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    zIndex: 10,
  },
  newText: {
    color: theme.colors.error,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },

  // Punto pulsante
  pulseDotContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  pulseDotOuter: {
    position: 'absolute',
    backgroundColor: theme.colors.error,
    opacity: 0.3,
  },
  pulseDotInner: {
    backgroundColor: theme.colors.error,
  },

  // Banner de nueva cita
  newAppointmentBanner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    ...theme.shadows.large,
  },
  bannerGradient: {
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
  },
  bannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  bannerTextContainer: {
    marginLeft: theme.spacing.md,
    flex: 1,
  },
  bannerTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  bannerSubtitle: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    marginTop: 2,
  },
  bannerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  bannerViewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    gap: theme.spacing.xs,
  },
  bannerViewText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  bannerCloseButton: {
    padding: theme.spacing.sm,
  },

  // Modal de precios
  priceModalContainer: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.xxl,
    marginHorizontal: theme.spacing.xxl,
    borderRadius: theme.borderRadius.lg,
    maxHeight: '70%',
  },
  modalContent: {
    flex: 1,
  },
  breakdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  breakdownSubtotal: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
  },
  breakdownTotal: {
    borderTopWidth: 2,
    borderTopColor: theme.colors.text,
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
  },
  breakdownLabel: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  breakdownValue: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
  },
  modalCloseButton: {
    marginTop: theme.spacing.xxl,
  },

  // Estado vacío
  emptyState: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xxxl * 2,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.lg,
  },
  emptyDescription: {
    fontSize: 14,
    color: theme.colors.textLight,
    marginTop: theme.spacing.sm,
    textAlign: 'center',
  },
  emptyActionButton: {
    marginTop: theme.spacing.xl,
    borderRadius: theme.borderRadius.md,
  },

  // FAB
  fab: {
    position: 'absolute',
    margin: theme.spacing.lg,
    right: 0,
    bottom: 0,
    backgroundColor: theme.colors.primary,
    borderRadius: 28,
    ...theme.shadows.large,
  },

  // Modal de ordenamiento
  modalContainer: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.xxl,
    margin: theme.spacing.xxl,
    borderRadius: theme.borderRadius.lg,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: theme.spacing.lg,
    textAlign: 'center',
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.lg,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.sm,
  },
  modalOptionActive: {
    backgroundColor: theme.colors.primaryLight,
  },
  modalOptionText: {
    flex: 1,
    marginLeft: theme.spacing.md,
    fontSize: 14,
  },
});