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
    <View style={[styles.flex, { paddingTop: Math.max(insets.top, 8) }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile & Preferences</Text>
      </View>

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
            <Ionicons name="notifications-outline" size={18} color="#fff" />
            <Text style={styles.pushBtnText}>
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
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: 20, fontWeight: '900', color: COLORS.ink },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  profileTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 22, fontWeight: '900' },
  name: { fontSize: 16, fontWeight: '900', color: COLORS.ink },
  email: { fontSize: 12, color: COLORS.mutedInk },
  colorRow: { flexDirection: 'row', gap: 10 },
  colorDot: { width: 24, height: 24, borderRadius: 12 },
  colorDotActive: { borderWidth: 3, borderColor: COLORS.ink },
  barWrap: { gap: 4 },
  barTrack: { height: 7, borderRadius: 4, backgroundColor: '#E2E8F0', overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: COLORS.primaryGreen },
  barLabel: { fontSize: 11, fontWeight: '700', color: COLORS.deepGreen },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.ink },
  roleRow: { flexDirection: 'row', gap: 8 },
  roleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  roleBtnActive: { backgroundColor: COLORS.deepGreen, borderColor: COLORS.deepGreen },
  roleText: { fontSize: 13, fontWeight: '800', color: COLORS.ink },
  roleTextActive: { color: '#fff' },
  label: { fontSize: 11, fontWeight: '700', color: COLORS.mutedInk },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 13,
    color: COLORS.ink,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  chipActive: { backgroundColor: COLORS.deepGreen, borderColor: COLORS.deepGreen },
  chipText: { fontSize: 11, fontWeight: '700', color: COLORS.ink },
  chipTextActive: { color: '#fff' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  switchLabel: { fontSize: 13, fontWeight: '700', color: COLORS.ink },
  pushBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryGreen,
    paddingVertical: 12,
    borderRadius: 10,
  },
  pushBtnDone: { backgroundColor: COLORS.deepGreen },
  pushBtnText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  notifyNote: { fontSize: 11, color: COLORS.deepGreen, fontWeight: '700' },
  saveBtn: {
    backgroundColor: COLORS.deepGreen,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveBtnText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.2,
    borderColor: COLORS.danger,
    paddingVertical: 12,
    borderRadius: 12,
  },
  signOutText: { color: COLORS.danger, fontSize: 14, fontWeight: '800' },
});
