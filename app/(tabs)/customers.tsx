import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Avatar,
  Button,
  Card,
  FAB,
  Portal,
  Searchbar,
  Text,
  TouchableRipple
} from 'react-native-paper';
import { useAppDispatch, useAppSelector } from '../../src/store/hooks';
import {
  clearError,
  clearSearchResults,
  deleteCustomer,
  fetchCustomers,
  searchCustomers,
  setCurrentCustomer,
} from '../../src/store/slices/customerSlice';
import type { Customer, CustomerListParams } from '../../src/types';

// Import form components
import { DeleteConfirmationModal } from '../../src/components/common/DeleteConfirmationModal';
import { CustomerDetailModal } from '../../src/components/customers/CustomerDetailModal';
import { CustomerForm } from '../../src/components/customers/CustomerForm';

const SCREEN_DIMENSIONS = Dimensions.get('window');

// Modern theme actualizado
const theme = {
  colors: {
    primary: '#6366f1',
    primaryLight: '#e0e7ff',
    primaryDark: '#4338ca',
    secondary: '#8b5cf6',
    accent: '#f59e0b',
    background: '#f8fafc',
    surface: '#ffffff',
    surfaceVariant: '#f1f5f9',
    text: '#1e293b',
    textSecondary: '#64748b',
    textLight: '#94a3b8',
    textMuted: '#cbd5e1',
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
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 },
  borderRadius: { sm: 6, md: 12, lg: 16, xl: 20, xxl: 24 },
  typography: {
    h1: { fontSize: 28, fontWeight: '800', lineHeight: 36 },
    h2: { fontSize: 24, fontWeight: '700', lineHeight: 32 },
    h3: { fontSize: 20, fontWeight: '600', lineHeight: 28 },
    h4: { fontSize: 16, fontWeight: '600', lineHeight: 24 },
    body1: { fontSize: 16, fontWeight: '400', lineHeight: 24 },
    body2: { fontSize: 14, fontWeight: '400', lineHeight: 20 },
    caption: { fontSize: 12, fontWeight: '400', lineHeight: 16 },
  },
};

// Filter options
const FILTER_OPTIONS = [
  { value: 'all', label: 'All Customers', icon: 'people-outline' },
  { value: 'active', label: 'Active', icon: 'checkmark-circle-outline' },
  { value: 'inactive', label: 'Inactive', icon: 'close-circle-outline' },
  { value: 'has_appointments', label: 'Has Bookings', icon: 'calendar-outline' },
  { value: 'new', label: 'New This Month', icon: 'sparkles-outline' },
];

const SORT_OPTIONS = [
  { value: 'name', label: 'Name A-Z', icon: 'text-outline' },
  { value: 'created_at', label: 'Newest First', icon: 'time-outline' },
  { value: 'total_spent', label: 'Highest Spent', icon: 'trending-up-outline' },
  { value: 'total_appointments', label: 'Most Bookings', icon: 'calendar-outline' },
];

// Header Component - sin cambios
const ModernHeader = ({ 
  onSearchChange, 
  searchQuery, 
  activeFilter,
  onFilterChange,
  customerCount 
}: { 
  onSearchChange: (query: string) => void; 
  searchQuery: string;
  activeFilter: string;
  onFilterChange: (filter: string) => void;
  customerCount: number;
}) => (
  <View style={styles.headerContainer}>
    <LinearGradient 
      colors={[theme.colors.primary, theme.colors.secondary]} 
      start={{ x: 0, y: 0 }} 
      end={{ x: 1, y: 1 }} 
      style={styles.headerGradient}
    >
      <SafeAreaView>
        <View style={styles.headerContent}>
          <View style={styles.headerTitleSection}>
            <Text style={[theme.typography.h1, { color: '#ffffff' }]}>Customers</Text>
            <Text style={[theme.typography.body2, { color: 'rgba(255,255,255,0.8)', marginTop: theme.spacing.xs }]}>
              {customerCount} total customers
            </Text>
          </View>
          
          <View style={styles.searchSection}>
            <Searchbar 
              placeholder="Search by name, email, or phone..." 
              onChangeText={onSearchChange} 
              value={searchQuery} 
              style={styles.searchBar} 
              inputStyle={styles.searchInput} 
              iconColor={theme.colors.textSecondary} 
              placeholderTextColor={theme.colors.textLight} 
            />
          </View>

          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterContainer}
          >
            {FILTER_OPTIONS.map((filter) => (
              <TouchableOpacity
                key={filter.value}
                style={[
                  styles.filterPill,
                  activeFilter === filter.value && styles.filterPillActive
                ]}
                onPress={() => onFilterChange(filter.value)}
              >
                <Ionicons 
                  name={filter.icon as any} 
                  size={16} 
                  color={activeFilter === filter.value ? '#ffffff' : 'rgba(255,255,255,0.8)'} 
                />
                <Text style={[
                  styles.filterPillText,
                  { color: activeFilter === filter.value ? '#ffffff' : 'rgba(255,255,255,0.8)' }
                ]}>
                  {filter.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </SafeAreaView>
    </LinearGradient>
  </View>
);

// Customer Card Component REDISEÑADO
const CustomerCard = ({ 
  customer, 
  onEdit, 
  onDelete,
  onView 
}: { 
  customer: Customer; 
  onEdit: () => void; 
  onDelete: () => void;
  onView: () => void;
}) => {
  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  const getStatusConfig = () => {
    if (!customer.is_active) {
      return {
        color: theme.colors.error,
        backgroundColor: theme.colors.errorLight,
        label: 'Inactive',
        icon: 'close-circle' as const
      };
    }
    if (customer.stats.has_active_appointments) {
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
    switch (customer.preferred_contact) {
      case 'email': return 'mail';
      case 'phone': return 'call';
      default: return 'chatbubbles';
    }
  };

  const statusConfig = getStatusConfig();

  return (
    <Card style={[styles.customerCard, theme.shadows.medium]} elevation={0}>
      <TouchableRipple onPress={onView} rippleColor="rgba(99, 102, 241, 0.08)">
        <View style={styles.customerCardContent}>
          {/* Header con Avatar y Status */}
          <View style={styles.customerHeader}>
            <View style={styles.customerInfo}>
              <View style={styles.avatarContainer}>
                <Avatar.Text 
                  size={56} 
                  label={getInitials(customer.full_name)}
                  style={[styles.avatar, { backgroundColor: theme.colors.primary }]}
                  labelStyle={{ fontSize: 20, fontWeight: '700', color: '#ffffff' }}
                />
                <View style={[styles.statusIndicator, { backgroundColor: statusConfig.color }]} />
              </View>
              
              <View style={styles.customerDetails}>
                <Text style={[theme.typography.h4, styles.customerName]}>
                  {customer.full_name}
                </Text>
                <Text style={[theme.typography.body2, styles.customerEmail]}>
                  {customer.email}
                </Text>
                <Text style={[theme.typography.caption, styles.customerPhone]}>
                  {customer.phone}
                </Text>
              </View>
            </View>

            <View style={styles.customerMeta}>
              <View style={[styles.statusBadge, { backgroundColor: statusConfig.backgroundColor }]}>
                <Ionicons name={statusConfig.icon} size={14} color={statusConfig.color} />
                <Text style={[styles.statusText, { color: statusConfig.color }]}>
                  {statusConfig.label}
                </Text>
              </View>
              <Text style={styles.memberSince}>
                Member since {customer.member_since}
              </Text>
            </View>
          </View>

          {/* Stats Section Compacta */}
          <View style={styles.statsSection}>
            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <View style={[styles.statIcon, { backgroundColor: theme.colors.primaryLight }]}>
                  <Ionicons name="calendar" size={16} color={theme.colors.primary} />
                </View>
                <View style={styles.statTextContainer}>
                  <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                    {customer.stats.total_appointments}
                  </Text>
                  <Text style={styles.statLabel}>Bookings</Text>
                </View>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statItem}>
                <View style={[styles.statIcon, { backgroundColor: theme.colors.successLight }]}>
                  <Ionicons name="cash" size={16} color={theme.colors.success} />
                </View>
                <View style={styles.statTextContainer}>
                  <Text style={[styles.statValue, { color: theme.colors.success }]}>
                    {customer.stats.formatted_total_spent}
                  </Text>
                  <Text style={styles.statLabel}>Spent</Text>
                </View>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statItem}>
                <View style={[styles.statIcon, { backgroundColor: theme.colors.infoLight }]}>
                  <Ionicons name={getContactIcon() as any} size={16} color={theme.colors.info} />
                </View>
                <View style={styles.statTextContainer}>
                  <Text style={[styles.statValue, { color: theme.colors.info }]} numberOfLines={1}>
                    {customer.preferred_contact}
                  </Text>
                  <Text style={styles.statLabel}>Contact</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Address Section */}
          {customer.default_address && (
            <View style={styles.addressSection}>
              <View style={styles.addressIcon}>
                <Ionicons name="location" size={16} color={theme.colors.primary} />
              </View>
              <Text style={styles.addressText} numberOfLines={1}>
                {customer.default_address.short_address}
              </Text>
            </View>
          )}

          {/* Actions Section */}
          <View style={styles.customerActions}>
            <TouchableOpacity style={[styles.actionButton, styles.viewButton]} onPress={onView}>
              <Ionicons name="eye" size={18} color={theme.colors.info} />
              <Text style={[styles.actionText, { color: theme.colors.info }]}>View</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={[styles.actionButton, styles.editButton]} onPress={onEdit}>
              <Ionicons name="pencil" size={18} color={theme.colors.primary} />
              <Text style={[styles.actionText, { color: theme.colors.primary }]}>Edit</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={[styles.actionButton, styles.deleteButton]} onPress={onDelete}>
              <Ionicons name="trash" size={18} color={theme.colors.error} />
              <Text style={[styles.actionText, { color: theme.colors.error }]}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableRipple>
    </Card>
  );
};

// Empty State Component - sin cambios significativos
const EmptyState = ({ 
  icon, 
  title, 
  description, 
  actionLabel, 
  onAction,
  isSearch = false 
}: { 
  icon: React.ComponentProps<typeof Ionicons>['name']; 
  title: string; 
  description: string; 
  actionLabel?: string; 
  onAction?: () => void;
  isSearch?: boolean;
}) => (
  <View style={styles.emptyState}>
    <View style={styles.emptyStateIcon}>
      <Ionicons name={icon} size={48} color={theme.colors.textLight} />
    </View>
    <Text style={[theme.typography.h4, { color: theme.colors.textSecondary, textAlign: 'center' }]}>
      {title}
    </Text>
    <Text style={[theme.typography.body2, { color: theme.colors.textLight, textAlign: 'center', marginTop: theme.spacing.sm }]}>
      {description}
    </Text>
    {actionLabel && onAction && !isSearch && (
      <Button mode="outlined" onPress={onAction} style={{ marginTop: theme.spacing.lg }}>
        {actionLabel}
      </Button>
    )}
  </View>
);

// Main Screen Component - misma lógica, estilos actualizados
export default function CustomersScreen() {
  const dispatch = useAppDispatch();
  const { 
    customers, 
    searchResults, 
    currentCustomer, 
    pagination, 
    isLoading, 
    isSearching, 
    isSubmitting,
    error 
  } = useAppSelector(state => state.customers);
  
  // Local state
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  
  // Modal states
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [deletingCustomer, setDeletingCustomer] = useState<Customer | null>(null);

  // Debug logs temporales
  useEffect(() => {
    console.log('🎯 CustomersScreen - Redux State Updated:', {
      customersLength: customers.length,
      searchResultsLength: searchResults.length,
      pagination,
      isLoading,
      isSearching,
      error,
      displayDataLength: (searchQuery.length >= 2 ? searchResults : customers).length
    });
    
    if (customers.length > 0) {
      console.log('📋 CustomersScreen - First customer sample:', customers[0]);
    }
    
    if (error) {
      console.log('🚨 CustomersScreen - Current error:', error);
    }
  }, [customers, searchResults, pagination, isLoading, error, searchQuery]);

  // Load customers on focus
  useFocusEffect(
    useCallback(() => {
      loadCustomers();
    }, [activeFilter, sortBy])
  );

  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  const loadCustomers = async () => {
    console.log('🔄 CustomersScreen - loadCustomers called with:', { activeFilter, sortBy });
    
    const params: CustomerListParams = {
      sort_by: sortBy as any,
      sort_direction: sortBy === 'name' ? 'asc' : 'desc',
      per_page: 50,
    };

    switch (activeFilter) {
      case 'active':
        params.is_active = true;
        break;
      case 'inactive':
        params.is_active = false;
        break;
      case 'has_appointments':
        params.has_appointments = true;
        break;
      case 'new':
        const lastMonth = new Date();
        lastMonth.setMonth(lastMonth.getMonth() - 1);
        params.created_after = lastMonth.toISOString().split('T')[0];
        break;
    }

    console.log('📤 CustomersScreen - Dispatching fetchCustomers with params:', params);
    dispatch(fetchCustomers(params));
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCustomers();
    setRefreshing(false);
  };

  // Search handling with debounce
  useEffect(() => {
    if (searchQuery.length >= 2) {
      const timeoutId = setTimeout(() => {
        dispatch(searchCustomers(searchQuery));
      }, 300);
      return () => clearTimeout(timeoutId);
    } else if (searchQuery.length === 0) {
      dispatch(clearSearchResults());
    }
  }, [searchQuery, dispatch]);

  // Data to display
  const displayData = searchQuery.length >= 2 ? searchResults : customers;

  // Modal handlers
  const handleOpenCreateForm = () => {
    setEditingCustomer(null);
    setShowCreateForm(true);
  };

  const handleOpenEditForm = (customer: Customer) => {
    setEditingCustomer(customer);
    setShowEditForm(true);
  };

  const handleCloseForm = () => {
    setShowCreateForm(false);
    setShowEditForm(false);
    setEditingCustomer(null);
    dispatch(clearError());
  };

  const handleViewCustomer = (customer: Customer) => {
    dispatch(setCurrentCustomer(customer));
    setShowDetailModal(true);
  };

  const handleCloseDetail = () => {
    setShowDetailModal(false);
    dispatch(setCurrentCustomer(null));
  };

  const handleDeleteConfirm = async () => {
    if (deletingCustomer) {
      await dispatch(deleteCustomer(deletingCustomer.id));
      setDeletingCustomer(null);
    }
  };

  // Loading state
  if (isLoading && !refreshing && customers.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[theme.typography.body1, { color: theme.colors.textSecondary, marginTop: theme.spacing.lg }]}>
          Loading customers...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={theme.colors.primary} />
      
      <ModernHeader 
        onSearchChange={setSearchQuery} 
        searchQuery={searchQuery}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        customerCount={pagination?.total || 0}
      />
      
      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false} 
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh} 
            colors={[theme.colors.primary]} 
            tintColor={theme.colors.primary} 
          />
        }
      >
        {/* Sort Options */}
        {!searchQuery && (
          <View style={styles.section}>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.sortContainer}
            >
              <Text style={styles.sortLabel}>Sort by:</Text>
              {SORT_OPTIONS.map((sort) => (
                <TouchableOpacity
                  key={sort.value}
                  style={[
                    styles.sortPill,
                    sortBy === sort.value && styles.sortPillActive
                  ]}
                  onPress={() => setSortBy(sort.value)}
                >
                  <Ionicons 
                    name={sort.icon as any} 
                    size={14} 
                    color={sortBy === sort.value ? theme.colors.primary : theme.colors.textSecondary} 
                  />
                  <Text style={[
                    styles.sortPillText,
                    { color: sortBy === sort.value ? theme.colors.primary : theme.colors.textSecondary }
                  ]}>
                    {sort.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Customer List Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {searchQuery ? 'Search Results' : 'Customer Directory'}
            </Text>
            <TouchableOpacity onPress={handleOpenCreateForm} style={styles.addButton}>
              <Ionicons name="person-add" size={24} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>

          {displayData.length > 0 ? (
            <View style={styles.cardsContainer}>
              {displayData.map((customer) => (
                <CustomerCard 
                  key={customer.id} 
                  customer={customer} 
                  onEdit={() => handleOpenEditForm(customer)} 
                  onDelete={() => setDeletingCustomer(customer)}
                  onView={() => handleViewCustomer(customer)}
                />
              ))}
            </View>
          ) : (
            <EmptyState 
              icon={searchQuery ? "search-outline" : "people-outline"} 
              title={searchQuery ? "No Customers Found" : "No Customers Yet"} 
              description={
                searchQuery 
                  ? `No customers match "${searchQuery}"`
                  : "Start by adding your first customer to the system"
              }
              actionLabel={searchQuery ? undefined : "Add Customer"}
              onAction={handleOpenCreateForm}
              isSearch={!!searchQuery}
            />
          )}
        </View>
        
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating Action Button */}
      <FAB 
        icon="plus" 
        style={styles.fab} 
        onPress={handleOpenCreateForm} 
        color="#ffffff" 
        customSize={56} 
      />

      {/* Modals */}
      <Portal>
        <CustomerForm 
          visible={showCreateForm} 
          onDismiss={handleCloseForm} 
          customer={null}
          isLoading={isSubmitting} 
        />
        
        <CustomerForm 
          visible={showEditForm} 
          onDismiss={handleCloseForm} 
          customer={editingCustomer}
          isLoading={isSubmitting} 
        />
        
        <CustomerDetailModal 
          visible={showDetailModal} 
          onDismiss={handleCloseDetail}
          onEdit={(customer) => {
            handleCloseDetail();
            setTimeout(() => handleOpenEditForm(customer), 100);
          }}
        />
        
        <DeleteConfirmationModal 
          visible={!!deletingCustomer} 
          onDismiss={() => setDeletingCustomer(null)} 
          onConfirm={handleDeleteConfirm} 
          title="Delete Customer" 
          message={`Are you sure you want to delete ${deletingCustomer?.full_name}? This action cannot be undone.`}
          isLoading={isSubmitting} 
        />
      </Portal>
    </View>
  );
}

// Estilos rediseñados
const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: theme.colors.background 
  },
  
  headerContainer: { 
    zIndex: 10, 
    elevation: 8 
  },
  
  headerGradient: { 
    paddingBottom: theme.spacing.lg 
  },
  
  headerContent: { 
    paddingHorizontal: theme.spacing.lg, 
    paddingTop: theme.spacing.md 
  },
  
  headerTitleSection: { 
    marginBottom: theme.spacing.lg 
  },
  
  searchSection: { 
    marginBottom: theme.spacing.md 
  },
  
  searchBar: { 
    backgroundColor: 'rgba(255, 255, 255, 0.95)', 
    borderRadius: theme.borderRadius.lg, 
    elevation: 0,
    ...theme.shadows.small,
  },
  
  searchInput: { 
    fontSize: 16, 
    color: theme.colors.text 
  },

  filterContainer: {
    paddingRight: theme.spacing.lg,
  },

  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.xl,
    marginRight: theme.spacing.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },

  filterPillActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },

  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: theme.spacing.xs,
  },
  
  content: { 
    flex: 1 
  },
  
  section: { 
    paddingHorizontal: theme.spacing.lg, 
    paddingVertical: theme.spacing.md 
  },

  sectionHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: theme.spacing.xl
  },

  sectionTitle: {
    ...theme.typography.h3,
    color: theme.colors.text,
  },
  
  addButton: { 
    padding: theme.spacing.md, 
    borderRadius: theme.borderRadius.lg, 
    backgroundColor: theme.colors.primaryLight,
    ...theme.shadows.small,
  },

  sortContainer: {
    paddingRight: theme.spacing.lg,
    alignItems: 'center',
  },

  sortLabel: {
    ...theme.typography.body2,
    color: theme.colors.textSecondary,
    marginRight: theme.spacing.md,
    alignSelf: 'center',
  },

  sortPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.lg,
    marginRight: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },

  sortPillActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight,
  },

  sortPillText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: theme.spacing.xs,
  },
  
  cardsContainer: { 
    gap: theme.spacing.lg
  },
  
  customerCard: { 
    borderRadius: theme.borderRadius.xl, 
    backgroundColor: theme.colors.surface, 
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  
  customerCardContent: { 
    padding: theme.spacing.xl
  },
  
  customerHeader: { 
    marginBottom: theme.spacing.lg
  },
  
  customerInfo: { 
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.md,
  },

  avatarContainer: {
    position: 'relative',
    marginRight: theme.spacing.lg,
  },

  avatar: {
    ...theme.shadows.medium,
  },

  statusIndicator: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 3,
    borderColor: theme.colors.surface,
  },

  customerDetails: {
    flex: 1,
    justifyContent: 'center',
  },

  customerName: {
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },

  customerEmail: {
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },

  customerPhone: {
    color: theme.colors.textLight,
  },
  
  customerMeta: { 
    alignItems: 'flex-end' 
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.sm,
  },

  statusText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: theme.spacing.xs,
  },

  memberSince: {
    ...theme.typography.caption,
    color: theme.colors.textLight,
  },

  statsSection: {
    marginBottom: theme.spacing.lg,
  },

  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceVariant,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    ...theme.shadows.small,
  },

  statItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  statIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.sm,
  },

  statTextContainer: {
    alignItems: 'flex-start',
    flex: 1,
  },

  statValue: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 18,
  },

  statLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: theme.colors.textSecondary,
    marginTop: 1,
  },

  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: theme.colors.border,
    marginHorizontal: theme.spacing.sm,
  },

  addressSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceVariant,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.lg,
  },

  addressIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },

  addressText: {
    ...theme.typography.body2,
    color: theme.colors.text,
    flex: 1,
  },
  
  customerActions: { 
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },

  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
  },

  viewButton: {
    backgroundColor: theme.colors.infoLight,
    borderColor: theme.colors.info,
  },

  editButton: {
    backgroundColor: theme.colors.primaryLight,
    borderColor: theme.colors.primary,
  },

  deleteButton: {
    backgroundColor: theme.colors.errorLight,
    borderColor: theme.colors.error,
  },

  actionText: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: theme.spacing.sm,
  },
  
  emptyState: { 
    alignItems: 'center', 
    paddingVertical: theme.spacing.xxxl, 
    paddingHorizontal: theme.spacing.xl 
  },
  
  emptyStateIcon: { 
    width: 80, 
    height: 80, 
    borderRadius: 40, 
    backgroundColor: theme.colors.surfaceVariant, 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginBottom: theme.spacing.xl 
  },
  
  loadingContainer: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center', 
    backgroundColor: theme.colors.background 
  },
  
  fab: { 
    position: 'absolute', 
    margin: theme.spacing.lg, 
    right: 0, 
    bottom: 0, 
    backgroundColor: theme.colors.primary, 
    borderRadius: 28,
    ...theme.shadows.large,
  },
});