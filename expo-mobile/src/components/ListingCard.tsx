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

        {listing.status === 'draft' ? (
          <View style={styles.draftTag}>
            <Text style={styles.draftTagText}>Draft</Text>
          </View>
        ) : typeof matchScore === 'number' ? (
          <View style={styles.matchTag}>
            <Text style={styles.matchTagText}>{matchScore}% match</Text>
          </View>
        ) : null}

        {!listing.isAvailable ? (
          <View style={styles.occupiedTag}>
            <Text style={styles.occupiedTagText}>Occupied</Text>
          </View>
        ) : null}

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
            size={19}
            color={isSaved ? COLORS.danger : COLORS.ink}
          />
        </Pressable>
      </View>

      <View style={styles.body}>
        <View style={styles.metaRow}>
          <Text style={styles.metaText} numberOfLines={1}>
            {listing.roomType} · {listing.distanceKm.toFixed(1)} km · {commute.walkLabel} walk
          </Text>
          {listing.isVerified ? (
            <Ionicons name="checkmark-circle" size={14} color={COLORS.verifiedBlue} />
          ) : null}
        </View>

        <Text style={styles.title} numberOfLines={1}>
          {listing.title}
        </Text>
        <Text style={styles.address} numberOfLines={1}>
          {listing.locationAddress}
        </Text>

        {matchReason ? (
          <Text style={styles.reasonText} numberOfLines={1}>
            {matchReason}
          </Text>
        ) : null}

        <View style={styles.footer}>
          <Text style={styles.price}>
            {listing.currency === 'USD' ? '$' : '$'}
            {listing.price.toLocaleString()}{' '}
            <Text style={styles.currency}>{listing.currency}/mo</Text>
          </Text>
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={13} color={COLORS.accentGoldDark} />
            <Text style={styles.ratingText}>
              {listing.reviewCount > 0 ? listing.ratingAvg.toFixed(1) : 'New'}
            </Text>
          </View>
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
  },
  cardCompact: {
    width: 224,
  },
  pressed: { opacity: 0.94 },
  imageWrap: {
    width: '100%',
    backgroundColor: '#E2E8F0',
    position: 'relative',
  },
  imageFull: { height: 150 },
  imageCompact: { height: 132 },
  image: { width: '100%', height: '100%' },
  draftTag: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: COLORS.accentGold,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  draftTagText: { color: COLORS.ink, fontSize: 11, fontWeight: '700' },
  matchTag: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: COLORS.deepGreen,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  matchTagText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  occupiedTag: {
    position: 'absolute',
    bottom: 8,
    left: 10,
    backgroundColor: 'rgba(220, 38, 38, 0.9)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  occupiedTagText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  heartBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    gap: 6,
  },
  metaText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.mutedInk,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 2,
  },
  address: {
    fontSize: 12,
    color: COLORS.mutedInk,
    marginBottom: 8,
  },
  reasonText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primaryGreen,
    marginTop: -4,
    marginBottom: 6,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  price: { fontSize: 15, fontWeight: '800', color: COLORS.deepGreen },
  currency: { fontSize: 11, fontWeight: '500', color: COLORS.mutedInk },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ratingText: { fontSize: 12, fontWeight: '700', color: COLORS.ink },
});
