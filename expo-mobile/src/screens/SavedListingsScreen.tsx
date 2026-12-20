import React, { useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { useNearU } from '../context/NearUContext';
import { ListingCard } from '../components/ListingCard';
import { RootStackParamList } from '../navigation/AppNavigator';
import { estimateCommute } from '../utils/geo';

export function SavedListingsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { listings, savedIds, savedNotes, setSavedNote, toggleSaveListing } = useNearU();

  const savedListings = useMemo(
    () => listings.filter((l) => savedIds.includes(l.listingId)),
    [listings, savedIds],
  );

  const compareList = savedListings.slice(0, 3);

  return (
    <View style={[styles.flex, { paddingTop: Math.max(insets.top, 8) }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Saved Properties ({savedListings.length})</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
        {savedListings.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="heart-outline" size={40} color={COLORS.mutedInk} />
            <Text style={styles.emptyTitle}>No saved homes yet</Text>
            <Text style={styles.emptySub}>Tap the heart icon on any listing to save and compare it here.</Text>
          </View>
        ) : (
          <>
            {compareList.length >= 2 ? (
              <View style={styles.compareCard}>
                <Text style={styles.compareTitle}>Side-by-Side Comparison</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.table}>
                    <View style={styles.tableCol}>
                      <Text style={styles.th}>Metric</Text>
                      <Text style={styles.tdLabel}>Monthly Rent</Text>
                      <Text style={styles.tdLabel}>Distance</Text>
                      <Text style={styles.tdLabel}>Walk Time</Text>
                      <Text style={styles.tdLabel}>Room Type</Text>
                      <Text style={styles.tdLabel}>Rating</Text>
                      <Text style={styles.tdLabel}>Amenities</Text>
                    </View>
                    {compareList.map((item) => {
                      const commute = estimateCommute(item.distanceKm);
                      return (
                        <View key={item.listingId} style={[styles.tableCol, { width: 132 }]}>
                          <Text style={styles.th} numberOfLines={1}>{item.title}</Text>
                          <Text style={styles.td}>
                            {item.currency === 'USD' ? '$' : 'JMD $'}{item.price.toLocaleString()}
                          </Text>
                          <Text style={styles.td}>{item.distanceKm.toFixed(1)} km</Text>
                          <Text style={styles.td}>{commute.walkLabel}</Text>
                          <Text style={styles.td}>{item.roomType}</Text>
                          <Text style={styles.td}>
                            {item.reviewCount > 0 ? `${item.ratingAvg.toFixed(1)} ★` : 'New'}
                          </Text>
                          <Text style={styles.td}>{item.amenities.length}</Text>
                        </View>
                      );
                    })}
                  </View>
                </ScrollView>
              </View>
            ) : null}

            {savedListings.map((item) => (
              <View key={item.listingId} style={{ gap: 6 }}>
                <ListingCard
                  listing={item}
                  isSaved
                  onPress={() => navigation.navigate('ListingDetail', { listingId: item.listingId })}
                  onToggleSave={() => toggleSaveListing(item.listingId)}
                />
                <View style={styles.noteBox}>
                  <Ionicons name="document-text-outline" size={14} color={COLORS.deepGreen} />
                  <TextInput
                    style={styles.noteInput}
                    value={savedNotes[item.listingId] || ''}
                    onChangeText={(txt) => setSavedNote(item.listingId, txt)}
                    placeholder="Add a personal note (e.g. ask about backup water)..."
                    placeholderTextColor="#94A3B8"
                  />
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 20, fontWeight: '900', color: COLORS.ink },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: COLORS.ink },
  emptySub: { fontSize: 13, color: COLORS.mutedInk, textAlign: 'center', maxWidth: 260 },
  compareCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    gap: 8,
  },
  compareTitle: { fontSize: 14, fontWeight: '800', color: COLORS.ink },
  table: { flexDirection: 'row' },
  tableCol: { width: 104, borderRightWidth: 1, borderRightColor: '#F1F5F9', paddingRight: 8, paddingLeft: 6 },
  th: { fontSize: 11, fontWeight: '900', color: COLORS.deepGreen, paddingVertical: 6 },
  tdLabel: { fontSize: 11, fontWeight: '700', color: COLORS.mutedInk, paddingVertical: 6 },
  td: { fontSize: 11, fontWeight: '700', color: COLORS.ink, paddingVertical: 6 },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  noteInput: { flex: 1, fontSize: 12, color: COLORS.ink, padding: 0 },
});
