import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Callout, Circle, MapPressEvent, Marker, Region } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, UNIVERSITIES } from '../constants/theme';
import { Listing } from '../types/models';
import { estimateCommute, getDirectionsUrl } from '../utils/geo';

interface ListingsMapProps {
  listings: Listing[];
  selectedUniversityId: string;
  maxDistanceKm: number | null;
  onSelectListing: (listingId: string) => void;
}

export function ListingsMap({
  listings,
  selectedUniversityId,
  maxDistanceKm,
  onSelectListing,
}: ListingsMapProps) {
  const mapRef = useRef<MapView | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const activeUni = useMemo(
    () => UNIVERSITIES.find((u) => u.uniId === selectedUniversityId),
    [selectedUniversityId],
  );

  const validListings = useMemo(
    () =>
      listings.filter(
        (l) => Number.isFinite(l.lat) && Number.isFinite(l.lng) && l.lat !== 0 && l.lng !== 0,
      ),
    [listings],
  );

  const targetRegion: Region = useMemo(() => {
    if (activeUni) {
      return {
        latitude: activeUni.lat,
        longitude: activeUni.lng,
        latitudeDelta: 0.045,
        longitudeDelta: 0.045,
      };
    }
    const first = validListings[0];
    if (first) {
      return {
        latitude: first.lat,
        longitude: first.lng,
        latitudeDelta: 0.12,
        longitudeDelta: 0.12,
      };
    }
    return {
      latitude: UNIVERSITIES[0].lat,
      longitude: UNIVERSITIES[0].lng,
      latitudeDelta: 0.12,
      longitudeDelta: 0.12,
    };
  }, [activeUni, validListings]);

  useEffect(() => {
    if (!mapReady || !mapRef.current) return;
    mapRef.current.animateToRegion(targetRegion, 350);
  }, [mapReady, selectedUniversityId, targetRegion]);

  return (
    <View style={styles.wrap}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={targetRegion}
        onMapReady={() => setMapReady(true)}
      >
        {activeUni && maxDistanceKm ? (
          <Circle
            center={{ latitude: activeUni.lat, longitude: activeUni.lng }}
            radius={maxDistanceKm * 1000}
            strokeColor={COLORS.primaryGreen}
            fillColor="rgba(56, 176, 0, 0.12)"
            strokeWidth={2}
          />
        ) : null}

        {UNIVERSITIES.map((uni) => (
          <Marker
            key={uni.uniId}
            coordinate={{ latitude: uni.lat, longitude: uni.lng }}
            anchor={{ x: 0.5, y: 0.5 }}
          >
            <View style={styles.campusPin}>
              <Ionicons name="school" size={12} color="#FFFFFF" />
              <Text style={styles.campusPinText}>{uni.shortName.split(' ')[0]}</Text>
            </View>
            <Callout>
              <View style={styles.callout}>
                <Text style={styles.calloutTitle}>{uni.shortName}</Text>
                <Text style={styles.calloutSub}>{uni.location}</Text>
              </View>
            </Callout>
          </Marker>
        ))}

        {validListings.map((item) => {
          const commute = estimateCommute(item.distanceKm);
          const uni = UNIVERSITIES.find((u) => u.uniId === item.universityId);
          return (
            <Marker
              key={item.listingId}
              coordinate={{ latitude: item.lat, longitude: item.lng }}
            >
              <View
                style={[
                  styles.pricePin,
                  !item.isAvailable && styles.pricePinOccupied,
                ]}
              >
                <Text style={styles.pricePinText}>
                  {item.currency === 'USD' ? `$${item.price}` : `${Math.round(item.price / 1000)}k`}
                </Text>
                {item.isVerified ? (
                  <Text style={styles.verifiedStar}>★</Text>
                ) : null}
              </View>
              <Callout
                onPress={() => onSelectListing(item.listingId)}
                tooltip={false}
              >
                <View style={styles.callout}>
                  <Text style={styles.calloutTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.calloutPrice}>
                    {item.currency === 'USD' ? 'USD ' : 'JMD $'}
                    {item.price.toLocaleString()}/mo · {item.roomType}
                  </Text>
                  <Text style={styles.calloutSub}>
                    {item.distanceKm.toFixed(1)} km · {commute.walkLabel} walk
                  </Text>
                  <View style={styles.calloutActions}>
                    <Text style={styles.calloutLink}>Tap to view details</Text>
                    <Pressable
                      onPress={() => Linking.openURL(getDirectionsUrl(item.lat, item.lng, uni))}
                    >
                      <Text style={styles.calloutDir}>Directions</Text>
                    </Pressable>
                  </View>
                </View>
              </Callout>
            </Marker>
          );
        })}
      </MapView>

      <View style={styles.legendBar}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.ink, borderColor: COLORS.accentGold }]} />
          <Text style={styles.legendText}>Campus</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.primaryGreen, borderColor: COLORS.ink }]} />
          <Text style={styles.legendText}>Available ({validListings.filter((l) => l.isAvailable).length})</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#64748B', borderColor: COLORS.ink }]} />
          <Text style={styles.legendText}>Occupied</Text>
        </View>
      </View>
    </View>
  );
}

interface LocationPickerMapProps {
  lat: number;
  lng: number;
  universityId: string;
  onChange: (lat: number, lng: number) => void;
}

export function LocationPickerMap({
  lat,
  lng,
  universityId,
  onChange,
}: LocationPickerMapProps) {
  const mapRef = useRef<MapView | null>(null);
  const uni = UNIVERSITIES.find((u) => u.uniId === universityId) || UNIVERSITIES[0];

  useEffect(() => {
    mapRef.current?.animateToRegion(
      {
        latitude: lat || uni.lat,
        longitude: lng || uni.lng,
        latitudeDelta: 0.03,
        longitudeDelta: 0.03,
      },
      300,
    );
  }, [universityId]);

  const handlePress = (e: MapPressEvent) => {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    onChange(Number(latitude.toFixed(5)), Number(longitude.toFixed(5)));
  };

  return (
    <View style={styles.pickerWrap}>
      <MapView
        ref={mapRef}
        style={styles.pickerMap}
        initialRegion={{
          latitude: lat || uni.lat,
          longitude: lng || uni.lng,
          latitudeDelta: 0.03,
          longitudeDelta: 0.03,
        }}
        onPress={handlePress}
      >
        <Marker
          coordinate={{ latitude: uni.lat, longitude: uni.lng }}
          title={uni.shortName}
          pinColor={COLORS.ink}
        />
        <Marker
          coordinate={{ latitude: lat || uni.lat, longitude: lng || uni.lng }}
          draggable
          onDragEnd={(e) => {
            const { latitude, longitude } = e.nativeEvent.coordinate;
            onChange(Number(latitude.toFixed(5)), Number(longitude.toFixed(5)));
          }}
          title="Property Location"
          pinColor={COLORS.primaryGreen}
        />
      </MapView>
      <Text style={styles.pickerHint}>Tap map or drag the green pin to set the property location.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#E2E8F0',
    minHeight: 420,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  campusPin: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.ink,
    borderWidth: 2,
    borderColor: COLORS.accentGold,
  },
  campusPinText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  pricePin: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    minWidth: 50,
    height: 26,
    paddingHorizontal: 8,
    borderRadius: 13,
    backgroundColor: COLORS.primaryGreen,
    borderWidth: 2,
    borderColor: COLORS.ink,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  pricePinOccupied: {
    backgroundColor: '#64748B',
  },
  pricePinText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  verifiedStar: {
    color: COLORS.accentGold,
    fontSize: 11,
  },
  callout: {
    width: 210,
    padding: 4,
    gap: 2,
  },
  calloutTitle: { fontSize: 13, fontWeight: '700', color: COLORS.ink },
  calloutPrice: { fontSize: 12, fontWeight: '700', color: COLORS.deepGreen },
  calloutSub: { fontSize: 11, color: COLORS.mutedInk },
  calloutActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  calloutLink: { fontSize: 11, fontWeight: '700', color: COLORS.primaryGreen },
  calloutDir: { fontSize: 11, fontWeight: '700', color: COLORS.deepGreen, textDecorationLine: 'underline' },
  legendBar: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1.5 },
  legendText: { fontSize: 11, fontWeight: '600', color: COLORS.mutedInk },
  pickerWrap: { gap: 6 },
  pickerMap: {
    width: '100%',
    height: 230,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pickerHint: { fontSize: 11, color: COLORS.mutedInk },
});
