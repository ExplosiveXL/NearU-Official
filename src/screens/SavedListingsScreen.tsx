import { useMemo, useState } from 'react';
import { IoGitCompareOutline, IoSearch } from 'react-icons/io5';
import { COLORS } from '../constants/theme';
import { NearULogo } from '../components/NearULogo';
import { ListingCard } from '../components/ListingCard';
import { useNearU } from '../context/NearUContext';
import { estimateCommute } from '../utils/geo';

interface SavedListingsScreenProps {
  onOpenListing: (listingId: string) => void;
}

export function SavedListingsScreen({ onOpenListing }: SavedListingsScreenProps) {
  const { listings, savedIds, savedNotes, setSavedNote, toggleSaveListing } = useNearU();
  const [search, setSearch] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);

  const savedListings = useMemo(
    () =>
      listings.filter((l) => {
        if (!savedIds.includes(l.listingId)) return false;
        if (!search.trim()) return true;
        return `${l.title} ${l.locationAddress} ${savedNotes[l.listingId] || ''}`
          .toLowerCase()
          .includes(search.toLowerCase());
      }),
    [listings, savedIds, savedNotes, search],
  );

  const compared = useMemo(
    () => savedListings.filter((l) => compareIds.includes(l.listingId)),
    [savedListings, compareIds],
  );

  const toggleCompare = (listingId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(listingId)) return prev.filter((id) => id !== listingId);
      if (prev.length >= 3) return [...prev.slice(1), listingId];
      return [...prev, listingId];
    });
  };

  return (
    <div className="nearu-screen">
      <header className="nearu-header">
        <NearULogo size={30} lightText />
        {compareIds.length >= 2 && (
          <button
            type="button"
            onClick={() => setShowCompare(!showCompare)}
            className="map-toggle-btn"
          >
            <IoGitCompareOutline size={16} color={COLORS.ink} />
            {showCompare ? 'Hide Compare' : `Compare (${compareIds.length})`}
          </button>
        )}
      </header>
      <div className="nearu-body-surface">
        <div className="nearu-scroll">
          <div className="nearu-content">
            <div className="search-box" style={{ marginBottom: 14 }}>
              <IoSearch size={18} color={COLORS.mutedInk} />
              <input
                type="text"
                className="search-input"
                placeholder="Search saved homes or personal notes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="hub-section-head">
              <h2 className="page-title" style={{ marginBottom: 4 }}>
                Saved Properties ({savedListings.length})
              </h2>
              {savedListings.length >= 2 && (
                <p className="hub-sub">Select 2–3 saved homes to compare side-by-side.</p>
              )}
            </div>

            {showCompare && compared.length >= 2 && (
              <div className="compare-table-wrap">
                <table className="compare-table">
                  <thead>
                    <tr>
                      <th>Feature</th>
                      {compared.map((l) => (
                        <th key={l.listingId}>{l.title}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Price / mo</td>
                      {compared.map((l) => (
                        <td key={l.listingId}>
                          <strong>${l.price.toLocaleString()} {l.currency}</strong>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td>Distance</td>
                      {compared.map((l) => {
                        const c = estimateCommute(l.distanceKm);
                        return (
                          <td key={l.listingId}>
                            {l.distanceKm.toFixed(1)} km ({c.walkLabel} walk)
                          </td>
                        );
                      })}
                    </tr>
                    <tr>
                      <td>Type & Size</td>
                      {compared.map((l) => (
                        <td key={l.listingId}>
                          {l.roomType} · {l.propertyType} · {l.roomSize}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td>Rating</td>
                      {compared.map((l) => (
                        <td key={l.listingId}>
                          {l.ratingAvg > 0 ? `${l.ratingAvg.toFixed(1)} ★ (${l.reviewCount})` : 'New'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td>Status</td>
                      {compared.map((l) => (
                        <td key={l.listingId}>
                          {l.isAvailable ? 'Available' : 'Occupied'}
                          {l.isVerified ? ' · Verified' : ''}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td>Amenities</td>
                      {compared.map((l) => (
                        <td key={l.listingId}>{l.amenities.slice(0, 4).join(', ') || '—'}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {savedListings.length > 0 ? (
              <div className="listings-grid">
                {savedListings.map((item) => {
                  const isComparing = compareIds.includes(item.listingId);
                  return (
                    <div key={item.listingId} className="saved-item-wrap">
                      <ListingCard
                        listing={item}
                        isSaved
                        onToggleSave={() => toggleSaveListing(item.listingId)}
                        onPress={() => onOpenListing(item.listingId)}
                      />
                      <div className="saved-item-meta">
                        <input
                          type="text"
                          className="saved-note-input"
                          placeholder="Add personal note (e.g. near bus stop)..."
                          value={savedNotes[item.listingId] || ''}
                          onChange={(e) => setSavedNote(item.listingId, e.target.value)}
                        />
                        {savedListings.length >= 2 && (
                          <button
                            type="button"
                            onClick={() => toggleCompare(item.listingId)}
                            className={`chip${isComparing ? ' active' : ''}`}
                          >
                            {isComparing ? 'Comparing ✓' : '+ Compare'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="empty-text">Tap the heart icon on any listing to save it here.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
