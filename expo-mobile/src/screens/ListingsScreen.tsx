import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CompositeNavigationProp, RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { AMENITIES_OPTIONS, COLORS, UNIVERSITIES } from '../constants/theme';
import { useNearU } from '../context/NearUContext';
import { ListingCard } from '../components/ListingCard';
import { ListingsMap } from '../components/ListingsMap';
import { MainTabParamList, RootStackParamList } from '../navigation/AppNavigator';
import {
  DEFAULT_FILTERS,
  countActiveFilters,
  filterAndSortListings,
  scoreListingRecommendation,
} from '../utils/listings';
import { FilterState, SortOption } from '../types/models';

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Listings'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const SORT_OPTIONS: { key: SortOption; label: string }[] = [
  { key: 'recommended', label: 'Best Match' },
  { key: 'closest', label: 'Closest' },
  { key: 'price_asc', label: 'Lowest Price' },
  { key: 'price_desc', label: 'Highest Price' },
  { key: 'rating', label: 'Top Rated' },
  { key: 'newest', label: 'Newest' },
];

const PRICE_PRESETS = [35000, 50000, 75000, 100000];
const DISTANCE_PRESETS = [0.5, 1, 2, 5];

export function ListingsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<MainTabParamList, 'Listings'>>();
  const { user, listings, savedIds, toggleSaveListing } = useNearU();

  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [filterOpen, setFilterOpen] = useState(false);

  useEffect(() => {
    if (route.params?.initialUniversityId) {
      setFilters((prev) => ({ ...prev, universityId: route.params!.initialUniversityId! }));
    }
    if (route.params?.viewMode) {
      setViewMode(route.params.viewMode);
    }
  }, [route.params?.initialUniversityId, route.params?.viewMode]);

  const activeCount = countActiveFilters(filters);

  const filtered = useMemo(
    () => filterAndSortListings(listings, searchQuery, filters, sortBy, user?.uid, user),
    [listings, searchQuery, filters, sortBy, user],
  );

  const cycleSort = () => {
    const idx = SORT_OPTIONS.findIndex((s) => s.key === sortBy);
    setSortBy(SORT_OPTIONS[(idx + 1) % SORT_OPTIONS.length].key);
  };

  const currentSortLabel = SORT_OPTIONS.find((s) => s.key === sortBy)?.label || 'Best Match';

  const toggleAmenity = (amenity: string) => {
    setFilters((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  return (
    <View style={[styles.flex, { paddingTop: Math.max(insets.top, 8) }]}>
      <View style={styles.header}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={COLORS.mutedInk} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search listings, streets, amenities..."
            placeholderTextColor="#94A3B8"
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.mutedInk} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.controlsRow}>
          <Pressable onPress={() => setFilterOpen(true)} style={styles.controlChip}>
            <Ionicons name="options-outline" size={15} color={COLORS.deepGreen} />
            <Text style={styles.controlChipText}>
              Filters{activeCount > 0 ? ` (${activeCount})` : ''}
            </Text>
          </Pressable>

          <Pressable onPress={cycleSort} style={styles.controlChip}>
            <Ionicons name="swap-vertical" size={15} color={COLORS.deepGreen} />
            <Text style={styles.controlChipText}>{currentSortLabel}</Text>
          </Pressable>

          <View style={styles.toggleWrap}>
            <Pressable
              onPress={() => setViewMode('list')}
              style={[styles.toggleBtn, viewMode === 'list' && styles.toggleBtnActive]}
            >
              <Ionicons
                name="list"
                size={15}
                color={viewMode === 'list' ? '#fff' : COLORS.deepGreen}
              />
            </Pressable>
            <Pressable
              onPress={() => setViewMode('map')}
              style={[styles.toggleBtn, viewMode === 'map' && styles.toggleBtnActive]}
            >
              <Ionicons
                name="map"
                size={15}
                color={viewMode === 'map' ? '#fff' : COLORS.deepGreen}
              />
            </Pressable>
          </View>
        </View>

        <Text style={styles.countText}>
          {filtered.length} {filtered.length === 1 ? 'property' : 'properties'} found
        </Text>
      </View>

      {viewMode === 'map' ? (
        <View style={styles.mapWrap}>
          <ListingsMap
            listings={filtered}
            selectedUniversityId={filters.universityId}
            maxDistanceKm={filters.maxDistanceKm}
            onSelectListing={(listingId) => navigation.navigate('ListingDetail', { listingId })}
          />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.listingId}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="home-outline" size={40} color={COLORS.mutedInk} />
              <Text style={styles.emptyTitle}>No matching properties</Text>
              <Text style={styles.emptySub}>Try adjusting your search or clearing filters.</Text>
              {activeCount > 0 ? (
                <Pressable onPress={() => setFilters(DEFAULT_FILTERS)} style={styles.resetBtn}>
                  <Text style={styles.resetBtnText}>Clear all filters</Text>
                </Pressable>
              ) : null}
            </View>
          }
          renderItem={({ item }) => {
            const rec =
              sortBy === 'recommended' ? scoreListingRecommendation(item, user) : undefined;
            return (
              <ListingCard
                listing={item}
                isSaved={savedIds.includes(item.listingId)}
                onPress={() => navigation.navigate('ListingDetail', { listingId: item.listingId })}
                onToggleSave={() => toggleSaveListing(item.listingId)}
                matchScore={rec?.score}
                matchReason={rec?.reasons.join(' · ')}
              />
            );
          }}
        />
      )}

      {user?.accountType === 'landlord' ? (
        <Pressable
          onPress={() => navigation.navigate('AddListing')}
          style={styles.fab}
        >
          <Ionicons name="add" size={26} color="#fff" />
        </Pressable>
      ) : null}

      <Modal visible={filterOpen} animationType="slide" transparent onRequestClose={() => setFilterOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Advanced Filters</Text>
              <Pressable onPress={() => setFilterOpen(false)}>
                <Ionicons name="close" size={22} color={COLORS.ink} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 20 }}>
              <View style={styles.group}>
                <Text style={styles.groupLabel}>Campus</Text>
                <View style={styles.chipWrap}>
                  <Pressable
                    onPress={() => setFilters((p) => ({ ...p, universityId: 'all' }))}
                    style={[styles.chip, filters.universityId === 'all' && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, filters.universityId === 'all' && styles.chipTextActive]}>
                      All Campuses
                    </Text>
                  </Pressable>
                  {UNIVERSITIES.map((u) => (
                    <Pressable
                      key={u.uniId}
                      onPress={() => setFilters((p) => ({ ...p, universityId: u.uniId }))}
                      style={[styles.chip, filters.universityId === u.uniId && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, filters.universityId === u.uniId && styles.chipTextActive]}>
                        {u.shortName}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={styles.group}>
                <Text style={styles.groupLabel}>Max Monthly Price (JMD)</Text>
                <View style={styles.chipWrap}>
                  <Pressable
                    onPress={() => setFilters((p) => ({ ...p, maxPrice: null }))}
                    style={[styles.chip, filters.maxPrice === null && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, filters.maxPrice === null && styles.chipTextActive]}>Any</Text>
                  </Pressable>
                  {PRICE_PRESETS.map((price) => (
                    <Pressable
                      key={price}
                      onPress={() => setFilters((p) => ({ ...p, maxPrice: price }))}
                      style={[styles.chip, filters.maxPrice === price && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, filters.maxPrice === price && styles.chipTextActive]}>
                        ≤ ${price.toLocaleString()}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={styles.group}>
                <Text style={styles.groupLabel}>Max Distance from Campus</Text>
                <View style={styles.chipWrap}>
                  <Pressable
                    onPress={() => setFilters((p) => ({ ...p, maxDistanceKm: null }))}
                    style={[styles.chip, filters.maxDistanceKm === null && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, filters.maxDistanceKm === null && styles.chipTextActive]}>Any</Text>
                  </Pressable>
                  {DISTANCE_PRESETS.map((km) => (
                    <Pressable
                      key={km}
                      onPress={() => setFilters((p) => ({ ...p, maxDistanceKm: km }))}
                      style={[styles.chip, filters.maxDistanceKm === km && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, filters.maxDistanceKm === km && styles.chipTextActive]}>
                        ≤ {km} km
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={styles.group}>
                <Text style={styles.groupLabel}>Room Type</Text>
                <View style={styles.chipWrap}>
                  {['all', 'Single', 'Shared', 'Studio', 'Apartment'].map((rt) => (
                    <Pressable
                      key={rt}
                      onPress={() => setFilters((p) => ({ ...p, roomType: rt }))}
                      style={[styles.chip, filters.roomType === rt && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, filters.roomType === rt && styles.chipTextActive]}>
                        {rt === 'all' ? 'Any' : rt}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={styles.group}>
                <Text style={styles.groupLabel}>Property Type</Text>
                <View style={styles.chipWrap}>
                  {['all', 'House', 'Apartment', 'Townhouse', 'Boarding'].map((pt) => (
                    <Pressable
                      key={pt}
                      onPress={() => setFilters((p) => ({ ...p, propertyType: pt }))}
                      style={[styles.chip, filters.propertyType === pt && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, filters.propertyType === pt && styles.chipTextActive]}>
                        {pt === 'all' ? 'Any' : pt}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={styles.group}>
                <Text style={styles.groupLabel}>Room Size</Text>
                <View style={styles.chipWrap}>
                  {['all', 'Compact', 'Standard', 'Spacious'].map((rs) => (
                    <Pressable
                      key={rs}
                      onPress={() => setFilters((p) => ({ ...p, roomSize: rs }))}
                      style={[styles.chip, filters.roomSize === rs && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, filters.roomSize === rs && styles.chipTextActive]}>
                        {rs === 'all' ? 'Any' : rs}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={styles.group}>
                <Text style={styles.groupLabel}>Minimum Rating</Text>
                <View style={styles.chipWrap}>
                  {[0, 3, 4, 4.5].map((r) => (
                    <Pressable
                      key={r}
                      onPress={() => setFilters((p) => ({ ...p, minRating: r }))}
                      style={[styles.chip, filters.minRating === r && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, filters.minRating === r && styles.chipTextActive]}>
                        {r === 0 ? 'Any' : `${r}+ ★`}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={styles.group}>
                <Text style={styles.groupLabel}>Amenities</Text>
                <View style={styles.chipWrap}>
                  {AMENITIES_OPTIONS.map((a) => {
                    const selected = filters.amenities.includes(a);
                    return (
                      <Pressable
                        key={a}
                        onPress={() => toggleAmenity(a)}
                        style={[styles.chip, selected && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, selected && styles.chipTextActive]}>{a}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Available properties only</Text>
                <Switch
                  value={filters.availableOnly}
                  onValueChange={(v) => setFilters((p) => ({ ...p, availableOnly: v }))}
                  trackColor={{ false: '#CBD5E1', true: COLORS.primaryGreen }}
                />
              </View>
              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Verified listings only</Text>
                <Switch
                  value={filters.verifiedOnly}
                  onValueChange={(v) => setFilters((p) => ({ ...p, verifiedOnly: v }))}
                  trackColor={{ false: '#CBD5E1', true: COLORS.primaryGreen }}
                />
              </View>
            </ScrollView>

            <View style={styles.sheetFooter}>
              <Pressable onPress={() => setFilters(DEFAULT_FILTERS)} style={styles.clearBtn}>
                <Text style={styles.clearBtnText}>Reset</Text>
              </Pressable>
              <Pressable onPress={() => setFilterOpen(false)} style={styles.applyBtn}>
                <Text style={styles.applyBtnText}>Show {filtered.length} Results</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.background },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.ink, padding: 0 },
  controlsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  controlChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  controlChipText: { fontSize: 12, fontWeight: '700', color: COLORS.deepGreen },
  toggleWrap: {
    flexDirection: 'row',
    marginLeft: 'auto',
    backgroundColor: COLORS.background,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 2,
  },
  toggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  toggleBtnActive: { backgroundColor: COLORS.deepGreen },
  countText: { fontSize: 11, color: COLORS.mutedInk, fontWeight: '700' },
  mapWrap: { flex: 1, padding: 12 },
  listContent: { padding: 16, gap: 14, paddingBottom: 90 },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: COLORS.ink },
  emptySub: { fontSize: 13, color: COLORS.mutedInk },
  resetBtn: {
    marginTop: 6,
    backgroundColor: COLORS.primaryGreen,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  resetBtnText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 18,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.primaryGreen,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 5,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxHeight: '86%',
    padding: 16,
    gap: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sheetTitle: { fontSize: 18, fontWeight: '900', color: COLORS.ink },
  group: { gap: 8 },
  groupLabel: { fontSize: 12, fontWeight: '800', color: COLORS.ink },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  chipActive: { backgroundColor: COLORS.deepGreen, borderColor: COLORS.deepGreen },
  chipText: { fontSize: 11, fontWeight: '700', color: COLORS.ink },
  chipTextActive: { color: '#fff' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  switchLabel: { fontSize: 13, fontWeight: '700', color: COLORS.ink },
  sheetFooter: { flexDirection: 'row', gap: 10 },
  clearBtn: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  clearBtnText: { fontSize: 14, fontWeight: '700', color: COLORS.ink },
  applyBtn: {
    flex: 1,
    backgroundColor: COLORS.primaryGreen,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  applyBtnText: { color: '#fff', fontSize: 14, fontWeight: '800' },
});
