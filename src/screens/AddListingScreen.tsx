import { ChangeEvent, useMemo, useRef, useState } from 'react';
import { IoArrowBack, IoCloudUploadOutline } from 'react-icons/io5';
import { AMENITIES_OPTIONS, COLORS, UNIVERSITIES } from '../constants/theme';
import { useNearU } from '../context/NearUContext';
import { registerPendingFile } from '../services/api';
import { LocationPickerMap } from '../components/ListingsMap';
import { distanceToCampus, estimateCommute } from '../utils/geo';
import { PropertyType, RoomSize, RoomType } from '../types/models';

interface AddListingScreenProps {
  listingId?: string;
  onBack: () => void;
}

export function AddListingScreen({ listingId, onBack }: AddListingScreenProps) {
  const { user, listings, createOrUpdateListing } = useNearU();
  const existing = listingId ? listings.find((l) => l.listingId === listingId) : undefined;
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const defaultUni = UNIVERSITIES.find((u) => u.uniId === (existing?.universityId || 'ncu')) || UNIVERSITIES[0];

  const [title, setTitle] = useState(existing?.title || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [address, setAddress] = useState(existing?.locationAddress || '');
  const [universityId, setUniversityId] = useState(defaultUni.uniId);
  const [lat, setLat] = useState(existing?.lat ?? Number((defaultUni.lat + 0.004).toFixed(6)));
  const [lng, setLng] = useState(existing?.lng ?? Number((defaultUni.lng + 0.004).toFixed(6)));
  const [roomType, setRoomType] = useState<RoomType>(existing?.roomType || 'Single');
  const [propertyType, setPropertyType] = useState<PropertyType>(
    existing?.propertyType || 'Apartment',
  );
  const [roomSize, setRoomSize] = useState<RoomSize>(existing?.roomSize || 'Standard');
  const [bedrooms, setBedrooms] = useState(String(existing?.bedrooms ?? 1));
  const [bathrooms, setBathrooms] = useState(String(existing?.bathrooms ?? 1));
  const [price, setPrice] = useState(existing ? String(existing.price) : '');
  const [availableSpaces, setAvailableSpaces] = useState(String(existing?.availableSpaces ?? 1));
  const [isAvailable, setIsAvailable] = useState(existing?.isAvailable ?? true);
  const [amenities, setAmenities] = useState<string[]>(existing?.amenities || ['Wi-Fi Included']);
  const [imageUrls, setImageUrls] = useState<string[]>(existing?.imageUrls || []);
  const [error, setError] = useState('');

  const computedDistance = useMemo(
    () => distanceToCampus(lat, lng, universityId),
    [lat, lng, universityId],
  );
  const commute = useMemo(() => estimateCommute(computedDistance), [computedDistance]);

  const handleSelectUniversity = (uniId: string) => {
    setUniversityId(uniId);
    const uni = UNIVERSITIES.find((u) => u.uniId === uniId);
    if (uni && !existing) {
      setLat(Number((uni.lat + 0.004).toFixed(6)));
      setLng(Number((uni.lng + 0.004).toFixed(6)));
    }
  };

  const handleFilesSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const newUrls: string[] = [];
    for (const file of files) {
      const previewUrl = URL.createObjectURL(file);
      registerPendingFile(previewUrl, file);
      newUrls.push(previewUrl);
    }
    setImageUrls((prev) => [...prev, ...newUrls].slice(0, 4));
    e.target.value = '';
  };

  const toggleAmenity = (item: string) => {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item],
    );
  };

  const handleSave = (status: 'draft' | 'published') => {
    setError('');
    if (!title.trim() || !description.trim() || !address.trim()) {
      setError('Please complete Title, Description, and Address.');
      return;
    }
    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      setError('Please enter a valid monthly price.');
      return;
    }

    const uni = UNIVERSITIES.find((u) => u.uniId === universityId) || UNIVERSITIES[0];
    createOrUpdateListing(
      {
        landlordId: user?.uid || 'landlord-demo',
        landlordName: user?.fullName || 'Landlord',
        landlordYearsHosting: user?.yearsHosting || 1,
        title: title.trim(),
        description: description.trim(),
        price: numericPrice,
        currency: 'JMD',
        locationAddress: address.trim(),
        universityId: uni.uniId,
        universityName: uni.name,
        distanceKm: computedDistance,
        roomType,
        propertyType,
        bedrooms: Number(bedrooms) || 1,
        bathrooms: Number(bathrooms) || 1,
        roomSize,
        availableSpaces: Number(availableSpaces) || 1,
        isAvailable,
        status,
        amenities,
        imageUrls,
        lat,
        lng,
        isVerified: existing?.isVerified ?? false,
      },
      listingId,
    );
    onBack();
  };

  return (
    <div className="nearu-screen">
      <header className="nearu-header">
        <button type="button" onClick={onBack} className="nearu-icon-btn" aria-label="Back">
          <IoArrowBack size={22} color="#FFFFFF" />
        </button>
        <span className="nearu-header-title" style={{ textAlign: 'center' }}>
          {listingId ? 'Edit Listing' : 'Add Listing'}
        </span>
        <div style={{ width: 40 }} />
      </header>

      <div className="nearu-body-surface">
        <div className="nearu-scroll">
          <div className="nearu-content" style={{ maxWidth: 680 }}>
            <h2 className="form-section">Basic Information</h2>
            <input
              type="text"
              className="form-input"
              placeholder="Title..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <textarea
              className="form-textarea"
              placeholder="Description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <input
              type="text"
              className="form-input"
              placeholder="Address..."
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />

            <h2 className="form-section">Nearest University</h2>
            <div className="chip-row">
              {UNIVERSITIES.map((u) => (
                <button
                  key={u.uniId}
                  type="button"
                  onClick={() => handleSelectUniversity(u.uniId)}
                  className={`chip${universityId === u.uniId ? ' active' : ''}`}
                >
                  {u.shortName}
                </button>
              ))}
            </div>

            <h2 className="form-section">Pin Exact Location (Click or Drag Marker)</h2>
            <LocationPickerMap
              universityId={universityId}
              lat={lat}
              lng={lng}
              onChange={(nextLat, nextLng) => {
                setLat(nextLat);
                setLng(nextLng);
              }}
            />
            <p className="picker-distance-note">
              Calculated distance to campus: <strong>{computedDistance.toFixed(1)} km</strong> ·{' '}
              {commute.walkLabel} walk · {commute.driveLabel} drive ({lat.toFixed(4)}, {lng.toFixed(4)})
            </p>

            <h2 className="form-section">Property Details</h2>
            <div className="chip-row">
              {(['Single', 'Shared', 'Studio', 'Apartment'] as RoomType[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoomType(r)}
                  className={`chip${roomType === r ? ' active' : ''}`}
                >
                  {r}
                </button>
              ))}
            </div>
            <div className="chip-row" style={{ marginTop: 8 }}>
              {(['House', 'Apartment', 'Townhouse', 'Boarding'] as PropertyType[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPropertyType(p)}
                  className={`chip${propertyType === p ? ' active' : ''}`}
                >
                  {p}
                </button>
              ))}
            </div>

            <div className="two-col">
              <input
                type="number"
                className="form-input"
                style={{ flex: 1 }}
                placeholder="Bedrooms"
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value)}
              />
              <input
                type="number"
                className="form-input"
                style={{ flex: 1 }}
                placeholder="Bathrooms"
                value={bathrooms}
                onChange={(e) => setBathrooms(e.target.value)}
              />
            </div>

            <div className="chip-row">
              {(['Compact', 'Standard', 'Spacious'] as RoomSize[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setRoomSize(s)}
                  className={`chip${roomSize === s ? ' active' : ''}`}
                >
                  {s}
                </button>
              ))}
            </div>

            <h2 className="form-section">Amenities</h2>
            <div className="chip-row">
              {AMENITIES_OPTIONS.map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => toggleAmenity(a)}
                  className={`chip${amenities.includes(a) ? ' active' : ''}`}
                >
                  {a}
                </button>
              ))}
            </div>

            <h2 className="form-section">Photos (up to 4)</h2>
            {imageUrls.length > 0 && (
              <div className="image-row">
                {imageUrls.map((uri, i) => (
                  <img key={i} src={uri} alt={`Upload ${i + 1}`} className="thumb" />
                ))}
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              style={{ display: 'none' }}
              onChange={handleFilesSelected}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="upload-btn"
            >
              <IoCloudUploadOutline size={18} color={COLORS.ink} />
              Upload Images
            </button>

            <h2 className="form-section">Pricing & Availability</h2>
            <div className="two-col">
              <input
                type="number"
                className="form-input"
                style={{ flex: 2 }}
                placeholder="Monthly Price (JMD)"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
              <input
                type="number"
                className="form-input"
                style={{ flex: 1 }}
                placeholder="Spaces"
                value={availableSpaces}
                onChange={(e) => setAvailableSpaces(e.target.value)}
              />
            </div>

            <button
              type="button"
              onClick={() => setIsAvailable(!isAvailable)}
              className="avail-toggle"
            >
              Availability: {isAvailable ? 'Available Now' : 'Currently Occupied'}
            </button>

            {error && <p className="error-text" style={{ marginTop: 10 }}>{error}</p>}

            <div className="footer-btns">
              <button type="button" onClick={() => handleSave('draft')} className="action-btn draft">
                Save Draft
              </button>
              <button
                type="button"
                onClick={() => handleSave('published')}
                className="action-btn publish"
              >
                Publish
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
