import { useEffect, useMemo, useState } from 'react';
import {
  IoAdd,
  IoChevronDown,
  IoClose,
  IoListOutline,
  IoMapOutline,
  IoOptionsOutline,
  IoSearch,
} from 'react-icons/io5';
import { AMENITIES_OPTIONS, COLORS, UNIVERSITIES } from '../constants/theme';
import { NearULogo } from '../components/NearULogo';
import { ListingCard } from '../components/ListingCard';
import { ListingsMap } from '../components/ListingsMap';
import { useNearU } from '../context/NearUContext';
import {
  countActiveFilters,
  DEFAULT_FILTERS,
  filterAndSortListings,
  scoreListingRecommendation,
} from '../utils/listings';
import { FilterState, SortOption } from '../types/models';

interface ListingsScreenProps {
  initialUniversityId?: string;
  onOpenListing: (listingId: string) => void;
  onAddListing: () => void;
}

export function ListingsScreen({
  initialUniversityId,
  onOpenListing,
  onAddListing,
}: ListingsScreenProps) {
  const { user, listings, savedIds, toggleSaveListing } = useNearU();
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    ...DEFAULT_FILTERS,
    universityId: initialUniversityId || 'all',
  });

  useEffect(() => {
    if (initialUniversityId) {
      setFilters((f) => ({ ...f, universityId: initialUniversityId }));
    }
  }, [initialUniversityId]);

  const filtered = useMemo(
    () => filterAndSortListings(listings, search, filters, sortBy, user?.uid, user),
    [listings, search, filters, sortBy, user],
  );

  const activeFilterCount = countActiveFilters(filters);

  const cycleSort = () => {
    const order: SortOption[] = [
      'recommended',
      'closest',
      'price_asc',
      'price_desc',
      'rating',
      'newest',
    ];
    const next = order[(order.indexOf(sortBy) + 1) % order.length];
    setSortBy(next);
  };

  const sortLabel: Record<SortOption, string> = {
    recommended: 'Best Match',
    closest: 'Closest',
    price_asc: 'Price: Low',
    price_desc: 'Price: High',
    rating: 'Top Rated',
    newest: 'Newest',
  };

  const toggleAmenity = (amenity: string) => {
    setFilters((f) => ({
      ...f,
      amenities: f.amenities.includes(amenity)
        ? f.amenities.filter((a) => a !== amenity)
        : [...f.amenities, amenity],
    }));
  };

  return (
    <div className="nearu-screen">
      <header className="nearu-header">
        <NearULogo size={30} lightText />
        <button
          type="button"
          onClick={() => setViewMode(viewMode === 'list' ? 'map' : 'list')}
          className="map-toggle-btn"
        >
          {viewMode === 'list' ? (
            <IoMapOutline size={18} color={COLORS.ink} />
          ) : (
            <IoListOutline size={18} color={COLORS.ink} />
          )}
          {viewMode === 'list' ? 'Map' : 'List'}
        </button>
      </header>

      <div className="nearu-body-surface">
        <div className="nearu-scroll">
          <div className="nearu-content" style={{ display: 'flex', flexDirection: 'column', minHeight: '100%' }}>
            <div className="search-box">
              <IoSearch size={18} color={COLORS.mutedInk} />
              <input
                type="text"
                className="search-input"
                placeholder="Smart search: Wi-Fi, gated, UWI, studio, street..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="controls-row">
              <button type="button" onClick={cycleSort} className="control-btn">
                Sort: {sortLabel[sortBy]}
                <IoChevronDown size={15} color={COLORS.ink} />
              </button>
              <button
                type="button"
                onClick={() => setShowFilters(true)}
                className={`control-btn${activeFilterCount > 0 ? ' active' : ''}`}
              >
                Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                <IoOptionsOutline size={15} color={COLORS.ink} />
              </button>
            </div>

            <p className="results-meta">
              Showing <strong>{filtered.length}</strong> {filtered.length === 1 ? 'property' : 'properties'}
              {filters.universityId !== 'all'
                ? ` near ${UNIVERSITIES.find((u) => u.uniId === filters.universityId)?.shortName}`
                : ''}
            </p>

            {viewMode === 'map' ? (
              <ListingsMap
                listings={filtered}
                selectedUniversityId={filters.universityId}
                radiusKm={filters.maxDistanceKm}
                onSelectListing={onOpenListing}
              />
            ) : filtered.length > 0 ? (
              <div className="listings-grid">
                {filtered.map((item) => {
                  const rec = sortBy === 'recommended' ? scoreListingRecommendation(item, user) : undefined;
                  return (
                    <ListingCard
                      key={item.listingId}
                      listing={item}
                      matchScore={rec?.score}
                      matchReason={rec?.reasons.join(' · ')}
                      isSaved={savedIds.includes(item.listingId)}
                      onToggleSave={() => toggleSaveListing(item.listingId)}
                      onPress={() => onOpenListing(item.listingId)}
                    />
                  );
                })}
              </div>
            ) : (
              <p className="empty-text">No listings match your current filters.</p>
            )}
          </div>
        </div>

        {user?.accountType === 'landlord' && (
          <button
            type="button"
            onClick={onAddListing}
            className="fab-btn"
            aria-label="Add new listing"
          >
            <IoAdd size={28} color="#FFFFFF" />
          </button>
        )}
      </div>

      {showFilters && (
        <div
          className="modal-overlay"
          onClick={() => setShowFilters(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Advanced Filters"
        >
          <div className="modal-sheet modal-sheet-scroll" onClick={(e) => e.stopPropagation()}>
            <div className="notif-header" style={{ marginBottom: 8 }}>
              <h3 className="modal-title" style={{ margin: 0 }}>Advanced Filters</h3>
              <button type="button" onClick={() => setShowFilters(false)} aria-label="Close filters">
                <IoClose size={22} color={COLORS.ink} />
              </button>
            </div>

            <p className="filter-label">University Campus</p>
            <div className="chip-row">
              <button
                type="button"
                onClick={() => setFilters((f) => ({ ...f, universityId: 'all' }))}
                className={`chip${filters.universityId === 'all' ? ' active' : ''}`}
              >
                All
              </button>
              {UNIVERSITIES.map((u) => (
                <button
                  key={u.uniId}
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, universityId: u.uniId }))}
                  className={`chip${filters.universityId === u.uniId ? ' active' : ''}`}
                >
                  {u.shortName}
                </button>
              ))}
            </div>

            <p className="filter-label">
              Max Monthly Rent (JMD):{' '}
              <strong>
                {filters.maxPrice === null ? 'Any' : `$${filters.maxPrice.toLocaleString()}`}
              </strong>
            </p>
            <input
              type="range"
              className="range-input"
              min={15000}
              max={200000}
              step={5000}
              value={filters.maxPrice ?? 200000}
              onChange={(e) => {
                const v = Number(e.target.value);
                setFilters((f) => ({ ...f, maxPrice: v >= 200000 ? null : v }));
              }}
            />

            <p className="filter-label">Max Distance from Campus</p>
            <div className="chip-row">
              {[null, 0.5, 1, 2, 5].map((km) => (
                <button
                  key={String(km)}
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, maxDistanceKm: km }))}
                  className={`chip${filters.maxDistanceKm === km ? ' active' : ''}`}
                >
                  {km === null ? 'Any' : `≤ ${km} km`}
                </button>
              ))}
            </div>

            <p className="filter-label">Occupancy Type</p>
            <div className="chip-row">
              {['all', 'Single', 'Shared', 'Studio', 'Apartment'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, roomType: type }))}
                  className={`chip${filters.roomType === type ? ' active' : ''}`}
                >
                  {type === 'all' ? 'Any' : type}
                </button>
              ))}
            </div>

            <p className="filter-label">Property Type</p>
            <div className="chip-row">
              {['all', 'House', 'Apartment', 'Townhouse', 'Boarding'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, propertyType: type }))}
                  className={`chip${filters.propertyType === type ? ' active' : ''}`}
                >
                  {type === 'all' ? 'Any' : type}
                </button>
              ))}
            </div>

            <p className="filter-label">Room Space</p>
            <div className="chip-row">
              {['all', 'Compact', 'Standard', 'Spacious'].map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, roomSize: size }))}
                  className={`chip${filters.roomSize === size ? ' active' : ''}`}
                >
                  {size === 'all' ? 'Any' : size}
                </button>
              ))}
            </div>

            <p className="filter-label">Minimum Rating</p>
            <div className="chip-row">
              {[0, 3, 4, 4.5].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setFilters((f) => ({ ...f, minRating: r }))}
                  className={`chip${filters.minRating === r ? ' active' : ''}`}
                >
                  {r === 0 ? 'Any' : `${r}+ ★`}
                </button>
              ))}
            </div>

            <p className="filter-label">Must-Have Amenities</p>
            <div className="chip-row">
              {AMENITIES_OPTIONS.map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => toggleAmenity(a)}
                  className={`chip${filters.amenities.includes(a) ? ' active' : ''}`}
                >
                  {a}
                </button>
              ))}
            </div>

            <div className="filter-toggles">
              <label className="toggle-label">
                <input
                  type="checkbox"
                  checked={filters.availableOnly}
                  onChange={(e) => setFilters((f) => ({ ...f, availableOnly: e.target.checked }))}
                />
                Available now only
              </label>
              <label className="toggle-label">
                <input
                  type="checkbox"
                  checked={filters.verifiedOnly}
                  onChange={(e) => setFilters((f) => ({ ...f, verifiedOnly: e.target.checked }))}
                />
                Verified landlords only
              </label>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                onClick={() => setFilters(DEFAULT_FILTERS)}
                className="reset-btn"
              >
                Reset All
              </button>
              <button type="button" onClick={() => setShowFilters(false)} className="apply-btn">
                Show {filtered.length} Results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
