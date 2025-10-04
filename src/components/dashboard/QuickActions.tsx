// =====================================================
// FILE: src/components/dashboard/QuickActions.tsx
// =====================================================

import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Text } from 'react-native-paper';
import { BorderRadius, Spacing, Typography } from '../../constants';

export default function QuickActions() {
  const router = useRouter();

  return (
    <Card style={styles.card}>
      <Card.Content>
        <Text style={styles.title}>Quick Actions</Text>
        
        <View style={styles.actionsContainer}>
          <Button
            mode="contained"
            onPress={() => router.push('/(tabs)/appointments')}
            style={styles.actionButton}
            icon="calendar"
          >
            View All Appointments
          </Button>
          
          <Button
            mode="outlined"
            onPress={() => router.push('/(tabs)/customers')}
            style={styles.actionButton}
            icon="account-group"
          >
            Manage Customers
          </Button>
        </View>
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
  actionsContainer: {
    gap: Spacing.sm,
  },
  actionButton: {
    borderRadius: BorderRadius.md,
  },
});