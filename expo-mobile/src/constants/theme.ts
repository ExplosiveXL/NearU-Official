import { University } from '../types/models';

export const COLORS = {
  primaryGreen: '#38B000',
  deepGreen: '#1B4332',
  softGreenBg: '#EAF7E3',
  accentGold: '#FACC15',
  accentGoldDark: '#CA8A04',
  ink: '#0F172A',
  mutedInk: '#64748B',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  border: '#E2E8F0',
  danger: '#DC2626',
  verifiedBlue: '#0284C7',
};

export const UNIVERSITIES: University[] = [
  {
    uniId: 'ncu',
    name: 'Northern Caribbean University',
    shortName: 'NCU Mandeville',
    location: 'Manchester Road, Mandeville',
    lat: 18.0268,
    lng: -77.5037,
    safetyPhone: '876-963-7400',
  },
  {
    uniId: 'uwi',
    name: 'University of the West Indies (Mona)',
    shortName: 'UWI Mona',
    location: 'Mona Road, Kingston 7',
    lat: 18.0059,
    lng: -76.7495,
    safetyPhone: '876-927-2277',
  },
  {
    uniId: 'utech',
    name: 'University of Technology, Jamaica',
    shortName: 'UTech Papine',
    location: '237 Old Hope Road, Kingston 6',
    lat: 18.0185,
    lng: -76.7441,
    safetyPhone: '876-927-1680',
  },
  {
    uniId: 'mico',
    name: 'The Mico University College',
    shortName: 'Mico Kingston',
    location: '1A Marescaux Road, Kingston 5',
    lat: 17.9912,
    lng: -76.7834,
    safetyPhone: '876-929-5260',
  },
];

export const AMENITIES_OPTIONS = [
  'Wi-Fi Included',
  'Water & Utilities',
  'Gated Security',
  'Study Desk',
  'Shared Kitchen',
  'Private Bathroom',
  'Laundry Access',
  'Air Conditioning',
  'Parking',
  'Backup Water Tank',
];

export const LIFESTYLE_TAGS = [
  'Non-Smoker',
  'Pet Friendly',
  'No Overnight Guests',
  'Quiet Hours',
  'Social & Friendly',
  'Cooks Often',
  'Gym / Active',
  'Shares Groceries',
  'Works Part-Time',
  'Weekend Traveller',
];

export const MOVE_IN_TERMS = [
  'Jan 2027 (Spring)',
  'May 2027 (Summer)',
  'Aug 2027 (Fall)',
  'Flexible / Immediate',
];

export const VIEWING_TIME_SLOTS = [
  '9:00 AM',
  '11:00 AM',
  '1:00 PM',
  '3:00 PM',
  '5:00 PM',
];

export const AVATAR_COLORS = [
  '#1B4332',
  '#38B000',
  '#0284C7',
  '#CA8A04',
  '#7C3AED',
  '#BE123C',
];

export const SAFETY_RED_FLAGS = [
  {
    title: 'Never send deposits before viewing',
    detail: 'Avoid landlords who ask for wire transfers, cash, or mobile money to "hold keys" before you tour the unit.',
  },
  {
    title: 'Verify ownership & written lease terms',
    detail: 'Ask for landlord ID and a written rental agreement clearly stating rent, deposit refund conditions, notice period, and utility rules.',
  },
  {
    title: 'Beware prices far below campus averages',
    detail: 'If a furnished studio right next to campus is listed way below nearby options, double-check photos and visit in daylight.',
  },
  {
    title: 'Inspect locks, lighting & backup water',
    detail: 'Check window grilles, exterior lighting on the route to campus, cell reception, water pressure, and backup tank capacity.',
  },
];

export const VIEWING_CHECKLIST = [
  'Visit during daylight hours and bring a friend or share your live location',
  'Test faucets, electrical outlets, Wi-Fi speed, and door/window locks',
  'Confirm whether water, electricity (JPS), gas, and internet are included',
  'Photograph the room condition before signing or paying a deposit',
  'Get signed receipts for every payment (deposit + first month rent)',
  'Ask about curfew, guest policies, parking, and notice period for moving out',
];
