// =====================================================
// FILE: app/(tabs)/dashboard.tsx - FIXED VERSION
// =====================================================

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  Dimensions,
  Platform,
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
  Text
} from 'react-native-paper';
import { TimezoneService } from '../../src/services/api/timezone';
import { useAppDispatch, useAppSelector } from '../../src/store/hooks';
import { fetchTodayAppointments } from '../../src/store/slices/appointmentSlice';
import { fetchDashboardStats, fetchMobileData } from '../../src/store/slices/dashboardSlice';

const { width, height } = Dimensions.get('window');

// Enhanced theme specifically for dashboard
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
    // Status colors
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
    h1: { fontSize: 28, fontWeight: '800', lineHeight: 36 },
    h2: { fontSize: 24, fontWeight: '700', lineHeight: 32 },
    h3: { fontSize: 20, fontWeight: '600', lineHeight: 28 },
    h4: { fontSize: 16, fontWeight: '600', lineHeight: 24 },
    body1: { fontSize: 16, fontWeight: '400', lineHeight: 24 },
    body2: { fontSize: 14, fontWeight: '400', lineHeight: 20 },
    caption: { fontSize: 12, fontWeight: '400', lineHeight: 16 },
  },
};

// FIXED: Helper functions para manejar valores monetarios de forma segura
const toSafeNumber = (value: any): number => {
  if (typeof value === 'number' && !isNaN(value)) {
    return value;
  }
  
  if (typeof value === 'string') {
    const cleanValue = value.replace(/[^0-9.-]/g, '');
    const parsed = parseFloat(cleanValue);
    return isNaN(parsed) ? 0 : parsed;
  }
  
  return 0;
};

const formatCurrency = (value: any, decimals: number = 2): string => {
  const safeNumber = toSafeNumber(value);
  return safeNumber.toFixed(decimals);
};

// Header Component with Seattle timezone
const DashboardHeader = ({ admin, onNotificationPress }: any) => {
  const currentTime = TimezoneService.getCurrentSeattleTime();
  const timezoneInfo = TimezoneService.getTimezoneInfo();
  
  const getGreeting = () => {
    const hour = currentTime.hour();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <LinearGradient
      colors={[theme.colors.primary, theme.colors.secondary]}
      style={styles.header}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
    >
      <SafeAreaView>
        <View style={styles.headerContent}>
          <View style={styles.headerMain}>
            <View style={styles.headerInfo}>
              <Text style={styles.greeting}>{getGreeting()}</Text>
              <Text style={styles.userName}>{admin?.full_name || 'Admin'}</Text>
              <Text style={styles.userRole}>
                {admin?.role?.replace('_', ' ').toUpperCase() || 'ADMINISTRATOR'}
              </Text>
            </View>
            
            <View style={styles.headerActions}>
              <TouchableOpacity style={styles.notificationButton} onPress={onNotificationPress}>
                <Ionicons name="notifications" size={24} color="#ffffff" />
                <View style={styles.notificationBadge}>
                  <Text style={styles.notificationBadgeText}>3</Text>
                </View>
              </TouchableOpacity>
              
              <View style={styles.avatarContainer}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {admin?.full_name?.split(' ').map((n: string) => n[0]).join('') || 'AD'}
                  </Text>
                </View>
              </View>
            </View>
          </View>
          
          <View style={styles.headerFooter}>
            <View style={styles.dateTimeContainer}>
              <Text style={styles.dateText}>
                {currentTime.format('dddd, MMMM Do')}
              </Text>
              <Text style={styles.timeText}>
                {currentTime.format('h:mm A')} {timezoneInfo.isDST ? 'PDT' : 'PST'}
              </Text>
            </View>
            
            <View style={styles.weatherContainer}>
              <Ionicons name="partly-sunny" size={20} color="rgba(255,255,255,0.8)" />
              <Text style={styles.weatherText}>68°F</Text>
            </View>
          </View>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
};

// FIXED: Stats Overview Component con manejo seguro de números
const StatsOverview = ({ stats }: any) => {
  if (!stats) return null;

  return (
    <View style={styles.statsSection}>
      <Text style={styles.sectionTitle}>Today's Overview</Text>
      
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.statsScrollContainer}
      >
        {/* Today's Revenue - FIXED */}
        <Card style={[styles.statCard, styles.primaryStatCard]}>
          <LinearGradient
            colors={[theme.colors.primary, theme.colors.primaryDark]}
            style={styles.statGradient}
          >
            <View style={styles.statContent}>
              <View style={styles.statHeader}>
                <Ionicons name="trending-up" size={24} color="#ffffff" />
                <Text style={styles.statValue}>
                  ${formatCurrency(stats.today?.revenue, 2)}
                </Text>
              </View>
              <Text style={styles.statLabel}>Today's Revenue</Text>
              <Text style={styles.statSubLabel}>
                {toSafeNumber(stats.today?.completed)} completed services
              </Text>
            </View>
          </LinearGradient>
        </Card>

        {/* Appointments */}
        <Card style={[styles.statCard, styles.secondaryStatCard]}>
          <LinearGradient
            colors={[theme.colors.secondary, theme.colors.inProgress]}
            style={styles.statGradient}
          >
            <View style={styles.statContent}>
              <View style={styles.statHeader}>
                <Ionicons name="calendar" size={24} color="#ffffff" />
                <Text style={styles.statValue}>
                  {toSafeNumber(stats.today?.total_appointments)}
                </Text>
              </View>
              <Text style={styles.statLabel}>Appointments</Text>
              <Text style={styles.statSubLabel}>Today's schedule</Text>
            </View>
          </LinearGradient>
        </Card>

        {/* Weekly Performance - FIXED */}
        <Card style={[styles.statCard, styles.successStatCard]}>
          <LinearGradient
            colors={[theme.colors.success, '#059669']}
            style={styles.statGradient}
          >
            <View style={styles.statContent}>
              <View style={styles.statHeader}>
                <Ionicons name="stats-chart" size={24} color="#ffffff" />
                <Text style={styles.statValue}>
                  ${formatCurrency(stats.week?.revenue, 0)}
                </Text>
              </View>
              <Text style={styles.statLabel}>This Week</Text>
              <Text style={styles.statSubLabel}>
                {toSafeNumber(stats.week?.total_appointments)} appointments
              </Text>
            </View>
          </LinearGradient>
        </Card>
      </ScrollView>

      {/* Status Breakdown - FIXED */}
      <Card style={styles.statusCard}>
        <View style={styles.statusContent}>
          <Text style={styles.statusTitle}>Today's Status</Text>
          <View style={styles.statusGrid}>
            <View style={styles.statusItem}>
              <View style={[styles.statusDot, { backgroundColor: theme.colors.pending }]} />
              <Text style={styles.statusCount}>{toSafeNumber(stats.today?.pending)}</Text>
              <Text style={styles.statusLabel}>Pending</Text>
            </View>
            
            <View style={styles.statusItem}>
              <View style={[styles.statusDot, { backgroundColor: theme.colors.confirmed }]} />
              <Text style={styles.statusCount}>{toSafeNumber(stats.today?.confirmed)}</Text>
              <Text style={styles.statusLabel}>Confirmed</Text>
            </View>
            
            <View style={styles.statusItem}>
              <View style={[styles.statusDot, { backgroundColor: theme.colors.inProgress }]} />
              <Text style={styles.statusCount}>{toSafeNumber(stats.today?.in_progress)}</Text>
              <Text style={styles.statusLabel}>In Progress</Text>
            </View>
            
            <View style={styles.statusItem}>
              <View style={[styles.statusDot, { backgroundColor: theme.colors.completed }]} />
              <Text style={styles.statusCount}>{toSafeNumber(stats.today?.completed)}</Text>
              <Text style={styles.statusLabel}>Completed</Text>
            </View>
          </View>
        </View>
      </Card>
    </View>
  );
};

// Today's Appointments Component
const TodaysAppointments = ({ appointments, onViewAll }: any) => {
  if (!appointments || appointments.length === 0) {
    return (
      <View style={styles.appointmentsSection}>
        <Text style={styles.sectionTitle}>Today's Appointments</Text>
        <Card style={styles.emptyCard}>
          <View style={styles.emptyContent}>
            <Ionicons name="calendar-outline" size={48} color={theme.colors.textLight} />
            <Text style={styles.emptyTitle}>No appointments today</Text>
            <Text style={styles.emptySubtitle}>Your schedule is clear</Text>
          </View>
        </Card>
      </View>
    );
  }

  return (
    <View style={styles.appointmentsSection}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Today's Appointments</Text>
        <TouchableOpacity onPress={onViewAll}>
          <Text style={styles.viewAllText}>View All</Text>
        </TouchableOpacity>
      </View>
      
      {appointments.slice(0, 3).map((appointment: any) => (
        <AppointmentCard key={appointment.id} appointment={appointment} />
      ))}
      
      {appointments.length > 3 && (
        <TouchableOpacity style={styles.showMoreButton} onPress={onViewAll}>
          <Text style={styles.showMoreText}>
            Show {appointments.length - 3} more appointments
          </Text>
          <Ionicons name="chevron-forward" size={16} color={theme.colors.primary} />
        </TouchableOpacity>
      )}
    </View>
  );
};

// Individual Appointment Card - FIXED
const AppointmentCard = ({ appointment }: any) => {
  const getStatusConfig = (status: string) => {
    const configs = {
      pending: { color: theme.colors.pending, bg: theme.colors.warningLight, icon: 'time' },
      confirmed: { color: theme.colors.confirmed, bg: theme.colors.infoLight, icon: 'checkmark-circle' },
      in_progress: { color: theme.colors.inProgress, bg: theme.colors.primaryLight, icon: 'play-circle' },
      completed: { color: theme.colors.completed, bg: theme.colors.successLight, icon: 'checkmark-done' },
    };
    return configs[status as keyof typeof configs] || configs.pending;
  };

  const statusConfig = getStatusConfig(appointment.status);

  // Format time using Seattle timezone
  const formatTime = (timeString: string) => {
    try {
      return TimezoneService.formatTime(timeString);
    } catch (error) {
      return timeString || 'TBD';
    }
  };

  return (
    <Card style={styles.appointmentCard}>
      <TouchableOpacity style={styles.appointmentCardContent}>
        <View style={styles.appointmentHeader}>
          <View style={styles.appointmentTime}>
            <Ionicons name="time" size={16} color={theme.colors.textSecondary} />
            <Text style={styles.timeText}>
              {formatTime(appointment.start_time)}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}>
            <Ionicons name={statusConfig.icon as any} size={12} color={statusConfig.color} />
            <Text style={[styles.statusText, { color: statusConfig.color }]}>
              {appointment.status.replace('_', ' ')}
            </Text>
          </View>
        </View>
        
        <View style={styles.appointmentBody}>
          <Text style={styles.customerName}>
            {appointment.customer?.full_name || 'Unknown Customer'}
          </Text>
          <Text style={styles.serviceName}>
            {appointment.appointmentServices?.[0]?.service?.display_name || 
             appointment.services?.[0]?.service?.display_name || 
             'Service'}
          </Text>
          <Text style={styles.appointmentAddress}>
            {appointment.address?.short_address || appointment.address?.full_address || 'Address TBD'}
          </Text>
        </View>
        
        <View style={styles.appointmentFooter}>
          <Text style={styles.appointmentAmount}>
            ${formatCurrency(appointment.total_amount || appointment.pricing?.total_amount, 2)}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={theme.colors.textLight} />
        </View>
      </TouchableOpacity>
    </Card>
  );
};

// Quick Actions Grid
const QuickActions = ({ onActionPress }: any) => {
  const actions = [
    { 
      icon: 'add-circle', 
      title: 'New Appointment', 
      subtitle: 'Schedule service', 
      color: theme.colors.primary,
      action: 'new_appointment'
    },
    { 
      icon: 'people', 
      title: 'View Customers', 
      subtitle: 'Manage clients', 
      color: theme.colors.secondary,
      action: 'customers'
    },
    { 
      icon: 'calendar', 
      title: 'Today\'s Schedule', 
      subtitle: 'View appointments', 
      color: theme.colors.info,
      action: 'appointments'
    },
    { 
      icon: 'analytics', 
      title: 'Reports', 
      subtitle: 'View analytics', 
      color: theme.colors.success,
      action: 'reports'
    },
    { 
      icon: 'notifications', 
      title: 'Notifications', 
      subtitle: 'Check alerts', 
      color: theme.colors.warning,
      action: 'notifications'
    },
    { 
      icon: 'settings', 
      title: 'Settings', 
      subtitle: 'Configure app', 
      color: theme.colors.textSecondary,
      action: 'settings'
    },
  ];

  return (
    <View style={styles.actionsSection}>
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.actionsGrid}>
        {actions.map((action, index) => (
          <TouchableOpacity
            key={index}
            style={styles.actionCard}
            onPress={() => onActionPress(action)}
          >
            <View style={[styles.actionIcon, { backgroundColor: `${action.color}15` }]}>
              <Ionicons name={action.icon as any} size={24} color={action.color} />
            </View>
            <Text style={styles.actionTitle}>{action.title}</Text>
            <Text style={styles.actionSubtitle}>{action.subtitle}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

// FIXED: Performance Metrics Component con manejo seguro de números
const PerformanceMetrics = ({ stats }: any) => {
  if (!stats) return null;

  const metrics = [
    {
      title: 'Monthly Revenue',
      value: `$${formatCurrency(stats.month?.revenue, 0)}`,
      subtitle: `${toSafeNumber(stats.month?.total_appointments)} appointments`,
      icon: 'cash',
      color: theme.colors.success,
    },
    {
      title: 'New Customers',
      value: toSafeNumber(stats.month?.new_customers).toString(),
      subtitle: 'This month',
      icon: 'person-add',
      color: theme.colors.info,
    },
    {
      title: 'Average Value',
      value: `$${formatCurrency(stats.week?.avg_appointment_value, 0)}`,
      subtitle: 'Per appointment',
      icon: 'trending-up',
      color: theme.colors.warning,
    },
  ];

  return (
    <View style={styles.metricsSection}>
      <Text style={styles.sectionTitle}>Performance Metrics</Text>
      <View style={styles.metricsGrid}>
        {metrics.map((metric, index) => (
          <Card key={index} style={styles.metricCard}>
            <View style={styles.metricContent}>
              <View style={[styles.metricIcon, { backgroundColor: `${metric.color}15` }]}>
                <Ionicons name={metric.icon as any} size={20} color={metric.color} />
              </View>
              <View style={styles.metricInfo}>
                <Text style={styles.metricValue}>{metric.value}</Text>
                <Text style={styles.metricTitle}>{metric.title}</Text>
                <Text style={styles.metricSubtitle}>{metric.subtitle}</Text>
              </View>
            </View>
          </Card>
        ))}
      </View>
    </View>
  );
};

// Main Dashboard Component
export default function EnhancedDashboard() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  
  // Redux state
  const { stats, todayAppointments, isLoading } = useAppSelector((state) => state.dashboard);
  const { admin } = useAppSelector((state) => state.auth);
  const { appointments } = useAppSelector((state) => state.appointments);
  
  // Local state
  const [refreshing, setRefreshing] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  // Load dashboard data on focus
  useFocusEffect(
    useCallback(() => {
      loadDashboardData();
    }, [])
  );

  const loadDashboardData = async () => {
    try {
      await Promise.all([
        dispatch(fetchDashboardStats()),
        dispatch(fetchMobileData()),
        dispatch(fetchTodayAppointments()),
      ]);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      Alert.alert('Error', 'Failed to load dashboard data');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  const handleNotificationPress = () => {
    setShowNotifications(true);
  };

  const handleActionPress = (action: any) => {
    switch (action.action) {
      case 'new_appointment':
        Alert.alert('Feature', 'New appointment form coming soon!');
        break;
      case 'customers':
        router.push('/(tabs)/customers');
        break;
      case 'appointments':
        router.push('/(tabs)/appointments');
        break;
      case 'services':
        router.push('/(tabs)/services');
        break;
      case 'reports':
        Alert.alert('Reports', 'Analytics dashboard coming soon!');
        break;
      case 'notifications':
        setShowNotifications(true);
        break;
      case 'settings':
        router.push('/(tabs)/profile');
        break;
      default:
        Alert.alert('Action', `${action.title} selected`);
    }
  };

  const handleViewAllAppointments = () => {
    router.push('/(tabs)/appointments');
  };

  const handleFABPress = () => {
    Alert.alert('Quick Add', 'What would you like to create?', [
      { text: 'New Appointment', onPress: () => Alert.alert('Feature', 'New appointment form coming soon!') },
      { text: 'New Customer', onPress: () => Alert.alert('Feature', 'New customer form coming soon!') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={theme.colors.primary} />
      
      <DashboardHeader 
        admin={admin} 
        onNotificationPress={handleNotificationPress}
      />
      
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <StatsOverview stats={stats} />
        
        <TodaysAppointments 
          appointments={todayAppointments || appointments?.filter((apt: any) => 
            TimezoneService.isToday(apt.appointment_date)
          )}
          onViewAll={handleViewAllAppointments}
        />
        
        <QuickActions onActionPress={handleActionPress} />
        
        <PerformanceMetrics stats={stats} />
        
        {/* Bottom padding for tab bar */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating Action Button */}
      <FAB
        icon="plus"
        style={styles.fab}
        onPress={handleFABPress}
        color="#ffffff"
        customSize={56}
      />

      {/* Notifications Modal */}
      <Portal>
        <Modal
          visible={showNotifications}
          onDismiss={() => setShowNotifications(false)}
          contentContainerStyle={styles.modalContainer}
        >
          <Text style={styles.modalTitle}>Recent Notifications</Text>
          <View style={styles.notificationsList}>
            <View style={styles.notificationItem}>
              <Ionicons name="calendar" size={20} color={theme.colors.primary} />
              <Text style={styles.notificationText}>New appointment booked for tomorrow</Text>
            </View>
            <View style={styles.notificationItem}>
              <Ionicons name="cash" size={20} color={theme.colors.success} />
              <Text style={styles.notificationText}>Payment received from John Doe</Text>
            </View>
            <View style={styles.notificationItem}>
              <Ionicons name="time" size={20} color={theme.colors.warning} />
              <Text style={styles.notificationText}>Reminder: Team meeting at 3 PM PT</Text>
            </View>
          </View>
          <Button
            mode="contained"
            onPress={() => setShowNotifications(false)}
            style={styles.modalButton}
          >
            Close
          </Button>
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  
  // Header Styles
  header: {
    paddingBottom: theme.spacing.lg,
  },
  headerContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: Platform.OS === 'ios' ? theme.spacing.sm : theme.spacing.lg,
  },
  headerMain: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.lg,
  },
  headerInfo: {
    flex: 1,
  },
  greeting: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '500',
  },
  userName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#ffffff',
    marginTop: 2,
  },
  userRole: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '500',
    marginTop: 2,
    letterSpacing: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  notificationButton: {
    position: 'relative',
    padding: theme.spacing.sm,
  },
  notificationBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: theme.colors.error,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  avatarContainer: {
    alignItems: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    ...theme.shadows.medium,
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  headerFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateTimeContainer: {
    flex: 1,
  },
  dateText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '500',
  },
  timeText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 2,
  },
  weatherContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  weatherText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '500',
  },
  
  // Scroll Content
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: theme.spacing.xxxl,
  },
  
  // Section Styles
  sectionTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
    marginBottom: theme.spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  viewAllText: {
    color: theme.colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  
  // Stats Section
  statsSection: {
    padding: theme.spacing.lg,
  },
  statsScrollContainer: {
    paddingRight: theme.spacing.lg,
  },
  statCard: {
    borderRadius: theme.borderRadius.lg,
    marginRight: theme.spacing.md,
    overflow: 'hidden',
    minWidth: width * 0.7,
    ...theme.shadows.medium,
  },
  primaryStatCard: {
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.primaryDark,
  },
  secondaryStatCard: {
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.secondary,
  },
  successStatCard: {
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.success,
  },
  statGradient: {
    padding: theme.spacing.lg,
  },
  statContent: {
    alignItems: 'flex-start',
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: theme.spacing.sm,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
  },
  statLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '600',
    marginBottom: theme.spacing.xs,
  },
  statSubLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
  },
  
  // Status Card
  statusCard: {
    backgroundColor: theme.colors.surface, // <-- Añade esta línea
    borderRadius: theme.borderRadius.lg,
    marginTop: theme.spacing.lg,
    ...theme.shadows.small,
  },
  statusContent: {
    padding: theme.spacing.lg,
  },
  statusTitle: {
    ...theme.typography.h4,
    color: theme.colors.text,
    marginBottom: theme.spacing.lg,
  },
  statusGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statusItem: {
    alignItems: 'center',
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginBottom: theme.spacing.sm,
  },
  statusCount: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.colors.text,
  },
  statusLabel: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  
  // Appointments Section
  appointmentsSection: {
    padding: theme.spacing.lg,
    paddingTop: 0,
  },
  appointmentCard: {
    backgroundColor: theme.colors.surface, // <-- Añade esta línea
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.md,
    ...theme.shadows.small,
  },
  appointmentCardContent: {
    padding: theme.spacing.lg,
  },
  appointmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  appointmentTime: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  timeText: {
    ...theme.typography.body2,
    color: theme.colors.textSecondary,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
    gap: theme.spacing.xs,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  appointmentBody: {
    marginBottom: theme.spacing.md,
  },
  customerName: {
    ...theme.typography.h4,
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  serviceName: {
    ...theme.typography.body2,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  appointmentAddress: {
    ...theme.typography.caption,
    color: theme.colors.textLight,
  },
  appointmentFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  appointmentAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.success,
  },
  showMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  showMoreText: {
    color: theme.colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  
  // Empty State
  emptyCard: {
    borderRadius: theme.borderRadius.lg,
    ...theme.shadows.small,
  },
  emptyContent: {
    padding: theme.spacing.xxxl,
    alignItems: 'center',
  },
  emptyTitle: {
    ...theme.typography.h4,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: theme.spacing.lg,
  },
  emptySubtitle: {
    ...theme.typography.body2,
    color: theme.colors.textLight,
    textAlign: 'center',
    marginTop: theme.spacing.sm,
  },
  
  // Quick Actions
  actionsSection: {
    padding: theme.spacing.lg,
    paddingTop: 0,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
  },
  actionCard: {
    width: (width - theme.spacing.lg * 3) / 2,
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    alignItems: 'center',
    ...theme.shadows.small,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  actionTitle: {
    ...theme.typography.body1,
    color: theme.colors.text,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: theme.spacing.xs,
  },
  actionSubtitle: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  
  // Performance Metrics
  metricsSection: {
    padding: theme.spacing.lg,
    paddingTop: 0,
  },
  metricsGrid: {
    gap: theme.spacing.md,
  },
  metricCard: {
    borderRadius: theme.borderRadius.lg,
    ...theme.shadows.small,
  },
  metricContent: {
    padding: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
  },
  metricIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  metricInfo: {
    flex: 1,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: '800',
    color: theme.colors.text,
    marginBottom: 2,
  },
  metricTitle: {
    ...theme.typography.body2,
    color: theme.colors.textSecondary,
    fontWeight: '600',
    marginBottom: 2,
  },
  metricSubtitle: {
    ...theme.typography.caption,
    color: theme.colors.textLight,
  },
  
  // FAB
  fab: {
    position: 'absolute',
    bottom: 100,
    right: theme.spacing.lg,
    backgroundColor: theme.colors.primary,
    ...theme.shadows.large,
  },
  
  // Modal
  modalContainer: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.xxl,
    margin: theme.spacing.xxl,
    borderRadius: theme.borderRadius.lg,
  },
  modalTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
    marginBottom: theme.spacing.lg,
  },
  notificationsList: {
    marginBottom: theme.spacing.xxl,
  },
  notificationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    gap: theme.spacing.md,
  },
  notificationText: {
    ...theme.typography.body2,
    color: theme.colors.textSecondary,
    flex: 1,
  },
  modalButton: {
    borderRadius: theme.borderRadius.md,
  },
});