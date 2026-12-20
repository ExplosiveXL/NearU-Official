import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccountType,
  AppNotification,
  CleanlinessLevel,
  Conversation,
  Listing,
  Review,
  RoomType,
  RoommateProfile,
  SleepSchedule,
  StudyPreference,
  UserProfile,
  ViewingAppointment,
  ViewingStatus,
  VisitType,
} from '../types/models';
import { AVATAR_COLORS, UNIVERSITIES } from '../constants/theme';
import { account, ID, USING_APPWRITE_PROXY } from '../services/appwrite';
import * as api from '../services/api';
import { applyRatings } from '../services/mappers';
import { distanceToCampus } from '../utils/geo';

function parseRoomType(val: unknown): RoomType | 'Any' {
  if (val === 'Single' || val === 'Shared' || val === 'Studio' || val === 'Apartment') return val;
  return 'Any';
}

function parseSleep(val: unknown): SleepSchedule | undefined {
  if (val === 'Early Bird' || val === 'Balanced' || val === 'Night Owl') return val;
  return undefined;
}

function parseClean(val: unknown): CleanlinessLevel | undefined {
  if (val === 'Relaxed' || val === 'Tidy' || val === 'Very Neat') return val;
  return undefined;
}

function parseStudy(val: unknown): StudyPreference | undefined {
  if (val === 'Quiet' || val === 'Flexible' || val === 'Group Study') return val;
  return undefined;
}

async function loadProfile(): Promise<UserProfile> {
  const acc = await account.get();
  const prefs = (acc.prefs || {}) as Record<string, unknown>;
  const uni = UNIVERSITIES.find((u) => u.uniId === prefs.universityId) || UNIVERSITIES[0];
  return {
    uid: acc.$id,
    fullName: acc.name || 'NearU User',
    email: acc.email,
    phoneNumber: typeof prefs.phoneNumber === 'string' && prefs.phoneNumber ? prefs.phoneNumber : undefined,
    accountType: prefs.accountType === 'landlord' ? 'landlord' : 'student',
    universityId: uni.uniId,
    universityName: uni.name,
    yearsHosting: typeof prefs.yearsHosting === 'number' ? prefs.yearsHosting : 0,
    bio: typeof prefs.bio === 'string' && prefs.bio ? prefs.bio : undefined,
    monthlyBudget: typeof prefs.monthlyBudget === 'number' && prefs.monthlyBudget > 0 ? prefs.monthlyBudget : undefined,
    preferredRoomType: parseRoomType(prefs.preferredRoomType),
    moveInTerm: typeof prefs.moveInTerm === 'string' && prefs.moveInTerm ? prefs.moveInTerm : undefined,
    sleepSchedule: parseSleep(prefs.sleepSchedule),
    cleanliness: parseClean(prefs.cleanliness),
    studyPreference: parseStudy(prefs.studyPreference),
    lifestyleTags: Array.isArray(prefs.lifestyleTags)
      ? prefs.lifestyleTags.filter((x): x is string => typeof x === 'string')
      : [],
    lookingForRoommate: Boolean(prefs.lookingForRoommate),
    avatarColor: typeof prefs.avatarColor === 'string' && prefs.avatarColor ? prefs.avatarColor : AVATAR_COLORS[0],
  };
}

function profileToPrefs(u: UserProfile) {
  return {
    accountType: u.accountType,
    universityId: u.universityId,
    phoneNumber: u.phoneNumber || '',
    yearsHosting: u.yearsHosting ?? 0,
    bio: u.bio || '',
    monthlyBudget: u.monthlyBudget ?? 0,
    preferredRoomType: u.preferredRoomType || 'Any',
    moveInTerm: u.moveInTerm || '',
    sleepSchedule: u.sleepSchedule || '',
    cleanliness: u.cleanliness || '',
    studyPreference: u.studyPreference || '',
    lifestyleTags: u.lifestyleTags || [],
    lookingForRoommate: Boolean(u.lookingForRoommate),
    avatarColor: u.avatarColor || AVATAR_COLORS[0],
  };
}

function makeLocalId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

interface PersistedLocalState {
  savedIds: string[];
  savedNotes: Record<string, string>;
  appointments: ViewingAppointment[];
  roommateProfiles: RoommateProfile[];
  notifications: AppNotification[];
  chatLastRead: Record<string, number>;
  browserNotifyEnabled: boolean;
}

const DEFAULT_LOCAL: PersistedLocalState = {
  savedIds: [],
  savedNotes: {},
  appointments: [],
  roommateProfiles: [],
  notifications: [],
  chatLastRead: {},
  browserNotifyEnabled: false,
};

interface NearUContextValue {
  user: UserProfile | null;
  authLoading: boolean;
  syncError: string | null;
  clearSyncError: () => void;
  listings: Listing[];
  savedIds: string[];
  savedNotes: Record<string, string>;
  reviewsByListing: Record<string, Review[]>;
  conversations: Conversation[];
  unreadChatCount: number;
  appointments: ViewingAppointment[];
  roommateProfiles: RoommateProfile[];
  notifications: AppNotification[];
  unreadNotificationCount: number;
  browserNotifyEnabled: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (payload: {
    fullName: string;
    email: string;
    password: string;
    accountType: AccountType;
    universityId: string;
  }) => Promise<void>;
  signOut: () => Promise<void>;
  switchRole: (role: AccountType) => void;
  updateProfile: (updates: Partial<UserProfile>) => void;
  toggleSaveListing: (listingId: string) => void;
  setSavedNote: (listingId: string, note: string) => void;
  createOrUpdateListing: (
    listing: Omit<Listing, 'listingId' | 'createdAt' | 'ratingAvg' | 'reviewCount'>,
    existingId?: string,
  ) => string;
  deleteListing: (listingId: string) => void;
  toggleListingAvailability: (listingId: string) => void;
  addReview: (listingId: string, rating: number, comment: string) => void;
  startOrGetConversation: (listing: Listing) => string;
  sendMessage: (conversationId: string, text: string) => void;
  markChatRead: (conversationId: string) => void;
  requestViewing: (payload: {
    listing: Listing;
    date: string;
    timeSlot: string;
    visitType: VisitType;
    note: string;
  }) => ViewingAppointment;
  updateViewingStatus: (appointmentId: string, status: ViewingStatus, newDate?: string, newTimeSlot?: string) => void;
  deleteViewing: (appointmentId: string) => void;
  addRoommateProfile: (profile: Omit<RoommateProfile, 'id'>) => RoommateProfile;
  removeRoommateProfile: (id: string) => void;
  pushNotification: (n: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  enableBrowserNotifications: () => Promise<'granted' | 'denied' | 'unsupported'>;
}

const STORAGE_KEY = '@nearu_state_v3';
const NearUContext = createContext<NearUContextValue | null>(null);

export function NearUProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [rawListings, setRawListings] = useState<Listing[]>([]);
  const [reviewsByListing, setReviewsByListing] = useState<Record<string, Review[]>>({});
  const [conversations, setConversations] = useState<Conversation[]>([]);

  const [savedIds, setSavedIds] = useState<string[]>(DEFAULT_LOCAL.savedIds);
  const [savedNotes, setSavedNotes] = useState<Record<string, string>>(DEFAULT_LOCAL.savedNotes);
  const [appointments, setAppointments] = useState<ViewingAppointment[]>(DEFAULT_LOCAL.appointments);
  const [roommateProfiles, setRoommateProfiles] = useState<RoommateProfile[]>(
    DEFAULT_LOCAL.roommateProfiles,
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(DEFAULT_LOCAL.notifications);
  const [chatLastRead, setChatLastRead] = useState<Record<string, number>>(DEFAULT_LOCAL.chatLastRead);
  const [browserNotifyEnabled, setBrowserNotifyEnabled] = useState(false);

  const hydrated = useRef(false);
  const seenMessageIds = useRef<Set<string>>(new Set());

  const reportError = useCallback((e: unknown) => {
    const message = e instanceof Error ? e.message : String(e);
    setSyncError(`Could not sync with Appwrite: ${message}`);
  }, []);

  const pushNotification = useCallback(
    (n: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => {
      const next: AppNotification = {
        ...n,
        id: makeLocalId('notif'),
        createdAt: Date.now(),
        read: false,
      };
      setNotifications((prev) => [next, ...prev].slice(0, 60));

      if (
        browserNotifyEnabled &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(n.title, { body: n.body });
        } catch {
          // ignore notification API errors in sandboxed iframes
        }
      }
    },
    [browserNotifyEnabled],
  );

  // Hydrate local persisted state
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY) || window.localStorage.getItem('@nearu_state_v2');
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedLocalState>;
        if (Array.isArray(parsed.savedIds)) setSavedIds(parsed.savedIds);
        if (parsed.savedNotes && typeof parsed.savedNotes === 'object') setSavedNotes(parsed.savedNotes);
        if (Array.isArray(parsed.appointments)) setAppointments(parsed.appointments);
        if (Array.isArray(parsed.roommateProfiles)) setRoommateProfiles(parsed.roommateProfiles);
        if (Array.isArray(parsed.notifications)) setNotifications(parsed.notifications);
        if (parsed.chatLastRead && typeof parsed.chatLastRead === 'object') {
          setChatLastRead(parsed.chatLastRead);
        }
        if (typeof parsed.browserNotifyEnabled === 'boolean') {
          setBrowserNotifyEnabled(parsed.browserNotifyEnabled);
        }
      }
    } catch {
      // ignore storage errors
    } finally {
      hydrated.current = true;
    }
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    try {
      const payload: PersistedLocalState = {
        savedIds,
        savedNotes,
        appointments,
        roommateProfiles,
        notifications,
        chatLastRead,
        browserNotifyEnabled,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }, [savedIds, savedNotes, appointments, roommateProfiles, notifications, chatLastRead, browserNotifyEnabled]);

  useEffect(() => {
    loadProfile()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setAuthLoading(false));
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const loadAll = async (isInitial: boolean) => {
      const [listingsRes, reviewsRes, convsRes] = await Promise.allSettled([
        api.fetchListings(),
        api.fetchReviews(),
        api.fetchConversations(),
      ]);
      if (cancelled) return;
      if (listingsRes.status === 'fulfilled') {
        setRawListings(listingsRes.value);
      }
      if (reviewsRes.status === 'fulfilled') {
        const grouped: Record<string, Review[]> = {};
        for (const r of reviewsRes.value) (grouped[r.listingId] ||= []).push(r);
        setReviewsByListing(grouped);
      }
      if (convsRes.status === 'fulfilled') {
        const nextConvs = convsRes.value;
        if (isInitial) {
          for (const c of nextConvs) {
            for (const m of c.messages) seenMessageIds.current.add(m.messageId);
          }
        } else {
          for (const c of nextConvs) {
            for (const m of c.messages) {
              if (!seenMessageIds.current.has(m.messageId)) {
                seenMessageIds.current.add(m.messageId);
                if (m.senderId !== user.uid) {
                  pushNotification({
                    type: 'message',
                    title: `New message from ${m.senderName}`,
                    body: m.messageText,
                    target: { kind: 'chat', id: c.conversationId },
                  });
                }
              }
            }
          }
        }
        setConversations(nextConvs);
      }
      if (isInitial) {
        const failed = [listingsRes, reviewsRes, convsRes].find((r) => r.status === 'rejected');
        if (failed && failed.status === 'rejected') reportError(failed.reason);
      }
    };

    loadAll(true);

    const unsubscribe = api.subscribeToChat({
      onConversation: (c) =>
        setConversations((prev) =>
          prev.some((x) => x.conversationId === c.conversationId) ? prev : [c, ...prev],
        ),
      onMessage: (m) => {
        seenMessageIds.current.add(m.messageId);
        setConversations((prev) =>
          prev.map((c) =>
            c.conversationId === m.conversationId &&
            !c.messages.some((x) => x.messageId === m.messageId)
              ? { ...c, lastMessage: m.messageText, updatedAt: m.sentAt, messages: [...c.messages, m] }
              : c,
          ),
        );
      },
    });

    // Polling fallback when routing through HTTP proxy
    const interval = USING_APPWRITE_PROXY
      ? window.setInterval(() => {
          api
            .fetchConversations()
            .then((nextConvs) => {
              if (cancelled) return;
              for (const c of nextConvs) {
                for (const m of c.messages) {
                  if (!seenMessageIds.current.has(m.messageId)) {
                    seenMessageIds.current.add(m.messageId);
                    if (m.senderId !== user.uid) {
                      pushNotification({
                        type: 'message',
                        title: `New message from ${m.senderName}`,
                        body: m.messageText,
                        target: { kind: 'chat', id: c.conversationId },
                      });
                    }
                  }
                }
              }
              setConversations(nextConvs);
            })
            .catch(() => {});
        }, 10000)
      : undefined;

    return () => {
      cancelled = true;
      unsubscribe();
      if (interval !== undefined) window.clearInterval(interval);
    };
  }, [user?.uid, pushNotification, reportError]);

  const listings = useMemo(() => {
    const withRatings = applyRatings(rawListings, reviewsByListing);
    return withRatings.map((l) => ({
      ...l,
      distanceKm:
        Number.isFinite(l.lat) && Number.isFinite(l.lng) && l.lat !== 0 && l.lng !== 0
          ? distanceToCampus(l.lat, l.lng, l.universityId)
          : l.distanceKm,
    }));
  }, [rawListings, reviewsByListing]);

  const unreadChatCount = useMemo(() => {
    if (!user) return 0;
    return conversations.reduce((count, conv) => {
      const lastRead = chatLastRead[conv.conversationId] || 0;
      const hasUnread = conv.messages.some(
        (m) => m.senderId !== user.uid && m.sentAt > lastRead,
      );
      return count + (hasUnread ? 1 : 0);
    }, 0);
  }, [conversations, chatLastRead, user]);

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const signIn: NearUContextValue['signIn'] = async (email, password) => {
    await account.deleteSession('current').catch(() => {});
    await account.createEmailPasswordSession(email.trim(), password);
    setUser(await loadProfile());
  };

  const signUp: NearUContextValue['signUp'] = async ({
    fullName,
    email,
    password,
    accountType,
    universityId,
  }) => {
    await account.deleteSession('current').catch(() => {});
    await account.create(ID.unique(), email.trim(), password, fullName.trim());
    await account.createEmailPasswordSession(email.trim(), password);
    await account.updatePrefs({
      accountType,
      universityId,
      phoneNumber: '',
      yearsHosting: accountType === 'landlord' ? 1 : 0,
      bio: '',
      monthlyBudget: 45000,
      preferredRoomType: 'Any',
      moveInTerm: '',
      sleepSchedule: 'Balanced',
      cleanliness: 'Tidy',
      studyPreference: 'Flexible',
      lifestyleTags: [],
      lookingForRoommate: false,
      avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
    });
    const profile = await loadProfile();
    setUser(profile);
    pushNotification({
      type: 'safety',
      title: 'Welcome to NearU!',
      body: 'Tip: Never send deposits before touring a property and verifying lease terms.',
      target: { kind: 'safety' },
    });
  };

  const signOut = async () => {
    await account.deleteSession('current').catch(() => {});
    setUser(null);
    setRawListings([]);
    setConversations([]);
    setReviewsByListing({});
    setSyncError(null);
    seenMessageIds.current.clear();
  };

  const updateProfile = (updates: Partial<UserProfile>) => {
    if (!user) return;
    const next = { ...user, ...updates };
    setUser(next);
    (async () => {
      if (updates.fullName && updates.fullName !== user.fullName) {
        await account.updateName(updates.fullName);
      }
      await account.updatePrefs(profileToPrefs(next));
    })().catch(reportError);
  };

  const switchRole = (role: AccountType) => updateProfile({ accountType: role });

  const toggleSaveListing = (listingId: string) => {
    setSavedIds((prev) =>
      prev.includes(listingId) ? prev.filter((id) => id !== listingId) : [...prev, listingId],
    );
  };

  const setSavedNote = (listingId: string, note: string) => {
    setSavedNotes((prev) => ({ ...prev, [listingId]: note }));
  };

  const setImageUrls = (listingId: string, imageUrls: string[]) =>
    setRawListings((prev) => prev.map((l) => (l.listingId === listingId ? { ...l, imageUrls } : l)));

  const createOrUpdateListing: NearUContextValue['createOrUpdateListing'] = (payload, existingId) => {
    if (existingId) {
      const merged = { ...payload };
      setRawListings((prev) =>
        prev.map((item) =>
          item.listingId === existingId ? { ...item, ...payload, listingId: existingId } : item,
        ),
      );
      api
        .saveListing(existingId, merged, false)
        .then((urls) => setImageUrls(existingId, urls))
        .catch(reportError);
      return existingId;
    }
    const newId = api.newId();
    const created: Listing = {
      ...payload,
      listingId: newId,
      ratingAvg: 0,
      reviewCount: 0,
      createdAt: Date.now(),
    };
    setRawListings((prev) => [created, ...prev]);
    api
      .saveListing(newId, payload, true)
      .then((urls) => setImageUrls(newId, urls))
      .catch(reportError);
    return newId;
  };

  const deleteListing = (listingId: string) => {
    const target = rawListings.find((l) => l.listingId === listingId);
    setRawListings((prev) => prev.filter((item) => item.listingId !== listingId));
    if (target) api.removeListing(target).catch(reportError);
  };

  const toggleListingAvailability = (listingId: string) => {
    const target = rawListings.find((l) => l.listingId === listingId);
    if (!target) return;
    const next = !target.isAvailable;
    setRawListings((prev) =>
      prev.map((item) => (item.listingId === listingId ? { ...item, isAvailable: next } : item)),
    );
    api.setListingAvailability(listingId, next).catch(reportError);
  };

  const addReview = (listingId: string, rating: number, comment: string) => {
    if (!user) return;
    const newReview: Review = {
      reviewId: api.newId(),
      listingId,
      reviewerId: user.uid,
      reviewerName: user.fullName,
      rating,
      comment: comment.trim(),
      createdAt: Date.now(),
    };
    setReviewsByListing((prev) => ({
      ...prev,
      [listingId]: [newReview, ...(prev[listingId] || [])],
    }));
    api.saveReview(newReview).catch(reportError);
  };

  const startOrGetConversation = (listing: Listing): string => {
    const currentId = user?.uid || 'guest-student';
    const existing = conversations.find(
      (c) => c.listingId === listing.listingId && c.studentId === currentId,
    );
    if (existing) return existing.conversationId;

    const conversationId = api.newId();
    const newConv: Conversation = {
      conversationId,
      listingId: listing.listingId,
      listingTitle: listing.title,
      studentId: currentId,
      studentName: user?.fullName || 'Student',
      landlordId: listing.landlordId,
      landlordName: listing.landlordName,
      lastMessage: 'Started an inquiry about this property.',
      updatedAt: Date.now(),
      messages: [],
    };
    setConversations((prev) => [newConv, ...prev]);
    api.saveConversation(newConv).catch(reportError);
    return conversationId;
  };

  const sendMessage = (conversationId: string, text: string) => {
    const trimmed = text.trim();
    const conv = conversations.find((c) => c.conversationId === conversationId);
    if (!trimmed || !user || !conv) return;
    const msgId = api.newId();
    seenMessageIds.current.add(msgId);
    const msg = {
      messageId: msgId,
      conversationId,
      senderId: user.uid,
      senderName: user.fullName,
      messageText: trimmed,
      sentAt: Date.now(),
    };
    setConversations((prev) =>
      prev.map((c) =>
        c.conversationId === conversationId
          ? { ...c, lastMessage: trimmed, updatedAt: msg.sentAt, messages: [...c.messages, msg] }
          : c,
      ),
    );
    setChatLastRead((prev) => ({ ...prev, [conversationId]: msg.sentAt }));
    api.saveMessage(conv, msg).catch(reportError);
  };

  const markChatRead = useCallback((conversationId: string) => {
    setChatLastRead((prev) => ({ ...prev, [conversationId]: Date.now() }));
  }, []);

  const requestViewing: NearUContextValue['requestViewing'] = ({
    listing,
    date,
    timeSlot,
    visitType,
    note,
  }) => {
    const now = Date.now();
    const appt: ViewingAppointment = {
      appointmentId: makeLocalId('view'),
      listingId: listing.listingId,
      listingTitle: listing.title,
      listingAddress: listing.locationAddress,
      studentId: user?.uid || 'student',
      studentName: user?.fullName || 'Student',
      landlordId: listing.landlordId,
      landlordName: listing.landlordName,
      date,
      timeSlot,
      visitType,
      note: note.trim(),
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    setAppointments((prev) => [appt, ...prev]);

    // Mirror viewing request directly into the real Appwrite conversation thread
    if (user) {
      const summary = `Viewing Request (${visitType === 'virtual' ? 'Virtual' : 'In-Person'}): ${date} at ${timeSlot}${appt.note ? ` — "${appt.note}"` : ''}`;
      const existing = conversations.find(
        (c) => c.listingId === listing.listingId && c.studentId === user.uid,
      );
      if (existing) {
        sendMessage(existing.conversationId, summary);
      } else {
        const conversationId = api.newId();
        const newConv: Conversation = {
          conversationId,
          listingId: listing.listingId,
          listingTitle: listing.title,
          studentId: user.uid,
          studentName: user.fullName,
          landlordId: listing.landlordId,
          landlordName: listing.landlordName,
          lastMessage: summary,
          updatedAt: now,
          messages: [],
        };
        const msgId = api.newId();
        seenMessageIds.current.add(msgId);
        const msg = {
          messageId: msgId,
          conversationId,
          senderId: user.uid,
          senderName: user.fullName,
          messageText: summary,
          sentAt: now,
        };
        setConversations((prev) => [{ ...newConv, messages: [msg] }, ...prev]);
        api
          .saveConversation(newConv)
          .then(() => api.saveMessage(newConv, msg))
          .catch(reportError);
      }
    }

    pushNotification({
      type: 'viewing',
      title: 'Viewing request sent',
      body: `${listing.title} · ${date} at ${timeSlot}`,
      target: { kind: 'appointments', id: appt.appointmentId },
    });
    return appt;
  };

  const updateViewingStatus = (
    appointmentId: string,
    status: ViewingStatus,
    newDate?: string,
    newTimeSlot?: string,
  ) => {
    const target = appointments.find((a) => a.appointmentId === appointmentId);
    if (!target) return;
    const updated: ViewingAppointment = {
      ...target,
      status,
      date: newDate || target.date,
      timeSlot: newTimeSlot || target.timeSlot,
      updatedAt: Date.now(),
    };
    setAppointments((prev) =>
      prev.map((a) => (a.appointmentId === appointmentId ? updated : a)),
    );

    const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);
    const conv = conversations.find(
      (c) => c.listingId === target.listingId && c.studentId === target.studentId,
    );
    if (conv && user) {
      sendMessage(
        conv.conversationId,
        `Viewing Update — ${statusLabel}: ${updated.date} at ${updated.timeSlot} for ${updated.listingTitle}.`,
      );
    }
    pushNotification({
      type: 'viewing',
      title: `Viewing ${status}`,
      body: `${updated.listingTitle} · ${updated.date} at ${updated.timeSlot}`,
      target: { kind: 'appointments', id: appointmentId },
    });
  };

  const deleteViewing = (appointmentId: string) => {
    setAppointments((prev) => prev.filter((a) => a.appointmentId !== appointmentId));
  };

  const addRoommateProfile = (profile: Omit<RoommateProfile, 'id'>): RoommateProfile => {
    const created: RoommateProfile = {
      ...profile,
      id: makeLocalId('rm'),
    };
    setRoommateProfiles((prev) => [created, ...prev]);
    pushNotification({
      type: 'match',
      title: 'New roommate profile saved',
      body: `${created.fullName} added for compatibility matching.`,
      target: { kind: 'roommates' },
    });
    return created;
  };

  const removeRoommateProfile = (id: string) => {
    setRoommateProfiles((prev) => prev.filter((p) => p.id !== id));
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  const enableBrowserNotifications = async (): Promise<'granted' | 'denied' | 'unsupported'> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    const permission = await Notification.requestPermission();
    const granted = permission === 'granted';
    setBrowserNotifyEnabled(granted);
    if (granted) {
      try {
        new Notification('NearU notifications enabled', {
          body: 'You will receive alerts for messages and viewing updates while NearU is open.',
        });
      } catch {
        // ignore
      }
    }
    return granted ? 'granted' : 'denied';
  };

  return (
    <NearUContext.Provider
      value={{
        user,
        authLoading,
        syncError,
        clearSyncError: () => setSyncError(null),
        listings,
        savedIds,
        savedNotes,
        reviewsByListing,
        conversations,
        unreadChatCount,
        appointments,
        roommateProfiles,
        notifications,
        unreadNotificationCount,
        browserNotifyEnabled,
        signIn,
        signUp,
        signOut,
        switchRole,
        updateProfile,
        toggleSaveListing,
        setSavedNote,
        createOrUpdateListing,
        deleteListing,
        toggleListingAvailability,
        addReview,
        startOrGetConversation,
        sendMessage,
        markChatRead,
        requestViewing,
        updateViewingStatus,
        deleteViewing,
        addRoommateProfile,
        removeRoommateProfile,
        pushNotification,
        markNotificationRead,
        markAllNotificationsRead,
        clearNotifications,
        enableBrowserNotifications,
      }}
    >
      {children}
    </NearUContext.Provider>
  );
}

export function useNearU() {
  const ctx = useContext(NearUContext);
  if (!ctx) throw new Error('useNearU must be used inside NearUProvider');
  return ctx;
}
