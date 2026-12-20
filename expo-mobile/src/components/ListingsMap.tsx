import React, { useMemo } from 'react';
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
  const activeUni = useMemo(
    () => UNIVERSITIES.find((u) => u.uniId === selectedUniversityId),
    [selectedUniversityId],
  );

  const initialRegion: Region = useMemo(() => {
    if (activeUni) {
      return {
        latitude: activeUni.lat,
        longitude: activeUni.lng,
        latitudeDelta: 0.045,
        longitudeDelta: 0.045,
      };
    }
    const first = listings.find((l) => Number.isFinite(l.lat) && Number.isFinite(l.lng) && l.lat !== 0);
    if (first) {
      return {
        latitude: first.lat,
        longitude: first.lng,
        latitudeDelta: 0.08,
        longitudeDelta: 0.08,
      };
    }
    return {
      latitude: UNIVERSITIES[0].lat,
      longitude: UNIVERSITIES[0].lng,
      latitudeDelta: 0.08,
      longitudeDelta: 0.08,
    };
  }, [activeUni, listings]);

  const validListings = useMemo(
    () => listings.filter((l) => Number.isFinite(l.lat) && Number.isFinite(l.lng) && l.lat !== 0 && l.lng !== 0),
    [listings],
  );

  return (
    <View style={styles.wrap}>
      <MapView style={styles.map} initialRegion={initialRegion} key={selectedUniversityId}>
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
              <Ionicons name="school" size={14} color="#fff" />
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
          <View style={[styles.legendDot, { backgroundColor: COLORS.deepGreen }]} />
          <Text style={styles.legendText}>Campus</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.primaryGreen }]} />
          <Text style={styles.legendText}>Available ({validListings.filter((l) => l.isAvailable).length})</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#64748B' }]} />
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
  const uni = UNIVERSITIES.find((u) => u.uniId === universityId) || UNIVERSITIES[0];

  const handlePress = (e: MapPressEvent) => {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    onChange(Number(latitude.toFixed(5)), Number(longitude.toFixed(5)));
  };

  return (
    <View style={styles.pickerWrap}>
      <MapView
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
          pinColor={COLORS.deepGreen}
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
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    minHeight: 380,
  },
  map: { flex: 1, minHeight: 380 },
  campusPin: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.deepGreen,
    borderWidth: 2,
    borderColor: COLORS.accentGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pricePin: {
    backgroundColor: COLORS.primaryGreen,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
  },
  pricePinOccupied: {
    backgroundColor: '#64748B',
  },
  pricePinText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '800',
  },
  callout: {
    width: 210,
    padding: 4,
    gap: 2,
  },
  calloutTitle: { fontSize: 13, fontWeight: '800', color: COLORS.ink },
  calloutPrice: { fontSize: 12, fontWeight: '700', color: COLORS.deepGreen },
  calloutSub: { fontSize: 11, color: COLORS.mutedInk },
  calloutActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  calloutLink: { fontSize: 11, fontWeight: '700', color: COLORS.primaryGreen },
  calloutDir: { fontSize: 11, fontWeight: '700', color: COLORS.verifiedBlue },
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
  legendDot: { width: 9, height: 9, borderRadius: 5 },
  legendText: { fontSize: 11, fontWeight: '700', color: COLORS.ink },
  pickerWrap: { gap: 6 },
  pickerMap: {
    width: '100%',
    height: 220,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pickerHint: { fontSize: 11, color: COLORS.mutedInk },
});
