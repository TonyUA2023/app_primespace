// =====================================================
// FILE: app/(tabs)/profile.tsx - FIXED VERSION
// =====================================================

import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import { notificationService } from '@/src/services/api';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { Button, Card, Divider, Text } from 'react-native-paper';
import { BorderRadius, Colors, Spacing, Typography } from '../../src/constants';
import { logoutAsync } from '../../src/store/slices/authSlice';

export default function ProfileScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  
  // ✅ FIXED: Extract token from auth state
  const { admin, isLoading, token } = useAppSelector((state) => state.auth);
  
  const [testingNotification, setTestingNotification] = useState(false);

  const handleLogout = () => {
    Alert.alert(
      'Confirm Logout',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await dispatch(logoutAsync()).unwrap();
              router.replace('/(auth)/login');
            } catch (error) {
              console.error('Logout error:', error);
            }
          },
        },
      ]
    );
  };

  const handleTestNotification = async () => {
    try {
      setTestingNotification(true);
      
      // Test local notification
      await notificationService.sendTestNotification();
      
      Alert.alert(
        'Test Notification Sent',
        'Check your notification bar to see if the test notification appeared.',
        [{ text: 'OK' }]
      );
      
    } catch (error) {
      console.error('Error sending test notification:', error);
      Alert.alert(
        'Error',
        'Failed to send test notification. Make sure notifications are enabled.',
        [{ text: 'OK' }]
      );
    } finally {
      setTestingNotification(false);
    }
  };

  const handleTestBackendNotification = async () => {
    try {
      setTestingNotification(true);
      
      // ✅ FIXED: Now 'token' is properly defined
      console.log('Token available:', !!token);
      console.log('Token preview:', token ? token.substring(0, 20) + '...' : 'null');
      
      if (!token) {
        Alert.alert('Error', 'No authentication token found. Please login again.');
        return;
      }
      
      // ✅ FIXED: Now using the properly scoped token
      const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/admin/notifications/test`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      const data = await response.json();
      
      if (data.success) {
        Alert.alert(
          'Backend Test Sent',
          `Backend response: ${data.data.notifications_sent} notifications sent to ${data.data.active_tokens} active tokens.`,
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert('Error', data.message || 'Failed to send backend notification');
      }
      
    } catch (error) {
      console.error('Error sending backend test notification:', error);
      Alert.alert('Error', 'Failed to send backend test notification');
    } finally {
      setTestingNotification(false);
    }
  };

  const showNotificationStatus = async () => {
    try {
      const status = notificationService.getStatus();
      const enabled = await notificationService.areNotificationsEnabled();
      
      Alert.alert(
        'Notification Status',
        `Initialized: ${status.isInitialized ? 'Yes' : 'No'}\n` +
        `Has Token: ${status.hasPushToken ? 'Yes' : 'No'}\n` +
        `Permissions: ${enabled ? 'Granted' : 'Denied'}\n` +
        `Platform: ${status.platform}\n` +
        `Device: ${status.deviceModel || 'Unknown'}\n` +
        `Auth Token: ${token ? 'Available' : 'Missing'}\n` +
        `Push Token Preview: ${status.pushToken ? status.pushToken.substring(0, 30) + '...' : 'None'}`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to get notification status');
    }
  };

  if (!admin) return null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
      </View>

      <View style={styles.content}>
        <Card style={styles.profileCard}>
          <Card.Content>
            <Text style={styles.name}>{admin.full_name}</Text>
            <Text style={styles.role}>{admin.role.replace('_', ' ').toUpperCase()}</Text>
            <Text style={styles.email}>{admin.email}</Text>
            
            <Divider style={styles.divider} />
            
            <View style={styles.infoRow}>
              <Text style={styles.label}>Username:</Text>
              <Text style={styles.value}>{admin.username}</Text>
            </View>
            
            <View style={styles.infoRow}>
              <Text style={styles.label}>Last Login:</Text>
              <Text style={styles.value}>
                {admin.last_login 
                  ? new Date(admin.last_login).toLocaleDateString()
                  : 'First time'
                }
              </Text>
            </View>

            {/* ✅ NEW: Show token status for debugging */}
            <View style={styles.infoRow}>
              <Text style={styles.label}>Auth Token:</Text>
              <Text style={styles.value}>
                {token ? '✅ Available' : '❌ Missing'}
              </Text>
            </View>
          </Card.Content>
        </Card>

        {/* Notification Testing Section */}
        <Card style={styles.testCard}>
          <Card.Content>
            <Text style={styles.testTitle}>Notification Testing</Text>
            <Text style={styles.testDescription}>
              Test push notifications to verify the system is working correctly.
            </Text>
            
            <View style={styles.testButtons}>
              <Button
                mode="outlined"
                onPress={handleTestNotification}
                style={styles.testButton}
                loading={testingNotification}
                disabled={testingNotification}
              >
                Test Local
              </Button>
              
              <Button
                mode="outlined"
                onPress={handleTestBackendNotification}
                style={styles.testButton}
                loading={testingNotification}
                disabled={testingNotification}
                // ✅ IMPROVED: Disable if no token
                {...(!token && { 
                  disabled: true,
                  children: 'No Token'
                })}
              >
                Test Backend
              </Button>
              
              <Button
                mode="text"
                onPress={showNotificationStatus}
                style={styles.testButton}
                disabled={testingNotification}
              >
                Check Status
              </Button>
            </View>
          </Card.Content>
        </Card>

        <Button
          mode="contained"
          onPress={handleLogout}
          style={styles.logoutButton}
          buttonColor={Colors.error}
          loading={isLoading}
        >
          Sign Out
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    padding: Spacing.lg,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: {
    ...Typography.h2,
    color: Colors.text,
  },
  content: {
    padding: Spacing.lg,
  },
  profileCard: {
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.lg,
  },
  name: {
    ...Typography.h2,
    color: Colors.text,
    textAlign: 'center',
  },
  role: {
    ...Typography.body1,
    color: Colors.primary,
    textAlign: 'center',
    marginTop: Spacing.xs,
    fontWeight: '600',
  },
  email: {
    ...Typography.body2,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: Spacing.xs,
  },
  divider: {
    marginVertical: Spacing.lg,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  label: {
    ...Typography.body1,
    color: Colors.textSecondary,
  },
  value: {
    ...Typography.body1,
    color: Colors.text,
    fontWeight: '500',
  },
  
  // Notification Testing Styles
  testCard: {
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.lg,
    backgroundColor: Colors.primaryLight,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
  },
  testTitle: {
    ...Typography.h3,
    color: Colors.primary,
    marginBottom: Spacing.sm,
  },
  testDescription: {
    ...Typography.body2,
    color: Colors.textSecondary,
    marginBottom: Spacing.lg,
  },
  testButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  testButton: {
    flex: 1,
    borderRadius: BorderRadius.sm,
  },
  
  logoutButton: {
    borderRadius: BorderRadius.md,
  },
});