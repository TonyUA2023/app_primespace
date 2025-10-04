// =====================================================
// FILE: app/(tabs)/_layout.tsx (UPDATED AND FIXED)
// =====================================================

import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';
import { useAppSelector } from '../../src/store/hooks';
import {
  selectAppointmentsWithNewNotifications,
  selectBadgeCount,
  selectUnviewedAppointmentNotifications
} from '../../src/store/slices/notificationSlice';

// Badge component for notifications
const NotificationBadge = ({ count }: { count: number }) => {
  if (!count || count === 0) return null;

  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>
        {count > 99 ? '99+' : count.toString()}
      </Text>
    </View>
  );
};

// Tab icon with badge support
const TabIconWithBadge = ({
  name,
  focused,
  color,
  size,
  badgeCount = 0,
}: {
  name: string;
  focused: boolean;
  color: string;
  size: number;
  badgeCount?: number;
}) => (
  <View style={styles.iconContainer}>
    <Ionicons
      name={focused ? name : `${name}-outline` as any}
      color={color}
      size={size}
    />
    {badgeCount > 0 && <NotificationBadge count={badgeCount} />}
  </View>
);

export default function TabLayout() {
  const globalBadgeCount = useAppSelector(selectBadgeCount);
  const newAppointmentIds = useAppSelector(selectAppointmentsWithNewNotifications);
  const unviewedNotifications = useAppSelector(selectUnviewedAppointmentNotifications);
  const [appointmentsBadge, setAppointmentsBadge] = useState(0);
  
  useEffect(() => {
    const unviewedCount = unviewedNotifications.length;
    const newAppointmentsCount = newAppointmentIds.length;
    const totalBadge = unviewedCount + newAppointmentsCount;
    setAppointmentsBadge(totalBadge || globalBadgeCount);
  }, [unviewedNotifications, newAppointmentIds, globalBadgeCount]);

  // Hook para obtener el padding inferior del área segura
  const { bottom } = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textLight,
        headerShown: false,
        // ✅ ESTILOS CORREGIDOS PARA LA BARRA DE PESTAÑAS
        tabBarStyle: {
          backgroundColor: Colors.white,
          borderTopWidth: 0,
          // Se usa el 'bottom' del safe area para que se adapte a cualquier dispositivo
          height: 65 + bottom,
          paddingBottom: bottom + 5,
          paddingTop: 10,
          // Estilos cosméticos para la sombra y los bordes
          elevation: 20,
          shadowColor: Colors.black,
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIconWithBadge name="grid" focused={focused} color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="appointments"
        options={{
          title: 'Citas',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIconWithBadge
              name="calendar"
              focused={focused}
              color={color}
              size={size}
              badgeCount={appointmentsBadge}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="customers"
        options={{
          title: 'Clientes',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIconWithBadge name="people" focused={focused} color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="services"
        options={{
          title: 'Servicios',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIconWithBadge name="bag-handle" focused={focused} color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color, size, focused }) => (
            <TabIconWithBadge name="person" focused={focused} color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen name="index" options={{ href: null }} />
    </Tabs>
  );
}

// Styles
const styles = StyleSheet.create({
  iconContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    width: 30,
    height: 30,
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -10,
    backgroundColor: Colors.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.white,
    paddingHorizontal: 4,
  },
  badgeText: {
    color: Colors.white,
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
});