import { ChatMessage, Conversation, Listing, Review } from '../types/models';
import {
  APPWRITE_ENDPOINT,
  APPWRITE_PROJECT_ID,
  BUCKET_LISTING_IMAGES,
  COLLECTIONS,
  DATABASE_ID,
  ID,
  Permission,
  Query,
  Role,
  client,
  databases,
  storage,
} from './appwrite';
import {
  Doc,
  docToConversation,
  docToListing,
  docToMessage,
  docToReview,
  fileIdFromUrl,
  imageUrlFor,
  isLocalUri,
  listingToData,
} from './mappers';

const urlFor = (fileId: string) =>
  imageUrlFor(APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, BUCKET_LISTING_IMAGES, fileId);

export const newId = () => ID.unique();

// Tracks browser File objects for newly picked local preview blob: URLs before upload.
const pendingFiles = new Map<string, File>();

export function registerPendingFile(previewUrl: string, file: File) {
  pendingFiles.set(previewUrl, file);
}

type ListingInput = Omit<Listing, 'listingId' | 'createdAt' | 'ratingAvg' | 'reviewCount'>;

function listingPermissions(ownerId: string, status: Listing['status']) {
  return [
    Permission.read(status === 'published' ? Role.users() : Role.user(ownerId)),
    Permission.update(Role.user(ownerId)),
    Permission.delete(Role.user(ownerId)),
  ];
}

export async function fetchListings(): Promise<Listing[]> {
  const res = await databases.listDocuments(DATABASE_ID, COLLECTIONS.listings, [
    Query.orderDesc('$createdAt'),
    Query.limit(200),
  ]);
  return res.documents.map((d) => docToListing(d as unknown as Doc, urlFor));
}

export async function fetchReviews(): Promise<Review[]> {
  const res = await databases.listDocuments(DATABASE_ID, COLLECTIONS.reviews, [
    Query.orderDesc('$createdAt'),
    Query.limit(500),
  ]);
  return res.documents.map((d) => docToReview(d as unknown as Doc));
}

export async function fetchConversations(): Promise<Conversation[]> {
  const [convRes, msgRes] = await Promise.all([
    databases.listDocuments(DATABASE_ID, COLLECTIONS.conversations, [
      Query.orderDesc('$updatedAt'),
      Query.limit(100),
    ]),
    databases.listDocuments(DATABASE_ID, COLLECTIONS.messages, [
      Query.orderDesc('$createdAt'),
      Query.limit(500),
    ]),
  ]);
  const messages = msgRes.documents.map((d) => docToMessage(d as unknown as Doc)).reverse();
  return convRes.documents.map((d) =>
    docToConversation(
      d as unknown as Doc,
      messages.filter((m) => m.conversationId === d.$id),
    ),
  );
}

async function uploadImage(uri: string): Promise<string> {
  let file = pendingFiles.get(uri);
  if (!file) {
    const blob = await (await fetch(uri)).blob();
    const ext = blob.type === 'image/png' ? 'png' : 'jpg';
    file = new File([blob], `listing-${Date.now()}.${ext}`, {
      type: blob.type || 'image/jpeg',
    });
  }
  const uploaded = await storage.createFile(BUCKET_LISTING_IMAGES, ID.unique(), file);
  pendingFiles.delete(uri);
  return uploaded.$id;
}

export async function resolveImages(imageUrls: string[]): Promise<{ ids: string[]; urls: string[] }> {
  const ids: string[] = [];
  for (const url of imageUrls) {
    if (isLocalUri(url)) ids.push(await uploadImage(url));
    else {
      const id = fileIdFromUrl(url);
      if (id) ids.push(id);
    }
  }
  return { ids, urls: ids.map(urlFor) };
}

export async function saveListing(
  listingId: string,
  input: ListingInput,
  isNew: boolean,
): Promise<string[]> {
  const { ids, urls } = await resolveImages(input.imageUrls);
  const data = listingToData(input, ids);
  const permissions = listingPermissions(input.landlordId, input.status);
  if (isNew) {
    await databases.createDocument(DATABASE_ID, COLLECTIONS.listings, listingId, data, permissions);
  } else {
    await databases.updateDocument(DATABASE_ID, COLLECTIONS.listings, listingId, data, permissions);
  }
  return urls;
}

export async function setListingAvailability(listingId: string, isAvailable: boolean) {
  await databases.updateDocument(DATABASE_ID, COLLECTIONS.listings, listingId, { isAvailable });
}

export async function removeListing(listing: Listing) {
  await databases.deleteDocument(DATABASE_ID, COLLECTIONS.listings, listing.listingId);
  for (const url of listing.imageUrls) {
    const id = fileIdFromUrl(url);
    if (id) await storage.deleteFile(BUCKET_LISTING_IMAGES, id).catch(() => {});
  }
}

export async function saveReview(review: Review) {
  await databases.createDocument(
    DATABASE_ID,
    COLLECTIONS.reviews,
    review.reviewId,
    {
      listingId: review.listingId,
      reviewerId: review.reviewerId,
      reviewerName: review.reviewerName,
      rating: review.rating,
      comment: review.comment,
    },
    [
      Permission.read(Role.users()),
      Permission.update(Role.user(review.reviewerId)),
      Permission.delete(Role.user(review.reviewerId)),
    ],
  );
}

export async function saveConversation(c: Conversation) {
  await databases.createDocument(
    DATABASE_ID,
    COLLECTIONS.conversations,
    c.conversationId,
    {
      listingId: c.listingId,
      listingTitle: c.listingTitle,
      studentId: c.studentId,
      studentName: c.studentName,
      landlordId: c.landlordId,
      landlordName: c.landlordName,
      lastMessage: c.lastMessage,
    },
    [
      Permission.read(Role.user(c.studentId)),
      Permission.read(Role.user(c.landlordId)),
      Permission.update(Role.user(c.studentId)),
      Permission.update(Role.user(c.landlordId)),
    ],
  );
}

export async function saveMessage(conv: Conversation, msg: ChatMessage) {
  await databases.createDocument(
    DATABASE_ID,
    COLLECTIONS.messages,
    msg.messageId,
    {
      conversationId: msg.conversationId,
      senderId: msg.senderId,
      senderName: msg.senderName,
      messageText: msg.messageText,
    },
    [
      Permission.read(Role.user(conv.studentId)),
      Permission.read(Role.user(conv.landlordId)),
      Permission.delete(Role.user(msg.senderId)),
    ],
  );
  await databases.updateDocument(DATABASE_ID, COLLECTIONS.conversations, conv.conversationId, {
    lastMessage: msg.messageText,
  });
}

export function subscribeToChat(handlers: {
  onConversation: (c: Conversation) => void;
  onMessage: (m: ChatMessage) => void;
}): () => void {
  // When using the HTTP proxy, NearUContext polls for chat updates instead of opening a cross-origin WebSocket.
  if (APPWRITE_ENDPOINT.includes('/api/appwrite')) {
    return () => {};
  }
  const prefix = `databases.${DATABASE_ID}.collections`;
  try {
    return client.subscribe(
      [`${prefix}.${COLLECTIONS.conversations}.documents`, `${prefix}.${COLLECTIONS.messages}.documents`],
      (event) => {
        const isCreate = event.events.some((e) => e.endsWith('.create'));
        if (!isCreate) return;
        const payload = event.payload as unknown as Doc;
        if (event.channels.some((c) => c.includes(`collections.${COLLECTIONS.messages}.`))) {
          handlers.onMessage(docToMessage(payload));
        } else {
          handlers.onConversation(docToConversation(payload));
        }
      },
    );
  } catch {
    return () => {};
  }
}
