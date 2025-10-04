// =====================================================
// FILE: app/index.tsx (SIN DEBUG)
// =====================================================

import { Spacing } from '@/src/constants';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, Text } from 'react-native-paper';
import { Colors } from '../src/constants/colors';
import { storage } from '../src/utils/storage';

export default function IndexPage() {
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = await storage.getToken();
        
        // Delay para mostrar splash screen
        setTimeout(() => {
          if (token) {
            router.replace('/(tabs)/dashboard');
          } else {
            router.replace('/(auth)/login');
          }
          setIsChecking(false);
        }, 2000);
        
      } catch (error) {
        router.replace('/(auth)/login');
        setIsChecking(false);
      }
    };

    checkAuth();
  }, []);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[Colors.gradientStart, Colors.gradientEnd]}
        style={styles.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
      
      <View style={styles.content}>
        {/* Logo Placeholder */}
        <View style={styles.logoContainer}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoText}>PS</Text>
          </View>
        </View>
        
        <Text style={styles.title}>Prime Space</Text>
        <Text style={styles.subtitle}>Cleaning Home</Text>
        <Text style={styles.tagline}>Professional Management System</Text>
        
        <ActivityIndicator 
          size="large" 
          color={Colors.white} 
          style={styles.loader} 
        />
      </View>
      
      {/* Decorative elements */}
      <View style={styles.decorativeCircle1} />
      <View style={styles.decorativeCircle2} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  gradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  logoContainer: {
    marginBottom: Spacing.xl,
  },
  logoCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 12,
  },
  logoText: {
    fontSize: 36,
    fontWeight: '700',
    color: Colors.primary,
  },
  title: {
    fontSize: 36,
    fontWeight: '700',
    color: Colors.white,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  subtitle: {
    fontSize: 20,
    color: Colors.white,
    textAlign: 'center',
    marginTop: Spacing.xs,
    opacity: 0.9,
    fontWeight: '300',
  },
  tagline: {
    fontSize: 14,
    color: Colors.white,
    textAlign: 'center',
    marginTop: Spacing.sm,
    opacity: 0.7,
    fontWeight: '300',
    letterSpacing: 1,
  },
  loader: {
    marginTop: Spacing.xl,
  },
  decorativeCircle1: {
    position: 'absolute',
    top: -60,
    right: -60,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: Colors.white,
    opacity: 0.1,
  },
  decorativeCircle2: {
    position: 'absolute',
    bottom: -40,
    left: -40,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.white,
    opacity: 0.1,
  },
});