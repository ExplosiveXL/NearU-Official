import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { Listing } from '../types/models';
import { estimateCommute } from '../utils/geo';

const FALLBACK_IMAGE = require('../../assets/listings/studio.jpg');

interface ListingCardProps {
  listing: Listing;
  isSaved: boolean;
  onPress: () => void;
  onToggleSave: () => void;
  compact?: boolean;
  matchScore?: number;
  matchReason?: string;
}

export function ListingCard({
  listing,
  isSaved,
  onPress,
  onToggleSave,
  compact = false,
  matchScore,
  matchReason,
}: ListingCardProps) {
  const commute = estimateCommute(listing.distanceKm);
  const priceLabel = `${listing.currency === 'USD' ? 'USD ' : 'JMD $'}${listing.price.toLocaleString()}/mo`;
  const source = listing.imageUrls[0] ? { uri: listing.imageUrls[0] } : FALLBACK_IMAGE;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        compact && styles.cardCompact,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.imageWrap, compact ? styles.imageCompact : styles.imageFull]}>
        <Image source={source} style={styles.image} resizeMode="cover" />

        <View style={styles.topLeftRow}>
          <View style={styles.typePill}>
            <Text style={styles.typePillText}>{listing.roomType}</Text>
          </View>
          {listing.isVerified ? (
            <View style={styles.verifiedPill}>
              <Ionicons name="shield-checkmark" size={11} color="#fff" />
              <Text style={styles.verifiedText}>Verified</Text>
            </View>
          ) : null}
          {listing.status === 'draft' ? (
            <View style={styles.draftPill}>
              <Text style={styles.draftText}>Draft</Text>
            </View>
          ) : null}
        </View>

        <Pressable
          onPress={(e) => {
            e.stopPropagation?.();
            onToggleSave();
          }}
          hitSlop={8}
          style={styles.heartBtn}
        >
          <Ionicons
            name={isSaved ? 'heart' : 'heart-outline'}
            size={18}
            color={isSaved ? COLORS.danger : COLORS.ink}
          />
        </Pressable>

        {!listing.isAvailable ? (
          <View style={styles.occupiedOverlay}>
            <Text style={styles.occupiedText}>OCCUPIED</Text>
          </View>
        ) : null}

        {typeof matchScore === 'number' ? (
          <View style={styles.matchBadge}>
            <Ionicons name="sparkles" size={11} color={COLORS.deepGreen} />
            <Text style={styles.matchBadgeText}>{matchScore}% match</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>
            {listing.title}
          </Text>
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={13} color={COLORS.accentGoldDark} />
            <Text style={styles.ratingText}>
              {listing.reviewCount > 0 ? listing.ratingAvg.toFixed(1) : 'New'}
            </Text>
          </View>
        </View>

        <Text style={styles.address} numberOfLines={1}>
          {listing.locationAddress}
        </Text>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons name="walk-outline" size={13} color={COLORS.primaryGreen} />
            <Text style={styles.metaText}>
              {listing.distanceKm.toFixed(1)} km · {commute.walkLabel}
            </Text>
          </View>
          <Text style={styles.sizeTag}>{listing.roomSize}</Text>
        </View>

        {matchReason ? (
          <Text style={styles.reasonText} numberOfLines={1}>
            {matchReason}
          </Text>
        ) : null}

        <View style={styles.footer}>
          <Text style={styles.price}>{priceLabel}</Text>
          <Text style={styles.spaces}>
            {listing.availableSpaces} {listing.availableSpaces === 1 ? 'space' : 'spaces'}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardCompact: {
    width: 248,
  },
  pressed: { opacity: 0.94 },
  imageWrap: {
    width: '100%',
    backgroundColor: '#E2E8F0',
    position: 'relative',
  },
  imageFull: { height: 180 },
  imageCompact: { height: 138 },
  image: { width: '100%', height: '100%' },
  topLeftRow: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    gap: 5,
    flexWrap: 'wrap',
    maxWidth: '78%',
  },
  typePill: {
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  typePillText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.verifiedBlue,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 999,
  },
  verifiedText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  draftPill: {
    backgroundColor: COLORS.accentGold,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  draftText: { color: COLORS.ink, fontSize: 10, fontWeight: '800' },
  heartBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  occupiedOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  occupiedText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1.5,
    borderWidth: 1.5,
    borderColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
  },
  matchBadge: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.accentGold,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  matchBadgeText: {
    color: COLORS.deepGreen,
    fontSize: 10,
    fontWeight: '800',
  },
  body: {
    padding: 12,
    gap: 5,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ink,
  },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ratingText: { fontSize: 12, fontWeight: '700', color: COLORS.ink },
  address: { fontSize: 12, color: COLORS.mutedInk },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 11, fontWeight: '600', color: COLORS.deepGreen },
  sizeTag: { fontSize: 11, fontWeight: '600', color: COLORS.mutedInk },
  reasonText: { fontSize: 11, color: COLORS.primaryGreen, fontWeight: '600' },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  price: { fontSize: 15, fontWeight: '900', color: COLORS.deepGreen },
  spaces: { fontSize: 11, fontWeight: '600', color: COLORS.mutedInk },
});
