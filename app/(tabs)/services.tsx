import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View
} from 'react-native';
import {
  Button,
  Card,
  Chip,
  Divider,
  FAB,
  Portal,
  Searchbar,
  Text,
  TouchableRipple,
} from 'react-native-paper';
import { useAppDispatch, useAppSelector } from '../../src/store/hooks';
import {
  createAddon,
  createCategory,
  createService,
  deleteAddon,
  deleteCategory,
  deleteService,
  fetchAllAddons,
  fetchAllCategories,
  fetchAllServices,
  updateAddon,
  updateCategory,
  updateService,
} from '../../src/store/slices/serviceSlice';
import type {
  CreateServiceAddonData,
  CreateServiceCategoryData,
  CreateServiceData,
  Service,
  ServiceAddon,
  ServiceCategory,
} from '../../src/types';

// Import standardized form components
import { DeleteConfirmationModal } from '../../src/components/common/DeleteConfirmationModal';
import { AddonForm } from '../../src/components/services/AddonForm';
import { CategoryForm } from '../../src/components/services/CategoryForm';
import { ServiceForm } from '../../src/components/services/ServiceForm';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Unified theme
const theme = {
  colors: {
    primary: '#667eea',
    secondary: '#764ba2',
    accent: '#f093fb',
    background: '#f8fafc',
    surface: '#ffffff',
    surfaceVariant: '#f1f5f9',
    text: '#1e293b',
    textSecondary: '#64748b',
    textLight: '#94a3b8',
    border: '#e2e8f0',
    success: '#10b981',
    warning: '#f59e0b',
    error: '#ef4444',
    info: '#3b82f6',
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

const ICON_MAP: { [key: string]: React.ComponentProps<typeof Ionicons>['name'] } = {
  cleaning: 'sparkles-outline',
  deep_cleaning: 'water-outline',
  move_in_out: 'home-outline',
  office_cleaning: 'business-outline',
  maintenance: 'construct-outline',
  laundry: 'shirt-outline',
  default: 'grid-outline',
};

const CATEGORY_COLORS = [
  { primary: '#667eea', secondary: '#764ba2', light: '#f0f3ff' },
  { primary: '#f093fb', secondary: '#f5576c', light: '#fef7ff' },
  { primary: '#4facfe', secondary: '#00f2fe', light: '#f0fbff' },
  { primary: '#43e97b', secondary: '#38f9d7', light: '#f0fdf9' },
  { primary: '#fa709a', secondary: '#fee140', light: '#fff8f0' },
  { primary: '#a8edea', secondary: '#fed6e3', light: '#f8fffe' },
];

// Header Component
const ModernHeader = ({ onSearchChange, searchQuery }: { onSearchChange: (query: string) => void; searchQuery: string }) => (
  <View style={styles.headerContainer}>
    <LinearGradient 
      colors={['#667eea', '#764ba2']} 
      start={{ x: 0, y: 0 }} 
      end={{ x: 1, y: 1 }} 
      style={styles.headerGradient}
    >
      <SafeAreaView>
        <View style={styles.headerContent}>
          <View style={styles.headerTitleSection}>
            <Text style={[theme.typography.h1, { color: '#ffffff' }]}>Services</Text>
            <Text style={[theme.typography.body2, { color: 'rgba(255,255,255,0.8)', marginTop: theme.spacing.xs }]}>
              Manage your service catalog
            </Text>
          </View>
          <View style={styles.searchSection}>
            <Searchbar 
              placeholder="Search services..." 
              onChangeText={onSearchChange} 
              value={searchQuery} 
              style={styles.searchBar} 
              inputStyle={styles.searchInput} 
              iconColor={theme.colors.textSecondary} 
              placeholderTextColor={theme.colors.textLight} 
            />
          </View>
        </View>
      </SafeAreaView>
    </LinearGradient>
  </View>
);

// Category Pill Component
const CategoryPill = ({ 
  category, 
  isSelected, 
  onPress, 
  onEdit, 
  onDelete, 
  colorScheme 
}: { 
  category: ServiceCategory; 
  isSelected: boolean; 
  onPress: () => void; 
  onEdit: () => void; 
  onDelete: () => void; 
  colorScheme: typeof CATEGORY_COLORS[0]; 
}) => (
  <View style={styles.categoryPillContainer}>
    <TouchableRipple 
      onPress={onPress} 
      style={[
        styles.categoryPill, 
        { backgroundColor: isSelected ? colorScheme.primary : colorScheme.light }
      ]} 
      rippleColor="rgba(0, 0, 0, 0.1)"
    >
      <View style={styles.categoryPillContent}>
        <View style={[
          styles.categoryIcon, 
          { backgroundColor: isSelected ? 'rgba(255,255,255,0.2)' : colorScheme.primary }
        ]}>
          <Ionicons 
            name={ICON_MAP[category.name] || ICON_MAP.default} 
            size={20} 
            color={'#ffffff'} 
          />
        </View>
        <Text style={[
          theme.typography.body2, 
          { 
            color: isSelected ? '#ffffff' : colorScheme.primary, 
            fontWeight: isSelected ? '600' : '500', 
            marginLeft: theme.spacing.sm 
          }
        ]}>
          {category.display_name}
        </Text>
      </View>
    </TouchableRipple>
    {isSelected && (
      <View style={styles.categoryActions}>
        <TouchableOpacity onPress={onEdit} style={styles.categoryActionBtn}>
          <Ionicons name="create-outline" size={16} color={theme.colors.textSecondary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={onDelete} style={styles.categoryActionBtn}>
          <Ionicons name="trash-outline" size={16} color={theme.colors.error} />
        </TouchableOpacity>
      </View>
    )}
  </View>
);

// Service Card Component
const ServiceCard = ({ 
  service, 
  onEdit, 
  onDelete 
}: { 
  service: Service; 
  onEdit: () => void; 
  onDelete: () => void; 
}) => (
  <Card style={styles.serviceCard} elevation={2}>
    <TouchableRipple onPress={onEdit} rippleColor="rgba(0, 0, 0, 0.05)">
      <View style={styles.serviceCardContent}>
        <View style={styles.serviceHeader}>
          <View style={styles.serviceInfo}>
            <Text style={[theme.typography.h4, { color: theme.colors.text }]}>
              {service.display_name}
            </Text>
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, marginTop: 2 }]}>
              {service.description}
            </Text>
          </View>
          <View style={styles.servicePricing}>
            <Text style={[theme.typography.h4, { color: theme.colors.primary }]}>
              ${service.base_price}
            </Text>
            <Chip 
              mode="outlined" 
              compact 
              style={styles.durationChip} 
              textStyle={styles.durationChipText}
            >
              {service.estimated_duration_minutes}min
            </Chip>
          </View>
        </View>
        <View style={styles.serviceActions}>
          <Button 
            mode="text" 
            compact 
            onPress={onEdit} 
            icon="pencil-outline" 
            textColor={theme.colors.primary}
          >
            Edit
          </Button>
          <Button 
            mode="text" 
            compact 
            onPress={onDelete} 
            icon="delete-outline" 
            textColor={theme.colors.error}
          >
            Delete
          </Button>
        </View>
      </View>
    </TouchableRipple>
  </Card>
);

// Addon Card Component
const AddonCard = ({ 
  addon, 
  onEdit, 
  onDelete 
}: { 
  addon: ServiceAddon; 
  onEdit: () => void; 
  onDelete: () => void; 
}) => (
  <Card style={styles.addonCard} elevation={1}>
    <TouchableRipple onPress={onEdit} rippleColor="rgba(0, 0, 0, 0.05)">
      <View style={styles.addonCardContent}>
        <View style={styles.addonInfo}>
          <View style={styles.addonIconContainer}>
            <Ionicons name="add-circle" size={24} color={theme.colors.accent} />
          </View>
          <View style={styles.addonDetails}>
            <Text style={[theme.typography.body1, { color: theme.colors.text, fontWeight: '600' }]}>
              {addon.display_name}
            </Text>
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
              {addon.price_type} • Max: {addon.max_quantity || '∞'}
            </Text>
          </View>
        </View>
        <View style={styles.addonPriceSection}>
          <Text style={[theme.typography.body1, { color: theme.colors.primary, fontWeight: '700' }]}>
            {addon.price_type === 'percentage' ? `${addon.price_value}%` : `$${addon.price_value}`}
          </Text>
          <View style={styles.addonActions}>
            <TouchableOpacity onPress={onEdit} style={styles.addonActionBtn}>
              <Ionicons name="pencil" size={16} color={theme.colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={onDelete} style={styles.addonActionBtn}>
              <Ionicons name="trash" size={16} color={theme.colors.error} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </TouchableRipple>
  </Card>
);

// Empty State Component
const EmptyState = ({ 
  icon, 
  title, 
  description, 
  actionLabel, 
  onAction 
}: { 
  icon: React.ComponentProps<typeof Ionicons>['name']; 
  title: string; 
  description: string; 
  actionLabel?: string; 
  onAction?: () => void; 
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
    {actionLabel && onAction && (
      <Button mode="outlined" onPress={onAction} style={{ marginTop: theme.spacing.lg }}>
        {actionLabel}
      </Button>
    )}
  </View>
);

// Tab Section Component
const TabSection = ({ 
  title, 
  count, 
  isActive, 
  onPress 
}: { 
  title: string; 
  count: number; 
  isActive: boolean; 
  onPress: () => void; 
}) => (
  <TouchableOpacity 
    style={[styles.tabButton, isActive && styles.tabButtonActive]} 
    onPress={onPress}
  >
    <Text style={[
      theme.typography.body1, 
      { 
        color: isActive ? theme.colors.primary : theme.colors.textSecondary, 
        fontWeight: isActive ? '600' : '400' 
      }
    ]}>
      {title}
    </Text>
    <View style={[
      styles.countBadge, 
      { backgroundColor: isActive ? theme.colors.primary : theme.colors.surfaceVariant }
    ]}>
      <Text style={[
        theme.typography.caption, 
        { 
          color: isActive ? '#ffffff' : theme.colors.textSecondary, 
          fontWeight: '600' 
        }
      ]}>
        {count}
      </Text>
    </View>
  </TouchableOpacity>
);

// Main Screen Component
export default function ModernServicesManagementScreen() {
  const dispatch = useAppDispatch();
  const { categories, services, addons, isLoading, isSubmitting } = useAppSelector(state => state.services);
  
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'services' | 'addons'>('services');
  
  const [modalType, setModalType] = useState<'category' | 'service' | 'addon' | null>(null);
  const [editingItem, setEditingItem] = useState<ServiceCategory | Service | ServiceAddon | null>(null);
  const [deletingItem, setDeletingItem] = useState<{ id: number; type: 'category' | 'service' | 'addon' } | null>(null);

  useEffect(() => {
    loadInitialData();
  }, [dispatch]);

  useEffect(() => {
    if (categories.length > 0 && !selectedCategory) {
      setSelectedCategory(categories[0]);
    }
  }, [categories, selectedCategory]);

  const loadInitialData = async () => {
    if (!isLoading) {
      await Promise.all([
        dispatch(fetchAllCategories()),
        dispatch(fetchAllServices()),
        dispatch(fetchAllAddons()),
      ]);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadInitialData();
    setRefreshing(false);
  };

  const filteredServices = useMemo(() => {
    let filtered = selectedCategory 
      ? services.filter(s => s.category_id === selectedCategory.id) 
      : services;
    if (searchQuery) {
      filtered = filtered.filter(service => 
        service.display_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (service.description && service.description.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }
    return filtered;
  }, [selectedCategory, services, searchQuery]);

  const filteredAddons = useMemo(() => {
    let filtered = selectedCategory 
      ? addons.filter(a => a.applies_to_category_id === selectedCategory.id || a.applies_to_category_id === null) 
      : addons;
    if (searchQuery) {
      filtered = filtered.filter(addon => 
        addon.display_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (addon.description && addon.description.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }
    return filtered;
  }, [selectedCategory, addons, searchQuery]);

  // Form handlers with automatic category detection
  const handleOpenForm = (type: 'category' | 'service' | 'addon', item: any = null) => {
    setEditingItem(item);
    setModalType(type);
  };

  const handleCloseForm = () => {
    setModalType(null);
    setEditingItem(null);
  };

  const handleOpenDeleteConfirm = (id: number, type: 'category' | 'service' | 'addon') => {
    setDeletingItem({ id, type });
  };

  const handleCloseDeleteConfirm = () => { 
    setDeletingItem(null); 
  };

  // CRUD operations
  const handleCategorySubmit = async (data: CreateServiceCategoryData) => {
    const action = editingItem 
      ? updateCategory({ id: (editingItem as ServiceCategory).id, data }) 
      : createCategory(data);
    await dispatch(action).unwrap();
    handleCloseForm();
  };
  
  const handleServiceSubmit = async (data: CreateServiceData) => {
    const action = editingItem 
      ? updateService({ id: (editingItem as Service).id, data }) 
      : createService(data);
    await dispatch(action).unwrap();
    handleCloseForm();
  };

  const handleAddonSubmit = async (data: CreateServiceAddonData) => {
    const action = editingItem 
      ? updateAddon({ id: (editingItem as ServiceAddon).id, data }) 
      : createAddon(data);
    await dispatch(action).unwrap();
    handleCloseForm();
  };
  
  const handleConfirmDelete = async () => {
    if (deletingItem) {
      switch (deletingItem.type) {
        case 'category': 
          await dispatch(deleteCategory(deletingItem.id)); 
          // Reset selected category if it was deleted
          if (selectedCategory && selectedCategory.id === deletingItem.id) {
            setSelectedCategory(categories.length > 1 ? categories[0] : null);
          }
          break;
        case 'service': 
          await dispatch(deleteService(deletingItem.id)); 
          break;
        case 'addon': 
          await dispatch(deleteAddon(deletingItem.id)); 
          break;
      }
    }
    handleCloseDeleteConfirm();
  };

  // Loading state
  if (isLoading && !refreshing && categories.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[theme.typography.body1, { color: theme.colors.textSecondary, marginTop: theme.spacing.lg }]}>
          Loading services...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#667eea" />
      <ModernHeader onSearchChange={setSearchQuery} searchQuery={searchQuery} />
      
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
        {/* Categories Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[theme.typography.h3, { color: theme.colors.text }]}>Categories</Text>
            <TouchableOpacity onPress={() => handleOpenForm('category')} style={styles.addButton}>
              <Ionicons name="add" size={24} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false} 
            contentContainerStyle={styles.categoriesContainer}
          >
            {categories.map((category, index) => (
              <CategoryPill 
                key={category.id} 
                category={category} 
                isSelected={selectedCategory?.id === category.id} 
                onPress={() => setSelectedCategory(category)} 
                onEdit={() => handleOpenForm('category', category)} 
                onDelete={() => handleOpenDeleteConfirm(category.id, 'category')} 
                colorScheme={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} 
              />
            ))}
          </ScrollView>
        </View>

        {/* Tabs */}
        <View style={styles.tabContainer}>
          <TabSection 
            title="Services" 
            count={filteredServices.length} 
            isActive={activeTab === 'services'} 
            onPress={() => setActiveTab('services')} 
          />
          <TabSection 
            title="Add-ons" 
            count={filteredAddons.length} 
            isActive={activeTab === 'addons'} 
            onPress={() => setActiveTab('addons')} 
          />
        </View>

        <Divider />

        {/* Content Section */}
        <View style={styles.section}>
          {/* Section Header with Add Button */}
          <View style={styles.sectionHeader}>
            <Text style={[theme.typography.h3, { color: theme.colors.text }]}>
              {activeTab === 'services' ? 'Services' : 'Add-ons'}
              {selectedCategory && (
                <Text style={[theme.typography.body2, { color: theme.colors.textSecondary }]}>
                  {' '}for {selectedCategory.display_name}
                </Text>
              )}
            </Text>
            <TouchableOpacity 
              onPress={() => handleOpenForm(activeTab === 'services' ? 'service' : 'addon')} 
              style={styles.addButton}
            >
              <Ionicons name="add" size={24} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>

          {activeTab === 'services' ? (
            <>
              {filteredServices.length > 0 ? (
                <View style={styles.cardsContainer}>
                  {filteredServices.map((service) => (
                    <ServiceCard 
                      key={service.id} 
                      service={service} 
                      onEdit={() => handleOpenForm('service', service)} 
                      onDelete={() => handleOpenDeleteConfirm(service.id, 'service')} 
                    />
                  ))}
                </View>
              ) : (
                <EmptyState 
                  icon="list-outline" 
                  title="No Services Found" 
                  description={
                    selectedCategory 
                      ? `No services available for ${selectedCategory.display_name}`
                      : "No services match your search criteria"
                  } 
                />
              )}
            </>
          ) : (
            <>
              {filteredAddons.length > 0 ? (
                <View style={styles.cardsContainer}>
                  {filteredAddons.map((addon) => (
                    <AddonCard 
                      key={addon.id} 
                      addon={addon} 
                      onEdit={() => handleOpenForm('addon', addon)} 
                      onDelete={() => handleOpenDeleteConfirm(addon.id, 'addon')} 
                    />
                  ))}
                </View>
              ) : (
                <EmptyState 
                  icon="add-circle-outline" 
                  title="No Add-ons Found" 
                  description={
                    selectedCategory 
                      ? `No add-ons available for ${selectedCategory.display_name}`
                      : "No add-ons match your search criteria"
                  } 
                />
              )}
            </>
          )}
        </View>
        
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Floating Action Button */}
      <FAB 
        icon="plus" 
        style={styles.fab} 
        onPress={() => handleOpenForm(activeTab === 'services' ? 'service' : 'addon')} 
        color="#ffffff" 
        customSize={56} 
      />

      {/* Modals */}
      <Portal>
        <CategoryForm 
          visible={modalType === 'category'} 
          onDismiss={handleCloseForm} 
          onSubmit={handleCategorySubmit} 
          category={editingItem as ServiceCategory | null} 
          isLoading={isSubmitting} 
        />
        
        <ServiceForm 
          visible={modalType === 'service'} 
          onDismiss={handleCloseForm} 
          onSubmit={handleServiceSubmit} 
          service={editingItem as Service | null} 
          categories={categories} 
          isLoading={isSubmitting} 
          initialCategoryId={selectedCategory?.id} // Auto-detect current category
        />
        
        <AddonForm 
          visible={modalType === 'addon'} 
          onDismiss={handleCloseForm} 
          onSubmit={handleAddonSubmit} 
          addon={editingItem as ServiceAddon | null} 
          categories={categories} 
          isLoading={isSubmitting} 
          initialCategoryId={selectedCategory?.id} // Auto-detect current category
        />
        
        <DeleteConfirmationModal 
          visible={!!deletingItem} 
          onDismiss={handleCloseDeleteConfirm} 
          onConfirm={handleConfirmDelete} 
          title={`Delete ${deletingItem?.type || ''}`} 
          message={`Are you sure you want to delete this ${deletingItem?.type}? This action cannot be undone.`} 
          isLoading={isSubmitting} 
        />
      </Portal>
    </View>
  );
}

// Styles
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
    paddingBottom: theme.spacing.xl 
  },
  
  headerContent: { 
    paddingHorizontal: theme.spacing.lg, 
    paddingTop: theme.spacing.md 
  },
  
  headerTitleSection: { 
    marginBottom: theme.spacing.xl 
  },
  
  searchSection: { 
    marginBottom: theme.spacing.sm 
  },
  
  searchBar: { 
    backgroundColor: 'rgba(255, 255, 255, 0.9)', 
    borderRadius: theme.borderRadius.md, 
    elevation: 0 
  },
  
  searchInput: { 
    fontSize: 16, 
    color: theme.colors.text 
  },
  
  content: { 
    flex: 1 
  },
  
  section: { 
    paddingHorizontal: theme.spacing.lg, 
    paddingVertical: theme.spacing.lg 
  },
  
  sectionHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: theme.spacing.lg 
  },
  
  addButton: { 
    padding: theme.spacing.sm, 
    borderRadius: theme.borderRadius.md, 
    backgroundColor: 'rgba(102, 126, 234, 0.1)' 
  },
  
  categoriesContainer: { 
    paddingRight: theme.spacing.lg 
  },
  
  categoryPillContainer: { 
    marginRight: theme.spacing.md, 
    position: 'relative' 
  },
  
  categoryPill: { 
    borderRadius: theme.borderRadius.xl, 
    paddingHorizontal: theme.spacing.lg, 
    paddingVertical: theme.spacing.md, 
    minWidth: 120 
  },
  
  categoryPillContent: { 
    flexDirection: 'row', 
    alignItems: 'center' 
  },
  
  categoryIcon: { 
    width: 32, 
    height: 32, 
    borderRadius: 16, 
    alignItems: 'center', 
    justifyContent: 'center' 
  },
  
  categoryActions: { 
    position: 'absolute', 
    top: -8, 
    right: -8, 
    flexDirection: 'row', 
    backgroundColor: theme.colors.surface, 
    borderRadius: theme.borderRadius.md, 
    padding: theme.spacing.xs, 
    elevation: 4, 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 2 }, 
    shadowOpacity: 0.1, 
    shadowRadius: 4 
  },
  
  categoryActionBtn: { 
    padding: theme.spacing.xs, 
    marginHorizontal: theme.spacing.xs 
  },
  
  tabContainer: { 
    flexDirection: 'row', 
    paddingHorizontal: theme.spacing.lg, 
    paddingVertical: theme.spacing.md, 
    backgroundColor: theme.colors.surface 
  },
  
  tabButton: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingVertical: theme.spacing.md, 
    paddingHorizontal: theme.spacing.lg, 
    marginRight: theme.spacing.lg, 
    borderRadius: theme.borderRadius.lg 
  },
  
  tabButtonActive: { 
    backgroundColor: 'rgba(102, 126, 234, 0.1)' 
  },
  
  countBadge: { 
    paddingHorizontal: theme.spacing.sm, 
    paddingVertical: 2, 
    borderRadius: theme.borderRadius.sm, 
    marginLeft: theme.spacing.sm, 
    minWidth: 24, 
    alignItems: 'center' 
  },
  
  cardsContainer: { 
    gap: theme.spacing.md 
  },
  
  serviceCard: { 
    borderRadius: theme.borderRadius.lg, 
    backgroundColor: theme.colors.surface, 
    overflow: 'hidden' 
  },
  
  serviceCardContent: { 
    padding: theme.spacing.lg 
  },
  
  serviceHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'flex-start', 
    marginBottom: theme.spacing.md 
  },
  
  serviceInfo: { 
    flex: 1, 
    marginRight: theme.spacing.md 
  },
  
  servicePricing: { 
    alignItems: 'flex-end' 
  },
  
  durationChip: { 
    backgroundColor: theme.colors.surfaceVariant, 
    marginTop: theme.spacing.xs 
  },
  
  durationChipText: { 
    fontSize: 12, 
    color: theme.colors.textSecondary 
  },
  
  serviceActions: { 
    flexDirection: 'row', 
    justifyContent: 'flex-end', 
    paddingTop: theme.spacing.md, 
    borderTopWidth: 1, 
    borderTopColor: theme.colors.border 
  },
  
  addonCard: { 
    borderRadius: theme.borderRadius.md, 
    backgroundColor: theme.colors.surface, 
    borderWidth: 1, 
    borderColor: theme.colors.border 
  },
  
  addonCardContent: { 
    padding: theme.spacing.lg, 
    flexDirection: 'row', 
    alignItems: 'center' 
  },
  
  addonInfo: { 
    flex: 1, 
    flexDirection: 'row', 
    alignItems: 'center' 
  },
  
  addonIconContainer: { 
    width: 40, 
    height: 40, 
    borderRadius: 20, 
    backgroundColor: 'rgba(240, 147, 251, 0.1)', 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginRight: theme.spacing.md 
  },
  
  addonDetails: { 
    flex: 1 
  },
  
  addonPriceSection: { 
    alignItems: 'flex-end' 
  },
  
  addonActions: { 
    flexDirection: 'row', 
    marginTop: theme.spacing.sm 
  },
  
  addonActionBtn: { 
    padding: theme.spacing.xs, 
    marginLeft: theme.spacing.sm 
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
    borderRadius: 28 
  },
});