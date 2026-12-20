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
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 10) + 6 }]}>
        <Text style={styles.headerTitle}>Listings</Text>
        <Pressable
          onPress={() => setViewMode(viewMode === 'map' ? 'list' : 'map')}
          style={styles.mapToggleBtn}
        >
          <Ionicons name={viewMode === 'map' ? 'list' : 'map'} size={14} color={COLORS.ink} />
          <Text style={styles.mapToggleText}>{viewMode === 'map' ? 'List' : 'Map'}</Text>
        </Pressable>
      </View>

      <View style={styles.bodySurface}>
        <View style={styles.topPad}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={COLORS.mutedInk} />
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search listings, streets, amenities..."
              placeholderTextColor={COLORS.mutedInk}
            />
            {searchQuery ? (
              <Pressable onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color={COLORS.mutedInk} />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.controlsRow}>
            <Pressable
              onPress={() => setFilterOpen(true)}
              style={[styles.controlBtn, activeCount > 0 && styles.controlBtnActive]}
            >
              <Ionicons
                name="options-outline"
                size={15}
                color={activeCount > 0 ? COLORS.deepGreen : COLORS.ink}
              />
              <Text style={[styles.controlBtnText, activeCount > 0 && styles.controlBtnTextActive]}>
                Filters{activeCount > 0 ? ` (${activeCount})` : ''}
              </Text>
            </Pressable>

            <Pressable onPress={cycleSort} style={styles.controlBtn}>
              <Ionicons name="swap-vertical" size={15} color={COLORS.ink} />
              <Text style={styles.controlBtnText}>Sort: {currentSortLabel}</Text>
            </Pressable>
          </View>

          <Text style={styles.resultsMeta}>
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
                <Text style={styles.emptyText}>No matching properties found.</Text>
                {activeCount > 0 ? (
                  <Pressable onPress={() => setFilters(DEFAULT_FILTERS)} style={styles.resetInlineBtn}>
                    <Text style={styles.resetInlineText}>Clear all filters</Text>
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
            <Ionicons name="add" size={26} color="#FFFFFF" />
          </Pressable>
        ) : null}
      </View>

      <Modal visible={filterOpen} animationType="slide" transparent onRequestClose={() => setFilterOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Filters</Text>
              <Pressable onPress={() => setFilterOpen(false)}>
                <Ionicons name="close" size={22} color={COLORS.ink} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 16 }}>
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
                <Text style={styles.applyBtnText}>Apply ({filtered.length})</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.primaryGreen },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: COLORS.primaryGreen,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  mapToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.accentGold,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  mapToggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.ink,
  },
  bodySurface: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  topPad: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    height: 46,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.ink, padding: 0 },
  controlsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
    marginBottom: 12,
  },
  controlBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  controlBtnActive: {
    backgroundColor: COLORS.softGreenBg,
    borderColor: COLORS.primaryGreen,
  },
  controlBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.ink },
  controlBtnTextActive: { color: COLORS.deepGreen },
  resultsMeta: { fontSize: 12, color: COLORS.mutedInk, marginBottom: 10 },
  mapWrap: { flex: 1, paddingHorizontal: 16, paddingBottom: 16 },
  listContent: { paddingHorizontal: 16, gap: 14, paddingBottom: 90 },
  empty: { alignItems: 'center', paddingVertical: 40, gap: 10 },
  emptyText: { fontSize: 14, color: COLORS.mutedInk },
  resetInlineBtn: {
    backgroundColor: COLORS.primaryGreen,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
  },
  resetInlineText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    padding: 20,
    gap: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: COLORS.ink },
  group: { gap: 6 },
  groupLabel: { fontSize: 13, fontWeight: '700', color: COLORS.ink },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipActive: { backgroundColor: COLORS.softGreenBg, borderColor: COLORS.primaryGreen },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.ink },
  chipTextActive: { color: COLORS.deepGreen },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  switchLabel: { fontSize: 13, fontWeight: '600', color: COLORS.ink },
  sheetFooter: { flexDirection: 'row', gap: 10 },
  clearBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtnText: { fontSize: 14, fontWeight: '700', color: COLORS.ink },
  applyBtn: {
    flex: 2,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primaryGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});
