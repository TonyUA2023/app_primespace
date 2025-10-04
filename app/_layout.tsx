// =====================================================
// FILE: app/_layout.tsx (COMPLETE WITH BACKEND NOTIFICATIONS)
// =====================================================

import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';

// Import notification services
import { notificationService } from '@/src/services/api/notifications';
import { backendNotificationService } from '@/src/services/backendNotificationService';
import { fetchAppointments } from '@/src/store/slices/appointmentSlice';
import {
  handleReceivedNotification,
  initializeNotifications,
  setBadgeCount
} from '@/src/store/slices/notificationSlice';
import { useAppDispatch, useAppSelector } from '../src/store/hooks';
import { persistor, store } from '../src/store/store';

// Prevent the splash screen from auto-hiding before asset loading is complete
SplashScreen.preventAutoHideAsync();

// Enhanced notification initializer with backend support
function NotificationInitializer() {
  const dispatch = useAppDispatch();
  const { isInitialized: notificationsInitialized } = useAppSelector(state => state.notifications);
  const { isAuthenticated } = useAppSelector(state => state.auth);
  const appStateRef = useRef(AppState.currentState);
  const notificationCleanup = useRef<(() => void) | null>(null);
  const backendServiceInitialized = useRef(false);

  // Initialize notifications and backend services
  useEffect(() => {
    let mounted = true;

    const initializeNotificationSystem = async () => {
      try {
        // Initialize base notification service
        if (!notificationsInitialized) {
          console.log('🔔 Initializing notification system...');
          
          // Initialize notification service
          const result = await dispatch(initializeNotifications()).unwrap();
          console.log('✅ Notification service initialized');

          // Setup notification listeners
          const cleanup = notificationService.setupNotificationListeners(
            (notification) => {
              console.log('📱 Notification received:', notification.request.content.title);
              
              // Handle received notification
              dispatch(handleReceivedNotification(notification));
              
              // Update badge if app is not active
              if (appStateRef.current !== 'active') {
                const currentBadge = store.getState().notifications.badge;
                notificationService.updateBadgeCount(currentBadge + 1);
              }
            },
            (response) => {
              console.log('👆 Notification tapped:', response.notification.request.content.title);
              
              // Handle notification tap
              const data = response.notification.request.content.data;
              if (data?.appointmentId) {
                handleNotificationTap(data);
              }
            }
          );
          
          notificationCleanup.current = cleanup;
        }

        // Initialize backend notification service when authenticated
        if (isAuthenticated && !backendServiceInitialized.current) {
          console.log('🌐 Initializing backend notification service...');
          await backendNotificationService.initialize();
          backendServiceInitialized.current = true;
          console.log('✅ Backend notification service initialized');
          
          // Initial check for new appointments
          await backendNotificationService.checkForNotificationsImmediately();
        }

      } catch (error) {
        console.error('🚨 Error initializing notifications:', error);
      }
    };

    if (mounted) {
      initializeNotificationSystem();
    }

    return () => {
      mounted = false;
    };
  }, [dispatch, notificationsInitialized, isAuthenticated]);

  // Handle app state changes
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      const prevAppState = appStateRef.current;
      appStateRef.current = nextAppState;

      console.log('📱 App state changed:', prevAppState, '->', nextAppState);

      if (nextAppState === 'active' && prevAppState.match(/inactive|background/)) {
        // App has come to foreground
        handleAppBecameActive();
      } else if (nextAppState.match(/inactive|background/) && prevAppState === 'active') {
        // App has gone to background
        handleAppWentToBackground();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [dispatch, isAuthenticated]);

  // Handle app becoming active
  const handleAppBecameActive = async () => {
    try {
      console.log('🔄 App became active - checking for updates...');
      
      // Clear badge when app becomes active
      await notificationService.clearBadgeCount();
      dispatch(setBadgeCount(0));
      
      // Check for new notifications from backend
      if (isAuthenticated && backendServiceInitialized.current) {
        await backendNotificationService.checkForNotificationsImmediately();
      }
      
      // Refresh appointments if authenticated
      if (isAuthenticated) {
        dispatch(fetchAppointments({}));
      }
      
      console.log('✅ App active refresh completed');
    } catch (error) {
      console.error('❌ Error handling app became active:', error);
    }
  };

  // Handle app going to background
  const handleAppWentToBackground = () => {
    try {
      // Update badge count when app goes to background
      const currentBadge = store.getState().notifications.badge;
      notificationService.updateBadgeCount(currentBadge);
      
      console.log('📱 App went to background - badge updated:', currentBadge);
    } catch (error) {
      console.error('❌ Error handling app went to background:', error);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // Cleanup notification listeners
      if (notificationCleanup.current) {
        notificationCleanup.current();
        notificationCleanup.current = null;
      }
      
      // Cleanup backend service
      if (backendServiceInitialized.current) {
        backendNotificationService.cleanup();
        backendServiceInitialized.current = false;
      }
    };
  }, []);

  return null;
}

// Handle notification tap navigation
function handleNotificationTap(data: any) {
  if (data?.appointmentId) {
    console.log('🎯 Should navigate to appointment:', data.appointmentId);
    // TODO: Implement navigation to appointment details
    // You can use a navigation service or context here
    // Example: navigationRef.current?.navigate('AppointmentDetails', { id: data.appointmentId });
  }
}

// Badge sync component for tab bar
function BadgeSyncComponent() {
  const badge = useAppSelector(state => state.notifications.badge);
  const appState = useRef(AppState.currentState);

  useEffect(() => {
    // Update system badge when Redux badge changes
    if (appState.current === 'active') {
      notificationService.clearBadgeCount();
    } else {
      notificationService.updateBadgeCount(badge);
    }
  }, [badge]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      appState.current = nextAppState;
      
      if (nextAppState === 'active') {
        // Clear badge when active
        notificationService.clearBadgeCount();
      } else {
        // Update badge when going to background
        notificationService.updateBadgeCount(badge);
      }
    });

    return () => subscription?.remove();
  }, [badge]);

  return null;
}

export default function RootLayout() {
  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <Provider store={store}>
        <PersistGate loading={null} persistor={persistor}>
          <PaperProvider>
            {/* Initialize notifications and backend services after Redux is ready */}
            <NotificationInitializer />
            
            {/* Sync badge count with system */}
            <BadgeSyncComponent />
            
            <StatusBar style="auto" />
            <Stack>
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="(auth)" options={{ headerShown: false }} />
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="+not-found" />
            </Stack>
          </PaperProvider>
        </PersistGate>
      </Provider>
    </SafeAreaProvider>
  );
}