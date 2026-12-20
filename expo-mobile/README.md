# NearU (Expo Go Mobile App)

Complete React Native / Expo Go version of **NearU** with all capstone features ported natively.

## Run in Expo Go
```bash
cd expo-mobile
npm install
cp .env.example .env
npx expo start
```
Scan the QR code with **Expo Go** on iOS or Android.

## What's Included
- **Appwrite Auth, Listings, Reviews, Real-Time Chat & Image Uploads** (`react-native-appwrite`)
- **Smart Search & Advanced Filters** (campus, price presets, distance radius, room/property type, room size, min rating, amenities, available/verified)
- **Campus Discovery & Personalized Recommendations** (NCU, UWI Mona, UTech, Mico)
- **Interactive Native Map & Location Pin Picker** (`react-native-maps` with campus pins, price badges, radius ring, draggable marker, auto distance calculation & Google Maps directions)
- **Walking, Transit & Drive Commute Times** (`src/utils/geo.ts`)
- **Hub Tab**:
  - **Roommate Matching** (budget & lifestyle compatibility scoring + share/copy roommate card)
  - **Rent & Affordability Calculator** (also embedded on Listing Detail)
  - **Property Viewing Appointments** (request/confirm/reschedule/decline, mirrored to Appwrite chat)
  - **Rental Safety Guidance** (interactive checklist, scam red flags, one-tap `tel:` campus security contacts)
- **Saved Comparison** (personal notes + side-by-side comparison columns)
- **Native Notifications** (`expo-notifications` + in-app Notification Center modal)
- **Personalized Profile & Preferences** (stored directly in Appwrite `account.updatePrefs`)

## Tests
```bash
npm test
npm run typecheck
```
