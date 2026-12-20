import { UNIVERSITIES } from '../constants/theme';
import { University } from '../types/models';

const EARTH_RADIUS_KM = 6371;
const ROAD_FACTOR = 1.22;

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const roadKm = EARTH_RADIUS_KM * c * ROAD_FACTOR;
  return Math.max(0.1, Number(roadKm.toFixed(1)));
}

export function distanceToCampus(
  lat: number,
  lng: number,
  universityId: string,
): number {
  const uni = UNIVERSITIES.find((u) => u.uniId === universityId);
  if (!uni || !Number.isFinite(lat) || !Number.isFinite(lng)) return 0.5;
  return calculateDistanceKm(lat, lng, uni.lat, uni.lng);
}

export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hrs} hr` : `${hrs} hr ${rem} min`;
}

export function estimateCommute(distanceKm: number) {
  const safeKm = Math.max(0.1, distanceKm);
  // Typical averages: walking 4.8 km/h, campus shuttle/route taxi 20 km/h, car 32 km/h
  const walkMinutes = Math.max(2, Math.round((safeKm / 4.8) * 60));
  const transitMinutes = Math.max(3, Math.round((safeKm / 20) * 60) + 3);
  const driveMinutes = Math.max(2, Math.round((safeKm / 32) * 60));

  return {
    walkMinutes,
    transitMinutes,
    driveMinutes,
    walkLabel: formatMinutes(walkMinutes),
    transitLabel: formatMinutes(transitMinutes),
    driveLabel: formatMinutes(driveMinutes),
  };
}

export function getDirectionsUrl(lat: number, lng: number, university?: University): string {
  const dest = `${lat},${lng}`;
  if (university) {
    return `https://www.google.com/maps/dir/?api=1&origin=${university.lat},${university.lng}&destination=${dest}&travelmode=walking`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${dest}`;
}
