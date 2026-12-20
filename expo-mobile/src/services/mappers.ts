import { ChatMessage, Conversation, Listing, Review } from '../types/models';

export interface Doc {
  $id: string;
  $createdAt: string;
  $updatedAt: string;
  [key: string]: unknown;
}

export function imageUrlFor(
  endpoint: string,
  projectId: string,
  bucketId: string,
  fileId: string,
): string {
  return `${endpoint}/storage/buckets/${bucketId}/files/${fileId}/view?project=${projectId}`;
}

export function fileIdFromUrl(url: string): string | null {
  const m = url.match(/\/files\/([^/]+)\/view/);
  return m ? m[1] : null;
}

export function isLocalUri(uri: string): boolean {
  return !/^https?:\/\//i.test(uri);
}

export function docToListing(
  doc: Doc,
  urlFor: (fileId: string) => string,
): Listing {
  const imageFileIds = Array.isArray(doc.imageFileIds) ? (doc.imageFileIds as string[]) : [];
  const amenities = Array.isArray(doc.amenities) ? (doc.amenities as string[]) : [];
  return {
    listingId: doc.$id,
    landlordId: String(doc.landlordId || ''),
    landlordName: String(doc.landlordName || 'Landlord'),
    landlordYearsHosting: Number(doc.landlordYearsHosting ?? 1),
    title: String(doc.title || ''),
    description: String(doc.description || ''),
    price: Number(doc.price ?? 0),
    currency: doc.currency === 'USD' ? 'USD' : 'JMD',
    locationAddress: String(doc.locationAddress || ''),
    universityId: String(doc.universityId || 'ncu'),
    universityName: String(doc.universityName || ''),
    distanceKm: Number(doc.distanceKm ?? 0),
    roomType: (doc.roomType as Listing['roomType']) || 'Single',
    propertyType: (doc.propertyType as Listing['propertyType']) || 'Apartment',
    bedrooms: Number(doc.bedrooms ?? 1),
    bathrooms: Number(doc.bathrooms ?? 1),
    roomSize: (doc.roomSize as Listing['roomSize']) || 'Standard',
    availableSpaces: Number(doc.availableSpaces ?? 1),
    isAvailable: Boolean(doc.isAvailable),
    status: doc.status === 'draft' ? 'draft' : 'published',
    amenities,
    imageUrls: imageFileIds.map(urlFor),
    lat: Number(doc.lat ?? 18.0268),
    lng: Number(doc.lng ?? -77.5037),
    isVerified: Boolean(doc.isVerified),
    ratingAvg: 0,
    reviewCount: 0,
    createdAt: Date.parse(doc.$createdAt) || Date.now(),
  };
}

export function listingToData(
  l: Omit<Listing, 'listingId' | 'createdAt' | 'ratingAvg' | 'reviewCount' | 'imageUrls'>,
  imageFileIds: string[],
) {
  return {
    landlordId: l.landlordId,
    landlordName: l.landlordName,
    landlordYearsHosting: l.landlordYearsHosting,
    title: l.title,
    description: l.description,
    price: l.price,
    currency: l.currency,
    locationAddress: l.locationAddress,
    universityId: l.universityId,
    universityName: l.universityName,
    distanceKm: l.distanceKm,
    roomType: l.roomType,
    propertyType: l.propertyType,
    bedrooms: l.bedrooms,
    bathrooms: l.bathrooms,
    roomSize: l.roomSize,
    availableSpaces: l.availableSpaces,
    isAvailable: l.isAvailable,
    status: l.status,
    amenities: l.amenities,
    imageFileIds,
    lat: l.lat,
    lng: l.lng,
    isVerified: l.isVerified,
  };
}

export function docToReview(doc: Doc): Review {
  return {
    reviewId: doc.$id,
    listingId: String(doc.listingId || ''),
    reviewerId: String(doc.reviewerId || ''),
    reviewerName: String(doc.reviewerName || 'Student'),
    rating: Number(doc.rating ?? 5),
    comment: String(doc.comment || ''),
    createdAt: Date.parse(doc.$createdAt) || Date.now(),
  };
}

export function docToMessage(doc: Doc): ChatMessage {
  return {
    messageId: doc.$id,
    conversationId: String(doc.conversationId || ''),
    senderId: String(doc.senderId || ''),
    senderName: String(doc.senderName || ''),
    messageText: String(doc.messageText || ''),
    sentAt: Date.parse(doc.$createdAt) || Date.now(),
  };
}

export function docToConversation(doc: Doc, messages: ChatMessage[] = []): Conversation {
  return {
    conversationId: doc.$id,
    listingId: String(doc.listingId || ''),
    listingTitle: String(doc.listingTitle || ''),
    studentId: String(doc.studentId || ''),
    studentName: String(doc.studentName || ''),
    landlordId: String(doc.landlordId || ''),
    landlordName: String(doc.landlordName || ''),
    lastMessage: String(doc.lastMessage || ''),
    updatedAt: Date.parse(doc.$updatedAt) || Date.now(),
    messages,
  };
}

export function applyRatings(
  listings: Listing[],
  reviewsByListing: Record<string, Review[]>,
): Listing[] {
  return listings.map((l) => {
    const rs = reviewsByListing[l.listingId];
    if (!rs || rs.length === 0) return l;
    const avg = rs.reduce((s, r) => s + r.rating, 0) / rs.length;
    return { ...l, ratingAvg: Number(avg.toFixed(1)), reviewCount: rs.length };
  });
}
