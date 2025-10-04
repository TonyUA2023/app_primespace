// =====================================================
// FILE: src/components/dashboard/StatsCard.tsx
// =====================================================

import React from 'react';
import { StyleSheet } from 'react-native';
import { Card, Text } from 'react-native-paper';
import { BorderRadius, Colors, Spacing, Typography } from '../../constants';

interface StatsCardProps {
  title: string;
  stats: any;
  color: string;
}

export default function StatsCard({ title, stats, color }: StatsCardProps) {
  return (
    <Card style={[styles.card, { borderLeftColor: color }]}>
      <Card.Content style={styles.content}>
        <Text style={styles.title}>{title}</Text>
        
        {stats.total_appointments !== undefined && (
          <Text style={styles.mainStat}>
            {stats.total_appointments} appointments
          </Text>
        )}
        
        {stats.revenue !== undefined && (
          <Text style={[styles.revenue, { color }]}>
            ${typeof stats.revenue === 'string' ? stats.revenue : stats.revenue.toFixed(2)}
          </Text>
        )}
        
        {stats.completed !== undefined && stats.total_appointments > 0 && (
          <Text style={styles.subStat}>
            {Math.round((stats.completed / stats.total_appointments) * 100)}% completed
          </Text>
        )}
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: BorderRadius.md,
    borderLeftWidth: 4,
    marginHorizontal: 2,
  },
  content: {
    padding: Spacing.md,
  },
  title: {
    ...Typography.body2,
    color: Colors.textSecondary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  mainStat: {
    ...Typography.h4,
    color: Colors.text,
    marginTop: Spacing.xs,
  },
  revenue: {
    ...Typography.h3,
    fontWeight: '700',
    marginTop: Spacing.xs,
  },
  subStat: {
    ...Typography.caption,
    color: Colors.textLight,
    marginTop: Spacing.xs,
  },
});