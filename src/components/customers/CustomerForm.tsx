import { Ionicons } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import React, { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  HelperText,
  Portal,
  Surface,
  Switch,
  Text,
  TextInput
} from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';
import { useAppDispatch } from '../../../src/store/hooks';
import { createCustomer, updateCustomer } from '../../../src/store/slices/customerSlice';
import type { CreateCustomerData, Customer, UpdateCustomerData } from '../../../src/types';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Tema mejorado y consistente
const theme = {
  colors: {
    primary: '#6366f1',
    primaryLight: '#e0e7ff',
    primaryDark: '#4338ca',
    secondary: '#8b5cf6',
    accent: '#f59e0b',
    background: '#ffffff',
    surface: '#f8fafc',
    surfaceVariant: '#f1f5f9',
    text: '#1e293b',
    textSecondary: '#64748b',
    textLight: '#94a3b8',
    border: '#e2e8f0',
    success: '#10b981',
    successLight: '#d1fae5',
    warning: '#f59e0b',
    warningLight: '#fef3c7',
    error: '#ef4444',
    errorLight: '#fee2e2',
    info: '#3b82f6',
    infoLight: '#dbeafe',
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
  spacing: {
    xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32,
  },
  borderRadius: {
    sm: 6, md: 12, lg: 16, xl: 20, xxl: 24,
  },
  typography: {
    h1: { fontSize: 28, fontWeight: '800', lineHeight: 36 },
    h2: { fontSize: 24, fontWeight: '700', lineHeight: 32 },
    h3: { fontSize: 20, fontWeight: '600', lineHeight: 28 },
    h4: { fontSize: 18, fontWeight: '600', lineHeight: 24 },
    body1: { fontSize: 16, fontWeight: '400', lineHeight: 24 },
    body2: { fontSize: 14, fontWeight: '400', lineHeight: 20 },
    caption: { fontSize: 12, fontWeight: '400', lineHeight: 16 },
  },
};

// Contact preferences
const CONTACT_PREFERENCES = [
  { value: 'email', label: 'Email', icon: 'mail-outline' },
  { value: 'phone', label: 'Phone', icon: 'call-outline' },
  { value: 'both', label: 'Both', icon: 'chatbubbles-outline' },
] as const;

// Validation schema - address fields opcionales para edición
const customerSchema = z.object({
  first_name: z
    .string()
    .min(2, 'First name must be at least 2 characters')
    .max(50, 'First name must not exceed 50 characters'),
  last_name: z
    .string()
    .min(2, 'Last name must be at least 2 characters')
    .max(50, 'Last name must not exceed 50 characters'),
  email: z
    .string()
    .email('Please enter a valid email address')
    .max(100, 'Email must not exceed 100 characters'),
  phone: z
    .string()
    .min(10, 'Phone number must be at least 10 digits'),
  preferred_contact: z.enum(['email', 'phone', 'both']),
  is_active: z.boolean(),
  // Address fields opcionales
  address_line_1: z.string().optional(),
  address_line_2: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip_code: z.string().optional(),
  apartment_number: z.string().optional(),
  access_instructions: z.string().optional(),
});

interface Props {
  visible: boolean;
  onDismiss: () => void;
  customer?: Customer | null;
  isLoading?: boolean;
}

export const CustomerForm = ({ visible, onDismiss, customer, isLoading }: Props) => {
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const slideAnim = React.useRef(new Animated.Value(screenHeight)).current;
  const opacityAnim = React.useRef(new Animated.Value(0)).current;

  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isValid, isDirty },
  } = useForm<CreateCustomerData>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      preferred_contact: 'both',
      is_active: true,
      address_line_1: '',
      address_line_2: '',
      city: '',
      state: '',
      zip_code: '',
      apartment_number: '',
      access_instructions: '',
    },
    mode: 'onChange',
  });

  const watchedPreferredContact = watch('preferred_contact');

  useEffect(() => {
    if (customer) {
      reset({
        first_name: customer.first_name,
        last_name: customer.last_name,
        email: customer.email,
        phone: customer.phone,
        preferred_contact: customer.preferred_contact,
        is_active: customer.is_active,
        // Address fields
        address_line_1: customer.default_address?.address_line_1 || '',
        address_line_2: customer.default_address?.address_line_2 || '',
        city: customer.default_address?.city || '',
        state: customer.default_address?.state || '',
        zip_code: customer.default_address?.zip_code || '',
        apartment_number: customer.default_address?.apartment_number || '',
        access_instructions: customer.default_address?.access_instructions || '',
      });
    } else {
      reset({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        preferred_contact: 'both',
        is_active: true,
        address_line_1: '',
        address_line_2: '',
        city: '',
        state: '',
        zip_code: '',
        apartment_number: '',
        access_instructions: '',
      });
    }
  }, [customer, reset, visible]);

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 65,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: screenHeight,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start(() => {
        slideAnim.setValue(screenHeight);
        opacityAnim.setValue(0);
      });
    }
  }, [visible]);

  const formTitle = customer ? 'Edit Customer' : 'Add New Customer';
  const submitText = customer ? 'Update Customer' : 'Create Customer';

  const handleFormSubmit = async (data: CreateCustomerData) => {
    try {
      console.log('🔄 Form submission started with data:', data);
      
      if (customer) {
        // Update existing customer - only send basic customer data
        const updateData: UpdateCustomerData = {
          first_name: data.first_name,
          last_name: data.last_name,
          email: data.email,
          phone: data.phone,
          preferred_contact: data.preferred_contact,
          is_active: data.is_active,
        };
        console.log('📤 Updating customer with data:', updateData);
        await dispatch(updateCustomer({ id: customer.id, data: updateData })).unwrap();
        console.log('✅ Customer updated successfully');
      } else {
        // Create new customer - include all data including address
        console.log('📤 Creating new customer with data:', data);
        await dispatch(createCustomer(data)).unwrap();
        console.log('✅ Customer created successfully');
      }
      onDismiss();
    } catch (error) {
      console.error('❌ Form submission error:', error);
    }
  };

  const canSubmit = isValid && !isLoading && (customer ? isDirty : true);

  if (!visible) return null;

  return (
    <Portal>
      <View style={styles.portalContainer}>
        <Animated.View style={[styles.overlay, { opacity: opacityAnim }]}>
          <TouchableOpacity
            style={styles.backdropTouch}
            activeOpacity={1}
            onPress={onDismiss}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.modalContainer,
            {
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={styles.dragHandle} />

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <View style={styles.titleSection}>
                <View style={[styles.iconPreview, { backgroundColor: theme.colors.primaryLight }]}>
                  <Ionicons
                    name={customer ? "pencil" : "person-add"}
                    size={24}
                    color={theme.colors.primary}
                  />
                </View>
                <View style={styles.titleContainer}>
                  <Text style={[theme.typography.h3, { color: theme.colors.text }]}>
                    {formTitle}
                  </Text>
                  <Text style={[theme.typography.body2, { color: theme.colors.textSecondary }]}>
                    {customer ? 'Update customer information' : 'Add a new customer to your database'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity onPress={onDismiss} style={styles.closeButton}>
                <Ionicons name="close" size={24} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.keyboardContainer}
            keyboardVerticalOffset={0}
          >
            <ScrollView
              style={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              bounces={true}
              contentContainerStyle={styles.scrollContentContainer}
            >
              <View style={styles.formContent}>
                
                {/* Personal Information Section */}
                <View style={styles.sectionContainer}>
                  <View style={styles.sectionHeader}>
                    <View style={[styles.sectionIcon, { backgroundColor: theme.colors.primaryLight }]}>
                      <Ionicons name="person" size={20} color={theme.colors.primary} />
                    </View>
                    <Text style={styles.sectionTitle}>Personal Information</Text>
                  </View>

                  {/* Name Fields Row */}
                  <View style={styles.rowContainer}>
                    <View style={styles.fieldContainerHalf}>
                      <Text style={styles.fieldLabel}>First Name *</Text>
                      <Controller
                        control={control}
                        name="first_name"
                        render={({ field: { onChange, onBlur, value } }) => (
                          <TextInput
                            mode="outlined"
                            value={value}
                            onBlur={onBlur}
                            onChangeText={onChange}
                            placeholder="John"
                            error={!!errors.first_name}
                            style={styles.textInput}
                            outlineStyle={styles.inputOutline}
                            contentStyle={styles.inputContent}
                            left={<TextInput.Icon icon="account-outline" iconColor={theme.colors.textLight} />}
                          />
                        )}
                      />
                      <HelperText type="error" visible={!!errors.first_name}>
                        {errors.first_name?.message}
                      </HelperText>
                    </View>

                    <View style={styles.fieldContainerHalf}>
                      <Text style={styles.fieldLabel}>Last Name *</Text>
                      <Controller
                        control={control}
                        name="last_name"
                        render={({ field: { onChange, onBlur, value } }) => (
                          <TextInput
                            mode="outlined"
                            value={value}
                            onBlur={onBlur}
                            onChangeText={onChange}
                            placeholder="Doe"
                            error={!!errors.last_name}
                            style={styles.textInput}
                            outlineStyle={styles.inputOutline}
                            contentStyle={styles.inputContent}
                            left={<TextInput.Icon icon="account-outline" iconColor={theme.colors.textLight} />}
                          />
                        )}
                      />
                      <HelperText type="error" visible={!!errors.last_name}>
                        {errors.last_name?.message}
                      </HelperText>
                    </View>
                  </View>

                  {/* Email Field */}
                  <View style={styles.fieldContainer}>
                    <Text style={styles.fieldLabel}>Email Address *</Text>
                    <Controller
                      control={control}
                      name="email"
                      render={({ field: { onChange, onBlur, value } }) => (
                        <TextInput
                          mode="outlined"
                          value={value}
                          onBlur={onBlur}
                          onChangeText={onChange}
                          placeholder="john.doe@email.com"
                          keyboardType="email-address"
                          autoCapitalize="none"
                          autoComplete="email"
                          error={!!errors.email}
                          style={styles.textInput}
                          outlineStyle={styles.inputOutline}
                          contentStyle={styles.inputContent}
                          left={<TextInput.Icon icon="email-outline" iconColor={theme.colors.textLight} />}
                        />
                      )}
                    />
                    <HelperText type="error" visible={!!errors.email}>
                      {errors.email?.message}
                    </HelperText>
                  </View>

                  {/* Phone Field */}
                  <View style={styles.fieldContainer}>
                    <Text style={styles.fieldLabel}>Phone Number *</Text>
                    <Controller
                      control={control}
                      name="phone"
                      render={({ field: { onChange, onBlur, value } }) => (
                        <TextInput
                          mode="outlined"
                          value={value}
                          onBlur={onBlur}
                          onChangeText={onChange}
                          placeholder="+1 (555) 123-4567"
                          keyboardType="phone-pad"
                          autoComplete="tel"
                          error={!!errors.phone}
                          style={styles.textInput}
                          outlineStyle={styles.inputOutline}
                          contentStyle={styles.inputContent}
                          left={<TextInput.Icon icon="phone-outline" iconColor={theme.colors.textLight} />}
                        />
                      )}
                    />
                    <HelperText type="error" visible={!!errors.phone}>
                      {errors.phone?.message}
                    </HelperText>
                  </View>

                  {/* Preferred Contact Method */}
                  <View style={styles.fieldContainer}>
                    <Text style={styles.fieldLabel}>Preferred Contact Method *</Text>
                    <View style={styles.contactGrid}>
                      {CONTACT_PREFERENCES.map((preference) => (
                        <TouchableOpacity
                          key={preference.value}
                          style={[
                            styles.contactOption,
                            watchedPreferredContact === preference.value && styles.contactOptionSelected,
                          ]}
                          onPress={() => setValue('preferred_contact', preference.value, { shouldValidate: true })}
                          activeOpacity={0.7}
                        >
                          <Ionicons
                            name={preference.icon as any}
                            size={20}
                            color={
                              watchedPreferredContact === preference.value
                                ? theme.colors.primary
                                : theme.colors.textLight
                            }
                          />
                          <Text
                            style={[
                              styles.contactLabel,
                              {
                                color:
                                  watchedPreferredContact === preference.value
                                    ? theme.colors.primary
                                    : theme.colors.textSecondary,
                              },
                            ]}
                          >
                            {preference.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                </View>

                {/* Address Information Section - Solo para crear nuevos */}
                {!customer && (
                  <View style={styles.sectionContainer}>
                    <View style={styles.sectionHeader}>
                      <View style={[styles.sectionIcon, { backgroundColor: theme.colors.infoLight }]}>
                        <Ionicons name="location" size={20} color={theme.colors.info} />
                      </View>
                      <Text style={styles.sectionTitle}>Address Information</Text>
                    </View>

                    <View style={styles.fieldContainer}>
                      <Text style={styles.fieldLabel}>Address Line 1</Text>
                      <Controller
                        control={control}
                        name="address_line_1"
                        render={({ field: { onChange, onBlur, value } }) => (
                          <TextInput
                            mode="outlined"
                            value={value || ''}
                            onBlur={onBlur}
                            onChangeText={onChange}
                            placeholder="123 Main Street"
                            style={styles.textInput}
                            outlineStyle={styles.inputOutline}
                            contentStyle={styles.inputContent}
                            left={<TextInput.Icon icon="home-outline" iconColor={theme.colors.textLight} />}
                          />
                        )}
                      />
                    </View>

                    <View style={styles.fieldContainer}>
                      <Text style={styles.fieldLabel}>Address Line 2</Text>
                      <Controller
                        control={control}
                        name="address_line_2"
                        render={({ field: { onChange, onBlur, value } }) => (
                          <TextInput
                            mode="outlined"
                            value={value || ''}
                            onBlur={onBlur}
                            onChangeText={onChange}
                            placeholder="Apt 4B, Suite 200 (optional)"
                            style={styles.textInput}
                            outlineStyle={styles.inputOutline}
                            contentStyle={styles.inputContent}
                            left={<TextInput.Icon icon="domain" iconColor={theme.colors.textLight} />}
                          />
                        )}
                      />
                    </View>

                    <View style={styles.rowContainer}>
                      <View style={styles.fieldContainerHalf}>
                        <Text style={styles.fieldLabel}>City</Text>
                        <Controller
                          control={control}
                          name="city"
                          render={({ field: { onChange, onBlur, value } }) => (
                            <TextInput
                              mode="outlined"
                              value={value || ''}
                              onBlur={onBlur}
                              onChangeText={onChange}
                              placeholder="New York"
                              style={styles.textInput}
                              outlineStyle={styles.inputOutline}
                              contentStyle={styles.inputContent}
                              left={<TextInput.Icon icon="location-city" iconColor={theme.colors.textLight} />}
                            />
                          )}
                        />
                      </View>

                      <View style={styles.fieldContainerHalf}>
                        <Text style={styles.fieldLabel}>ZIP Code</Text>
                        <Controller
                          control={control}
                          name="zip_code"
                          render={({ field: { onChange, onBlur, value } }) => (
                            <TextInput
                              mode="outlined"
                              value={value || ''}
                              onBlur={onBlur}
                              onChangeText={onChange}
                              placeholder="10001"
                              keyboardType="numeric"
                              style={styles.textInput}
                              outlineStyle={styles.inputOutline}
                              contentStyle={styles.inputContent}
                              left={<TextInput.Icon icon="map-marker" iconColor={theme.colors.textLight} />}
                            />
                          )}
                        />
                      </View>
                    </View>

                    <View style={styles.fieldContainer}>
                      <Text style={styles.fieldLabel}>State</Text>
                      <Controller
                        control={control}
                        name="state"
                        render={({ field: { onChange, onBlur, value } }) => (
                          <TextInput
                            mode="outlined"
                            value={value || ''}
                            onBlur={onBlur}
                            onChangeText={onChange}
                            placeholder="NY"
                            autoCapitalize="characters"
                            maxLength={2}
                            style={styles.textInput}
                            outlineStyle={styles.inputOutline}
                            contentStyle={styles.inputContent}
                            left={<TextInput.Icon icon="map" iconColor={theme.colors.textLight} />}
                          />
                        )}
                      />
                    </View>
                  </View>
                )}

                {/* Settings Section */}
                <View style={styles.sectionContainer}>
                  <View style={styles.sectionHeader}>
                    <View style={[styles.sectionIcon, { backgroundColor: theme.colors.warningLight }]}>
                      <Ionicons name="settings" size={20} color={theme.colors.warning} />
                    </View>
                    <Text style={styles.sectionTitle}>Settings</Text>
                  </View>

                  <Surface style={styles.switchContainer} elevation={1}>
                    <View style={styles.switchContent}>
                      <View style={styles.switchText}>
                        <Text style={[theme.typography.body1, { color: theme.colors.text }]}>
                          Active Status
                        </Text>
                        <Text style={[theme.typography.body2, { color: theme.colors.textSecondary }]}>
                          Customer can make new bookings
                        </Text>
                      </View>
                      <Controller
                        control={control}
                        name="is_active"
                        render={({ field: { onChange, value } }) => (
                          <Switch
                            value={value}
                            onValueChange={onChange}
                            thumbColor={value ? theme.colors.primary : theme.colors.textLight}
                            trackColor={{
                              false: theme.colors.border,
                              true: theme.colors.primaryLight,
                            }}
                          />
                        )}
                      />
                    </View>
                  </Surface>
                </View>
              </View>
            </ScrollView>

            {/* Footer Actions ARREGLADO */}
            <Surface
              style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}
              elevation={8}
            >
              <View style={styles.footerContent}>
                <TouchableOpacity 
                  style={styles.cancelButton} 
                  onPress={onDismiss}
                  disabled={isLoading}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={[
                    styles.submitButton, 
                    { 
                      backgroundColor: canSubmit ? theme.colors.primary : theme.colors.textLight,
                      opacity: canSubmit ? 1 : 0.6 
                    }
                  ]} 
                  onPress={handleSubmit(handleFormSubmit)}
                  disabled={!canSubmit}
                >
                  {isLoading ? (
                    <Text style={styles.submitButtonText}>Saving...</Text>
                  ) : (
                    <>
                      <Ionicons 
                        name={customer ? 'pencil' : 'checkmark'} 
                        size={18} 
                        color="#ffffff" 
                      />
                      <Text style={styles.submitButtonText}>{submitText}</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </Surface>
          </KeyboardAvoidingView>
        </Animated.View>
      </View>
    </Portal>
  );
};

// Estilos mejorados
const styles = StyleSheet.create({
  portalContainer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    elevation: 30,
  },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },

  backdropTouch: {
    flex: 1,
  },

  modalContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.background,
    borderTopLeftRadius: theme.borderRadius.xxl,
    borderTopRightRadius: theme.borderRadius.xxl,
    maxHeight: screenHeight * 0.9,
    height: screenHeight * 0.9,
    ...theme.shadows.large,
  },

  keyboardContainer: {
    flex: 1,
    flexDirection: 'column',
  },

  dragHandle: {
    width: 40,
    height: 5,
    backgroundColor: theme.colors.border,
    borderRadius: 2.5,
    alignSelf: 'center',
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },

  header: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.borderRadius.xxl,
    borderTopRightRadius: theme.borderRadius.xxl,
    paddingTop: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },

  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.xl,
  },

  titleSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  iconPreview: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
    ...theme.shadows.small,
  },

  titleContainer: {
    flex: 1,
  },

  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surfaceVariant,
    ...theme.shadows.small,
  },

  scrollContent: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },

  scrollContentContainer: {
    flexGrow: 1,
    paddingBottom: theme.spacing.xxxl,
  },

  formContent: {
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.xl,
    paddingBottom: theme.spacing.xl,
  },

  sectionContainer: {
    marginBottom: theme.spacing.xxxl,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },

  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },

  sectionTitle: {
    ...theme.typography.h4,
    color: theme.colors.text,
  },

  fieldContainer: {
    marginBottom: theme.spacing.xl,
  },

  fieldContainerHalf: {
    flex: 1,
  },

  fieldLabel: {
    ...theme.typography.body1,
    color: theme.colors.text,
    fontWeight: '600',
    marginBottom: theme.spacing.sm,
  },

  textInput: {
    backgroundColor: theme.colors.background,
    fontSize: 16,
    marginBottom: theme.spacing.xs,
  },

  inputOutline: {
    borderColor: theme.colors.border,
    borderWidth: 1.5,
    borderRadius: theme.borderRadius.lg,
  },

  inputContent: {
    ...theme.typography.body1,
    color: theme.colors.text,
    paddingVertical: theme.spacing.md,
  },

  rowContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: theme.spacing.lg,
  },

  contactGrid: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginTop: theme.spacing.md,
  },

  contactOption: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.lg,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2,
    borderColor: theme.colors.border,
    minHeight: 80,
    ...theme.shadows.small,
  },

  contactOptionSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight,
  },

  contactLabel: {
    ...theme.typography.body2,
    marginTop: theme.spacing.sm,
    fontWeight: '600',
    textAlign: 'center',
  },

  switchContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },

  switchContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 50,
  },

  switchText: {
    flex: 1,
    marginRight: theme.spacing.lg,
  },

  footer: {
    backgroundColor: theme.colors.background,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },

  footerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.xl,
    gap: theme.spacing.lg,
  },

  cancelButton: {
    flex: 1,
    height: 52,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.small,
  },

  cancelButtonText: {
    ...theme.typography.body1,
    color: theme.colors.textSecondary,
    fontWeight: '600',
  },

  submitButton: {
    flex: 1,
    height: 52,
    borderRadius: theme.borderRadius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.medium,
  },

  submitButtonText: {
    ...theme.typography.body1,
    color: '#ffffff',
    fontWeight: '600',
    marginLeft: theme.spacing.sm,
  },
});