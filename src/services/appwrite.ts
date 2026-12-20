import {
  Account,
  Client,
  Databases,
  ID,
  Permission,
  Query,
  Role,
  Storage,
} from 'appwrite';

const useProxy = import.meta.env.VITE_USE_APPWRITE_PROXY !== 'false';

export const APPWRITE_ENDPOINT =
  useProxy && typeof window !== 'undefined'
    ? `${window.location.origin}/api/appwrite`
    : import.meta.env.VITE_APPWRITE_ENDPOINT || 'https://nyc.cloud.appwrite.io/v1';

export const APPWRITE_PROJECT_ID =
  import.meta.env.VITE_APPWRITE_PROJECT_ID || '6b18731b002e244c3a09';

export const USING_APPWRITE_PROXY = useProxy;

export const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID);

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
