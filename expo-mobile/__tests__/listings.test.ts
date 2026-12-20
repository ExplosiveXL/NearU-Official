import {
  DEFAULT_FILTERS,
  countActiveFilters,
  filterAndSortListings,
  scoreListingRecommendation,
} from '../src/utils/listings';
import { calculateDistanceKm, estimateCommute } from '../src/utils/geo';
import { computeRoommateCompatibility } from '../src/utils/roommates';
import { Listing, RoommateProfile, UserProfile } from '../src/types/models';

const sampleUser: UserProfile = {
  uid: 'u1',
  fullName: 'Danielle Campbell',
  email: 'danielle@ncu.edu.jm',
  accountType: 'student',
  universityId: 'ncu',
  universityName: 'Northern Caribbean University',
  monthlyBudget: 50000,
  preferredRoomType: 'Single',
  sleepSchedule: 'Balanced',
  cleanliness: 'Tidy',
  studyPreference: 'Quiet',
  lifestyleTags: ['Non-Smoker', 'Quiet Hours'],
};

const makeListing = (overrides: Partial<Listing> = {}): Listing => ({
  listingId: 'l1',
  landlordId: 'll1',
  landlordName: 'Mr. Brown',
  landlordYearsHosting: 4,
  title: 'Mandeville Garden Studio',
  description: 'Quiet study-friendly studio near campus.',
  price: 42000,
  currency: 'JMD',
  locationAddress: '10 Manchester Road',
  universityId: 'ncu',
  universityName: 'Northern Caribbean University',
  distanceKm: 0.6,
  roomType: 'Single',
  propertyType: 'Apartment',
  bedrooms: 1,
  bathrooms: 1,
  roomSize: 'Standard',
  availableSpaces: 1,
  isAvailable: true,
  status: 'published',
  amenities: ['Wi-Fi Included', 'Study Desk'],
  imageUrls: [],
  lat: 18.029,
  lng: -77.501,
  isVerified: true,
  ratingAvg: 4.8,
  reviewCount: 5,
  createdAt: 1000,
  ...overrides,
});

describe('NearU listings helpers', () => {
  it('hides drafts from non-owners and shows drafts to owners', () => {
    const draft = makeListing({ listingId: 'd1', status: 'draft', landlordId: 'owner-1' });
    expect(filterAndSortListings([draft], '', DEFAULT_FILTERS, 'newest', 'other-user')).toHaveLength(0);
    expect(filterAndSortListings([draft], '', DEFAULT_FILTERS, 'newest', 'owner-1')).toHaveLength(1);
  });

  it('filters by max price, distance, amenities, and verified status', () => {
    const l1 = makeListing({ listingId: 'a', price: 42000, distanceKm: 0.6, isVerified: true });
    const l2 = makeListing({ listingId: 'b', price: 85000, distanceKm: 3.5, isVerified: false });
    const res = filterAndSortListings(
      [l1, l2],
      '',
      {
        ...DEFAULT_FILTERS,
        maxPrice: 50000,
        maxDistanceKm: 1,
        verifiedOnly: true,
        amenities: ['Wi-Fi Included'],
      },
      'closest',
    );
    expect(res.map((x) => x.listingId)).toEqual(['a']);
    expect(countActiveFilters({ ...DEFAULT_FILTERS, maxPrice: 50000, verifiedOnly: true })).toBe(2);
  });

  it('scores recommendations higher for matching campus and budget', () => {
    const match = makeListing({ listingId: 'm', universityId: 'ncu', price: 42000, roomType: 'Single' });
    const miss = makeListing({ listingId: 'x', universityId: 'uwi', price: 95000, isAvailable: false });
    expect(scoreListingRecommendation(match, sampleUser).score).toBeGreaterThan(
      scoreListingRecommendation(miss, sampleUser).score,
    );
  });

  it('calculates road-adjusted distance and commute minutes', () => {
    const km = calculateDistanceKm(18.0268, -77.5037, 18.032, -77.5037);
    expect(km).toBeGreaterThan(0.5);
    const commute = estimateCommute(km);
    expect(commute.walkMinutes).toBeGreaterThanOrEqual(commute.driveMinutes);
  });

  it('computes roommate compatibility accurately', () => {
    const mate: RoommateProfile = {
      id: 'rm1',
      fullName: 'Akeem Reid',
      universityId: 'ncu',
      program: 'Computer Science',
      yearOfStudy: 'Year 3',
      monthlyBudget: 48000,
      preferredRoomType: 'Single',
      moveInTerm: 'Aug 2027 (Fall)',
      sleepSchedule: 'Balanced',
      cleanliness: 'Tidy',
      studyPreference: 'Quiet',
      lifestyleTags: ['Non-Smoker', 'Quiet Hours'],
      bio: 'Chill and neat.',
      contactInfo: '876-555-0100',
      avatarColor: '#38B000',
    };
    const res = computeRoommateCompatibility(sampleUser, mate);
    expect(res.score).toBeGreaterThan(85);
    expect(res.sharedTags).toContain('Non-Smoker');
  });
});
