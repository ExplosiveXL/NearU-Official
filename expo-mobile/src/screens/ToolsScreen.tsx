import React, { useEffect, useMemo, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RouteProp, useRoute } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import {
  AVATAR_COLORS,
  COLORS,
  LIFESTYLE_TAGS,
  MOVE_IN_TERMS,
  SAFETY_RED_FLAGS,
  UNIVERSITIES,
  VIEWING_CHECKLIST,
} from '../constants/theme';
import { useNearU } from '../context/NearUContext';
import { AffordabilityCalculator } from '../components/AffordabilityCalculator';
import { HubSection, MainTabParamList } from '../navigation/AppNavigator';
import { computeRoommateCompatibility } from '../utils/roommates';
import { CleanlinessLevel, RoomType, SleepSchedule, StudyPreference } from '../types/models';

const SECTIONS: { key: HubSection; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'roommates', label: 'Roommates', icon: 'people' },
  { key: 'budget', label: 'Budget', icon: 'calculator' },
  { key: 'viewings', label: 'Viewings', icon: 'calendar' },
  { key: 'safety', label: 'Safety', icon: 'shield-checkmark' },
];

export function ToolsScreen() {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<MainTabParamList, 'Hub'>>();
  const {
    user,
    roommateProfiles,
    addRoommateProfile,
    removeRoommateProfile,
    appointments,
    updateViewingStatus,
    deleteViewing,
  } = useNearU();

  const [section, setSection] = useState<HubSection>(route.params?.initialSection || 'roommates');
  const [checkedItems, setCheckedItems] = useState<number[]>([]);
  const [copiedBanner, setCopiedBanner] = useState(false);
  const [showAddRm, setShowAddRm] = useState(false);

  // Add roommate candidate form
  const [rmName, setRmName] = useState('');
  const [rmProgram, setRmProgram] = useState('');
  const [rmYear, setRmYear] = useState('Year 2');
  const [rmBudget, setRmBudget] = useState(String(user?.monthlyBudget || 45000));
  const [rmUni, setRmUni] = useState(user?.universityId || UNIVERSITIES[0].uniId);
  const [rmSleep, setRmSleep] = useState<SleepSchedule>('Balanced');
  const [rmClean, setRmClean] = useState<CleanlinessLevel>('Tidy');
  const [rmStudy, setRmStudy] = useState<StudyPreference>('Flexible');
  const [rmRoom, setRmRoom] = useState<RoomType | 'Any'>('Shared');
  const [rmContact, setRmContact] = useState('');
  const [rmBio, setRmBio] = useState('');
  const [rmTags, setRmTags] = useState<string[]>([]);

  useEffect(() => {
    if (route.params?.initialSection) {
      setSection(route.params.initialSection);
    }
  }, [route.params?.initialSection]);

  const rankedRoommates = useMemo(() => {
    if (!user) return [];
    return roommateProfiles
      .map((profile) => ({
        profile,
        result: computeRoommateCompatibility(user, profile),
      }))
      .sort((a, b) => b.result.score - a.result.score);
  }, [roommateProfiles, user]);

  const handleCopyCard = async () => {
    if (!user) return;
    const text = [
      `NearU Roommate Card — ${user.fullName}`,
      `Campus: ${user.universityName}`,
      `Budget: JMD ${(user.monthlyBudget || 45000).toLocaleString()}/mo`,
      `Preferred Room: ${user.preferredRoomType || 'Any'}`,
      `Move-in: ${user.moveInTerm || 'Flexible'}`,
      `Sleep: ${user.sleepSchedule || 'Balanced'} | Cleanliness: ${user.cleanliness || 'Tidy'} | Study: ${user.studyPreference || 'Flexible'}`,
      user.lifestyleTags?.length ? `Tags: ${user.lifestyleTags.join(', ')}` : '',
      user.bio ? `Bio: ${user.bio}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    await Clipboard.setStringAsync(text);
    setCopiedBanner(true);
    setTimeout(() => setCopiedBanner(false), 2500);
  };

  const handleAddRoommate = () => {
    if (!rmName.trim()) return;
    addRoommateProfile({
      fullName: rmName.trim(),
      universityId: rmUni,
      program: rmProgram.trim() || 'Student',
      yearOfStudy: rmYear.trim() || 'Year 1',
      monthlyBudget: Number(rmBudget.replace(/[^0-9]/g, '')) || 45000,
      preferredRoomType: rmRoom,
      moveInTerm: MOVE_IN_TERMS[0],
      sleepSchedule: rmSleep,
      cleanliness: rmClean,
      studyPreference: rmStudy,
      lifestyleTags: rmTags,
      bio: rmBio.trim(),
      contactInfo: rmContact.trim(),
      avatarColor: AVATAR_COLORS[roommateProfiles.length % AVATAR_COLORS.length],
    });
    setRmName('');
    setRmProgram('');
    setRmContact('');
    setRmBio('');
    setRmTags([]);
    setShowAddRm(false);
  };

  const toggleCheck = (idx: number) => {
    setCheckedItems((prev) =>
      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx],
    );
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 10) + 6 }]}>
        <Text style={styles.headerTitle}>Student Hub</Text>
      </View>

      <View style={styles.bodySurface}>
        <View style={styles.hubTabs}>
          {SECTIONS.map((s) => {
            const active = section === s.key;
            return (
              <Pressable
                key={s.key}
                onPress={() => setSection(s.key)}
                style={[styles.hubTab, active && styles.hubTabActive]}
              >
                <Ionicons
                  name={s.icon}
                  size={15}
                  color={active ? COLORS.deepGreen : COLORS.mutedInk}
                />
                <Text style={[styles.hubTabText, active && styles.hubTabTextActive]}>
                  {s.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
        {section === 'roommates' ? (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Your Roommate Matching Card</Text>
              <Text style={styles.cardSub}>
                Share your preferences with friends or potential roommates based on budget & lifestyle.
              </Text>
              <View style={styles.actionRow}>
                <Pressable onPress={handleCopyCard} style={styles.primaryBtn}>
                  <Ionicons name="copy-outline" size={16} color="#fff" />
                  <Text style={styles.primaryBtnText}>
                    {copiedBanner ? 'Copied!' : 'Copy My Card'}
                  </Text>
                </Pressable>
                <Pressable onPress={() => setShowAddRm((s) => !s)} style={styles.outlineBtn}>
                  <Ionicons name="person-add-outline" size={16} color={COLORS.deepGreen} />
                  <Text style={styles.outlineBtnText}>Add Candidate</Text>
                </Pressable>
              </View>
            </View>

            {showAddRm ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Add Roommate Candidate</Text>
                <TextInput style={styles.input} value={rmName} onChangeText={setRmName} placeholder="Full name" />
                <View style={styles.row}>
                  <TextInput style={[styles.input, { flex: 1 }]} value={rmProgram} onChangeText={setRmProgram} placeholder="Major / Program" />
                  <TextInput style={[styles.input, { width: 90 }]} value={rmYear} onChangeText={setRmYear} placeholder="Year" />
                </View>
                <View style={styles.row}>
                  <TextInput style={[styles.input, { flex: 1 }]} value={rmBudget} onChangeText={setRmBudget} keyboardType="numeric" placeholder="Budget (JMD)" />
                  <TextInput style={[styles.input, { flex: 1 }]} value={rmContact} onChangeText={setRmContact} placeholder="Phone / Email" />
                </View>

                <Text style={styles.label}>Campus</Text>
                <View style={styles.chipWrap}>
                  {UNIVERSITIES.map((u) => (
                    <Pressable key={u.uniId} onPress={() => setRmUni(u.uniId)} style={[styles.chip, rmUni === u.uniId && styles.chipActive]}>
                      <Text style={[styles.chipText, rmUni === u.uniId && styles.chipTextActive]}>{u.shortName}</Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.label}>Preferred Room</Text>
                <View style={styles.chipWrap}>
                  {(['Any', 'Single', 'Shared', 'Studio', 'Apartment'] as const).map((r) => (
                    <Pressable key={r} onPress={() => setRmRoom(r)} style={[styles.chip, rmRoom === r && styles.chipActive]}>
                      <Text style={[styles.chipText, rmRoom === r && styles.chipTextActive]}>{r}</Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.label}>Sleep Schedule</Text>
                <View style={styles.chipWrap}>
                  {(['Early Bird', 'Balanced', 'Night Owl'] as SleepSchedule[]).map((s) => (
                    <Pressable key={s} onPress={() => setRmSleep(s)} style={[styles.chip, rmSleep === s && styles.chipActive]}>
                      <Text style={[styles.chipText, rmSleep === s && styles.chipTextActive]}>{s}</Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.label}>Cleanliness</Text>
                <View style={styles.chipWrap}>
                  {(['Relaxed', 'Tidy', 'Very Neat'] as CleanlinessLevel[]).map((c) => (
                    <Pressable key={c} onPress={() => setRmClean(c)} style={[styles.chip, rmClean === c && styles.chipActive]}>
                      <Text style={[styles.chipText, rmClean === c && styles.chipTextActive]}>{c}</Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.label}>Study Style</Text>
                <View style={styles.chipWrap}>
                  {(['Quiet', 'Flexible', 'Group Study'] as StudyPreference[]).map((st) => (
                    <Pressable key={st} onPress={() => setRmStudy(st)} style={[styles.chip, rmStudy === st && styles.chipActive]}>
                      <Text style={[styles.chipText, rmStudy === st && styles.chipTextActive]}>{st}</Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.label}>Lifestyle Tags</Text>
                <View style={styles.chipWrap}>
                  {LIFESTYLE_TAGS.map((tag) => {
                    const active = rmTags.includes(tag);
                    return (
                      <Pressable
                        key={tag}
                        onPress={() =>
                          setRmTags((prev) => (active ? prev.filter((t) => t !== tag) : [...prev, tag]))
                        }
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>{tag}</Text>
                      </Pressable>
                    );
                  })}
                </View>

                <TextInput style={[styles.input, { minHeight: 54 }]} value={rmBio} onChangeText={setRmBio} placeholder="Short note about habits..." multiline />

                <Pressable onPress={handleAddRoommate} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>Save & Score Match</Text>
                </Pressable>
              </View>
            ) : null}

            {rankedRoommates.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons name="people-outline" size={34} color={COLORS.mutedInk} />
                <Text style={styles.emptyTitle}>No roommate candidates yet</Text>
                <Text style={styles.emptySub}>Add classmates or leads to compare compatibility scores.</Text>
              </View>
            ) : (
              rankedRoommates.map(({ profile, result }) => (
                <View key={profile.id} style={styles.card}>
                  <View style={styles.rmHeader}>
                    <View style={[styles.rmAvatar, { backgroundColor: profile.avatarColor }]}>
                      <Text style={styles.rmAvatarText}>{profile.fullName.charAt(0).toUpperCase()}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rmName}>{profile.fullName}</Text>
                      <Text style={styles.rmMeta}>
                        {profile.program} · {profile.yearOfStudy} · JMD ${profile.monthlyBudget.toLocaleString()}/mo
                      </Text>
                    </View>
                    <View style={styles.scoreBadge}>
                      <Text style={styles.scoreText}>{result.score}%</Text>
                    </View>
                  </View>

                  <View style={styles.breakdownRow}>
                    {result.breakdown.map((b) => (
                      <View key={b.label} style={styles.breakItem}>
                        <Text style={styles.breakVal}>{b.score}%</Text>
                        <Text style={styles.breakLbl}>{b.label}</Text>
                      </View>
                    ))}
                  </View>

                  {result.sharedTags.length > 0 ? (
                    <Text style={styles.sharedText}>Shared: {result.sharedTags.join(' · ')}</Text>
                  ) : null}
                  {profile.bio ? <Text style={styles.cardSub}>{profile.bio}</Text> : null}

                  <View style={styles.rmFooter}>
                    {profile.contactInfo ? (
                      <Text style={styles.contactText}>{profile.contactInfo}</Text>
                    ) : <View />}
                    <Pressable onPress={() => removeRoommateProfile(profile.id)}>
                      <Text style={styles.removeLink}>Remove</Text>
                    </Pressable>
                  </View>
                </View>
              ))
            )}
          </>
        ) : null}

        {section === 'budget' ? (
          <AffordabilityCalculator
            initialRent={user?.monthlyBudget || 45000}
            initialBudget={user?.monthlyBudget || 60000}
          />
        ) : null}

        {section === 'viewings' ? (
          appointments.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="calendar-outline" size={34} color={COLORS.mutedInk} />
              <Text style={styles.emptyTitle}>No viewing appointments yet</Text>
              <Text style={styles.emptySub}>Open any property listing and tap Book Viewing.</Text>
            </View>
          ) : (
            appointments.map((appt) => (
              <View key={appt.appointmentId} style={styles.card}>
                <View style={styles.apptHeader}>
                  <Text style={styles.cardTitle} numberOfLines={1}>{appt.listingTitle}</Text>
                  <View
                    style={[
                      styles.statusPill,
                      appt.status === 'confirmed' && { backgroundColor: COLORS.softGreenBg },
                      appt.status === 'declined' && { backgroundColor: '#FEE2E2' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        appt.status === 'confirmed' && { color: COLORS.deepGreen },
                        appt.status === 'declined' && { color: COLORS.danger },
                      ]}
                    >
                      {appt.status.toUpperCase()}
                    </Text>
                  </View>
                </View>
                <Text style={styles.cardSub}>{appt.listingAddress}</Text>
                <Text style={styles.apptTime}>
                  {appt.date} at {appt.timeSlot} · {appt.visitType === 'virtual' ? 'Virtual Tour' : 'In-Person'}
                </Text>
                {appt.note ? <Text style={styles.cardSub}>Note: {appt.note}</Text> : null}

                <View style={styles.actionRow}>
                  {appt.status !== 'confirmed' ? (
                    <Pressable
                      onPress={() => updateViewingStatus(appt.appointmentId, 'confirmed')}
                      style={styles.smallBtn}
                    >
                      <Text style={styles.smallBtnText}>Confirm</Text>
                    </Pressable>
                  ) : null}
                  {appt.status !== 'rescheduled' ? (
                    <Pressable
                      onPress={() => updateViewingStatus(appt.appointmentId, 'rescheduled')}
                      style={styles.smallBtnOutline}
                    >
                      <Text style={styles.smallBtnOutlineText}>Reschedule</Text>
                    </Pressable>
                  ) : null}
                  {appt.status !== 'declined' ? (
                    <Pressable
                      onPress={() => updateViewingStatus(appt.appointmentId, 'declined')}
                      style={[styles.smallBtnOutline, { borderColor: COLORS.danger }]}
                    >
                      <Text style={[styles.smallBtnOutlineText, { color: COLORS.danger }]}>Decline</Text>
                    </Pressable>
                  ) : null}
                  <Pressable onPress={() => deleteViewing(appt.appointmentId)} style={{ marginLeft: 'auto', padding: 6 }}>
                    <Ionicons name="trash-outline" size={16} color={COLORS.mutedInk} />
                  </Pressable>
                </View>
              </View>
            ))
          )
        ) : null}

        {section === 'safety' ? (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Pre-Viewing Safety Checklist</Text>
              {VIEWING_CHECKLIST.map((item, idx) => {
                const checked = checkedItems.includes(idx);
                return (
                  <Pressable key={idx} onPress={() => toggleCheck(idx)} style={styles.checkRow}>
                    <Ionicons
                      name={checked ? 'checkbox' : 'square-outline'}
                      size={20}
                      color={checked ? COLORS.primaryGreen : COLORS.mutedInk}
                    />
                    <Text style={[styles.checkText, checked && styles.checkTextDone]}>{item}</Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Rental Red Flags to Watch Out For</Text>
              {SAFETY_RED_FLAGS.map((rf) => (
                <View key={rf.title} style={styles.flagItem}>
                  <Ionicons name="warning" size={18} color={COLORS.accentGoldDark} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.flagTitle}>{rf.title}</Text>
                    <Text style={styles.cardSub}>{rf.detail}</Text>
                  </View>
                </View>
              ))}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Campus Security Contacts</Text>
              {UNIVERSITIES.map((u) => (
                <Pressable
                  key={u.uniId}
                  onPress={() => Linking.openURL(`tel:${u.safetyPhone.replace(/[^0-9+]/g, '')}`)}
                  style={styles.contactRow}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rmName}>{u.shortName}</Text>
                    <Text style={styles.cardSub}>{u.location}</Text>
                  </View>
                  <View style={styles.callBadge}>
                    <Ionicons name="call" size={14} color="#fff" />
                    <Text style={styles.callText}>{u.safetyPhone}</Text>
                  </View>
                </Pressable>
              ))}
              <Pressable onPress={() => Linking.openURL('tel:119')} style={styles.emergencyBtn}>
                <Ionicons name="alert-circle" size={18} color="#fff" />
                <Text style={styles.emergencyText}>Jamaica Emergency Police: 119</Text>
              </Pressable>
            </View>
          </>
        ) : null}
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
  hubTabs: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  hubTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  hubTabActive: {
    borderBottomColor: COLORS.primaryGreen,
  },
  hubTabText: { fontSize: 11, fontWeight: '700', color: COLORS.mutedInk },
  hubTabTextActive: { color: COLORS.deepGreen },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.ink, flexShrink: 1 },
  cardSub: { fontSize: 12, color: COLORS.mutedInk, lineHeight: 17 },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primaryGreen,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  outlineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.accentGold,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  outlineBtnText: { color: COLORS.ink, fontSize: 13, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 8 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.ink },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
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
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.border,
    gap: 6,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: COLORS.ink },
  emptySub: { fontSize: 12, color: COLORS.mutedInk, textAlign: 'center' },
  rmHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rmAvatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  rmAvatarText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  rmName: { fontSize: 14, fontWeight: '700', color: COLORS.ink },
  rmMeta: { fontSize: 11, color: COLORS.mutedInk, fontWeight: '600' },
  scoreBadge: {
    backgroundColor: COLORS.softGreenBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  scoreText: { fontSize: 12, fontWeight: '800', color: COLORS.deepGreen },
  breakdownRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  breakItem: {
    width: '31%',
    backgroundColor: COLORS.background,
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
  },
  breakVal: { fontSize: 12, fontWeight: '800', color: COLORS.deepGreen },
  breakLbl: { fontSize: 10, color: COLORS.mutedInk, fontWeight: '600' },
  sharedText: { fontSize: 11, fontWeight: '700', color: COLORS.primaryGreen },
  rmFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  contactText: { fontSize: 12, fontWeight: '600', color: COLORS.deepGreen },
  removeLink: { fontSize: 12, fontWeight: '700', color: COLORS.danger },
  apptHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  statusPill: { backgroundColor: '#FEF9C3', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusText: { fontSize: 10, fontWeight: '800', color: '#854D0E' },
  apptTime: { fontSize: 12, fontWeight: '700', color: COLORS.ink },
  smallBtn: { backgroundColor: COLORS.primaryGreen, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  smallBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  smallBtnOutline: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  smallBtnOutlineText: { color: COLORS.ink, fontSize: 12, fontWeight: '700' },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  checkText: { flex: 1, fontSize: 13, color: COLORS.ink, lineHeight: 19 },
  checkTextDone: { textDecorationLine: 'line-through', color: COLORS.mutedInk },
  flagItem: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  flagTitle: { fontSize: 13, fontWeight: '700', color: COLORS.ink },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  callBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.softGreenBg,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  callText: { color: COLORS.deepGreen, fontSize: 12, fontWeight: '700' },
  emergencyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.danger,
    paddingVertical: 11,
    borderRadius: 12,
    marginTop: 4,
  },
  emergencyText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});
