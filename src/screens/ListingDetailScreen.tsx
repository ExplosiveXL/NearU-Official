import { useState } from 'react';
import {
  IoArrowBack,
  IoBusOutline,
  IoCalculatorOutline,
  IoCalendarOutline,
  IoCarOutline,
  IoCheckmarkCircle,
  IoClose,
  IoHeart,
  IoHeartOutline,
  IoNavigateOutline,
  IoShareOutline,
  IoShieldCheckmarkOutline,
  IoStar,
  IoStarOutline,
  IoWalkOutline,
} from 'react-icons/io5';
import { COLORS, UNIVERSITIES, VIEWING_TIME_SLOTS } from '../constants/theme';
import { useNearU } from '../context/NearUContext';
import { resolveListingImage } from '../components/ListingCard';
import { AffordabilityCalculator } from '../components/AffordabilityCalculator';
import { estimateCommute, getDirectionsUrl } from '../utils/geo';
import { VisitType } from '../types/models';

interface ListingDetailScreenProps {
  listingId: string;
  onBack: () => void;
  onEdit: (listingId: string) => void;
  onOpenChat: (conversationId: string) => void;
  onOpenSafety: () => void;
}

export function ListingDetailScreen({
  listingId,
  onBack,
  onEdit,
  onOpenChat,
  onOpenSafety,
}: ListingDetailScreenProps) {
  const {
    user,
    listings,
    savedIds,
    reviewsByListing,
    toggleSaveListing,
    addReview,
    startOrGetConversation,
    requestViewing,
    deleteListing,
    toggleListingAvailability,
  } = useNearU();

  const listing = listings.find((l) => l.listingId === listingId);
  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [activePhoto, setActivePhoto] = useState(0);
  const [showCalc, setShowCalc] = useState(false);

  // Viewing modal state
  const [showViewingModal, setShowViewingModal] = useState(false);
  const [visitDate, setVisitDate] = useState(() => {
    const d = new Date(Date.now() + 86400000 * 2);
    return d.toISOString().split('T')[0];
  });
  const [visitSlot, setVisitSlot] = useState(VIEWING_TIME_SLOTS[1]);
  const [visitType, setVisitType] = useState<VisitType>('in-person');
  const [visitNote, setVisitNote] = useState('');

  if (!listing) {
    return (
      <div className="nearu-screen">
        <header className="nearu-header">
          <button type="button" onClick={onBack} className="nearu-icon-btn" aria-label="Back">
            <IoArrowBack size={22} color="#FFFFFF" />
          </button>
          <span className="nearu-header-title">Listing</span>
          <div style={{ width: 40 }} />
        </header>
        <div className="nearu-body-surface">
          <p className="empty-text">Listing not found.</p>
        </div>
      </div>
    );
  }

  const photos = listing.imageUrls.length > 0 ? listing.imageUrls : [resolveListingImage(listing)];
  const currentPhoto = photos[Math.min(activePhoto, photos.length - 1)];
  const isSaved = savedIds.includes(listing.listingId);
  const isOwner = user?.uid === listing.landlordId;
  const reviews = reviewsByListing[listing.listingId] || [];
  const uni = UNIVERSITIES.find((u) => u.uniId === listing.universityId);
  const commute = estimateCommute(listing.distanceKm);

  const handleShare = async () => {
    const text = `Check out ${listing.title} near ${listing.universityName} on NearU — $${listing.price.toLocaleString()} ${listing.currency}/mo`;
    try {
      if (navigator.share) {
        await navigator.share({ title: listing.title, text });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        setToastMsg('Listing link details copied to clipboard.');
        setTimeout(() => setToastMsg(''), 2500);
      }
    } catch {
      // user canceled share
    }
  };

  const handleMessageLandlord = () => {
    const conversationId = startOrGetConversation(listing);
    onOpenChat(conversationId);
  };

  const handleBookViewing = () => {
    requestViewing({
      listing,
      date: visitDate,
      timeSlot: visitSlot,
      visitType,
      note: visitNote,
    });
    setShowViewingModal(false);
    setVisitNote('');
    setToastMsg(`Viewing requested for ${visitDate} at ${visitSlot} (also sent in chat).`);
    setTimeout(() => setToastMsg(''), 3500);
  };

  const submitReview = () => {
    if (!commentInput.trim()) return;
    addReview(listing.listingId, ratingInput, commentInput);
    setCommentInput('');
  };

  return (
    <div className="nearu-screen">
      <header className="nearu-header">
        <button type="button" onClick={onBack} className="nearu-icon-btn" aria-label="Back">
          <IoArrowBack size={22} color="#FFFFFF" />
        </button>
        <span className="nearu-header-title">{listing.title}</span>
        <div className="nearu-header-actions" style={{ gap: 2 }}>
          <button
            type="button"
            onClick={handleShare}
            className="nearu-icon-btn"
            aria-label="Share listing"
          >
            <IoShareOutline size={21} color="#FFFFFF" />
          </button>
          <button
            type="button"
            onClick={() => toggleSaveListing(listing.listingId)}
            className="nearu-icon-btn"
            aria-label={isSaved ? 'Remove from saved listings' : 'Save listing'}
          >
            {isSaved ? (
              <IoHeart size={22} color={COLORS.accentGold} />
            ) : (
              <IoHeartOutline size={22} color="#FFFFFF" />
            )}
          </button>
        </div>
      </header>

      <div className="nearu-body-surface">
        <div className="nearu-scroll">
          <div className="nearu-content-detail">
            <img src={currentPhoto} alt={listing.title} className="detail-hero-img" />
            {photos.length > 1 && (
              <div className="gallery-thumbs">
                {photos.map((url, idx) => (
                  <button
                    key={url + idx}
                    type="button"
                    onClick={() => setActivePhoto(idx)}
                    className={`gallery-thumb-btn${idx === activePhoto ? ' active' : ''}`}
                  >
                    <img src={url} alt={`Photo ${idx + 1}`} />
                  </button>
                ))}
              </div>
            )}

            <div className="detail-title-row">
              <h1 className="detail-title">{listing.title}</h1>
              {listing.isVerified && <IoCheckmarkCircle size={20} color={COLORS.primaryGreen} />}
            </div>

            <p className="detail-meta">
              {listing.roomType} · {listing.propertyType} · {listing.bedrooms} bed · {listing.bathrooms} bath · {listing.roomSize}
            </p>
            <p className="detail-address">{listing.locationAddress}</p>

            {/* Walking Distances & Estimated Commute Times */}
            <div className="commute-card">
              <div className="commute-row">
                <div className="commute-item">
                  <IoWalkOutline size={18} color={COLORS.deepGreen} />
                  <div>
                    <span className="commute-val">{commute.walkLabel}</span>
                    <span className="commute-lbl">Walk ({listing.distanceKm.toFixed(1)} km)</span>
                  </div>
                </div>
                <div className="commute-item">
                  <IoBusOutline size={18} color={COLORS.deepGreen} />
                  <div>
                    <span className="commute-val">{commute.transitLabel}</span>
                    <span className="commute-lbl">Transit / Taxi</span>
                  </div>
                </div>
                <div className="commute-item">
                  <IoCarOutline size={18} color={COLORS.deepGreen} />
                  <div>
                    <span className="commute-val">{commute.driveLabel}</span>
                    <span className="commute-lbl">Drive</span>
                  </div>
                </div>
              </div>
              <a
                href={getDirectionsUrl(listing.lat, listing.lng, uni)}
                target="_blank"
                rel="noopener noreferrer"
                className="directions-link"
              >
                <IoNavigateOutline size={15} />
                Open walking directions from {uni?.shortName || 'campus'}
              </a>
            </div>

            <p className="detail-description">{listing.description}</p>

            <h2 className="detail-section-title">Amenities</h2>
            <div className="chip-row" style={{ marginBottom: 16 }}>
              {listing.amenities.length > 0 ? (
                listing.amenities.map((a) => (
                  <span key={a} className="amenity-badge">
                    {a}
                  </span>
                ))
              ) : (
                <span className="landlord-sub">No amenities listed.</span>
              )}
            </div>

            <div className="landlord-box">
              <p className="landlord-name">{listing.landlordName}</p>
              <p className="landlord-sub">
                Hosting for {listing.landlordYearsHosting} years · {listing.availableSpaces} spaces
                available · {listing.isAvailable ? 'Available now' : 'Currently occupied'}
              </p>
            </div>

            {/* Embedded Affordability Calculator Toggle */}
            <button
              type="button"
              onClick={() => setShowCalc(!showCalc)}
              className="detail-tool-toggle"
            >
              <IoCalculatorOutline size={18} color={COLORS.deepGreen} />
              <span>{showCalc ? 'Hide Affordability Calculator' : 'Estimate My True Monthly Cost'}</span>
            </button>
            {showCalc && (
              <div style={{ marginBottom: 14 }}>
                <AffordabilityCalculator
                  initialRent={listing.price}
                  initialBudget={user?.monthlyBudget || Math.max(listing.price * 1.6, 75000)}
                  compact
                />
              </div>
            )}

            {/* Safety Reminder */}
            <button type="button" onClick={onOpenSafety} className="safety-inline-tip">
              <IoShieldCheckmarkOutline size={18} color={COLORS.deepGreen} />
              <span>Stay safe: never send deposits before viewing. View Safety Guide →</span>
            </button>

            {isOwner && (
              <div className="owner-actions">
                <button type="button" onClick={() => onEdit(listing.listingId)} className="owner-btn">
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => toggleListingAvailability(listing.listingId)}
                  className="owner-btn"
                >
                  {listing.isAvailable ? 'Mark Occupied' : 'Mark Available'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteListing(listing.listingId);
                    onBack();
                  }}
                  className="owner-btn danger"
                >
                  Delete
                </button>
              </div>
            )}

            <h2 className="detail-section-title">
              Rating & Reviews ({listing.ratingAvg > 0 ? listing.ratingAvg.toFixed(1) : 'New'} ★ ·{' '}
              {reviews.length})
            </h2>

            <div className="review-composer">
              <div className="stars-row">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRatingInput(star)}
                    aria-label={`Rate ${star} stars`}
                  >
                    {star <= ratingInput ? (
                      <IoStar size={22} color={COLORS.accentGoldDark} />
                    ) : (
                      <IoStarOutline size={22} color={COLORS.accentGoldDark} />
                    )}
                  </button>
                ))}
              </div>
              <input
                type="text"
                className="review-input"
                placeholder="Share your experience living near campus..."
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
              />
              <button type="button" onClick={submitReview} className="review-submit-btn">
                Post Review
              </button>
            </div>

            {reviews.map((rev) => (
              <div key={rev.reviewId} className="review-item">
                <div className="review-top">
                  <span className="reviewer-name">{rev.reviewerName}</span>
                  <span className="review-stars">{'★'.repeat(rev.rating)}</span>
                </div>
                <p className="review-comment">{rev.comment}</p>
              </div>
            ))}

            {toastMsg && <p className="share-toast">{toastMsg}</p>}
          </div>
        </div>
      </div>

      <div className="bottom-cta-wrap">
        <div className="bottom-cta">
          <div>
            <p className="cta-price">${listing.price.toLocaleString()}</p>
            <p className="cta-sub">{listing.currency} / month</p>
          </div>
          <div className="cta-buttons">
            <button type="button" onClick={handleMessageLandlord} className="msg-btn">
              Message
            </button>
            <button
              type="button"
              onClick={() => setShowViewingModal(true)}
              className="reserve-btn"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <IoCalendarOutline size={16} />
              Book Viewing
            </button>
          </div>
        </div>
      </div>

      {showViewingModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowViewingModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Schedule a Viewing"
        >
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="notif-header" style={{ marginBottom: 8 }}>
              <h3 className="modal-title" style={{ margin: 0 }}>Schedule Property Viewing</h3>
              <button
                type="button"
                onClick={() => setShowViewingModal(false)}
                aria-label="Close viewing modal"
              >
                <IoClose size={22} color={COLORS.ink} />
              </button>
            </div>
            <p className="landlord-sub" style={{ marginBottom: 10 }}>
              {listing.title} · Hosted by {listing.landlordName}
            </p>

            <p className="filter-label">Tour Type</p>
            <div className="settings-role-row" style={{ marginBottom: 10 }}>
              <button
                type="button"
                onClick={() => setVisitType('in-person')}
                className={`settings-role-btn${visitType === 'in-person' ? ' active' : ''}`}
              >
                In-Person
              </button>
              <button
                type="button"
                onClick={() => setVisitType('virtual')}
                className={`settings-role-btn${visitType === 'virtual' ? ' active' : ''}`}
              >
                Virtual Tour
              </button>
            </div>

            <p className="filter-label">Preferred Date</p>
            <input
              type="date"
              className="form-input"
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
            />

            <p className="filter-label">Time Slot</p>
            <div className="chip-row" style={{ marginBottom: 10 }}>
              {VIEWING_TIME_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setVisitSlot(slot)}
                  className={`chip${visitSlot === slot ? ' active' : ''}`}
                >
                  {slot}
                </button>
              ))}
            </div>

            <p className="filter-label">Note to Landlord (optional)</p>
            <input
              type="text"
              className="form-input"
              placeholder="Questions about move-in date, utilities, etc."
              value={visitNote}
              onChange={(e) => setVisitNote(e.target.value)}
            />

            <div className="modal-actions">
              <button
                type="button"
                onClick={() => setShowViewingModal(false)}
                className="reset-btn"
              >
                Cancel
              </button>
              <button type="button" onClick={handleBookViewing} className="apply-btn">
                Send Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
