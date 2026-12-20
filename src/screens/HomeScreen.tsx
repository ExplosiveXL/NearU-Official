import { useMemo, useState } from 'react';
import {
  IoArrowForward,
  IoCalculatorOutline,
  IoCalendarOutline,
  IoCloseCircle,
  IoNotificationsOutline,
  IoPeopleOutline,
  IoPersonCircleOutline,
  IoSearch,
  IoShieldCheckmarkOutline,
} from 'react-icons/io5';
import { COLORS, UNIVERSITIES } from '../constants/theme';
import { NearULogo } from '../components/NearULogo';
import { ListingCard } from '../components/ListingCard';
import { useNearU } from '../context/NearUContext';
import { scoreListingRecommendation } from '../utils/listings';
import { HubSection } from './ToolsScreen';

interface HomeScreenProps {
  onOpenTab: (tab: 'Listings' | 'Chats' | 'Settings', uniId?: string) => void;
  onOpenHub: (section: HubSection) => void;
  onOpenListing: (listingId: string) => void;
  onOpenNotifications: () => void;
}

export function HomeScreen({
  onOpenTab,
  onOpenHub,
  onOpenListing,
  onOpenNotifications,
}: HomeScreenProps) {
  const { user, listings, savedIds, unreadNotificationCount, toggleSaveListing } = useNearU();
  const [search, setSearch] = useState('');
  const [selectedUni, setSelectedUni] = useState<string>(user?.universityId || 'all');

  const published = useMemo(
    () =>
      listings.filter((l) => {
        if (l.status !== 'published') return false;
        if (selectedUni !== 'all' && l.universityId !== selectedUni) return false;
        if (search.trim()) {
          const hay = `${l.title} ${l.description} ${l.locationAddress} ${l.universityName} ${l.amenities.join(' ')}`.toLowerCase();
          return hay.includes(search.trim().toLowerCase());
        }
        return true;
      }),
    [listings, selectedUni, search],
  );

  const recommended = useMemo(
    () =>
      [...published]
        .map((listing) => ({
          listing,
          rec: scoreListingRecommendation(listing, user),
        }))
        .sort((a, b) => b.rec.score - a.rec.score),
    [published, user],
  );

  const closest = useMemo(
    () => [...published].sort((a, b) => a.distanceKm - b.distanceKm),
    [published],
  );

  const singleOccupancy = useMemo(
    () => published.filter((l) => l.roomType === 'Single' || l.roomType === 'Studio'),
    [published],
  );

  const campusStats = useMemo(
    () =>
      UNIVERSITIES.map((uni) => {
        const items = listings.filter((l) => l.status === 'published' && l.universityId === uni.uniId);
        const avgPrice =
          items.length > 0
            ? Math.round(items.reduce((sum, l) => sum + l.price, 0) / items.length)
            : 0;
        return { uni, count: items.length, avgPrice };
      }),
    [listings],
  );

  return (
    <div className="nearu-screen">
      <header className="nearu-header">
        <NearULogo size={30} lightText />
        <div className="nearu-header-actions">
          <button
            type="button"
            onClick={onOpenNotifications}
            className="nearu-icon-btn"
            style={{ position: 'relative' }}
            aria-label="Open notifications"
          >
            <IoNotificationsOutline size={22} color="#FFFFFF" />
            {unreadNotificationCount > 0 && (
              <span className="nav-badge">{unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}</span>
            )}
          </button>
          <button
            type="button"
            onClick={() => onOpenTab('Settings')}
            className="nearu-icon-btn"
            aria-label="Open profile settings"
          >
            <IoPersonCircleOutline size={24} color="#FFFFFF" />
          </button>
        </div>
      </header>

      <div className="nearu-body-surface">
        <div className="nearu-scroll">
          <div className="nearu-content">
            <div className="search-box">
              <IoSearch size={18} color={COLORS.mutedInk} />
              <input
                type="text"
                className="search-input"
                placeholder="Search by address, amenity, campus, or room..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search.length > 0 && (
                <button type="button" onClick={() => setSearch('')} aria-label="Clear search">
                  <IoCloseCircle size={18} color={COLORS.mutedInk} />
                </button>
              )}
            </div>

            <div className="quick-tools-row">
              <button type="button" onClick={() => onOpenHub('roommates')} className="quick-tool-btn">
                <IoPeopleOutline size={18} color={COLORS.deepGreen} />
                <span>Roommates</span>
              </button>
              <button type="button" onClick={() => onOpenHub('calculator')} className="quick-tool-btn">
                <IoCalculatorOutline size={18} color={COLORS.deepGreen} />
                <span>Budget Calc</span>
              </button>
              <button type="button" onClick={() => onOpenHub('viewings')} className="quick-tool-btn">
                <IoCalendarOutline size={18} color={COLORS.deepGreen} />
                <span>Viewings</span>
              </button>
              <button type="button" onClick={() => onOpenHub('safety')} className="quick-tool-btn">
                <IoShieldCheckmarkOutline size={18} color={COLORS.deepGreen} />
                <span>Safety Guide</span>
              </button>
            </div>

            <div className="section-header" style={{ marginTop: 14 }}>
              <h2 className="section-title">Explore by Campus</h2>
            </div>
            <div className="campus-cards-row">
              {campusStats.map(({ uni, count, avgPrice }) => (
                <button
                  key={uni.uniId}
                  type="button"
                  onClick={() => onOpenTab('Listings', uni.uniId)}
                  className={`campus-card${selectedUni === uni.uniId ? ' active' : ''}`}
                >
                  <span className="campus-card-title">{uni.shortName}</span>
                  <span className="campus-card-sub">
                    {count} {count === 1 ? 'listing' : 'listings'}
                    {avgPrice > 0 ? ` · avg $${Math.round(avgPrice / 1000)}k` : ''}
                  </span>
                </button>
              ))}
            </div>

            <div className="uni-bar">
              <button
                type="button"
                onClick={() => setSelectedUni('all')}
                className={`uni-btn${selectedUni === 'all' ? ' active' : ''}`}
              >
                All Campuses
              </button>
              {UNIVERSITIES.map((u) => (
                <button
                  key={u.uniId}
                  type="button"
                  onClick={() => setSelectedUni(u.uniId)}
                  className={`uni-btn${selectedUni === u.uniId ? ' active' : ''}`}
                >
                  {u.shortName}
                </button>
              ))}
            </div>

            <div className="section-header">
              <h2 className="section-title">Recommended for You</h2>
              <button type="button" onClick={() => onOpenTab('Listings')} aria-label="See all recommendations">
                <IoArrowForward size={20} color={COLORS.ink} />
              </button>
            </div>
            <div className="carousel">
              {recommended.length > 0 ? (
                recommended.map(({ listing, rec }) => (
                  <ListingCard
                    key={listing.listingId}
                    listing={listing}
                    compact
                    matchScore={rec.score}
                    matchReason={rec.reasons.join(' · ')}
                    isSaved={savedIds.includes(listing.listingId)}
                    onToggleSave={() => toggleSaveListing(listing.listingId)}
                    onPress={() => onOpenListing(listing.listingId)}
                  />
                ))
              ) : (
                <p className="empty-text" style={{ marginTop: 12 }}>
                  No published listings found for this campus yet.
                </p>
              )}
            </div>

            <div className="section-header">
              <h2 className="section-title">Houses Closest to You</h2>
              <button type="button" onClick={() => onOpenTab('Listings')} aria-label="See all listings">
                <IoArrowForward size={20} color={COLORS.ink} />
              </button>
            </div>

            <div className="carousel">
              {closest.length > 0 ? (
                closest.map((listing) => (
                  <ListingCard
                    key={listing.listingId}
                    listing={listing}
                    compact
                    isSaved={savedIds.includes(listing.listingId)}
                    onToggleSave={() => toggleSaveListing(listing.listingId)}
                    onPress={() => onOpenListing(listing.listingId)}
                  />
                ))
              ) : (
                <p className="empty-text" style={{ marginTop: 12 }}>
                  No published listings found for this campus yet.
                </p>
              )}
            </div>

            <div className="section-header">
              <h2 className="section-title">Singular Occupancy</h2>
              <button type="button" onClick={() => onOpenTab('Listings')} aria-label="See all single occupancy listings">
                <IoArrowForward size={20} color={COLORS.ink} />
              </button>
            </div>

            <div className="carousel">
              {singleOccupancy.length > 0 ? (
                singleOccupancy.map((listing) => (
                  <ListingCard
                    key={listing.listingId}
                    listing={listing}
                    compact
                    isSaved={savedIds.includes(listing.listingId)}
                    onToggleSave={() => toggleSaveListing(listing.listingId)}
                    onPress={() => onOpenListing(listing.listingId)}
                  />
                ))
              ) : (
                <p className="empty-text" style={{ marginTop: 12 }}>
                  No single or studio listings match your current filter.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
