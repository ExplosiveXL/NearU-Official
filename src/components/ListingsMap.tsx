import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { UNIVERSITIES } from '../constants/theme';
import { Listing } from '../types/models';
import { estimateCommute, getDirectionsUrl } from '../utils/geo';

interface ListingsMapProps {
  listings: Listing[];
  selectedUniversityId?: string;
  radiusKm?: number | null;
  onSelectListing: (listingId: string) => void;
}

function makePriceIcon(price: number, verified: boolean) {
  const label = price >= 1000 ? `$${Math.round(price / 1000)}k` : `$${price}`;
  const verifiedDot = verified ? '<span class="map-price-verified">✓</span>' : '';
  return L.divIcon({
    className: '',
    html: `<div class="map-price-pin">${label}${verifiedDot}</div>`,
    iconSize: [58, 28],
    iconAnchor: [29, 28],
    popupAnchor: [0, -28],
  });
}

function makeCampusIcon(shortName: string) {
  const label = shortName.split(' ')[0];
  return L.divIcon({
    className: '',
    html: `<div class="map-campus-pin">🎓 ${label}</div>`,
    iconSize: [74, 28],
    iconAnchor: [37, 14],
    popupAnchor: [0, -16],
  });
}

const ESRI_STREET_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
const ESRI_TOPO_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}';

function attachBaseTiles(map: L.Map) {
  let switchedToFallback = false;
  let errorCount = 0;

  const streetLayer = L.tileLayer(ESRI_STREET_URL, {
    attribution: 'Tiles &copy; Esri',
    maxZoom: 19,
    crossOrigin: true,
  }).addTo(map);

  streetLayer.on('tileerror', () => {
    errorCount += 1;
    if (!switchedToFallback && errorCount >= 3) {
      switchedToFallback = true;
      map.removeLayer(streetLayer);
      L.tileLayer(ESRI_TOPO_URL, {
        attribution: 'Tiles &copy; Esri',
        maxZoom: 19,
        crossOrigin: true,
      }).addTo(map);
    }
  });
}

function observeMapResize(map: L.Map, container: HTMLElement) {
  const refresh = () => {
    map.invalidateSize({ animate: false });
  };
  const rafId = window.requestAnimationFrame(refresh);
  const t1 = window.setTimeout(refresh, 150);
  const t2 = window.setTimeout(refresh, 450);

  const observer =
    typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => refresh()) : null;
  observer?.observe(container);

  return () => {
    window.cancelAnimationFrame(rafId);
    window.clearTimeout(t1);
    window.clearTimeout(t2);
    observer?.disconnect();
  };
}

export function ListingsMap({
  listings,
  selectedUniversityId = 'all',
  radiusKm = null,
  onSelectListing,
}: ListingsMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;
    const map = L.map(container, { preferCanvas: false }).setView([18.0268, -77.5037], 11);
    attachBaseTiles(map);
    const layer = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layer;

    const cleanupResize = observeMapResize(map, container);

    return () => {
      cleanupResize();
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    const bounds: L.LatLngExpression[] = [];

    const campuses =
      selectedUniversityId && selectedUniversityId !== 'all'
        ? UNIVERSITIES.filter((u) => u.uniId === selectedUniversityId)
        : UNIVERSITIES;

    campuses.forEach((uni) => {
      bounds.push([uni.lat, uni.lng]);
      const campusMarker = L.marker([uni.lat, uni.lng], {
        icon: makeCampusIcon(uni.shortName),
      }).addTo(layer);

      const popup = document.createElement('div');
      popup.style.fontFamily = 'inherit';
      const t = document.createElement('div');
      t.textContent = uni.name;
      t.style.fontWeight = '700';
      t.style.fontSize = '13px';
      const loc = document.createElement('div');
      loc.textContent = uni.location;
      loc.style.fontSize = '12px';
      loc.style.color = '#64748B';
      popup.appendChild(t);
      popup.appendChild(loc);
      campusMarker.bindPopup(popup);

      if (radiusKm && radiusKm > 0 && selectedUniversityId !== 'all') {
        L.circle([uni.lat, uni.lng], {
          radius: radiusKm * 1000,
          color: '#38B000',
          fillColor: '#38B000',
          fillOpacity: 0.08,
          weight: 2,
          dashArray: '6 6',
        }).addTo(layer);
      }
    });

    listings.forEach((item) => {
      if (
        !Number.isFinite(item.lat) ||
        !Number.isFinite(item.lng) ||
        (item.lat === 0 && item.lng === 0)
      ) {
        return;
      }
      bounds.push([item.lat, item.lng]);
      const uni = UNIVERSITIES.find((u) => u.uniId === item.universityId);
      const commute = estimateCommute(item.distanceKm);

      const marker = L.marker([item.lat, item.lng], {
        icon: makePriceIcon(item.price, item.isVerified),
      }).addTo(layer);

      const popupEl = document.createElement('div');
      popupEl.style.fontFamily = 'inherit';
      popupEl.style.minWidth = '185px';

      const titleEl = document.createElement('div');
      titleEl.textContent = item.title;
      titleEl.style.fontWeight = '700';
      titleEl.style.fontSize = '13px';
      titleEl.style.color = '#0F172A';

      const priceEl = document.createElement('div');
      priceEl.textContent = `$${item.price.toLocaleString()} ${item.currency}/mo`;
      priceEl.style.fontSize = '13px';
      priceEl.style.fontWeight = '800';
      priceEl.style.color = '#1B4332';
      priceEl.style.margin = '3px 0';

      const commuteEl = document.createElement('div');
      commuteEl.textContent = `${item.distanceKm.toFixed(1)} km · ${commute.walkLabel} walk · ${commute.driveLabel} drive`;
      commuteEl.style.fontSize = '11px';
      commuteEl.style.color = '#64748B';
      commuteEl.style.marginBottom = '8px';

      const actionsEl = document.createElement('div');
      actionsEl.style.display = 'flex';
      actionsEl.style.gap = '6px';

      const btnEl = document.createElement('button');
      btnEl.type = 'button';
      btnEl.textContent = 'View';
      btnEl.style.flex = '1';
      btnEl.style.background = '#38B000';
      btnEl.style.color = '#FFFFFF';
      btnEl.style.border = 'none';
      btnEl.style.borderRadius = '8px';
      btnEl.style.padding = '5px 10px';
      btnEl.style.fontSize = '12px';
      btnEl.style.fontWeight = '700';
      btnEl.style.cursor = 'pointer';
      btnEl.onclick = () => onSelectListing(item.listingId);

      const dirEl = document.createElement('a');
      dirEl.href = getDirectionsUrl(item.lat, item.lng, uni);
      dirEl.target = '_blank';
      dirEl.rel = 'noopener noreferrer';
      dirEl.textContent = 'Directions';
      dirEl.style.flex = '1';
      dirEl.style.textAlign = 'center';
      dirEl.style.textDecoration = 'none';
      dirEl.style.background = '#FACC15';
      dirEl.style.color = '#0F172A';
      dirEl.style.borderRadius = '8px';
      dirEl.style.padding = '5px 10px';
      dirEl.style.fontSize = '12px';
      dirEl.style.fontWeight = '700';

      actionsEl.appendChild(btnEl);
      actionsEl.appendChild(dirEl);

      popupEl.appendChild(titleEl);
      popupEl.appendChild(priceEl);
      popupEl.appendChild(commuteEl);
      popupEl.appendChild(actionsEl);

      marker.bindPopup(popupEl);
    });

    if (bounds.length > 0) {
      const targetBounds = L.latLngBounds(bounds);
      map.whenReady(() => {
        map.invalidateSize({ animate: false });
        map.fitBounds(targetBounds, { padding: [44, 44], maxZoom: 15 });
      });
    }
  }, [listings, selectedUniversityId, radiusKm, onSelectListing]);

  return (
    <div className="listings-map-wrap">
      <div ref={containerRef} className="listings-map-container" aria-label="Listings map" />
      <div className="map-legend">
        <span>🎓 Campus</span>
        <span>
          <i className="legend-dot" /> Listing price pin
        </span>
      </div>
    </div>
  );
}

interface LocationPickerMapProps {
  universityId: string;
  lat: number;
  lng: number;
  onChange: (lat: number, lng: number) => void;
}

const pinIcon = L.divIcon({
  className: '',
  html: '<div class="nearu-map-pin"></div>',
  iconSize: [24, 24],
  iconAnchor: [12, 24],
});

export function LocationPickerMap({
  universityId,
  lat,
  lng,
  onChange,
}: LocationPickerMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const campusMarkerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;
    const map = L.map(container).setView([lat, lng], 14);
    attachBaseTiles(map);

    const marker = L.marker([lat, lng], { icon: pinIcon, draggable: true }).addTo(map);
    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      onChangeRef.current(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      marker.setLatLng(e.latlng);
      onChangeRef.current(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    });

    mapRef.current = map;
    markerRef.current = marker;

    const cleanupResize = observeMapResize(map, container);

    return () => {
      cleanupResize();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      campusMarkerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
    }
  }, [lat, lng]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const uni = UNIVERSITIES.find((u) => u.uniId === universityId);
    if (!uni) return;
    if (campusMarkerRef.current) {
      campusMarkerRef.current.remove();
    }
    campusMarkerRef.current = L.marker([uni.lat, uni.lng], {
      icon: makeCampusIcon(uni.shortName),
    }).addTo(map);
    map.setView([lat, lng], 14);
  }, [universityId]);

  return (
    <div
      ref={containerRef}
      className="location-picker-map"
      aria-label="Click map or drag pin to set property location"
    />
  );
}
