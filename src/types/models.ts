export type AccountType = 'student' | 'landlord';
export type RoomType = 'Single' | 'Shared' | 'Studio' | 'Apartment';
export type PropertyType = 'House' | 'Apartment' | 'Townhouse' | 'Boarding';
export type RoomSize = 'Compact' | 'Standard' | 'Spacious';
export type ListingStatus = 'published' | 'draft';
export type SortOption = 'closest' | 'recommended' | 'price_asc' | 'price_desc' | 'rating' | 'newest';
export type SleepSchedule = 'Early Bird' | 'Balanced' | 'Night Owl';
export type CleanlinessLevel = 'Relaxed' | 'Tidy' | 'Very Neat';
export type StudyPreference = 'Quiet' | 'Flexible' | 'Group Study';
export type ViewingStatus = 'pending' | 'confirmed' | 'rescheduled' | 'declined';
export type VisitType = 'in-person' | 'virtual';

export interface University {
  uniId: string;
  name: string;
  shortName: string;
  location: string;
  lat: number;
  lng: number;
  safetyPhone: string;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  accountType: AccountType;
  universityId: string;
  universityName: string;
  yearsHosting?: number;
  bio?: string;
  monthlyBudget?: number;
  preferredRoomType?: RoomType | 'Any';
  moveInTerm?: string;
  sleepSchedule?: SleepSchedule;
  cleanliness?: CleanlinessLevel;
  studyPreference?: StudyPreference;
  lifestyleTags?: string[];
  lookingForRoommate?: boolean;
  avatarColor?: string;
}

export interface Listing {
  listingId: string;
  landlordId: string;
  landlordName: string;
  landlordYearsHosting: number;
  title: string;
  description: string;
  price: number;
  currency: 'JMD' | 'USD';
  locationAddress: string;
  universityId: string;
  universityName: string;
  distanceKm: number;
  roomType: RoomType;
  propertyType: PropertyType;
  bedrooms: number;
  bathrooms: number;
  roomSize: RoomSize;
  availableSpaces: number;
  isAvailable: boolean;
  status: ListingStatus;
  amenities: string[];
  imageUrls: string[];
  lat: number;
  lng: number;
  isVerified: boolean;
  ratingAvg: number;
  reviewCount: number;
  createdAt: number;
}

export interface Review {
  reviewId: string;
  listingId: string;
  reviewerId: string;
  reviewerName: string;
  rating: number;
  comment: string;
  createdAt: number;
}

export interface ChatMessage {
  messageId: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  messageText: string;
  sentAt: number;
}

export interface Conversation {
  conversationId: string;
  listingId: string;
  listingTitle: string;
  studentId: string;
  studentName: string;
  landlordId: string;
  landlordName: string;
  lastMessage: string;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface FilterState {
  universityId: string;
  roomSize: string;
  roomType: string;
  propertyType: string;
  maxPrice: number | null;
  minRating: number;
  maxDistanceKm: number | null;
  amenities: string[];
  availableOnly: boolean;
  verifiedOnly: boolean;
}

export interface ViewingAppointment {
  appointmentId: string;
  listingId: string;
  listingTitle: string;
  listingAddress: string;
  studentId: string;
  studentName: string;
  landlordId: string;
  landlordName: string;
  date: string;
  timeSlot: string;
  visitType: VisitType;
  note: string;
  status: ViewingStatus;
  createdAt: number;
  updatedAt: number;
}

export interface RoommateProfile {
  id: string;
  fullName: string;
  universityId: string;
  program: string;
  yearOfStudy: string;
  monthlyBudget: number;
  preferredRoomType: RoomType | 'Any';
  moveInTerm: string;
  sleepSchedule: SleepSchedule;
  cleanliness: CleanlinessLevel;
  studyPreference: StudyPreference;
  lifestyleTags: string[];
  bio: string;
  contactInfo: string;
  avatarColor: string;
}

export interface AppNotification {
  id: string;
  type: 'message' | 'viewing' | 'match' | 'safety' | 'system';
  title: string;
  body: string;
  createdAt: number;
  read: boolean;
  target?: {
    kind: 'listing' | 'chat' | 'appointments' | 'roommates' | 'safety';
    id?: string;
  };
}
