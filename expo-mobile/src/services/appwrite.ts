import {
  Account,
  Client,
  Databases,
  ID,
  Permission,
  Query,
  Role,
  Storage,
} from 'react-native-appwrite';

export const APPWRITE_ENDPOINT =
  process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT || 'https://nyc.cloud.appwrite.io/v1';
export const APPWRITE_PROJECT_ID =
  process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID || '6b18731b002e244c3a09';
export const APPWRITE_PLATFORM =
  process.env.EXPO_PUBLIC_APPWRITE_PLATFORM || 'host.exp.exponent';

export const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID)
  .setPlatform(APPWRITE_PLATFORM);

export const account = new Account(client);
export const databases = new Databases(client);
export const storage = new Storage(client);

export const DATABASE_ID = 'nearu';
export const COLLECTIONS = {
  listings: 'listings',
  reviews: 'reviews',
  conversations: 'conversations',
  messages: 'messages',
} as const;
export const BUCKET_LISTING_IMAGES = 'listing-images';

export { ID, Permission, Query, Role };

export async function pingAppwrite(): Promise<boolean> {
  const res = await fetch(`${APPWRITE_ENDPOINT}/ping`, {
    headers: { 'X-Appwrite-Project': APPWRITE_PROJECT_ID },
  });
  return res.ok;
}
