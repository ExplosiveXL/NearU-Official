import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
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

  const visibleListings = useMemo(
    () => listings.filter((l) => l.status === 'published' || l.landlordId === user?.uid),
    [listings, user?.uid],
  );

  const recommended = useMemo(() => {
    return visibleListings
      .filter((l) => l.isAvailable)
      .map((item) => ({ item, rec: scoreListingRecommendation(item, user) }))
      .sort((a, b) => b.rec.score - a.rec.score)
      .slice(0, 6);
  }, [visibleListings, user]);

  const closest = useMemo(
    () => [...visibleListings].sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 6),
    [visibleListings],
  );

  const singular = useMemo(
    () => visibleListings.filter((l) => l.roomType === 'Single' || l.roomType === 'Studio').slice(0, 6),
    [visibleListings],
  );

  const campusCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const u of UNIVERSITIES) map[u.uniId] = 0;
    for (const l of visibleListings) {
      map[l.universityId] = (map[l.universityId] || 0) + 1;
    }
    return map;
  }, [visibleListings]);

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
    <View style={styles.flex}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.hero, { paddingTop: Math.max(insets.top, 12) + 10 }]}>
          <View style={styles.topBar}>
            <NearULogo size={32} lightText />
            <Pressable onPress={() => setNotifOpen(true)} style={styles.bellBtn}>
              <Ionicons name="notifications-outline" size={21} color="#fff" />
              {unreadNotificationCount > 0 ? (
                <View style={styles.bellBadge}>
                  <Text style={styles.bellBadgeText}>
                    {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          </View>

          <Text style={styles.greeting}>
            Hey {user?.fullName.split(' ')[0] || 'there'}!
          </Text>
          <Text style={styles.heroSub}>
            {user?.accountType === 'landlord'
              ? 'Manage your verified student rentals and viewing requests.'
              : `Discover safe off-campus housing near ${user?.universityName || 'campus'}.`}
          </Text>

          <Pressable
            onPress={() => navigation.navigate('Listings')}
            style={styles.searchTrigger}
          >
            <Ionicons name="search" size={18} color={COLORS.mutedInk} />
            <Text style={styles.searchTriggerText}>Search campus, street, or amenity...</Text>
          </Pressable>
        </View>

        <View style={styles.body}>
          <View style={styles.quickRow}>
            {[
              { label: 'Map View', icon: 'map-outline' as const, onPress: () => navigation.navigate('Listings', { viewMode: 'map' }) },
              { label: 'Roommates', icon: 'people-outline' as const, onPress: () => navigation.navigate('Hub', { initialSection: 'roommates' }) },
              { label: 'Budget', icon: 'calculator-outline' as const, onPress: () => navigation.navigate('Hub', { initialSection: 'budget' }) },
              { label: 'Viewings', icon: 'calendar-outline' as const, onPress: () => navigation.navigate('Hub', { initialSection: 'viewings' }) },
              { label: 'Safety', icon: 'shield-checkmark-outline' as const, onPress: () => navigation.navigate('Hub', { initialSection: 'safety' }) },
            ].map((item) => (
              <Pressable key={item.label} onPress={item.onPress} style={styles.quickCard}>
                <View style={styles.quickIcon}>
                  <Ionicons name={item.icon} size={18} color={COLORS.deepGreen} />
                </View>
                <Text style={styles.quickLabel} numberOfLines={1}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Explore by Campus</Text>
            </View>
            <View style={styles.campusGrid}>
              {UNIVERSITIES.map((uni) => (
                <Pressable
                  key={uni.uniId}
                  onPress={() => navigation.navigate('Listings', { initialUniversityId: uni.uniId })}
                  style={styles.campusCard}
                >
                  <View style={styles.campusBadge}>
                    <Ionicons name="school" size={16} color={COLORS.deepGreen} />
                  </View>
                  <Text style={styles.campusName} numberOfLines={1}>
                    {uni.shortName}
                  </Text>
                  <Text style={styles.campusCount}>
                    {campusCounts[uni.uniId] || 0} listings
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {recommended.length > 0 ? (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Recommended for You</Text>
                <Pressable onPress={() => navigation.navigate('Listings')}>
                  <Text style={styles.seeAll}>See all</Text>
                </Pressable>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hList}
              >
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
            </View>
          ) : null}

          {closest.length > 0 ? (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Closest to Campus</Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hList}
              >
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
            </View>
          ) : null}

          {singular.length > 0 ? (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Singular Occupancy</Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hList}
              >
                {singular.map((item) => (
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
            </View>
          ) : null}

          {user?.accountType === 'landlord' ? (
            <Pressable
              onPress={() => navigation.navigate('AddListing')}
              style={styles.landlordBanner}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.landlordBannerTitle}>List a Student Property</Text>
                <Text style={styles.landlordBannerSub}>
                  Pin it on the campus map and upload photos directly from your phone.
                </Text>
              </View>
              <View style={styles.landlordPlus}>
                <Ionicons name="add" size={24} color={COLORS.deepGreen} />
              </View>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>

      <NotificationsModal
        visible={notifOpen}
        onClose={() => setNotifOpen(false)}
        onNavigateTarget={handleNotificationTarget}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.background },
  container: { flex: 1 },
  hero: {
    backgroundColor: COLORS.deepGreen,
    paddingHorizontal: 16,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    gap: 10,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeText: { color: '#fff', fontSize: 9, fontWeight: '900' },
  greeting: { fontSize: 22, fontWeight: '900', color: '#fff', marginTop: 4 },
  heroSub: { fontSize: 13, color: '#D8F3DC', fontWeight: '500' },
  searchTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginTop: 4,
  },
  searchTriggerText: { fontSize: 13, color: COLORS.mutedInk, fontWeight: '500' },
  body: { padding: 16, gap: 20 },
  quickRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  quickCard: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.softGreenBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: { fontSize: 10, fontWeight: '700', color: COLORS.ink },
  section: { gap: 10 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { fontSize: 17, fontWeight: '900', color: COLORS.ink },
  seeAll: { fontSize: 12, fontWeight: '800', color: COLORS.primaryGreen },
  campusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  campusCard: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 4,
  },
  campusBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.softGreenBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  campusName: { fontSize: 13, fontWeight: '800', color: COLORS.ink },
  campusCount: { fontSize: 11, color: COLORS.mutedInk, fontWeight: '600' },
  hList: { gap: 12, paddingRight: 4 },
  landlordBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.deepGreen,
    borderRadius: 16,
    padding: 16,
  },
  landlordBannerTitle: { fontSize: 15, fontWeight: '900', color: '#fff' },
  landlordBannerSub: { fontSize: 12, color: '#D8F3DC', marginTop: 2 },
  landlordPlus: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.accentGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
