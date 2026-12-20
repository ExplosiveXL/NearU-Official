import { FilterState, Listing, SortOption, UserProfile } from '../types/models';

export const DEFAULT_FILTERS: FilterState = {
  universityId: 'all',
  roomSize: 'all',
  roomType: 'all',
  propertyType: 'all',
  maxPrice: null,
  minRating: 0,
  maxDistanceKm: null,
  amenities: [],
  availableOnly: false,
  verifiedOnly: false,
};

export interface RecommendationScore {
  score: number;
  reasons: string[];
}

export function scoreListingRecommendation(
  listing: Listing,
  user: UserProfile | null,
): RecommendationScore {
  let score = 40;
  const reasons: string[] = [];

  if (user) {
    if (listing.universityId === user.universityId) {
      score += 22;
      reasons.push('Your campus');
    }
    if (user.monthlyBudget && user.monthlyBudget > 0) {
      if (listing.price <= user.monthlyBudget) {
        score += 18;
        reasons.push('Within budget');
      } else if (listing.price <= user.monthlyBudget * 1.15) {
        score += 7;
        reasons.push('Near your budget');
      } else {
        score -= 12;
      }
    }
    if (
      user.preferredRoomType &&
      user.preferredRoomType !== 'Any' &&
      listing.roomType === user.preferredRoomType
    ) {
      score += 10;
      reasons.push(`Matches ${user.preferredRoomType}`);
    }
    if (user.studyPreference === 'Quiet' && listing.amenities.includes('Study Desk')) {
      score += 5;
      reasons.push('Study-friendly');
    }
  }

  if (listing.distanceKm <= 0.8) {
    score += 10;
    reasons.push('Walkable distance');
  } else if (listing.distanceKm <= 2.0) {
    score += 5;
  }

  if (listing.isVerified) {
    score += 6;
    reasons.push('Verified');
  }
  if (listing.ratingAvg >= 4.5) {
    score += 6;
    reasons.push('Top rated');
  } else if (listing.ratingAvg >= 4.0) {
    score += 3;
  }
  if (!listing.isAvailable) {
    score -= 25;
  }

  return {
    score: Math.max(0, Math.min(100, Math.round(score))),
    reasons: reasons.slice(0, 3),
  };
}

export function countActiveFilters(filters: FilterState): number {
  let count = 0;
  if (filters.universityId !== 'all') count += 1;
  if (filters.roomSize !== 'all') count += 1;
  if (filters.roomType !== 'all') count += 1;
  if (filters.propertyType !== 'all') count += 1;
  if (filters.maxPrice !== null) count += 1;
  if (filters.minRating > 0) count += 1;
  if (filters.maxDistanceKm !== null) count += 1;
  if (filters.amenities.length > 0) count += 1;
  if (filters.availableOnly) count += 1;
  if (filters.verifiedOnly) count += 1;
  return count;
}

export function filterAndSortListings(
  listings: Listing[],
  searchQuery: string,
  filters: FilterState,
  sortBy: SortOption,
  includeDraftsForUserId?: string,
  user?: UserProfile | null,
): Listing[] {
  const q = searchQuery.trim().toLowerCase();

  const filtered = listings.filter((item) => {
    if (item.status === 'draft' && item.landlordId !== includeDraftsForUserId) {
      return false;
    }
    if (
      filters.universityId &&
      filters.universityId !== 'all' &&
      item.universityId !== filters.universityId
    ) {
      return false;
    }
    if (filters.roomSize && filters.roomSize !== 'all' && item.roomSize !== filters.roomSize) {
      return false;
    }
    if (filters.roomType && filters.roomType !== 'all' && item.roomType !== filters.roomType) {
      return false;
    }
    if (
      filters.propertyType &&
      filters.propertyType !== 'all' &&
      item.propertyType !== filters.propertyType
    ) {
      return false;
    }
    if (filters.maxPrice !== null && item.price > filters.maxPrice) {
      return false;
    }
    if (filters.minRating > 0 && item.ratingAvg < filters.minRating) {
      return false;
    }
    if (filters.maxDistanceKm !== null && item.distanceKm > filters.maxDistanceKm) {
      return false;
    }
    if (filters.availableOnly && !item.isAvailable) {
      return false;
    }
    if (filters.verifiedOnly && !item.isVerified) {
      return false;
    }
    if (filters.amenities.length > 0) {
      const hasAll = filters.amenities.every((a) => item.amenities.includes(a));
      if (!hasAll) return false;
    }
    if (q) {
      const hay = `${item.title} ${item.description} ${item.locationAddress} ${item.universityName} ${item.roomType} ${item.propertyType} ${item.amenities.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'recommended':
        return (
          scoreListingRecommendation(b, user ?? null).score -
          scoreListingRecommendation(a, user ?? null).score
        );
      case 'closest':
        return a.distanceKm - b.distanceKm;
      case 'price_asc':
        return a.price - b.price;
      case 'price_desc':
        return b.price - a.price;
      case 'rating':
        return b.ratingAvg - a.ratingAvg;
      case 'newest':
      default:
        return b.createdAt - a.createdAt;
    }
  });
}
