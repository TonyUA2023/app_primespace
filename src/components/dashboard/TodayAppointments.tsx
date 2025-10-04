// =====================================================
// FILE: src/components/dashboard/TodayAppointments.tsx
// =====================================================

import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import React, { useEffect } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Card, Chip, Text } from 'react-native-paper';
import { BorderRadius, Colors, Spacing, STATUS_CONFIG, Typography } from '../../constants';
import { fetchMobileData } from '../../store/slices/dashboardSlice';
import type { Appointment } from '../../types';

export default function TodayAppointments() {
  const dispatch = useAppDispatch();
  const { todayAppointments, isLoading } = useAppSelector((state) => state.dashboard);

  useEffect(() => {
    dispatch(fetchMobileData());
  }, []);

  const renderAppointment = ({ item }: { item: Appointment }) => (
    <Card style={styles.appointmentCard}>
      <Card.Content style={styles.appointmentContent}>
        <View style={styles.appointmentHeader}>
          <Text style={styles.customerName}>
            {item.customer?.full_name}
          </Text>
          <Chip
            mode="flat"
            textStyle={{ color: STATUS_CONFIG[item.status].color }}
            style={[styles.statusChip, { backgroundColor: `${STATUS_CONFIG[item.status].color}20` }]}
          >
            {item.status_label}
          </Chip>
        </View>
        
        <Text style={styles.appointmentTime}>
          {item.formatted_time} - {item.address?.short_address}
        </Text>
        
        <Text style={styles.appointmentPrice}>
          {item.pricing.formatted_total}
        </Text>
      </Card.Content>
    </Card>
  );

  return (
    <Card style={styles.card}>
      <Card.Content>
        <Text style={styles.title}>Today's Appointments</Text>
        
        {todayAppointments.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No appointments for today</Text>
          </View>
        ) : (
          <FlatList
            data={todayAppointments}
            renderItem={renderAppointment}
            keyExtractor={(item) => item.id.toString()}
            showsVerticalScrollIndicator={false}
            style={styles.list}
          />
        )}
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    margin: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
  title: {
    ...Typography.h3,
    marginBottom: Spacing.md,
  },
  list: {
    maxHeight: 300,
  },
  appointmentCard: {
    marginBottom: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  appointmentContent: {
    padding: Spacing.sm,
  },
  appointmentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  customerName: {
    ...Typography.body1,
    fontWeight: '600',
    flex: 1,
  },
  statusChip: {
    height: 28,
  },
  appointmentTime: {
    ...Typography.body2,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  appointmentPrice: {
    ...Typography.body1,
    color: Colors.primary,
    fontWeight: '600',
    marginTop: Spacing.xs,
  },
  emptyContainer: {
    padding: Spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    ...Typography.body2,
    color: Colors.textLight,
  },
});