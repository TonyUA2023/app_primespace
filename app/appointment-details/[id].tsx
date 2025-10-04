// =====================================================
// FILE: app/appointment-details/[id].tsx
// =====================================================

import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { Button, Card, Text } from 'react-native-paper';
import { useAppDispatch, useAppSelector } from '../../src/store/hooks';
import { fetchAppointmentById, updateAppointmentStatus } from '../../src/store/slices/appointmentSlice';
import type { Appointment, AppointmentStatus } from '../../src/types';

const theme = {
  colors: {
    primary: '#6366f1',
    primaryLight: '#e0e7ff',
    secondary: '#8b5cf6',
    background: '#f8fafc',
    surface: '#ffffff',
    surfaceVariant: '#f1f5f9',
    text: '#1e293b',
    textSecondary: '#64748b',
    textLight: '#94a3b8',
    success: '#10b981',
    successLight: '#d1fae5',
    warning: '#f59e0b',
    warningLight: '#fef3c7',
    error: '#ef4444',
    errorLight: '#fee2e2',
    info: '#3b82f6',
    infoLight: '#dbeafe',
    border: '#e2e8f0',
  },
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 },
  borderRadius: { sm: 6, md: 12, lg: 16, xl: 20 },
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

export default function AppointmentDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const dispatch = useAppDispatch();
  
  const { currentAppointment, isLoading } = useAppSelector(state => state.appointments);
  const [appointment, setAppointment] = useState<Appointment | null>(null);

  useEffect(() => {
    if (id) {
      // Try to use currentAppointment first, or fetch if needed
      if (currentAppointment && currentAppointment.id.toString() === id) {
        setAppointment(currentAppointment);
      } else {
        dispatch(fetchAppointmentById(Number(id)));
      }
    }
  }, [id, currentAppointment, dispatch]);

  useEffect(() => {
    if (currentAppointment) {
      setAppointment(currentAppointment);
    }
  }, [currentAppointment]);

  const getStatusConfig = (status: AppointmentStatus) => {
    const configs = {
      pending: { color: theme.colors.warning, backgroundColor: theme.colors.warningLight, label: 'Pending' },
      confirmed: { color: theme.colors.info, backgroundColor: theme.colors.infoLight, label: 'Confirmed' },
      in_progress: { color: theme.colors.primary, backgroundColor: theme.colors.primaryLight, label: 'In Progress' },
      completed: { color: theme.colors.success, backgroundColor: theme.colors.successLight, label: 'Completed' },
      cancelled: { color: theme.colors.error, backgroundColor: theme.colors.errorLight, label: 'Cancelled' },
      rescheduled: { color: theme.colors.warning, backgroundColor: theme.colors.warningLight, label: 'Rescheduled' },
      no_show: { color: theme.colors.textSecondary, backgroundColor: theme.colors.surfaceVariant, label: 'No Show' },
    };
    return configs[status] || configs.pending;
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'No date set';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const handleStatusUpdate = async (newStatus: AppointmentStatus) => {
    if (!appointment) return;

    const statusLabels = {
      confirmed: 'Confirm',
      cancelled: 'Cancel',
      in_progress: 'Start',
      completed: 'Complete',
      rescheduled: 'Reschedule',
      no_show: 'Mark No Show'
    };

    Alert.alert(
      'Update Status',
      `Are you sure you want to ${statusLabels[newStatus]?.toLowerCase() || 'update'} this appointment?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: newStatus === 'cancelled' ? 'destructive' : 'default',
          onPress: async () => {
            try {
              await dispatch(updateAppointmentStatus({
                id: appointment.id,
                status: newStatus,
                change_reason: `${statusLabels[newStatus] || 'Status updated'} by admin`,
              })).unwrap();
              
              Alert.alert('Success', `Appointment ${statusLabels[newStatus]?.toLowerCase() || 'updated'} successfully`);
            } catch (error: any) {
              Alert.alert('Error', error || 'Failed to update appointment status');
            }
          },
        },
      ]
    );
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[theme.typography.body1, { color: theme.colors.textSecondary, marginTop: theme.spacing.lg }]}>
          Loading appointment details...
        </Text>
      </View>
    );
  }

  if (!appointment) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle" size={48} color={theme.colors.error} />
        <Text style={[theme.typography.h4, { color: theme.colors.error, marginTop: theme.spacing.lg }]}>
          Appointment not found
        </Text>
        <Button mode="outlined" onPress={() => router.back()} style={{ marginTop: theme.spacing.xl }}>
          Go Back
        </Button>
      </View>
    );
  }

  const statusConfig = getStatusConfig(appointment.status);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
      
      {/* Header */}
      <SafeAreaView>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={[theme.typography.h3, { color: theme.colors.text }]}>
            Appointment Details
          </Text>
          <View style={{ width: 40 }} />
        </View>
      </SafeAreaView>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Status Card */}
        <Card style={styles.card} elevation={0}>
          <View style={styles.cardContent}>
            <View style={styles.statusHeader}>
              <View style={[styles.statusBadge, { backgroundColor: statusConfig.backgroundColor }]}>
                <Text style={[styles.statusText, { color: statusConfig.color }]}>
                  {statusConfig.label}
                </Text>
              </View>
              <Text style={styles.appointmentId}>
                #{appointment.id.toString().padStart(4, '0')}
              </Text>
            </View>
          </View>
        </Card>

        {/* Customer Info */}
        <Card style={styles.card} elevation={0}>
          <View style={styles.cardContent}>
            <Text style={styles.sectionTitle}>Customer Information</Text>
            <View style={styles.infoRow}>
              <Ionicons name="person" size={20} color={theme.colors.primary} />
              <View style={styles.infoText}>
                <Text style={styles.infoLabel}>Name</Text>
                <Text style={styles.infoValue}>
                  {appointment.customer?.full_name || 'Unknown Customer'}
                </Text>
              </View>
            </View>
            {appointment.customer?.email && (
              <View style={styles.infoRow}>
                <Ionicons name="mail" size={20} color={theme.colors.primary} />
                <View style={styles.infoText}>
                  <Text style={styles.infoLabel}>Email</Text>
                  <Text style={styles.infoValue}>{appointment.customer.email}</Text>
                </View>
              </View>
            )}
            {appointment.customer?.phone && (
              <View style={styles.infoRow}>
                <Ionicons name="call" size={20} color={theme.colors.primary} />
                <View style={styles.infoText}>
                  <Text style={styles.infoLabel}>Phone</Text>
                  <Text style={styles.infoValue}>{appointment.customer.phone}</Text>
                </View>
              </View>
            )}
          </View>
        </Card>

        {/* Appointment Info */}
        <Card style={styles.card} elevation={0}>
          <View style={styles.cardContent}>
            <Text style={styles.sectionTitle}>Appointment Details</Text>
            <View style={styles.infoRow}>
              <Ionicons name="calendar" size={20} color={theme.colors.primary} />
              <View style={styles.infoText}>
                <Text style={styles.infoLabel}>Date</Text>
                <Text style={styles.infoValue}>{formatDate(appointment.appointment_date)}</Text>
              </View>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="time" size={20} color={theme.colors.primary} />
              <View style={styles.infoText}>
                <Text style={styles.infoLabel}>Time</Text>
                <Text style={styles.infoValue}>
                  {appointment.formatted_time || appointment.start_time || 'Time TBD'}
                </Text>
              </View>
            </View>
            {appointment.address && (
              <View style={styles.infoRow}>
                <Ionicons name="location" size={20} color={theme.colors.primary} />
                <View style={styles.infoText}>
                  <Text style={styles.infoLabel}>Address</Text>
                  <Text style={styles.infoValue}>
                    {appointment.address.full_address || appointment.address.short_address || 'Address not available'}
                  </Text>
                </View>
              </View>
            )}
          </View>
        </Card>

        {/* Services */}
        {(appointment.services?.length || appointment.appointmentServices?.length) && (
          <Card style={styles.card} elevation={0}>
            <View style={styles.cardContent}>
              <Text style={styles.sectionTitle}>Services</Text>
              {(appointment.services || appointment.appointmentServices || []).map((serviceItem, index) => (
                <View key={index} style={styles.serviceItem}>
                  <Text style={styles.serviceName}>
                    {serviceItem.service?.display_name || serviceItem.service?.name || 'Service'}
                  </Text>
                  <Text style={styles.servicePrice}>
                    {serviceItem.formatted_total || `$${serviceItem.total_price || '0.00'}`}
                  </Text>
                </View>
              ))}
            </View>
          </Card>
        )}

        {/* Pricing */}
        <Card style={styles.card} elevation={0}>
          <View style={styles.cardContent}>
            <Text style={styles.sectionTitle}>Pricing</Text>
            <View style={styles.pricingRow}>
              <Text style={styles.pricingLabel}>Subtotal</Text>
              <Text style={styles.pricingValue}>
                ${appointment.pricing?.subtotal || appointment.subtotal || '0.00'}
              </Text>
            </View>
            <View style={styles.pricingRow}>
              <Text style={styles.pricingLabel}>Tax</Text>
              <Text style={styles.pricingValue}>
                ${appointment.pricing?.tax_amount || appointment.tax_amount || '0.00'}
              </Text>
            </View>
            <View style={[styles.pricingRow, styles.totalRow]}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>
                {appointment.pricing?.formatted_total || 
                 (appointment.total_amount ? `$${appointment.total_amount}` : '$0.00')}
              </Text>
            </View>
          </View>
        </Card>

        {/* Notes */}
        {(appointment.customer_notes || appointment.admin_notes || appointment.special_instructions) && (
          <Card style={styles.card} elevation={0}>
            <View style={styles.cardContent}>
              <Text style={styles.sectionTitle}>Notes</Text>
              {appointment.customer_notes && (
                <View style={styles.noteSection}>
                  <Text style={styles.noteLabel}>Customer Notes</Text>
                  <Text style={styles.noteValue}>{appointment.customer_notes}</Text>
                </View>
              )}
              {appointment.admin_notes && (
                <View style={styles.noteSection}>
                  <Text style={styles.noteLabel}>Admin Notes</Text>
                  <Text style={styles.noteValue}>{appointment.admin_notes}</Text>
                </View>
              )}
              {appointment.special_instructions && (
                <View style={styles.noteSection}>
                  <Text style={styles.noteLabel}>Special Instructions</Text>
                  <Text style={styles.noteValue}>{appointment.special_instructions}</Text>
                </View>
              )}
            </View>
          </Card>
        )}

        {/* Status Actions */}
        <Card style={styles.card} elevation={0}>
          <View style={styles.cardContent}>
            <Text style={styles.sectionTitle}>Actions</Text>
            <View style={styles.actionButtons}>
              {appointment.status === 'pending' && (
                <>
                  <Button 
                    mode="contained" 
                    onPress={() => handleStatusUpdate('confirmed')}
                    buttonColor={theme.colors.success}
                    style={styles.actionButton}
                  >
                    Confirm
                  </Button>
                  <Button 
                    mode="outlined" 
                    onPress={() => handleStatusUpdate('cancelled')}
                    textColor={theme.colors.error}
                    style={styles.actionButton}
                  >
                    Cancel
                  </Button>
                </>
              )}
              
              {appointment.status === 'confirmed' && (
                <>
                  <Button 
                    mode="contained" 
                    onPress={() => handleStatusUpdate('in_progress')}
                    buttonColor={theme.colors.primary}
                    style={styles.actionButton}
                  >
                    Start Service
                  </Button>
                  <Button 
                    mode="outlined" 
                    onPress={() => handleStatusUpdate('cancelled')}
                    textColor={theme.colors.error}
                    style={styles.actionButton}
                  >
                    Cancel
                  </Button>
                </>
              )}
              
              {appointment.status === 'in_progress' && (
                <>
                  <Button 
                    mode="contained" 
                    onPress={() => handleStatusUpdate('completed')}
                    buttonColor={theme.colors.success}
                    style={styles.actionButton}
                  >
                    Complete
                  </Button>
                  <Button 
                    mode="outlined" 
                    onPress={() => handleStatusUpdate('no_show')}
                    textColor={theme.colors.textSecondary}
                    style={styles.actionButton}
                  >
                    No Show
                  </Button>
                </>
              )}
              
              {['pending', 'confirmed'].includes(appointment.status) && (
                <Button 
                  mode="outlined" 
                  onPress={() => handleStatusUpdate('rescheduled')}
                  textColor={theme.colors.warning}
                  style={styles.actionButton}
                >
                  Reschedule
                </Button>
              )}
            </View>
          </View>
        </Card>

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    paddingHorizontal: theme.spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  card: {
    marginHorizontal: theme.spacing.lg,
    marginVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cardContent: {
    padding: theme.spacing.xl,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.lg,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  appointmentId: {
    ...theme.typography.body2,
    color: theme.colors.textSecondary,
  },
  sectionTitle: {
    ...theme.typography.h4,
    color: theme.colors.text,
    marginBottom: theme.spacing.lg,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.lg,
  },
  infoText: {
    marginLeft: theme.spacing.md,
    flex: 1,
  },
  infoLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoValue: {
    ...theme.typography.body1,
    color: theme.colors.text,
    marginTop: theme.spacing.xs,
  },
  serviceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  serviceName: {
    ...theme.typography.body1,
    color: theme.colors.text,
    flex: 1,
  },
  servicePrice: {
    ...theme.typography.body1,
    color: theme.colors.success,
    fontWeight: '600',
  },
  pricingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
  },
  pricingLabel: {
    ...theme.typography.body1,
    color: theme.colors.textSecondary,
  },
  pricingValue: {
    ...theme.typography.body1,
    color: theme.colors.text,
  },
  totalLabel: {
    ...theme.typography.h4,
    color: theme.colors.text,
  },
  totalValue: {
    ...theme.typography.h4,
    color: theme.colors.success,
  },
  noteSection: {
    marginBottom: theme.spacing.lg,
  },
  noteLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: theme.spacing.xs,
  },
  noteValue: {
    ...theme.typography.body1,
    color: theme.colors.text,
    lineHeight: 22,
  },
  actionButtons: {
    gap: theme.spacing.md,
  },
  actionButton: {
    marginBottom: theme.spacing.sm,
  },
});