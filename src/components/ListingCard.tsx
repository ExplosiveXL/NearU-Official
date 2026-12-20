import { IoCheckmarkCircle, IoHeart, IoHeartOutline, IoStar, IoWalkOutline } from 'react-icons/io5';
import { Listing } from '../types/models';
import { COLORS } from '../constants/theme';
import { estimateCommute } from '../utils/geo';
import placeholderImg from '../assets/listings/studio.jpg';

export function resolveListingImage(listing: Listing): string {
  if (listing.imageUrls.length > 0 && listing.imageUrls[0]) {
    return listing.imageUrls[0];
  }
  return placeholderImg;
}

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

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onPress}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPress();
        }
      }}
      className={`listing-card${compact ? ' compact' : ''}`}
    >
      <div className="listing-card-image-wrap">
        <img
          src={resolveListingImage(listing)}
          alt={listing.title}
          className="listing-card-image"
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave();
          }}
          className="listing-heart-btn"
          aria-label={isSaved ? 'Remove from saved listings' : 'Save listing'}
        >
          {isSaved ? (
            <IoHeart size={18} color={COLORS.danger} />
          ) : (
            <IoHeartOutline size={18} color={COLORS.ink} />
          )}
        </button>
        {listing.status === 'draft' && <span className="draft-tag">Draft</span>}
        {listing.status !== 'draft' && matchScore !== undefined && (
          <span className="match-tag">{matchScore}% match</span>
        )}
        {!listing.isAvailable && <span className="occupied-tag">Occupied</span>}
      </div>

      <div className="listing-card-body">
        <div className="listing-meta-row">
          <span className="listing-meta-text" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            {listing.roomType} · {listing.distanceKm.toFixed(1)} km · <IoWalkOutline size={12} /> {commute.walkLabel}
          </span>
          {listing.isVerified && <IoCheckmarkCircle size={14} color={COLORS.primaryGreen} />}
        </div>
        <p className="listing-title">{listing.title}</p>
        <p className="listing-address">{listing.locationAddress}</p>
        {matchReason && <p className="match-reason-line">{matchReason}</p>}
        <div className="listing-footer-row">
          <span className="listing-price">
            ${listing.price.toLocaleString()}{' '}
            <span className="listing-currency">{listing.currency}/mo</span>
          </span>
          <span className="listing-rating-wrap">
            <IoStar size={13} color={COLORS.accentGoldDark} />
            {listing.ratingAvg > 0 ? listing.ratingAvg.toFixed(1) : 'New'}
          </span>
        </div>
      </div>
    </div>
  );
}
