import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  AVATAR_COLORS,
  COLORS,
  LIFESTYLE_TAGS,
  MOVE_IN_TERMS,
  UNIVERSITIES,
} from '../constants/theme';
import { useNearU } from '../context/NearUContext';
import {
  AccountType,
  CleanlinessLevel,
  RoomType,
  SleepSchedule,
  StudyPreference,
} from '../types/models';

export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const {
    user,
    updateProfile,
    switchRole,
    signOut,
    pushNotifyEnabled,
    enableMobileNotifications,
  } = useNearU();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phoneNumber || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [budgetStr, setBudgetStr] = useState(user?.monthlyBudget ? String(user.monthlyBudget) : '45000');
  const [universityId, setUniversityId] = useState(user?.universityId || UNIVERSITIES[0].uniId);
  const [preferredRoomType, setPreferredRoomType] = useState<RoomType | 'Any'>(
    user?.preferredRoomType || 'Any',
  );
  const [moveInTerm, setMoveInTerm] = useState(user?.moveInTerm || MOVE_IN_TERMS[0]);
  const [sleepSchedule, setSleepSchedule] = useState<SleepSchedule>(user?.sleepSchedule || 'Balanced');
  const [cleanliness, setCleanliness] = useState<CleanlinessLevel>(user?.cleanliness || 'Tidy');
  const [studyPreference, setStudyPreference] = useState<StudyPreference>(
    user?.studyPreference || 'Flexible',
  );
  const [lifestyleTags, setLifestyleTags] = useState<string[]>(user?.lifestyleTags || []);
  const [lookingForRoommate, setLookingForRoommate] = useState(Boolean(user?.lookingForRoommate));
  const [avatarColor, setAvatarColor] = useState(user?.avatarColor || AVATAR_COLORS[0]);
  const [savedBanner, setSavedBanner] = useState(false);
  const [notifyMsg, setNotifyMsg] = useState<string | null>(null);

  const completionPct = useMemo(() => {
    const checks = [
      Boolean(fullName.trim()),
      Boolean(phone.trim()),
      Boolean(bio.trim()),
      Boolean(Number(budgetStr) > 0),
      Boolean(moveInTerm),
      lifestyleTags.length > 0,
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [fullName, phone, bio, budgetStr, moveInTerm, lifestyleTags]);

  const toggleTag = (tag: string) => {
    setLifestyleTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const handleSave = () => {
    const uni = UNIVERSITIES.find((u) => u.uniId === universityId) || UNIVERSITIES[0];
    updateProfile({
      fullName: fullName.trim() || user?.fullName,
      phoneNumber: phone.trim(),
      bio: bio.trim(),
      monthlyBudget: Number(budgetStr.replace(/[^0-9]/g, '')) || 45000,
      universityId: uni.uniId,
      universityName: uni.name,
      preferredRoomType,
      moveInTerm,
      sleepSchedule,
      cleanliness,
      studyPreference,
      lifestyleTags,
      lookingForRoommate,
      avatarColor,
    });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2500);
  };

  const handleEnablePush = async () => {
    const res = await enableMobileNotifications();
    setNotifyMsg(
      res === 'granted'
        ? 'Push notifications enabled on this device.'
        : 'Notification permission denied in device Settings.',
    );
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 10) + 6 }]}>
        <Text style={styles.headerTitle}>Profile & Preferences</Text>
      </View>

      <View style={styles.bodySurface}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
        <View style={styles.card}>
          <View style={styles.profileTop}>
            <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
              <Text style={styles.avatarText}>{(fullName || user?.fullName || 'N').charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{fullName || user?.fullName}</Text>
              <Text style={styles.email}>{user?.email}</Text>
            </View>
          </View>

          <View style={styles.colorRow}>
            {AVATAR_COLORS.map((hex) => (
              <Pressable
                key={hex}
                onPress={() => setAvatarColor(hex)}
                style={[
                  styles.colorDot,
                  { backgroundColor: hex },
                  avatarColor === hex && styles.colorDotActive,
                ]}
              />
            ))}
          </View>

          <View style={styles.barWrap}>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width: `${completionPct}%` }]} />
            </View>
            <Text style={styles.barLabel}>Profile completion: {completionPct}%</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Account Role</Text>
          <View style={styles.roleRow}>
            {(['student', 'landlord'] as AccountType[]).map((role) => (
              <Pressable
                key={role}
                onPress={() => switchRole(role)}
                style={[styles.roleBtn, user?.accountType === role && styles.roleBtnActive]}
              >
                <Text style={[styles.roleText, user?.accountType === role && styles.roleTextActive]}>
                  {role === 'student' ? 'Student' : 'Landlord'}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Personal Info</Text>
          <Text style={styles.label}>Full Name</Text>
          <TextInput style={styles.input} value={fullName} onChangeText={setFullName} />
          <Text style={styles.label}>Phone Number</Text>
          <TextInput style={styles.input} value={phone} onChangeText={setPhone} placeholder="876-555-0123" keyboardType="phone-pad" />
          <Text style={styles.label}>Short Bio</Text>
          <TextInput style={[styles.input, { minHeight: 62 }]} value={bio} onChangeText={setBio} placeholder="Share a bit about yourself..." multiline />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Housing & Matching Preferences</Text>
          <Text style={styles.label}>Primary Campus</Text>
          <View style={styles.chipWrap}>
            {UNIVERSITIES.map((u) => (
              <Pressable key={u.uniId} onPress={() => setUniversityId(u.uniId)} style={[styles.chip, universityId === u.uniId && styles.chipActive]}>
                <Text style={[styles.chipText, universityId === u.uniId && styles.chipTextActive]}>{u.shortName}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Monthly Budget (JMD)</Text>
          <TextInput style={styles.input} value={budgetStr} onChangeText={setBudgetStr} keyboardType="numeric" />

          <Text style={styles.label}>Preferred Room Type</Text>
          <View style={styles.chipWrap}>
            {(['Any', 'Single', 'Shared', 'Studio', 'Apartment'] as const).map((rt) => (
              <Pressable key={rt} onPress={() => setPreferredRoomType(rt)} style={[styles.chip, preferredRoomType === rt && styles.chipActive]}>
                <Text style={[styles.chipText, preferredRoomType === rt && styles.chipTextActive]}>{rt}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Move-In Term</Text>
          <View style={styles.chipWrap}>
            {MOVE_IN_TERMS.map((term) => (
              <Pressable key={term} onPress={() => setMoveInTerm(term)} style={[styles.chip, moveInTerm === term && styles.chipActive]}>
                <Text style={[styles.chipText, moveInTerm === term && styles.chipTextActive]}>{term}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Sleep Schedule</Text>
          <View style={styles.chipWrap}>
            {(['Early Bird', 'Balanced', 'Night Owl'] as SleepSchedule[]).map((s) => (
              <Pressable key={s} onPress={() => setSleepSchedule(s)} style={[styles.chip, sleepSchedule === s && styles.chipActive]}>
                <Text style={[styles.chipText, sleepSchedule === s && styles.chipTextActive]}>{s}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Cleanliness</Text>
          <View style={styles.chipWrap}>
            {(['Relaxed', 'Tidy', 'Very Neat'] as CleanlinessLevel[]).map((c) => (
              <Pressable key={c} onPress={() => setCleanliness(c)} style={[styles.chip, cleanliness === c && styles.chipActive]}>
                <Text style={[styles.chipText, cleanliness === c && styles.chipTextActive]}>{c}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Study Preference</Text>
          <View style={styles.chipWrap}>
            {(['Quiet', 'Flexible', 'Group Study'] as StudyPreference[]).map((st) => (
              <Pressable key={st} onPress={() => setStudyPreference(st)} style={[styles.chip, studyPreference === st && styles.chipActive]}>
                <Text style={[styles.chipText, studyPreference === st && styles.chipTextActive]}>{st}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Lifestyle Tags</Text>
          <View style={styles.chipWrap}>
            {LIFESTYLE_TAGS.map((tag) => {
              const active = lifestyleTags.includes(tag);
              return (
                <Pressable key={tag} onPress={() => toggleTag(tag)} style={[styles.chip, active && styles.chipActive]}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{tag}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Actively looking for a roommate</Text>
            <Switch
              value={lookingForRoommate}
              onValueChange={setLookingForRoommate}
              trackColor={{ false: '#CBD5E1', true: COLORS.primaryGreen }}
            />
          </View>
        </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Push Notifications</Text>
            <Pressable
              onPress={handleEnablePush}
              style={[styles.pushBtn, pushNotifyEnabled && styles.pushBtnDone]}
            >
              <Ionicons
                name="notifications-outline"
                size={18}
                color={pushNotifyEnabled ? COLORS.deepGreen : COLORS.ink}
              />
              <Text style={[styles.pushBtnText, pushNotifyEnabled && { color: COLORS.deepGreen }]}>
                {pushNotifyEnabled ? 'Push Notifications Enabled' : 'Enable Push Notifications'}
              </Text>
            </Pressable>
            {notifyMsg ? <Text style={styles.notifyNote}>{notifyMsg}</Text> : null}
          </View>

          <Pressable onPress={handleSave} style={styles.saveBtn}>
            <Text style={styles.saveBtnText}>
              {savedBanner ? 'Saved to Appwrite!' : 'Save Profile Preferences'}
            </Text>
          </Pressable>

          <Pressable onPress={signOut} style={styles.signOutBtn}>
            <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
            <Text style={styles.signOutText}>Sign Out</Text>
          </Pressable>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.primaryGreen },
  header: {
    backgroundColor: COLORS.primaryGreen,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#FFFFFF' },
  bodySurface: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  profileTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  name: { fontSize: 16, fontWeight: '800', color: COLORS.ink },
  email: { fontSize: 12, color: COLORS.mutedInk },
  colorRow: { flexDirection: 'row', gap: 10 },
  colorDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: 'transparent' },
  colorDotActive: { borderColor: COLORS.ink },
  barWrap: { gap: 4 },
  barTrack: { height: 7, borderRadius: 4, backgroundColor: '#E2E8F0', overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: COLORS.primaryGreen },
  barLabel: { fontSize: 11, fontWeight: '700', color: COLORS.deepGreen },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: COLORS.ink },
  roleRow: { flexDirection: 'row', gap: 10 },
  roleBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  roleBtnActive: { backgroundColor: COLORS.primaryGreen, borderColor: COLORS.primaryGreen },
  roleText: { fontSize: 14, fontWeight: '700', color: COLORS.ink },
  roleTextActive: { color: '#FFFFFF' },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.ink },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.ink,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipActive: { backgroundColor: COLORS.softGreenBg, borderColor: COLORS.primaryGreen },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.ink },
  chipTextActive: { color: COLORS.deepGreen },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  switchLabel: { fontSize: 13, fontWeight: '700', color: COLORS.ink },
  pushBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.accentGold,
    height: 44,
    borderRadius: 22,
  },
  pushBtnDone: {
    backgroundColor: COLORS.softGreenBg,
    borderWidth: 1,
    borderColor: COLORS.primaryGreen,
  },
  pushBtnText: { color: COLORS.ink, fontSize: 14, fontWeight: '700' },
  notifyNote: { fontSize: 12, color: COLORS.deepGreen, fontWeight: '600' },
  saveBtn: {
    backgroundColor: COLORS.primaryGreen,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.danger,
    height: 46,
    borderRadius: 23,
  },
  signOutText: { color: COLORS.danger, fontSize: 14, fontWeight: '700' },
});
