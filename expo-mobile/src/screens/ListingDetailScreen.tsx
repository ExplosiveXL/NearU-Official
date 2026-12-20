import React, { useMemo, useState } from 'react';
import {
  Alert,
  Dimensions,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, UNIVERSITIES, VIEWING_TIME_SLOTS } from '../constants/theme';
import { useNearU } from '../context/NearUContext';
import { AffordabilityCalculator } from '../components/AffordabilityCalculator';
import { RootStackParamList } from '../navigation/AppNavigator';
import { estimateCommute, getDirectionsUrl } from '../utils/geo';
import { VisitType } from '../types/models';

const FALLBACK_IMAGE = require('../../assets/listings/studio.jpg');
const SCREEN_WIDTH = Dimensions.get('window').width;

function datePresets(): string[] {
  const out: string[] = [];
  for (let i = 1; i <= 4; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export function ListingDetailScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ListingDetail'>>();
  const {
    user,
    listings,
    savedIds,
    reviewsByListing,
    toggleSaveListing,
    toggleListingAvailability,
    deleteListing,
    addReview,
    startOrGetConversation,
    requestViewing,
  } = useNearU();

  const listing = listings.find((l) => l.listingId === route.params.listingId);
  const reviews = useMemo(
    () => (listing ? reviewsByListing[listing.listingId] || [] : []),
    [listing, reviewsByListing],
  );

  const [showCalc, setShowCalc] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [bookOpen, setBookOpen] = useState(false);
  const presets = useMemo(datePresets, []);
  const [visitDate, setVisitDate] = useState(presets[0]);
  const [visitSlot, setVisitSlot] = useState(VIEWING_TIME_SLOTS[1]);
  const [visitType, setVisitType] = useState<VisitType>('in-person');
  const [visitNote, setVisitNote] = useState('');
  const [bookedMsg, setBookedMsg] = useState<string | null>(null);

  if (!listing) {
    return (
      <View style={[styles.emptyWrap, { paddingTop: Math.max(insets.top, 20) }]}>
        <Text style={styles.emptyTitle}>Listing not found</Text>
        <Pressable onPress={() => navigation.goBack()} style={styles.backFallback}>
          <Text style={{ color: '#fff', fontWeight: '700' }}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const isOwner = user?.uid === listing.landlordId;
  const isSaved = savedIds.includes(listing.listingId);
  const commute = estimateCommute(listing.distanceKm);
  const uni = UNIVERSITIES.find((u) => u.uniId === listing.universityId);
  const images = listing.imageUrls.length > 0 ? listing.imageUrls : [null];
  const priceLabel = `${listing.currency === 'USD' ? 'USD ' : 'JMD $'}${listing.price.toLocaleString()}/mo`;

  const handleMessage = () => {
    const convId = startOrGetConversation(listing);
    navigation.navigate('ChatThread', { conversationId: convId });
  };

  const handleBookViewing = () => {
    if (!visitDate.trim()) return;
    requestViewing({
      listing,
      date: visitDate.trim(),
      timeSlot: visitSlot,
      visitType,
      note: visitNote,
    });
    setBookOpen(false);
    setVisitNote('');
    setBookedMsg(`Viewing requested for ${visitDate} at ${visitSlot}.`);
  };

  const handleDelete = () => {
    Alert.alert('Delete listing?', 'This will permanently remove the property and its photos.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteListing(listing.listingId);
          navigation.goBack();
        },
      },
    ]);
  };

  const handleAddReview = () => {
    if (!reviewComment.trim()) return;
    addReview(listing.listingId, reviewRating, reviewComment);
    setReviewComment('');
    setReviewRating(5);
  };

  return (
    <View style={styles.flex}>
      <ScrollView style={styles.flex} contentContainerStyle={{ paddingBottom: 110 }}>
        <View style={styles.galleryWrap}>
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
            {images.map((url, idx) => (
              <Image
                key={idx}
                source={url ? { uri: url } : FALLBACK_IMAGE}
                style={styles.heroImage}
                resizeMode="cover"
              />
            ))}
          </ScrollView>

          <Pressable
            onPress={() => navigation.goBack()}
            style={[styles.overlayBtn, { top: Math.max(insets.top, 12) + 6, left: 14 }]}
          >
            <Ionicons name="arrow-back" size={20} color={COLORS.ink} />
          </Pressable>

          <Pressable
            onPress={() => toggleSaveListing(listing.listingId)}
            style={[styles.overlayBtn, { top: Math.max(insets.top, 12) + 6, right: 14 }]}
          >
            <Ionicons
              name={isSaved ? 'heart' : 'heart-outline'}
              size={20}
              color={isSaved ? COLORS.danger : COLORS.ink}
            />
          </Pressable>
        </View>

        <View style={styles.body}>
          {bookedMsg ? (
            <View style={styles.successBox}>
              <Ionicons name="checkmark-circle" size={18} color={COLORS.deepGreen} />
              <Text style={styles.successText}>{bookedMsg}</Text>
            </View>
          ) : null}

          <View style={styles.titleBlock}>
            <View style={styles.pillRow}>
              <View style={styles.pillDark}>
                <Text style={styles.pillDarkText}>{listing.roomType}</Text>
              </View>
              <View style={styles.pillSoft}>
                <Text style={styles.pillSoftText}>{listing.propertyType}</Text>
              </View>
              {listing.isVerified ? (
                <View style={styles.pillBlue}>
                  <Ionicons name="shield-checkmark" size={12} color="#fff" />
                  <Text style={styles.pillBlueText}>Verified</Text>
                </View>
              ) : null}
              {!listing.isAvailable ? (
                <View style={[styles.pillDark, { backgroundColor: COLORS.danger }]}>
                  <Text style={styles.pillDarkText}>Occupied</Text>
                </View>
              ) : null}
            </View>

            <Text style={styles.title}>{listing.title}</Text>
            <Text style={styles.address}>{listing.locationAddress}</Text>
            <View style={styles.priceRow}>
              <Text style={styles.price}>{priceLabel}</Text>
              <View style={styles.ratingBadge}>
                <Ionicons name="star" size={14} color={COLORS.accentGoldDark} />
                <Text style={styles.ratingText}>
                  {listing.reviewCount > 0
                    ? `${listing.ratingAvg.toFixed(1)} (${listing.reviewCount})`
                    : 'No reviews yet'}
                </Text>
              </View>
            </View>
          </View>

          {isOwner ? (
            <View style={styles.ownerBar}>
              <Pressable
                onPress={() => navigation.navigate('AddListing', { editListingId: listing.listingId })}
                style={styles.ownerBtn}
              >
                <Ionicons name="create-outline" size={16} color={COLORS.deepGreen} />
                <Text style={styles.ownerBtnText}>Edit</Text>
              </Pressable>
              <Pressable
                onPress={() => toggleListingAvailability(listing.listingId)}
                style={styles.ownerBtn}
              >
                <Ionicons name="swap-horizontal" size={16} color={COLORS.deepGreen} />
                <Text style={styles.ownerBtnText}>
                  {listing.isAvailable ? 'Mark Occupied' : 'Mark Available'}
                </Text>
              </Pressable>
              <Pressable onPress={handleDelete} style={[styles.ownerBtn, styles.ownerDelete]}>
                <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
                <Text style={[styles.ownerBtnText, { color: COLORS.danger }]}>Delete</Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.commuteCard}>
            <View style={styles.commuteHeader}>
              <Text style={styles.sectionTitle}>Commute to {uni?.shortName || listing.universityName}</Text>
              <Pressable onPress={() => Linking.openURL(getDirectionsUrl(listing.lat, listing.lng, uni))}>
                <Text style={styles.dirLink}>Directions</Text>
              </Pressable>
            </View>
            <View style={styles.commuteGrid}>
              <View style={styles.commuteItem}>
                <Ionicons name="walk" size={18} color={COLORS.primaryGreen} />
                <Text style={styles.commuteVal}>{commute.walkLabel}</Text>
                <Text style={styles.commuteLbl}>Walk</Text>
              </View>
              <View style={styles.commuteItem}>
                <Ionicons name="bus" size={18} color={COLORS.verifiedBlue} />
                <Text style={styles.commuteVal}>{commute.transitLabel}</Text>
                <Text style={styles.commuteLbl}>Transit</Text>
              </View>
              <View style={styles.commuteItem}>
                <Ionicons name="car" size={18} color={COLORS.deepGreen} />
                <Text style={styles.commuteVal}>{commute.driveLabel}</Text>
                <Text style={styles.commuteLbl}>Drive</Text>
              </View>
              <View style={styles.commuteItem}>
                <Ionicons name="navigate" size={18} color={COLORS.accentGoldDark} />
                <Text style={styles.commuteVal}>{listing.distanceKm.toFixed(1)} km</Text>
                <Text style={styles.commuteLbl}>Distance</Text>
              </View>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>About this property</Text>
            <Text style={styles.desc}>{listing.description}</Text>
            <View style={styles.specRow}>
              <Text style={styles.spec}>{listing.bedrooms} bed</Text>
              <Text style={styles.spec}>{listing.bathrooms} bath</Text>
              <Text style={styles.spec}>{listing.roomSize}</Text>
              <Text style={styles.spec}>{listing.availableSpaces} spaces</Text>
            </View>
          </View>

          {listing.amenities.length > 0 ? (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Amenities</Text>
              <View style={styles.amenityWrap}>
                {listing.amenities.map((a) => (
                  <View key={a} style={styles.amenityChip}>
                    <Ionicons name="checkmark-circle" size={14} color={COLORS.primaryGreen} />
                    <Text style={styles.amenityText}>{a}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.card}>
            <Pressable
              onPress={() => setShowCalc((s) => !s)}
              style={styles.calcToggle}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="calculator-outline" size={18} color={COLORS.deepGreen} />
                <Text style={styles.sectionTitle}>Estimate Monthly Cost</Text>
              </View>
              <Ionicons name={showCalc ? 'chevron-up' : 'chevron-down'} size={18} color={COLORS.ink} />
            </Pressable>
            {showCalc ? (
              <View style={{ marginTop: 10 }}>
                <AffordabilityCalculator
                  initialRent={listing.price}
                  initialBudget={user?.monthlyBudget || 60000}
                  currency={listing.currency}
                  compact
                />
              </View>
            ) : null}
          </View>

          <View style={styles.landlordCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {listing.landlordName.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.landlordName}>{listing.landlordName}</Text>
              <Text style={styles.landlordMeta}>
                Hosting {listing.landlordYearsHosting} yr{listing.landlordYearsHosting === 1 ? '' : 's'}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => navigation.navigate('MainTabs', { screen: 'Hub', params: { initialSection: 'safety' } })}
            style={styles.safetyTip}
          >
            <Ionicons name="shield-checkmark" size={18} color={COLORS.deepGreen} />
            <Text style={styles.safetyTipText}>
              Safety tip: Always view in person before sending a deposit. Tap for rental safety checklist.
            </Text>
          </Pressable>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Reviews ({reviews.length})</Text>
            <View style={styles.reviewForm}>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Pressable key={n} onPress={() => setReviewRating(n)}>
                    <Ionicons
                      name={n <= reviewRating ? 'star' : 'star-outline'}
                      size={22}
                      color={COLORS.accentGoldDark}
                    />
                  </Pressable>
                ))}
              </View>
              <TextInput
                style={styles.reviewInput}
                value={reviewComment}
                onChangeText={setReviewComment}
                placeholder="Share your experience with this property..."
                placeholderTextColor="#94A3B8"
                multiline
              />
              <Pressable onPress={handleAddReview} style={styles.reviewBtn}>
                <Text style={styles.reviewBtnText}>Post Review</Text>
              </Pressable>
            </View>

            {reviews.map((r) => (
              <View key={r.reviewId} style={styles.reviewItem}>
                <View style={styles.reviewHeader}>
                  <Text style={styles.reviewerName}>{r.reviewerName}</Text>
                  <Text style={styles.reviewStars}>{'★'.repeat(r.rating)}</Text>
                </View>
                <Text style={styles.reviewBody}>{r.comment}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {!isOwner ? (
        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          <Pressable onPress={handleMessage} style={styles.msgBtn}>
            <Ionicons name="chatbubble-ellipses-outline" size={18} color={COLORS.deepGreen} />
            <Text style={styles.msgBtnText}>Message</Text>
          </Pressable>
          <Pressable onPress={() => setBookOpen(true)} style={styles.bookBtn}>
            <Ionicons name="calendar-outline" size={18} color="#fff" />
            <Text style={styles.bookBtnText}>Book Viewing</Text>
          </Pressable>
        </View>
      ) : null}

      <Modal visible={bookOpen} animationType="slide" transparent onRequestClose={() => setBookOpen(false)}>
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Book a Viewing</Text>
              <Pressable onPress={() => setBookOpen(false)}>
                <Ionicons name="close" size={22} color={COLORS.ink} />
              </Pressable>
            </View>

            <Text style={styles.modalLabel}>Tour Type</Text>
            <View style={styles.chipRow}>
              {(['in-person', 'virtual'] as VisitType[]).map((type) => (
                <Pressable
                  key={type}
                  onPress={() => setVisitType(type)}
                  style={[styles.chip, visitType === type && styles.chipActive]}
                >
                  <Text style={[styles.chipText, visitType === type && styles.chipTextActive]}>
                    {type === 'in-person' ? 'In-Person' : 'Virtual Video Tour'}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.modalLabel}>Select Date</Text>
            <View style={styles.chipRow}>
              {presets.map((d) => (
                <Pressable
                  key={d}
                  onPress={() => setVisitDate(d)}
                  style={[styles.chip, visitDate === d && styles.chipActive]}
                >
                  <Text style={[styles.chipText, visitDate === d && styles.chipTextActive]}>{d}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              style={styles.modalInput}
              value={visitDate}
              onChangeText={setVisitDate}
              placeholder="YYYY-MM-DD"
            />

            <Text style={styles.modalLabel}>Preferred Time</Text>
            <View style={styles.chipRow}>
              {VIEWING_TIME_SLOTS.map((slot) => (
                <Pressable
                  key={slot}
                  onPress={() => setVisitSlot(slot)}
                  style={[styles.chip, visitSlot === slot && styles.chipActive]}
                >
                  <Text style={[styles.chipText, visitSlot === slot && styles.chipTextActive]}>{slot}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.modalLabel}>Optional Note</Text>
            <TextInput
              style={[styles.modalInput, { minHeight: 60 }]}
              value={visitNote}
              onChangeText={setVisitNote}
              placeholder="Questions for the landlord..."
              multiline
            />

            <Pressable onPress={handleBookViewing} style={styles.confirmBtn}>
              <Text style={styles.confirmBtnText}>Send Viewing Request</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.background },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: COLORS.ink },
  backFallback: { backgroundColor: COLORS.deepGreen, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 },
  galleryWrap: { position: 'relative' },
  heroImage: { width: SCREEN_WIDTH, height: 260, backgroundColor: '#CBD5E1' },
  overlayBtn: {
    position: 'absolute',
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { padding: 16, gap: 14 },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.softGreenBg,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.primaryGreen,
  },
  successText: { flex: 1, fontSize: 12, fontWeight: '700', color: COLORS.deepGreen },
  titleBlock: { gap: 6 },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pillDark: { backgroundColor: COLORS.ink, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  pillDarkText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  pillSoft: { backgroundColor: COLORS.softGreenBg, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  pillSoftText: { color: COLORS.deepGreen, fontSize: 10, fontWeight: '700' },
  pillBlue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.verifiedBlue,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pillBlueText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  title: { fontSize: 22, fontWeight: '900', color: COLORS.ink },
  address: { fontSize: 13, color: COLORS.mutedInk, fontWeight: '600' },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  price: { fontSize: 20, fontWeight: '900', color: COLORS.deepGreen },
  ratingBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingText: { fontSize: 13, fontWeight: '700', color: COLORS.ink },
  ownerBar: { flexDirection: 'row', gap: 8 },
  ownerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: COLORS.softGreenBg,
    borderRadius: 10,
    paddingVertical: 10,
  },
  ownerDelete: { backgroundColor: '#FEE2E2' },
  ownerBtnText: { fontSize: 11, fontWeight: '800', color: COLORS.deepGreen },
  commuteCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  commuteHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dirLink: { fontSize: 12, fontWeight: '800', color: COLORS.verifiedBlue },
  commuteGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  commuteItem: { alignItems: 'center', gap: 3, flex: 1 },
  commuteVal: { fontSize: 13, fontWeight: '800', color: COLORS.ink },
  commuteLbl: { fontSize: 10, color: COLORS.mutedInk, fontWeight: '600' },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.ink },
  desc: { fontSize: 13, color: '#334155', lineHeight: 20 },
  specRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  spec: {
    backgroundColor: COLORS.background,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.ink,
  },
  amenityWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  amenityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.background,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  amenityText: { fontSize: 11, fontWeight: '700', color: COLORS.ink },
  calcToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  landlordCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.deepGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontSize: 18, fontWeight: '900' },
  landlordName: { fontSize: 14, fontWeight: '800', color: COLORS.ink },
  landlordMeta: { fontSize: 12, color: COLORS.mutedInk },
  safetyTip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FEF9C3',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FDE047',
  },
  safetyTipText: { flex: 1, fontSize: 12, color: COLORS.ink, fontWeight: '600' },
  reviewForm: { gap: 8 },
  starsRow: { flexDirection: 'row', gap: 6 },
  reviewInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    minHeight: 62,
    color: COLORS.ink,
  },
  reviewBtn: {
    backgroundColor: COLORS.deepGreen,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  reviewBtnText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  reviewItem: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 10,
    gap: 3,
  },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  reviewerName: { fontSize: 12, fontWeight: '800', color: COLORS.ink },
  reviewStars: { fontSize: 12, color: COLORS.accentGoldDark },
  reviewBody: { fontSize: 12, color: '#334155' },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  msgBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: COLORS.deepGreen,
    borderRadius: 12,
    paddingVertical: 12,
  },
  msgBtnText: { fontSize: 14, fontWeight: '800', color: COLORS.deepGreen },
  bookBtn: {
    flex: 1.3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primaryGreen,
    borderRadius: 12,
    paddingVertical: 12,
  },
  bookBtnText: { fontSize: 14, fontWeight: '800', color: '#fff' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 16,
    gap: 10,
  },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sheetTitle: { fontSize: 18, fontWeight: '900', color: COLORS.ink },
  modalLabel: { fontSize: 12, fontWeight: '800', color: COLORS.ink, marginTop: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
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
  modalInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    color: COLORS.ink,
  },
  confirmBtn: {
    backgroundColor: COLORS.primaryGreen,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  confirmBtnText: { color: '#fff', fontSize: 14, fontWeight: '800' },
});
