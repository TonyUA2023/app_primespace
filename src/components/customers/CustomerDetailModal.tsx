import { Ionicons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import {
  Animated,
  Dimensions,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Avatar,
  Card,
  Chip,
  Divider,
  Portal,
  Surface,
  Text
} from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppSelector } from '../../../src/store/hooks';
import type { Customer } from '../../../src/types';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Tema mejorado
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

interface Props {
  visible: boolean;
  onDismiss: () => void;
  onEdit?: (customer: Customer) => void;
}

export const CustomerDetailModal = ({ visible, onDismiss, onEdit }: Props) => {
  const insets = useSafeAreaInsets();
  const { currentCustomer } = useAppSelector(state => state.customers);
  
  const slideAnim = React.useRef(new Animated.Value(screenHeight)).current;
  const opacityAnim = React.useRef(new Animated.Value(0)).current;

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
      ]).start();
    }
  }, [visible, slideAnim, opacityAnim]);

  if (!visible || !currentCustomer) return null;

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  const getStatusConfig = () => {
    if (!currentCustomer.is_active) {
      return {
        color: theme.colors.error,
        backgroundColor: theme.colors.errorLight,
        label: 'Inactive',
        icon: 'close-circle' as const
      };
    }
    if (currentCustomer.stats.has_active_appointments) {
      return {
        color: theme.colors.success,
        backgroundColor: theme.colors.successLight,
        label: 'Active Bookings',
        icon: 'checkmark-circle' as const
      };
    }
    return {
      color: theme.colors.warning,
      backgroundColor: theme.colors.warningLight,
      label: 'No Current Bookings',
      icon: 'time' as const
    };
  };

  const getContactIcon = () => {
    switch (currentCustomer.preferred_contact) {
      case 'email': return 'mail';
      case 'phone': return 'call';
      default: return 'chatbubbles';
    }
  };

  const statusConfig = getStatusConfig();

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

          {/* Header Mejorado */}
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <View style={styles.customerHeaderInfo}>
                <View style={styles.avatarContainer}>
                  <Avatar.Text 
                    size={64} 
                    label={getInitials(currentCustomer.full_name)}
                    style={[styles.avatar, { backgroundColor: theme.colors.primary }]}
                    labelStyle={{ fontSize: 24, fontWeight: '700', color: '#ffffff' }}
                  />
                  <View style={[styles.statusIndicator, { backgroundColor: statusConfig.color }]} />
                </View>
                
                <View style={styles.customerHeaderDetails}>
                  <Text style={[theme.typography.h2, { color: theme.colors.text }]}>
                    {currentCustomer.full_name}
                  </Text>
                  <View style={[styles.statusBadge, { backgroundColor: statusConfig.backgroundColor }]}>
                    <Ionicons name={statusConfig.icon} size={14} color={statusConfig.color} />
                    <Text style={[styles.statusText, { color: statusConfig.color }]}>
                      {statusConfig.label}
                    </Text>
                  </View>
                  <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 4 }]}>
                    Member since {currentCustomer.member_since}
                  </Text>
                </View>
              </View>
              <TouchableOpacity onPress={onDismiss} style={styles.closeButton}>
                <Ionicons name="close" size={24} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            style={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContentContainer}
          >
            {/* Stats Cards Mejoradas */}
            <View style={styles.statsContainer}>
              <Card style={[styles.statCard, theme.shadows.medium]} elevation={0}>
                <View style={styles.statCardContent}>
                  <View style={[styles.statIcon, { backgroundColor: theme.colors.primaryLight }]}>
                    <Ionicons name="calendar" size={28} color={theme.colors.primary} />
                  </View>
                  <Text style={[theme.typography.h3, { color: theme.colors.primary }]}>
                    {currentCustomer.stats.total_appointments}
                  </Text>
                  <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                    Total Bookings
                  </Text>
                </View>
              </Card>

              <Card style={[styles.statCard, theme.shadows.medium]} elevation={0}>
                <View style={styles.statCardContent}>
                  <View style={[styles.statIcon, { backgroundColor: theme.colors.successLight }]}>
                    <Ionicons name="cash" size={28} color={theme.colors.success} />
                  </View>
                  <Text style={[theme.typography.h3, { color: theme.colors.success }]}>
                    {currentCustomer.stats.formatted_total_spent}
                  </Text>
                  <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                    Total Spent
                  </Text>
                </View>
              </Card>
            </View>

            {/* Contact Information */}
            <Card style={[styles.sectionCard, theme.shadows.small]} elevation={0}>
              <View style={styles.sectionHeader}>
                <View style={[styles.sectionIcon, { backgroundColor: theme.colors.primaryLight }]}>
                  <Ionicons name="person" size={20} color={theme.colors.primary} />
                </View>
                <Text style={[theme.typography.h4, { color: theme.colors.text }]}>
                  Contact Information
                </Text>
              </View>
              
              <View style={styles.contactRow}>
                <View style={styles.contactItem}>
                  <Ionicons name="mail" size={18} color={theme.colors.textSecondary} />
                  <Text style={[theme.typography.body2, { color: theme.colors.textSecondary, marginLeft: 8 }]}>
                    Email
                  </Text>
                </View>
                <Text style={[theme.typography.body1, { color: theme.colors.text }]}>
                  {currentCustomer.email}
                </Text>
              </View>

              <View style={styles.contactRow}>
                <View style={styles.contactItem}>
                  <Ionicons name="call" size={18} color={theme.colors.textSecondary} />
                  <Text style={[theme.typography.body2, { color: theme.colors.textSecondary, marginLeft: 8 }]}>
                    Phone
                  </Text>
                </View>
                <Text style={[theme.typography.body1, { color: theme.colors.text }]}>
                  {currentCustomer.phone}
                </Text>
              </View>

              <View style={styles.contactRow}>
                <View style={styles.contactItem}>
                  <Ionicons name={getContactIcon() as any} size={18} color={theme.colors.textSecondary} />
                  <Text style={[theme.typography.body2, { color: theme.colors.textSecondary, marginLeft: 8 }]}>
                    Preferred Contact
                  </Text>
                </View>
                <Text style={[theme.typography.body1, { color: theme.colors.text, textTransform: 'capitalize' }]}>
                  {currentCustomer.preferred_contact}
                </Text>
              </View>
            </Card>

            {/* Default Address */}
            {currentCustomer.default_address && (
              <Card style={[styles.sectionCard, theme.shadows.small]} elevation={0}>
                <View style={styles.sectionHeader}>
                  <View style={[styles.sectionIcon, { backgroundColor: theme.colors.infoLight }]}>
                    <Ionicons name="location" size={20} color={theme.colors.info} />
                  </View>
                  <Text style={[theme.typography.h4, { color: theme.colors.text }]}>
                    Default Address
                  </Text>
                </View>
                
                <View style={styles.addressContent}>
                  <Text style={[theme.typography.body1, { color: theme.colors.text, marginBottom: 4 }]}>
                    {currentCustomer.default_address.address_line_1}
                  </Text>
                  {currentCustomer.default_address.address_line_2 && (
                    <Text style={[theme.typography.body1, { color: theme.colors.text, marginBottom: 4 }]}>
                      {currentCustomer.default_address.address_line_2}
                    </Text>
                  )}
                  <Text style={[theme.typography.body2, { color: theme.colors.textSecondary }]}>
                    {currentCustomer.default_address.city}, {currentCustomer.default_address.state} {currentCustomer.default_address.zip_code}
                  </Text>
                  
                  {currentCustomer.default_address.access_instructions && (
                    <View style={styles.instructionsContainer}>
                      <Text style={[theme.typography.body2, { color: theme.colors.textSecondary, marginBottom: 8 }]}>
                        Access Instructions:
                      </Text>
                      <Text style={[theme.typography.body2, { color: theme.colors.text }]}>
                        {currentCustomer.default_address.access_instructions}
                      </Text>
                    </View>
                  )}
                </View>
              </Card>
            )}

            {/* All Addresses */}
            {currentCustomer.addresses && currentCustomer.addresses.length > 1 && (
              <Card style={[styles.sectionCard, theme.shadows.small]} elevation={0}>
                <View style={styles.sectionHeader}>
                  <View style={[styles.sectionIcon, { backgroundColor: theme.colors.warningLight }]}>
                    <Ionicons name="list" size={20} color={theme.colors.warning} />
                  </View>
                  <Text style={[theme.typography.h4, { color: theme.colors.text }]}>
                    All Addresses ({currentCustomer.addresses.length})
                  </Text>
                </View>
                
                {currentCustomer.addresses.map((address, index) => (
                  <View key={address.id}>
                    <View style={styles.addressItem}>
                      <View style={styles.addressItemHeader}>
                        <Text style={[theme.typography.body1, { color: theme.colors.text, flex: 1 }]}>
                          {address.short_address}
                        </Text>
                        {address.is_default && (
                          <Chip 
                            mode="outlined" 
                            compact 
                            style={[styles.defaultChip, { borderColor: theme.colors.success }]}
                            textStyle={{ color: theme.colors.success, fontSize: 11 }}
                          >
                            Default
                          </Chip>
                        )}
                      </View>
                    </View>
                    {index < currentCustomer.addresses!.length - 1 && (
                      <Divider style={styles.addressDivider} />
                    )}
                  </View>
                ))}
              </Card>
            )}

            <View style={{ height: 20 }} />
          </ScrollView>

          {/* Footer Actions Mejorado */}
          <Surface
            style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}
            elevation={8}
          >
            <View style={styles.footerContent}>
              <TouchableOpacity style={styles.closeFooterButton} onPress={onDismiss}>
                <Text style={styles.closeButtonText}>Close</Text>
              </TouchableOpacity>
              
              {onEdit && (
                <TouchableOpacity 
                  style={styles.editFooterButton} 
                  onPress={() => onEdit(currentCustomer)}
                >
                  <Ionicons name="pencil" size={18} color="#ffffff" />
                  <Text style={styles.editButtonText}>Edit Customer</Text>
                </TouchableOpacity>
              )}
            </View>
          </Surface>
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
    height: screenHeight * 0.85,
    ...theme.shadows.large,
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
  },

  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.xl,
  },

  customerHeaderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  avatarContainer: {
    position: 'relative',
    marginRight: theme.spacing.xl,
  },

  avatar: {
    ...theme.shadows.medium,
  },

  statusIndicator: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 3,
    borderColor: theme.colors.surface,
  },

  customerHeaderDetails: {
    flex: 1,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.lg,
    marginTop: theme.spacing.sm,
    alignSelf: 'flex-start',
  },

  statusText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: theme.spacing.xs,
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
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.xl,
  },

  statsContainer: {
    flexDirection: 'row',
    gap: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
  },

  statCard: {
    flex: 1,
    borderRadius: theme.borderRadius.xl,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },

  statCardContent: {
    padding: theme.spacing.xl,
    alignItems: 'center',
  },

  statIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.lg,
  },

  sectionCard: {
    borderRadius: theme.borderRadius.xl,
    backgroundColor: theme.colors.surface,
    marginBottom: theme.spacing.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },

  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },

  contactRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },

  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  addressContent: {
    padding: theme.spacing.xl,
  },

  instructionsContainer: {
    marginTop: theme.spacing.lg,
    padding: theme.spacing.lg,
    backgroundColor: theme.colors.surfaceVariant,
    borderRadius: theme.borderRadius.lg,
  },

  addressItem: {
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.lg,
  },

  addressItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  defaultChip: {
    borderWidth: 1,
  },

  addressDivider: {
    backgroundColor: theme.colors.border,
    height: 1,
    marginHorizontal: theme.spacing.xl,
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

  closeFooterButton: {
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

  closeButtonText: {
    ...theme.typography.body1,
    color: theme.colors.textSecondary,
    fontWeight: '600',
  },

  editFooterButton: {
    flex: 1,
    height: 52,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: theme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.medium,
  },

  editButtonText: {
    ...theme.typography.body1,
    color: '#ffffff',
    fontWeight: '600',
    marginLeft: theme.spacing.sm,
  },
});