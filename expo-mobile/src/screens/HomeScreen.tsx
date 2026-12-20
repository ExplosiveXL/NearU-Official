import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, UNIVERSITIES } from '../constants/theme';
import { useNearU } from '../context/NearUContext';
import { NearULogo } from '../components/NearULogo';
import { ListingCard } from '../components/ListingCard';
import { NotificationsModal } from '../components/NotificationsModal';
import { MainTabParamList, RootStackParamList } from '../navigation/AppNavigator';
import { scoreListingRecommendation } from '../utils/listings';
import { AppNotification } from '../types/models';

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Home'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const {
    user,
    listings,
    savedIds,
    toggleSaveListing,
    unreadNotificationCount,
  } = useNearU();
  const [notifOpen, setNotifOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedUni, setSelectedUni] = useState<string>(user?.universityId || 'all');

  const published = useMemo(
    () =>
      listings.filter((l) => {
        if (l.status !== 'published' && l.landlordId !== user?.uid) return false;
        if (selectedUni !== 'all' && l.universityId !== selectedUni) return false;
        if (search.trim()) {
          const hay = `${l.title} ${l.description} ${l.locationAddress} ${l.universityName} ${l.amenities.join(' ')}`.toLowerCase();
          return hay.includes(search.trim().toLowerCase());
        }
        return true;
      }),
    [listings, selectedUni, search, user?.uid],
  );

  const recommended = useMemo(
    () =>
      [...published]
        .map((item) => ({ item, rec: scoreListingRecommendation(item, user) }))
        .sort((a, b) => b.rec.score - a.rec.score)
        .slice(0, 6),
    [published, user],
  );

  const closest = useMemo(
    () => [...published].sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 6),
    [published],
  );

  const singleOccupancy = useMemo(
    () => published.filter((l) => l.roomType === 'Single' || l.roomType === 'Studio').slice(0, 6),
    [published],
  );

  const campusStats = useMemo(
    () =>
      UNIVERSITIES.map((uni) => {
        const items = listings.filter((l) => l.status === 'published' && l.universityId === uni.uniId);
        const avgPrice =
          items.length > 0
            ? Math.round(items.reduce((sum, l) => sum + l.price, 0) / items.length)
            : 0;
        return { uni, count: items.length, avgPrice };
      }),
    [listings],
  );

  const handleNotificationTarget = (target: NonNullable<AppNotification['target']>) => {
    if (target.kind === 'listing' && target.id) {
      navigation.navigate('ListingDetail', { listingId: target.id });
    } else if (target.kind === 'chat' && target.id) {
      navigation.navigate('ChatThread', { conversationId: target.id });
    } else if (target.kind === 'appointments') {
      navigation.navigate('Hub', { initialSection: 'viewings' });
    } else if (target.kind === 'roommates') {
      navigation.navigate('Hub', { initialSection: 'roommates' });
    } else if (target.kind === 'safety') {
      navigation.navigate('Hub', { initialSection: 'safety' });
    }
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 10) + 6 }]}>
        <NearULogo size={30} lightText />
        <View style={styles.headerActions}>
          <Pressable onPress={() => setNotifOpen(true)} style={styles.iconBtn}>
            <Ionicons name="notifications-outline" size={22} color="#FFFFFF" />
            {unreadNotificationCount > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
          <Pressable onPress={() => navigation.navigate('Profile')} style={styles.iconBtn}>
            <Ionicons name="person-circle-outline" size={25} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      <View style={styles.bodySurface}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={COLORS.mutedInk} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by address, amenity, campus, or room..."
              placeholderTextColor={COLORS.mutedInk}
              value={search}
              onChangeText={setSearch}
            />
            {search.length > 0 ? (
              <Pressable onPress={() => setSearch('')}>
                <Ionicons name="close-circle" size={18} color={COLORS.mutedInk} />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.quickRow}>
            {[
              { label: 'Roommates', icon: 'people-outline' as const, onPress: () => navigation.navigate('Hub', { initialSection: 'roommates' }) },
              { label: 'Budget Calc', icon: 'calculator-outline' as const, onPress: () => navigation.navigate('Hub', { initialSection: 'budget' }) },
              { label: 'Viewings', icon: 'calendar-outline' as const, onPress: () => navigation.navigate('Hub', { initialSection: 'viewings' }) },
              { label: 'Safety Guide', icon: 'shield-checkmark-outline' as const, onPress: () => navigation.navigate('Hub', { initialSection: 'safety' }) },
            ].map((item) => (
              <Pressable key={item.label} onPress={item.onPress} style={styles.quickBtn}>
                <Ionicons name={item.icon} size={18} color={COLORS.deepGreen} />
                <Text style={styles.quickLabel} numberOfLines={1}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={[styles.sectionHeader, { marginTop: 14 }]}>
            <Text style={styles.sectionTitle}>Explore by Campus</Text>
          </View>
          <View style={styles.campusGrid}>
            {campusStats.map(({ uni, count, avgPrice }) => (
              <Pressable
                key={uni.uniId}
                onPress={() => navigation.navigate('Listings', { initialUniversityId: uni.uniId })}
                style={[styles.campusCard, selectedUni === uni.uniId && styles.campusCardActive]}
              >
                <Text style={styles.campusTitle} numberOfLines={1}>{uni.shortName}</Text>
                <Text style={styles.campusSub}>
                  {count} {count === 1 ? 'listing' : 'listings'}
                  {avgPrice > 0 ? ` · avg $${Math.round(avgPrice / 1000)}k` : ''}
                </Text>
              </Pressable>
            ))}
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.uniBar}>
            <Pressable
              onPress={() => setSelectedUni('all')}
              style={[styles.uniBtn, selectedUni === 'all' && styles.uniBtnActive]}
            >
              <Text style={[styles.uniBtnText, selectedUni === 'all' && styles.uniBtnTextActive]}>
                All Campuses
              </Text>
            </Pressable>
            {UNIVERSITIES.map((u) => (
              <Pressable
                key={u.uniId}
                onPress={() => setSelectedUni(u.uniId)}
                style={[styles.uniBtn, selectedUni === u.uniId && styles.uniBtnActive]}
              >
                <Text style={[styles.uniBtnText, selectedUni === u.uniId && styles.uniBtnTextActive]}>
                  {u.shortName}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recommended for You</Text>
            <Pressable onPress={() => navigation.navigate('Listings')}>
              <Ionicons name="arrow-forward" size={20} color={COLORS.ink} />
            </Pressable>
          </View>
          {recommended.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
              {recommended.map(({ item, rec }) => (
                <ListingCard
                  key={item.listingId}
                  listing={item}
                  compact
                  isSaved={savedIds.includes(item.listingId)}
                  onPress={() => navigation.navigate('ListingDetail', { listingId: item.listingId })}
                  onToggleSave={() => toggleSaveListing(item.listingId)}
                  matchScore={rec.score}
                  matchReason={rec.reasons.join(' · ')}
                />
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.emptyText}>No published listings found for this campus yet.</Text>
          )}

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Houses Closest to You</Text>
            <Pressable onPress={() => navigation.navigate('Listings')}>
              <Ionicons name="arrow-forward" size={20} color={COLORS.ink} />
            </Pressable>
          </View>
          {closest.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
              {closest.map((item) => (
                <ListingCard
                  key={item.listingId}
                  listing={item}
                  compact
                  isSaved={savedIds.includes(item.listingId)}
                  onPress={() => navigation.navigate('ListingDetail', { listingId: item.listingId })}
                  onToggleSave={() => toggleSaveListing(item.listingId)}
                />
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.emptyText}>No published listings found for this campus yet.</Text>
          )}

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Singular Occupancy</Text>
            <Pressable onPress={() => navigation.navigate('Listings')}>
              <Ionicons name="arrow-forward" size={20} color={COLORS.ink} />
            </Pressable>
          </View>
          {singleOccupancy.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
              {singleOccupancy.map((item) => (
                <ListingCard
                  key={item.listingId}
                  listing={item}
                  compact
                  isSaved={savedIds.includes(item.listingId)}
                  onPress={() => navigation.navigate('ListingDetail', { listingId: item.listingId })}
                  onToggleSave={() => toggleSaveListing(item.listingId)}
                />
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.emptyText}>No single or studio listings match your current filter.</Text>
          )}
        </ScrollView>
      </View>

      <NotificationsModal
        visible={notifOpen}
        onClose={() => setNotifOpen(false)}
        onNavigateTarget={handleNotificationTarget}
      />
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
  headerActions: { flexDirection: 'row', gap: 6 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  bodySurface: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  content: {
    padding: 16,
    paddingBottom: 32,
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
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.ink,
    padding: 0,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  quickBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 12,
    backgroundColor: COLORS.softGreenBg,
    borderWidth: 1,
    borderColor: 'rgba(56, 176, 0, 0.22)',
  },
  quickLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.deepGreen,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.ink,
  },
  campusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  campusCard: {
    width: '48.5%',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  campusCardActive: {
    borderColor: COLORS.primaryGreen,
    backgroundColor: COLORS.softGreenBg,
  },
  campusTitle: { fontSize: 13, fontWeight: '700', color: COLORS.ink },
  campusSub: { fontSize: 11, color: COLORS.mutedInk, marginTop: 2 },
  uniBar: {
    gap: 8,
    paddingTop: 14,
    paddingBottom: 6,
  },
  uniBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  uniBtnActive: {
    backgroundColor: COLORS.deepGreen,
    borderColor: COLORS.deepGreen,
  },
  uniBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.ink },
  uniBtnTextActive: { color: '#FFFFFF' },
  carousel: { gap: 12, paddingBottom: 6 },
  emptyText: {
    textAlign: 'center',
    marginTop: 12,
    color: COLORS.mutedInk,
    fontSize: 14,
  },
});
