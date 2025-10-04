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
    Button,
    Divider,
    HelperText,
    Portal,
    Surface,
    Switch,
    Text,
    TextInput,
} from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';
import type { CreateServiceAddonData, ServiceAddon, ServiceCategory } from '../../types';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Unified theme - same as other forms
const theme = {
  colors: {
    primary: '#667eea',
    primaryLight: '#e8ecff',
    secondary: '#764ba2',
    accent: '#f093fb',
    background: '#ffffff',
    surface: '#f8fafc',
    surfaceVariant: '#f1f5f9',
    text: '#1e293b',
    textSecondary: '#64748b',
    textLight: '#94a3b8',
    border: '#e2e8f0',
    error: '#ef4444',
    success: '#10b981',
    warning: '#f59e0b',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  borderRadius: {
    sm: 6,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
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

// Price type options
const PRICE_TYPES = [
  { value: 'fixed', label: 'Fixed Price' },
  { value: 'per_item', label: 'Per Item' },
  { value: 'percentage', label: 'Percentage' },
  { value: 'per_hour', label: 'Per Hour' },
];

// Validation schema for addon form
const addonSchema = z.object({
  display_name: z
    .string()
    .min(3, 'Display name must be at least 3 characters')
    .max(50, 'Display name must not exceed 50 characters'),
  name: z
    .string()
    .min(3, 'Internal name must be at least 3 characters')
    .max(30, 'Internal name must not exceed 30 characters')
    .regex(/^[a-z0-9_]+$/, 'Internal name must be lowercase, numbers, and underscores only'),
  description: z.string().max(200, 'Description must not exceed 200 characters').optional(),
  price_type: z.enum(['fixed', 'per_item', 'percentage', 'per_hour'], {
    required_error: 'Please select a price type',
  }),
  price_value: z
    .number()
    .min(0, 'Price must be a positive number'),
  max_quantity: z
    .number()
    .min(1, 'Max quantity must be at least 1')
    .int('Max quantity must be a whole number')
    .optional(),
  is_active: z.boolean(),
});

interface Props {
  visible: boolean;
  onDismiss: () => void;
  onSubmit: (data: CreateServiceAddonData) => void;
  addon?: ServiceAddon | null;
  categories: ServiceCategory[];
  isLoading?: boolean;
  initialCategoryId?: string | null; // Auto-detect category
}

export const AddonForm = ({ 
  visible, 
  onDismiss, 
  onSubmit, 
  addon, 
  categories, 
  isLoading,
  initialCategoryId 
}: Props) => {
  const insets = useSafeAreaInsets();
  const slideAnim = React.useRef(new Animated.Value(screenHeight)).current;
  const opacityAnim = React.useRef(new Animated.Value(0)).current;

  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty, isValid },
  } = useForm<CreateServiceAddonData>({
    resolver: zodResolver(addonSchema),
    defaultValues: {
      display_name: '',
      name: '',
      description: '',
      price_type: 'fixed',
      price_value: 0,
      max_quantity: 1,
      is_active: true,
    },
    mode: 'onChange',
  });

  const watchedDisplayName = watch('display_name');
  const watchedPriceType = watch('price_type');
  const watchedCategoryId = watch('applies_to_category_id');

  useEffect(() => {
    if (addon) {
      reset({
        display_name: addon.display_name,
        name: addon.name,
        description: addon.description || '',
        price_type: addon.price_type,
        price_value: addon.price_value,
        max_quantity: addon.max_quantity || 1,
        is_active: addon.is_active,
      });
    } else {
      reset({
        display_name: '',
        name: '',
        description: '',
        price_type: 'fixed',
        price_value: 0,
        max_quantity: 1,
        is_active: true,
      });
    }
  }, [addon, reset]);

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
  }, [visible, slideAnim, opacityAnim]);

  // Auto-generate internal name from display name
  useEffect(() => {
    if (watchedDisplayName && !addon) {
      const internalName = watchedDisplayName
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, '_')
        .substring(0, 30);
      setValue('name', internalName, { shouldValidate: true });
    }
  }, [watchedDisplayName, setValue, addon]);

  const formTitle = addon ? 'Edit Add-on' : 'Create New Add-on';
  const submitText = addon ? 'Update Add-on' : 'Create Add-on';

  const handleFormSubmit = (data: CreateServiceAddonData) => {
    // Add the applies_to_category_id from the selected category context
    const addonData = {
      ...data,
      applies_to_category_id: initialCategoryId || null, // null for global addons when no category selected
    };
    onSubmit(addonData);
  };

  const getPriceLabel = () => {
    switch (watchedPriceType) {
      case 'fixed': return 'Price ($)';
      case 'per_item': return 'Price per Item ($)';
      case 'percentage': return 'Percentage (%)';
      case 'per_hour': return 'Price per Hour ($)';
      default: return 'Price';
    }
  };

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
          {/* Drag Handle */}
          <View style={styles.dragHandle} />

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <View style={styles.titleSection}>
                <View style={styles.iconPreview}>
                  <Ionicons
                    name="add-circle-outline"
                    size={24}
                    color={theme.colors.primary}
                  />
                </View>
                <View style={styles.titleContainer}>
                  <Text style={[theme.typography.h3, { color: theme.colors.text }]}>
                    {formTitle}
                  </Text>
                  <Text style={[theme.typography.body2, { color: theme.colors.textSecondary }]}>
                    {addon ? 'Update add-on details' : 'Add a new service add-on'}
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
              showsVerticalScrollIndicator={true}
              keyboardShouldPersistTaps="handled"
              bounces={true}
              contentContainerStyle={styles.scrollContentContainer}
              nestedScrollEnabled={true}
            >
              <View style={styles.formContent}>
                
                {/* Display Name Field */}
                <View style={styles.fieldContainer}>
                  <Text style={styles.fieldLabel}>Display Name *</Text>
                  <Controller
                    control={control}
                    name="display_name"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <TextInput
                        mode="outlined"
                        value={value}
                        onBlur={onBlur}
                        onChangeText={onChange}
                        placeholder="e.g., Extra Cleaning Supplies, Pet Hair Removal"
                        error={!!errors.display_name}
                        style={styles.textInput}
                        outlineStyle={styles.inputOutline}
                        contentStyle={styles.inputContent}
                        left={
                          <TextInput.Icon icon="format-text" iconColor={theme.colors.textLight} />
                        }
                        right={
                          value.length > 0 && (
                            <TextInput.Icon
                              icon="check-circle"
                              iconColor={theme.colors.success}
                            />
                          )
                        }
                      />
                    )}
                  />
                  <HelperText type="error" visible={!!errors.display_name}>
                    {errors.display_name?.message}
                  </HelperText>
                </View>

                {/* Internal Name Field */}
                <View style={styles.fieldContainer}>
                  <Text style={styles.fieldLabel}>Internal Name *</Text>
                  <Controller
                    control={control}
                    name="name"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <TextInput
                        mode="outlined"
                        value={value}
                        onBlur={onBlur}
                        onChangeText={onChange}
                        placeholder="e.g., extra_supplies, pet_hair_removal"
                        error={!!errors.name}
                        style={styles.textInput}
                        outlineStyle={styles.inputOutline}
                        contentStyle={styles.inputContent}
                        autoCapitalize="none"
                        left={
                          <TextInput.Icon icon="code-tags" iconColor={theme.colors.textLight} />
                        }
                      />
                    )}
                  />
                  <HelperText type="info" visible={!errors.name}>
                    Used internally by the system (lowercase, underscores only)
                  </HelperText>
                  <HelperText type="error" visible={!!errors.name}>
                    {errors.name?.message}
                  </HelperText>
                </View>

                {/* Description Field */}
                <View style={styles.fieldContainer}>
                  <Text style={styles.fieldLabel}>Description</Text>
                  <Controller
                    control={control}
                    name="description"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <TextInput
                        mode="outlined"
                        value={value || ''}
                        onBlur={onBlur}
                        onChangeText={onChange}
                        placeholder="Brief description of the add-on..."
                        multiline
                        numberOfLines={3}
                        style={[styles.textInput, styles.textArea]}
                        outlineStyle={styles.inputOutline}
                        contentStyle={styles.inputContent}
                        left={<TextInput.Icon icon="text" iconColor={theme.colors.textLight} />}
                      />
                    )}
                  />
                  <HelperText type="info" visible={!errors.description}>
                    Optional description (max 200 characters)
                  </HelperText>
                  <HelperText type="error" visible={!!errors.description}>
                    {errors.description?.message}
                  </HelperText>
                </View>

                {/* Price Type Selection */}
                <View style={styles.fieldContainer}>
                  <Text style={styles.fieldLabel}>Price Type *</Text>
                  <View style={styles.priceTypeGrid}>
                    {PRICE_TYPES.map((type) => (
                      <TouchableOpacity
                        key={type.value}
                        style={[
                          styles.priceTypeOption,
                          watchedPriceType === type.value && styles.priceTypeOptionSelected,
                        ]}
                        onPress={() => setValue('price_type', type.value as any, { shouldValidate: true })}
                      >
                        <Text
                          style={[
                            styles.priceTypeLabel,
                            {
                              color:
                                watchedPriceType === type.value
                                  ? theme.colors.primary
                                  : theme.colors.textSecondary,
                            },
                          ]}
                        >
                          {type.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <HelperText type="error" visible={!!errors.price_type}>
                    {errors.price_type?.message}
                  </HelperText>
                </View>

                {/* Price and Max Quantity */}
                <View style={styles.rowContainer}>
                  <View style={styles.fieldContainerHalf}>
                    <Text style={styles.fieldLabel}>{getPriceLabel()} *</Text>
                    <Controller
                      control={control}
                      name="price_value"
                      render={({ field: { onChange, onBlur, value } }) => (
                        <TextInput
                          mode="outlined"
                          value={String(value)}
                          onBlur={onBlur}
                          onChangeText={(text) => onChange(parseFloat(text) || 0)}
                          keyboardType="numeric"
                          placeholder="0.00"
                          style={styles.textInput}
                          outlineStyle={styles.inputOutline}
                          contentStyle={styles.inputContent}
                          left={
                            <TextInput.Icon 
                              icon={watchedPriceType === 'percentage' ? 'percent' : 'tag-outline'} 
                              iconColor={theme.colors.textLight} 
                            />
                          }
                        />
                      )}
                    />
                    <HelperText type="error" visible={!!errors.price_value}>
                      {errors.price_value?.message}
                    </HelperText>
                  </View>
                  
                  <View style={styles.fieldContainerHalf}>
                    <Text style={styles.fieldLabel}>Max Quantity</Text>
                    <Controller
                      control={control}
                      name="max_quantity"
                      render={({ field: { onChange, onBlur, value } }) => (
                        <TextInput
                          mode="outlined"
                          value={String(value || 1)}
                          onBlur={onBlur}
                          onChangeText={(text) => onChange(parseInt(text, 10) || 1)}
                          keyboardType="numeric"
                          placeholder="1"
                          style={styles.textInput}
                          outlineStyle={styles.inputOutline}
                          contentStyle={styles.inputContent}
                          left={
                            <TextInput.Icon 
                              icon="numeric" 
                              iconColor={theme.colors.textLight} 
                            />
                          }
                        />
                      )}
                    />
                    <HelperText type="info">
                      Maximum quantity per booking (optional)
                    </HelperText>
                  </View>
                </View>

                <Divider style={styles.divider} />

                {/* Settings Section */}
                <View style={styles.settingsSection}>
                  <Text
                    style={[
                      theme.typography.h4,
                      { color: theme.colors.text, marginBottom: theme.spacing.lg },
                    ]}
                  >
                    Settings
                  </Text>

                  {/* Active Toggle */}
                  <Surface style={styles.switchContainer} elevation={1}>
                    <View style={styles.switchContent}>
                      <View style={styles.switchText}>
                        <Text style={[theme.typography.body1, { color: theme.colors.text }]}>
                          Active Status
                        </Text>
                        <Text
                          style={[theme.typography.body2, { color: theme.colors.textSecondary }]}
                        >
                          Enable this add-on for bookings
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

            {/* Footer Actions */}
            <Surface
              style={[styles.footer, { paddingBottom: insets.bottom }]}
              elevation={4}
            >
              <View style={styles.footerContent}>
                <Button
                  mode="outlined"
                  onPress={onDismiss}
                  disabled={isLoading}
                  style={styles.cancelButton}
                  labelStyle={{ color: theme.colors.textSecondary }}
                >
                  Cancel
                </Button>
                <Button
                  mode="contained"
                  onPress={handleSubmit(handleFormSubmit)}
                  loading={isLoading}
                  disabled={isLoading || !isValid}
                  style={[styles.submitButton, { backgroundColor: theme.colors.primary }]}
                  labelStyle={{ color: '#ffffff' }}
                  icon={addon ? 'pencil' : 'plus'}
                >
                  {isLoading ? 'Saving...' : submitText}
                </Button>
              </View>
            </Surface>
          </KeyboardAvoidingView>
        </Animated.View>
      </View>
    </Portal>
  );
};

// Standardized styles (same structure as CategoryForm and ServiceForm)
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
    height: screenHeight * 0.85,
    elevation: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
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
    minHeight: 100,
  },

  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.lg,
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
    backgroundColor: theme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },

  titleContainer: {
    flex: 1,
  },

  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surfaceVariant,
  },

  scrollContent: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },

  scrollContentContainer: {
    flexGrow: 1,
    paddingBottom: theme.spacing.xxl,
    minHeight: 400,
  },

  formContent: {
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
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
    borderWidth: 1,
    borderRadius: theme.borderRadius.md,
  },

  inputContent: {
    ...theme.typography.body1,
    color: theme.colors.text,
    paddingVertical: theme.spacing.md,
  },

  textArea: {
    minHeight: 100,
  },

  rowContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },

  // Category Grid (same as ServiceForm)
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: theme.spacing.md,
    justifyContent: 'space-between',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },

  categoryOption: {
    width: (screenWidth - theme.spacing.xl * 2 - theme.spacing.md * 2) / 3,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: 'transparent',
    padding: theme.spacing.sm,
  },

  categoryOptionSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight,
  },

  categoryLabel: {
    ...theme.typography.caption,
    marginTop: theme.spacing.xs,
    textAlign: 'center',
    fontSize: 10,
  },

  // Price Type Grid
  priceTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },

  priceTypeOption: {
    flex: 1,
    minWidth: '47%',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: theme.colors.border,
    alignItems: 'center',
  },

  priceTypeOptionSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight,
  },

  priceTypeLabel: {
    ...theme.typography.body2,
    fontWeight: '600',
    textAlign: 'center',
  },

  // Settings
  divider: {
    marginVertical: theme.spacing.xxl,
    backgroundColor: theme.colors.border,
    height: 1,
  },

  settingsSection: {
    marginBottom: theme.spacing.xxl,
  },

  switchContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.xl,
    marginTop: theme.spacing.lg,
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
    minHeight: 80,
  },

  footerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.lg,
    gap: theme.spacing.lg,
    minHeight: 60,
  },

  cancelButton: {
    borderColor: theme.colors.border,
    minWidth: 100,
    height: 48,
  },

  submitButton: {
    minWidth: 140,
    height: 48,
  },
});