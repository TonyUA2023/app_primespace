// =====================================================
// FILE: app/(auth)/login.tsx (CORREGIDO)
// =====================================================

import { yupResolver } from '@hookform/resolvers/yup';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View
} from 'react-native';
import { ActivityIndicator, Surface, Text, TextInput } from 'react-native-paper';
import * as yup from 'yup';
import { BorderRadius, Colors, Shadow, Spacing } from '../../src/constants';
import { useAppDispatch, useAppSelector } from '../../src/store/hooks';
import { loginAsync } from '../../src/store/slices/authSlice';
import type { LoginForm } from '../../src/types';

const loginSchema = yup.object({
  username: yup.string().required('Username is required').min(3, 'Username must be at least 3 characters'),
  password: yup.string().required('Password is required').min(6, 'Password must be at least 6 characters'),
});

export default function LoginScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { isLoading } = useAppSelector((state) => state.auth);
  const [showPassword, setShowPassword] = useState(false);

  const { control, handleSubmit, formState: { errors } } = useForm<LoginForm>({
    resolver: yupResolver(loginSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginForm) => {
    try {
      const result = await dispatch(loginAsync(data)).unwrap();
      if (result) {
        router.replace('/(tabs)/dashboard');
      }
    } catch (error: any) {
      Alert.alert(
        'Login Error',
        error || 'Invalid credentials. Please try again.',
        [{ text: 'OK' }]
      );
    }
  };

  return (
    <View style={styles.container}>
      {/* Gradient Background */}
      <LinearGradient
        colors={[Colors.gradientStart, Colors.gradientEnd]}
        style={styles.gradientBackground}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
      
      <KeyboardAvoidingView 
        style={styles.keyboardContainer} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
        >
          {/* Logo Section */}
          <View style={styles.logoSection}>
            <View style={styles.logoContainer}>
              <View style={styles.logoPlaceholder}>
                <Text style={styles.logoText}>PS</Text>
              </View>
            </View>
            
            <Text style={styles.brandTitle}>Prime Space</Text>
            <Text style={styles.brandSubtitle}>Cleaning Home</Text>
            <Text style={styles.tagline}>Professional Management System</Text>
          </View>

          {/* Login Form */}
          <Surface style={styles.loginCard} elevation={0}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Welcome Back</Text>
              <Text style={styles.cardSubtitle}>Sign in to your account</Text>
            </View>
            
            <View style={styles.form}>
              <Controller
                control={control}
                name="username"
                render={({ field: { onChange, onBlur, value } }) => (
                  <>
                    <TextInput
                      label="Username"
                      value={value}
                      onBlur={onBlur}
                      onChangeText={onChange}
                      error={!!errors.username}
                      style={styles.input}
                      mode="outlined"
                      left={<TextInput.Icon icon="account-circle" />}
                      autoCapitalize="none"
                      autoCorrect={false}
                      theme={{
                        colors: {
                          primary: Colors.primary,
                          outline: Colors.border,
                        }
                      }}
                    />
                    {errors.username && (
                      <Text style={styles.errorText}>{errors.username.message}</Text>
                    )}
                  </>
                )}
              />

              <Controller
                control={control}
                name="password"
                render={({ field: { onChange, onBlur, value } }) => (
                  <>
                    <TextInput
                      label="Password"
                      value={value}
                      onBlur={onBlur}
                      onChangeText={onChange}
                      error={!!errors.password}
                      style={styles.input}
                      mode="outlined"
                      secureTextEntry={!showPassword}
                      left={<TextInput.Icon icon="lock" />}
                      right={
                        <TextInput.Icon
                          icon={showPassword ? "eye-off" : "eye"}
                          onPress={() => setShowPassword(!showPassword)}
                        />
                      }
                      autoCapitalize="none"
                      autoCorrect={false}
                      theme={{
                        colors: {
                          primary: Colors.primary,
                          outline: Colors.border,
                        }
                      }}
                    />
                    {errors.password && (
                      <Text style={styles.errorText}>{errors.password.message}</Text>
                    )}
                  </>
                )}
              />

              {/* SOLUCIÓN 1: Usando TouchableOpacity con LinearGradient */}
              <TouchableOpacity 
                onPress={handleSubmit(onSubmit)}
                disabled={isLoading}
                style={styles.buttonContainer}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={[Colors.primary, Colors.secondary]}
                  style={styles.gradientButton}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color={Colors.white} />
                  ) : (
                    <Text style={styles.loginButtonText}>
                      Sign In
                    </Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </Surface>

          {/* Footer */}
          <View style={styles.footer}>
            <View style={styles.credentialsCard}>
              <Text style={styles.credentialsTitle}>Test Credentials</Text>
              <Text style={styles.credentialsText}>Username: admin</Text>
              <Text style={styles.credentialsText}>Password: admin123</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Decorative Elements */}
      <View style={styles.decorativeCircle1} />
      <View style={styles.decorativeCircle2} />
      <View style={styles.decorativeCircle3} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  gradientBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '60%',
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'space-between',
    padding: Spacing.lg,
    paddingTop: Spacing.xxl + 20,
  },
  
  // Logo Section
  logoSection: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  logoContainer: {
    marginBottom: Spacing.lg,
  },
  logoPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    ...Shadow.lg,
  },
  logoText: {
    fontSize: 32,
    fontWeight: '700',
    color: Colors.primary,
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: Colors.white,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  brandSubtitle: {
    fontSize: 18,
    color: Colors.white,
    textAlign: 'center',
    marginTop: Spacing.xs,
    opacity: 0.9,
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  tagline: {
    fontSize: 14,
    color: Colors.white,
    textAlign: 'center',
    marginTop: Spacing.sm,
    opacity: 0.8,
    fontWeight: '300',
  },
  
  // Login Card
  loginCard: {
    padding: Spacing.xl,
    borderRadius: BorderRadius.xl,
    backgroundColor: Colors.white,
    marginHorizontal: Spacing.sm,
    ...Shadow.lg,
    borderTopWidth: 3,
    borderTopColor: Colors.primary,
  },
  cardHeader: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
  },
  cardSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: Spacing.xs,
  },
  
  // Form
  form: {
    gap: Spacing.lg,
  },
  input: {
    backgroundColor: Colors.surface,
  },
  errorText: {
    color: Colors.error,
    fontSize: 12,
    marginTop: Spacing.xs,
    marginLeft: Spacing.sm,
  },
  
  // Button - CORREGIDO
  buttonContainer: {
    marginTop: Spacing.md,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    ...Shadow.md,
  },
  gradientButton: {
    paddingVertical: Spacing.md + 4, // 20px
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
  },
  loginButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.white, // Texto blanco directo
    textAlign: 'center',
  },
  
  // Footer
  footer: {
    marginTop: Spacing.xl,
    alignItems: 'center',
  },
  credentialsCard: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  credentialsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
    marginBottom: Spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  credentialsText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  
  // Decorative Elements
  decorativeCircle1: {
    position: 'absolute',
    top: -50,
    right: -50,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.secondary,
    opacity: 0.1,
  },
  decorativeCircle2: {
    position: 'absolute',
    bottom: 100,
    left: -30,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary,
    opacity: 0.1,
  },
  decorativeCircle3: {
    position: 'absolute',
    top: 150,
    left: -20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.white,
    opacity: 0.2,
  },
});