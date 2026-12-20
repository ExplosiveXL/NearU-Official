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
const CONTENT_WIDTH = Dimensions.get('window').width - 32;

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
      <View style={[styles.screen, { paddingTop: Math.max(insets.top, 20), alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '700' }}>Listing not found</Text>
        <Pressable onPress={() => navigation.goBack()} style={[styles.msgBtn, { marginTop: 12 }]}>
          <Text style={styles.msgBtnText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const isOwner = user?.uid === listing.landlordId;
  const isSaved = savedIds.includes(listing.listingId);
  const commute = estimateCommute(listing.distanceKm);
  const uni = UNIVERSITIES.find((u) => u.uniId === listing.universityId);
  const images = listing.imageUrls.length > 0 ? listing.imageUrls : [null];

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
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 10) + 6 }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {listing.title}
        </Text>
        <Pressable onPress={() => toggleSaveListing(listing.listingId)} style={styles.iconBtn}>
          <Ionicons
            name={isSaved ? 'heart' : 'heart-outline'}
            size={22}
            color={isSaved ? COLORS.accentGold : '#FFFFFF'}
          />
        </Pressable>
      </View>

      <View style={styles.bodySurface}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={styles.gallery}>
            {images.map((url, idx) => (
              <Image
                key={idx}
                source={url ? { uri: url } : FALLBACK_IMAGE}
                style={styles.heroImage}
                resizeMode="cover"
              />
            ))}
          </ScrollView>

          {bookedMsg ? <Text style={styles.successToast}>{bookedMsg}</Text> : null}

          <View style={styles.titleRow}>
            <Text style={styles.title}>{listing.title}</Text>
            {listing.isVerified ? (
              <Ionicons name="checkmark-circle" size={20} color={COLORS.verifiedBlue} />
            ) : null}
          </View>
          <Text style={styles.meta}>
            {listing.roomType} · {listing.propertyType} · {listing.bedrooms} bed · {listing.bathrooms} bath · {listing.roomSize}
          </Text>
          <Text style={styles.address}>{listing.locationAddress}</Text>

          {isOwner ? (
            <View style={styles.ownerBar}>
              <Pressable
                onPress={() => navigation.navigate('AddListing', { editListingId: listing.listingId })}
                style={styles.ownerBtn}
              >
                <Text style={styles.ownerBtnText}>Edit</Text>
              </Pressable>
              <Pressable
                onPress={() => toggleListingAvailability(listing.listingId)}
                style={styles.ownerBtn}
              >
                <Text style={styles.ownerBtnText}>
                  {listing.isAvailable ? 'Mark Occupied' : 'Mark Available'}
                </Text>
              </Pressable>
              <Pressable onPress={handleDelete} style={[styles.ownerBtn, styles.ownerDanger]}>
                <Text style={[styles.ownerBtnText, { color: COLORS.danger }]}>Delete</Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.commuteCard}>
            <View style={styles.commuteRow}>
              <View style={styles.commuteItem}>
                <Ionicons name="walk" size={18} color={COLORS.deepGreen} />
                <View>
                  <Text style={styles.commuteVal}>{commute.walkLabel}</Text>
                  <Text style={styles.commuteLbl}>Walk</Text>
                </View>
              </View>
              <View style={styles.commuteItem}>
                <Ionicons name="bus" size={18} color={COLORS.deepGreen} />
                <View>
                  <Text style={styles.commuteVal}>{commute.transitLabel}</Text>
                  <Text style={styles.commuteLbl}>Transit</Text>
                </View>
              </View>
              <View style={styles.commuteItem}>
                <Ionicons name="car" size={18} color={COLORS.deepGreen} />
                <View>
                  <Text style={styles.commuteVal}>{commute.driveLabel}</Text>
                  <Text style={styles.commuteLbl}>Drive</Text>
                </View>
              </View>
            </View>
            <Pressable
              onPress={() => Linking.openURL(getDirectionsUrl(listing.lat, listing.lng, uni))}
              style={styles.dirLinkWrap}
            >
              <Ionicons name="navigate-outline" size={14} color={COLORS.deepGreen} />
              <Text style={styles.dirLink}>
                Open walking directions to {uni?.shortName || 'campus'} ({listing.distanceKm.toFixed(1)} km)
              </Text>
            </Pressable>
          </View>

          <Text style={styles.description}>{listing.description}</Text>

          {listing.amenities.length > 0 ? (
            <>
              <Text style={styles.sectionTitle}>Amenities</Text>
              <View style={styles.amenityWrap}>
                {listing.amenities.map((a) => (
                  <View key={a} style={styles.amenityBadge}>
                    <Text style={styles.amenityText}>{a}</Text>
                  </View>
                ))}
              </View>
            </>
          ) : null}

          <Pressable onPress={() => setShowCalc((s) => !s)} style={styles.toolToggleBtn}>
            <Ionicons name="calculator-outline" size={16} color={COLORS.ink} />
            <Text style={styles.toolToggleText}>
              {showCalc ? 'Hide Affordability Calculator' : 'Estimate Monthly Cost & Split Rent'}
            </Text>
          </Pressable>
          {showCalc ? (
            <View style={{ marginBottom: 14 }}>
              <AffordabilityCalculator
                initialRent={listing.price}
                initialBudget={user?.monthlyBudget || 60000}
                currency={listing.currency}
                compact
              />
            </View>
          ) : null}

          <Pressable
            onPress={() => navigation.navigate('MainTabs', { screen: 'Hub', params: { initialSection: 'safety' } })}
            style={styles.safetyTip}
          >
            <Ionicons name="shield-checkmark-outline" size={18} color={COLORS.deepGreen} />
            <Text style={styles.safetyTipText}>
              Never send a deposit before viewing. View our rental safety guide →
            </Text>
          </Pressable>

          <View style={styles.landlordBox}>
            <Text style={styles.landlordName}>{listing.landlordName}</Text>
            <Text style={styles.landlordSub}>
              Hosting {listing.landlordYearsHosting} yr{listing.landlordYearsHosting === 1 ? '' : 's'}
            </Text>
          </View>

          <Text style={styles.sectionTitle}>
            Reviews ({listing.reviewCount > 0 ? `${listing.ratingAvg.toFixed(1)} ★ · ` : ''}{reviews.length})
          </Text>
          <View style={styles.reviewComposer}>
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
              placeholder="Write a review..."
              placeholderTextColor={COLORS.mutedInk}
              multiline
            />
            <Pressable onPress={handleAddReview} style={styles.reviewSubmitBtn}>
              <Text style={styles.reviewSubmitText}>Submit Review</Text>
            </Pressable>
          </View>

          {reviews.map((r) => (
            <View key={r.reviewId} style={styles.reviewItem}>
              <View style={styles.reviewTop}>
                <Text style={styles.reviewerName}>{r.reviewerName}</Text>
                <Text style={styles.reviewStars}>{'★'.repeat(r.rating)}</Text>
              </View>
              <Text style={styles.reviewComment}>{r.comment}</Text>
            </View>
          ))}
        </ScrollView>

        {!isOwner ? (
          <View style={[styles.bottomCta, { paddingBottom: Math.max(insets.bottom, 10) }]}>
            <View>
              <Text style={styles.ctaPrice}>
                ${listing.price.toLocaleString()} {listing.currency}
              </Text>
              <Text style={styles.ctaSub}>per month</Text>
            </View>
            <View style={styles.ctaButtons}>
              <Pressable onPress={handleMessage} style={styles.msgBtn}>
                <Text style={styles.msgBtnText}>Message</Text>
              </Pressable>
              <Pressable onPress={() => setBookOpen(true)} style={styles.reserveBtn}>
                <Text style={styles.reserveBtnText}>Book Viewing</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>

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
  screen: { flex: 1, backgroundColor: COLORS.primaryGreen },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingBottom: 12,
    backgroundColor: COLORS.primaryGreen,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginHorizontal: 8,
  },
  bodySurface: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  content: {
    padding: 16,
    paddingBottom: 110,
  },
  gallery: { marginBottom: 14, borderRadius: 18, overflow: 'hidden' },
  heroImage: { width: CONTENT_WIDTH, height: 260, borderRadius: 18, backgroundColor: '#CBD5E1' },
  successToast: {
    color: COLORS.primaryGreen,
    fontWeight: '700',
    fontSize: 13,
    marginBottom: 10,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  title: { flex: 1, fontSize: 20, fontWeight: '800', color: COLORS.ink },
  meta: { marginTop: 4, fontSize: 13, color: COLORS.deepGreen, fontWeight: '600' },
  address: { marginTop: 2, marginBottom: 10, fontSize: 13, color: COLORS.mutedInk },
  ownerBar: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  ownerBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  ownerDanger: { borderColor: COLORS.danger },
  ownerBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.ink },
  commuteCard: {
    backgroundColor: COLORS.softGreenBg,
    borderWidth: 1,
    borderColor: 'rgba(56, 176, 0, 0.25)',
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
  },
  commuteRow: { flexDirection: 'row', justifyContent: 'space-between' },
  commuteItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  commuteVal: { fontSize: 13, fontWeight: '800', color: COLORS.ink },
  commuteLbl: { fontSize: 11, color: COLORS.mutedInk },
  dirLinkWrap: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 10 },
  dirLink: { fontSize: 12, fontWeight: '700', color: COLORS.deepGreen, textDecorationLine: 'underline' },
  description: { fontSize: 14, color: COLORS.ink, lineHeight: 20, marginBottom: 16 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.ink, marginTop: 6, marginBottom: 8 },
  amenityWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  amenityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  amenityText: { fontSize: 12, fontWeight: '600', color: COLORS.ink },
  toolToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: COLORS.accentGold,
    marginBottom: 12,
  },
  toolToggleText: { fontSize: 13, fontWeight: '700', color: COLORS.ink },
  safetyTip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    backgroundColor: COLORS.softGreenBg,
    marginBottom: 14,
  },
  safetyTipText: { flex: 1, fontSize: 12, fontWeight: '600', color: COLORS.deepGreen },
  landlordBox: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  landlordName: { fontSize: 15, fontWeight: '700', color: COLORS.ink },
  landlordSub: { fontSize: 12, color: COLORS.mutedInk, marginTop: 2 },
  reviewComposer: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
    gap: 8,
  },
  starsRow: { flexDirection: 'row', gap: 6 },
  reviewInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    minHeight: 56,
    color: COLORS.ink,
  },
  reviewSubmitBtn: {
    backgroundColor: COLORS.ink,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  reviewSubmitText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  reviewItem: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  reviewTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  reviewerName: { fontWeight: '700', fontSize: 13, color: COLORS.ink },
  reviewStars: { color: COLORS.accentGoldDark, fontSize: 13 },
  reviewComment: { fontSize: 13, color: COLORS.mutedInk, lineHeight: 19 },
  bottomCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  ctaPrice: { fontSize: 17, fontWeight: '800', color: COLORS.ink },
  ctaSub: { fontSize: 11, color: COLORS.mutedInk },
  ctaButtons: { flexDirection: 'row', gap: 8 },
  msgBtn: {
    paddingHorizontal: 16,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.accentGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  msgBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.ink },
  reserveBtn: {
    paddingHorizontal: 18,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primaryGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reserveBtnText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 10,
  },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: COLORS.ink },
  modalLabel: { fontSize: 13, fontWeight: '700', color: COLORS.ink, marginTop: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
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
  modalInput: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 10,
    fontSize: 13,
    color: COLORS.ink,
  },
  confirmBtn: {
    backgroundColor: COLORS.primaryGreen,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  confirmBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
