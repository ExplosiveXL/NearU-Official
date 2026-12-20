import React, { useMemo, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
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
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { AMENITIES_OPTIONS, COLORS, UNIVERSITIES } from '../constants/theme';
import { useNearU } from '../context/NearUContext';
import { LocationPickerMap } from '../components/ListingsMap';
import { RootStackParamList } from '../navigation/AppNavigator';
import { distanceToCampus, estimateCommute } from '../utils/geo';
import { PropertyType, RoomSize, RoomType } from '../types/models';

export function AddListingScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'AddListing'>>();
  const { user, listings, createOrUpdateListing } = useNearU();

  const existing = useMemo(
    () =>
      route.params?.editListingId
        ? listings.find((l) => l.listingId === route.params!.editListingId)
        : undefined,
    [listings, route.params?.editListingId],
  );

  const defaultUni =
    UNIVERSITIES.find((u) => u.uniId === (existing?.universityId || user?.universityId)) ||
    UNIVERSITIES[0];

  const [title, setTitle] = useState(existing?.title || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [priceStr, setPriceStr] = useState(existing ? String(existing.price) : '');
  const [currency, setCurrency] = useState<'JMD' | 'USD'>(existing?.currency || 'JMD');
  const [address, setAddress] = useState(existing?.locationAddress || '');
  const [universityId, setUniversityId] = useState(defaultUni.uniId);
  const [lat, setLat] = useState(existing?.lat || defaultUni.lat + 0.004);
  const [lng, setLng] = useState(existing?.lng || defaultUni.lng + 0.004);
  const [roomType, setRoomType] = useState<RoomType>(existing?.roomType || 'Single');
  const [propertyType, setPropertyType] = useState<PropertyType>(existing?.propertyType || 'Apartment');
  const [roomSize, setRoomSize] = useState<RoomSize>(existing?.roomSize || 'Standard');
  const [bedroomsStr, setBedroomsStr] = useState(String(existing?.bedrooms ?? 1));
  const [bathroomsStr, setBathroomsStr] = useState(String(existing?.bathrooms ?? 1));
  const [spacesStr, setSpacesStr] = useState(String(existing?.availableSpaces ?? 1));
  const [amenities, setAmenities] = useState<string[]>(existing?.amenities || ['Wi-Fi Included']);
  const [imageUrls, setImageUrls] = useState<string[]>(existing?.imageUrls || []);
  const [error, setError] = useState<string | null>(null);

  const computedDistance = useMemo(
    () => distanceToCampus(lat, lng, universityId),
    [lat, lng, universityId],
  );
  const commute = useMemo(() => estimateCommute(computedDistance), [computedDistance]);

  const toggleAmenity = (item: string) => {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item],
    );
  };

  const pickImages = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError('Photo library permission is needed to attach listing photos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      quality: 0.75,
    });
    if (!result.canceled) {
      setImageUrls((prev) => [...prev, ...result.assets.map((a) => a.uri)].slice(0, 6));
    }
  };

  const handleSave = (status: 'published' | 'draft') => {
    setError(null);
    const price = Number(priceStr.replace(/[^0-9.]/g, ''));
    if (!title.trim() || !address.trim() || !price || price <= 0) {
      setError('Please enter a title, address, and valid monthly rent.');
      return;
    }
    const uni = UNIVERSITIES.find((u) => u.uniId === universityId) || UNIVERSITIES[0];
    createOrUpdateListing(
      {
        landlordId: user?.uid || 'landlord',
        landlordName: user?.fullName || 'Landlord',
        landlordYearsHosting: user?.yearsHosting || 1,
        title: title.trim(),
        description: description.trim() || 'Well-kept student accommodation near campus.',
        price,
        currency,
        locationAddress: address.trim(),
        universityId: uni.uniId,
        universityName: uni.name,
        distanceKm: computedDistance,
        roomType,
        propertyType,
        bedrooms: Math.max(1, Number(bedroomsStr) || 1),
        bathrooms: Math.max(1, Number(bathroomsStr) || 1),
        roomSize,
        availableSpaces: Math.max(1, Number(spacesStr) || 1),
        isAvailable: existing ? existing.isAvailable : true,
        status,
        amenities,
        imageUrls,
        lat,
        lng,
        isVerified: existing ? existing.isVerified : false,
      },
      existing?.listingId,
    );
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 10) + 6 }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.headerTitle}>
          {existing ? 'Edit Listing' : 'Add Property Listing'}
        </Text>
      </View>

      <View style={styles.bodySurface}>
        <ScrollView
          style={styles.scrollFlex}
          contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: Math.max(insets.bottom, 20) + 20 }}
          keyboardShouldPersistTaps="handled"
        >
          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color={COLORS.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Photos ({imageUrls.length}/6)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              <Pressable onPress={pickImages} style={styles.addPhotoBox}>
                <Ionicons name="camera-outline" size={24} color={COLORS.ink} />
                <Text style={styles.addPhotoText}>Upload</Text>
              </Pressable>
              {imageUrls.map((uri, idx) => (
                <View key={idx} style={styles.thumbWrap}>
                  <Image source={{ uri }} style={styles.thumb} />
                  <Pressable
                    onPress={() => setImageUrls((prev) => prev.filter((_, i) => i !== idx))}
                    style={styles.thumbRemove}
                  >
                    <Ionicons name="close" size={14} color="#fff" />
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Basic Details</Text>
          <Text style={styles.label}>Title</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Cozy Studio Near NCU Gate"
          />

          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, { minHeight: 74 }]}
            value={description}
            onChangeText={setDescription}
            placeholder="Describe rooms, rules, utilities, and security..."
            multiline
          />

          <View style={styles.row}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.label}>Monthly Rent</Text>
              <TextInput
                style={styles.input}
                value={priceStr}
                onChangeText={setPriceStr}
                keyboardType="numeric"
                placeholder="45000"
              />
            </View>
            <View style={{ gap: 4 }}>
              <Text style={styles.label}>Currency</Text>
              <View style={styles.row}>
                {(['JMD', 'USD'] as const).map((c) => (
                  <Pressable
                    key={c}
                    onPress={() => setCurrency(c)}
                    style={[styles.chip, currency === c && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, currency === c && styles.chipTextActive]}>{c}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          <Text style={styles.label}>Street Address</Text>
          <TextInput
            style={styles.input}
            value={address}
            onChangeText={setAddress}
            placeholder="e.g. 14 Perth Road, Mandeville"
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Campus & Map Pin</Text>
          <View style={styles.chipWrap}>
            {UNIVERSITIES.map((u) => (
              <Pressable
                key={u.uniId}
                onPress={() => {
                  setUniversityId(u.uniId);
                  setLat(u.lat + 0.004);
                  setLng(u.lng + 0.004);
                }}
                style={[styles.chip, universityId === u.uniId && styles.chipActive]}
              >
                <Text style={[styles.chipText, universityId === u.uniId && styles.chipTextActive]}>
                  {u.shortName}
                </Text>
              </Pressable>
            ))}
          </View>

          <LocationPickerMap
            lat={lat}
            lng={lng}
            universityId={universityId}
            onChange={(nextLat, nextLng) => {
              setLat(nextLat);
              setLng(nextLng);
            }}
          />

          <View style={styles.distBadge}>
            <Ionicons name="walk" size={16} color={COLORS.deepGreen} />
            <Text style={styles.distText}>
              Auto-calculated: {computedDistance.toFixed(1)} km · {commute.walkLabel} walk / {commute.driveLabel} drive
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Property Specs</Text>
          <Text style={styles.label}>Room Type</Text>
          <View style={styles.chipWrap}>
            {(['Single', 'Shared', 'Studio', 'Apartment'] as RoomType[]).map((rt) => (
              <Pressable
                key={rt}
                onPress={() => setRoomType(rt)}
                style={[styles.chip, roomType === rt && styles.chipActive]}
              >
                <Text style={[styles.chipText, roomType === rt && styles.chipTextActive]}>{rt}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Property Type</Text>
          <View style={styles.chipWrap}>
            {(['House', 'Apartment', 'Townhouse', 'Boarding'] as PropertyType[]).map((pt) => (
              <Pressable
                key={pt}
                onPress={() => setPropertyType(pt)}
                style={[styles.chip, propertyType === pt && styles.chipActive]}
              >
                <Text style={[styles.chipText, propertyType === pt && styles.chipTextActive]}>{pt}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Room Size</Text>
          <View style={styles.chipWrap}>
            {(['Compact', 'Standard', 'Spacious'] as RoomSize[]).map((rs) => (
              <Pressable
                key={rs}
                onPress={() => setRoomSize(rs)}
                style={[styles.chip, roomSize === rs && styles.chipActive]}
              >
                <Text style={[styles.chipText, roomSize === rs && styles.chipTextActive]}>{rs}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.row}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.label}>Bedrooms</Text>
              <TextInput style={styles.input} value={bedroomsStr} onChangeText={setBedroomsStr} keyboardType="numeric" />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.label}>Bathrooms</Text>
              <TextInput style={styles.input} value={bathroomsStr} onChangeText={setBathroomsStr} keyboardType="numeric" />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.label}>Spaces</Text>
              <TextInput style={styles.input} value={spacesStr} onChangeText={setSpacesStr} keyboardType="numeric" />
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Amenities</Text>
          <View style={styles.chipWrap}>
            {AMENITIES_OPTIONS.map((a) => {
              const selected = amenities.includes(a);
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

          <View style={styles.actionsRow}>
            <Pressable onPress={() => handleSave('draft')} style={styles.draftBtn}>
              <Text style={styles.draftBtnText}>Save Draft</Text>
            </Pressable>
            <Pressable onPress={() => handleSave('published')} style={styles.publishBtn}>
              <Text style={styles.publishBtnText}>
                {existing ? 'Update Listing' : 'Publish Listing'}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.primaryGreen },
  scrollFlex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryGreen,
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#FFFFFF' },
  bodySurface: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEE2E2',
    padding: 10,
    borderRadius: 10,
  },
  errorText: { flex: 1, fontSize: 12, color: COLORS.danger, fontWeight: '600' },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: COLORS.ink },
  label: { fontSize: 12, fontWeight: '600', color: COLORS.mutedInk },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.ink,
  },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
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
  addPhotoBox: {
    width: 92,
    height: 92,
    borderRadius: 14,
    backgroundColor: COLORS.accentGold,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addPhotoText: { fontSize: 12, fontWeight: '700', color: COLORS.ink },
  thumbWrap: { position: 'relative' },
  thumb: { width: 92, height: 92, borderRadius: 10 },
  thumbRemove: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(15,23,42,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  distBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.softGreenBg,
    padding: 10,
    borderRadius: 10,
  },
  distText: { flex: 1, fontSize: 12, fontWeight: '600', color: COLORS.deepGreen },
  actionsRow: { flexDirection: 'row', gap: 12, marginTop: 4 },
  draftBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.accentGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  draftBtnText: { fontSize: 15, fontWeight: '700', color: COLORS.ink },
  publishBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primaryGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  publishBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
