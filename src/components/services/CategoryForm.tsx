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
    TextInput
} from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';
import type { CreateServiceCategoryData, ServiceCategory } from '../../types';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Modern theme constants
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

// Enhanced validation schema
const categorySchema = z.object({
  display_name: z
    .string()
    .min(2, 'Display name must be at least 2 characters')
    .max(50, 'Display name must not exceed 50 characters')
    .regex(/^[a-zA-Z0-9\s\-_&]+$/, 'Display name contains invalid characters'),
  name: z
    .string()
    .min(2, 'Internal name must be at least 2 characters')
    .max(30, 'Internal name must not exceed 30 characters')
    .regex(/^[a-z0-9_]+$/, 'Internal name must be lowercase, numbers, and underscores only'),
  description: z.string().max(200, 'Description must not exceed 200 characters').optional(),
  icon: z.string().optional(),
  sort_order: z.number().min(0).optional(),
  is_active: z.boolean(),
});

interface Props {
  visible: boolean;
  onDismiss: () => void;
  onSubmit: (data: CreateServiceCategoryData) => void;
  category?: ServiceCategory | null;
  isLoading?: boolean;
}

// Available icons for categories
const AVAILABLE_ICONS = [
  { name: 'sparkles-outline', label: 'Cleaning' },
  { name: 'water-outline', label: 'Deep Clean' },
  { name: 'home-outline', label: 'Home' },
  { name: 'business-outline', label: 'Office' },
  { name: 'construct-outline', label: 'Maintenance' },
  { name: 'car-outline', label: 'Vehicle' },
  { name: 'leaf-outline', label: 'Garden' },
  { name: 'trash-bin-outline', label: 'Waste' },
];

export const CategoryForm = ({ visible, onDismiss, onSubmit, category, isLoading }: Props) => {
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
  } = useForm<CreateServiceCategoryData>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      display_name: '',
      name: '',
      description: '',
      icon: 'sparkles-outline',
      sort_order: 0,
      is_active: true,
    },
    mode: 'onChange',
  });

  const watchedDisplayName = watch('display_name');
  const watchedIcon = watch('icon');

  useEffect(() => {
    if (category) {
      reset({
        display_name: category.display_name,
        name: category.name,
        description: category.description || '',
        icon: category.icon || 'sparkles-outline',
        sort_order: category.sort_order || 0,
        is_active: category.is_active,
      });
    } else {
      reset({
        display_name: '',
        name: '',
        description: '',
        icon: 'sparkles-outline',
        sort_order: 0,
        is_active: true,
      });
    }
  }, [category, reset]);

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
        // Reset animations when hidden
        slideAnim.setValue(screenHeight);
        opacityAnim.setValue(0);
      });
    }
  }, [visible, slideAnim, opacityAnim]);

  // Auto-generate internal name from display name
  useEffect(() => {
    if (watchedDisplayName && !category) {
      const internalName = watchedDisplayName
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, '_')
        .substring(0, 30);
      setValue('name', internalName, { shouldValidate: true });
    }
  }, [watchedDisplayName, setValue, category]);

  const formTitle = category ? 'Edit Category' : 'Create New Category';
  const submitText = category ? 'Update Category' : 'Create Category';

  const handleIconSelect = (iconName: string) => {
    setValue('icon', iconName, { shouldValidate: true });
  };

  const handleFormSubmit = (data: CreateServiceCategoryData) => {
    onSubmit(data);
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
                    name={(watchedIcon as any) || 'sparkles-outline'}
                    size={24}
                    color={theme.colors.primary}
                  />
                </View>
                <View style={styles.titleContainer}>
                  <Text style={[theme.typography.h3, { color: theme.colors.text }]}>
                    {formTitle}
                  </Text>
                  <Text style={[theme.typography.body2, { color: theme.colors.textSecondary }]}>
                    {category ? 'Update category details' : 'Add a new service category'}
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
                        placeholder="e.g., Deep Cleaning, Office Cleaning"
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
                        placeholder="e.g., deep_cleaning, office_cleaning"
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
                        placeholder="Brief description of the category..."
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

                {/* Icon Selection */}
                <View style={styles.fieldContainer}>
                  <Text style={styles.fieldLabel}>Category Icon</Text>
                  <View style={styles.iconGrid}>
                    {AVAILABLE_ICONS.map((icon) => (
                      <TouchableOpacity
                        key={icon.name}
                        style={[
                          styles.iconOption,
                          watchedIcon === icon.name && styles.iconOptionSelected,
                        ]}
                        onPress={() => handleIconSelect(icon.name)}
                      >
                        <Ionicons
                          name={icon.name as any}
                          size={24}
                          color={
                            watchedIcon === icon.name ? theme.colors.primary : theme.colors.textLight
                          }
                        />
                        <Text
                          style={[
                            styles.iconLabel,
                            {
                              color:
                                watchedIcon === icon.name
                                  ? theme.colors.primary
                                  : theme.colors.textSecondary,
                            },
                          ]}
                        >
                          {icon.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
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

                  {/* Sort Order */}
                  <View style={styles.fieldContainer}>
                    <Text style={styles.fieldLabel}>Sort Order</Text>
                    <Controller
                      control={control}
                      name="sort_order"
                      render={({ field: { onChange, onBlur, value } }) => (
                        <TextInput
                          mode="outlined"
                          value={value?.toString() || '0'}
                          onBlur={onBlur}
                          onChangeText={(text) => onChange(parseInt(text) || 0)}
                          placeholder="0"
                          keyboardType="numeric"
                          style={styles.textInput}
                          outlineStyle={styles.inputOutline}
                          contentStyle={styles.inputContent}
                          left={
                            <TextInput.Icon
                              icon="sort-numeric-ascending"
                              iconColor={theme.colors.textLight}
                            />
                          }
                        />
                      )}
                    />
                    <HelperText type="info">Lower numbers appear first in the list</HelperText>
                  </View>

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
                          Enable this category for use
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

            {/* Footer Actions - FUERA del ScrollView */}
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
                  icon={category ? 'pencil' : 'plus'}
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

const styles = StyleSheet.create({
  // ESTRUCTURA COMPLETAMENTE REDISEÑADA PARA SCROLL FUNCIONAL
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
    height: screenHeight * 0.85, // Altura fija para mejor control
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

  // Drag Handle
  dragHandle: {
    width: 40,
    height: 5,
    backgroundColor: theme.colors.border,
    borderRadius: 2.5,
    alignSelf: 'center',
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },

  // Header - altura fija
  header: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.borderRadius.xxl,
    borderTopRightRadius: theme.borderRadius.xxl,
    paddingTop: theme.spacing.sm,
    minHeight: 100, // Altura mínima fija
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

  // Content - estructura modificada para scroll
  scrollContent: {
    flex: 1, // Toma el espacio disponible
    backgroundColor: theme.colors.background,
  },

  scrollContentContainer: {
    flexGrow: 1,
    paddingBottom: theme.spacing.xxl, // Espacio para scroll cómodo
    minHeight: 400, // Altura mínima para forzar scroll si es necesario
  },

  formContent: {
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
  },

  fieldContainer: {
    marginBottom: theme.spacing.xl, // Más espacio entre campos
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
    paddingVertical: theme.spacing.md, // Más padding vertical
  },

  textArea: {
    minHeight: 100, // Más altura para textarea
  },

  // Icon Grid
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: theme.spacing.md,
    justifyContent: 'space-between',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },

  iconOption: {
    width: (screenWidth - theme.spacing.xl * 2 - theme.spacing.md * 3) / 4,
    height: 80, // Altura fija en lugar de aspect ratio
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 2,
    borderColor: 'transparent',
    padding: theme.spacing.sm,
  },

  iconOptionSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight,
  },

  iconLabel: {
    ...theme.typography.caption,
    marginTop: theme.spacing.xs,
    textAlign: 'center',
    fontSize: 10,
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
    minHeight: 50, // Altura mínima para mejor touch
  },

  switchText: {
    flex: 1,
    marginRight: theme.spacing.lg,
  },

  // Footer - altura fija fuera del scroll
  footer: {
    backgroundColor: theme.colors.background,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    minHeight: 80, // Altura fija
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