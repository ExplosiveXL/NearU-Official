import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, UNIVERSITIES } from '../constants/theme';
import { NearULogo } from '../components/NearULogo';
import { useNearU } from '../context/NearUContext';
import { AccountType } from '../types/models';

export function AuthScreen() {
  const insets = useSafeAreaInsets();
  const { signIn, signUp } = useNearU();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('student');
  const [universityId, setUniversityId] = useState(UNIVERSITIES[0].uniId);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password.');
      return;
    }
    if (mode === 'signup' && !fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'login') {
        await signIn(email, password);
      } else {
        await signUp({ fullName, email, password, accountType, universityId });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top, 20) + 24, paddingBottom: Math.max(insets.bottom, 20) + 20 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandBlock}>
          <NearULogo size={48} lightText />
          <Text style={styles.tagline}>
            Safe, campus-verified student housing across Jamaica.
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.tabs}>
            <Pressable
              onPress={() => {
                setMode('login');
                setError(null);
              }}
              style={[styles.tab, mode === 'login' && styles.tabActive]}
            >
              <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>Sign In</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setMode('signup');
                setError(null);
              }}
              style={[styles.tab, mode === 'signup' && styles.tabActive]}
            >
              <Text style={[styles.tabText, mode === 'signup' && styles.tabTextActive]}>
                Create Account
              </Text>
            </Pressable>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color={COLORS.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {mode === 'signup' ? (
            <>
              <View style={styles.field}>
                <Text style={styles.label}>Full Name</Text>
                <TextInput
                  style={styles.input}
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="e.g. Danielle Campbell"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>I am a</Text>
                <View style={styles.roleRow}>
                  {(['student', 'landlord'] as AccountType[]).map((role) => (
                    <Pressable
                      key={role}
                      onPress={() => setAccountType(role)}
                      style={[styles.roleChip, accountType === role && styles.roleChipActive]}
                    >
                      <Ionicons
                        name={role === 'student' ? 'school-outline' : 'home-outline'}
                        size={16}
                        color={accountType === role ? '#fff' : COLORS.ink}
                      />
                      <Text
                        style={[
                          styles.roleChipText,
                          accountType === role && styles.roleChipTextActive,
                        ]}
                      >
                        {role === 'student' ? 'Student' : 'Landlord'}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Primary Campus</Text>
                <View style={styles.uniList}>
                  {UNIVERSITIES.map((uni) => (
                    <Pressable
                      key={uni.uniId}
                      onPress={() => setUniversityId(uni.uniId)}
                      style={[
                        styles.uniChip,
                        universityId === uni.uniId && styles.uniChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.uniChipText,
                          universityId === uni.uniId && styles.uniChipTextActive,
                        ]}
                      >
                        {uni.shortName}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </>
          ) : null}

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="you@university.edu.jm"
              placeholderTextColor="#94A3B8"
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.passRow}>
              <TextInput
                style={[styles.input, { flex: 1, borderWidth: 0 }]}
                value={password}
                onChangeText={setPassword}
                placeholder="Minimum 8 characters"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showPass}
              />
              <Pressable onPress={() => setShowPass((s) => !s)} style={styles.eyeBtn}>
                <Ionicons
                  name={showPass ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={COLORS.mutedInk}
                />
              </Pressable>
            </View>
          </View>

          <Pressable
            onPress={handleSubmit}
            disabled={loading}
            style={({ pressed }) => [styles.submitBtn, pressed && { opacity: 0.9 }]}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitText}>
                {mode === 'login' ? 'Sign In' : 'Create Account'}
              </Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.deepGreen },
  container: { flex: 1, backgroundColor: COLORS.deepGreen },
  content: { paddingHorizontal: 20, gap: 22 },
  brandBlock: { alignItems: 'center', gap: 10 },
  tagline: {
    color: '#D8F3DC',
    fontSize: 13,
    textAlign: 'center',
    fontWeight: '600',
    maxWidth: 290,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 18,
    gap: 14,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  tabActive: { backgroundColor: COLORS.deepGreen },
  tabText: { fontSize: 13, fontWeight: '700', color: COLORS.mutedInk },
  tabTextActive: { color: '#fff' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEE2E2',
    padding: 10,
    borderRadius: 10,
  },
  errorText: { flex: 1, fontSize: 12, color: COLORS.danger, fontWeight: '600' },
  field: { gap: 6 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.ink },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.ink,
  },
  passRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingRight: 8,
  },
  eyeBtn: { padding: 6 },
  roleRow: { flexDirection: 'row', gap: 10 },
  roleChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  roleChipActive: {
    backgroundColor: COLORS.primaryGreen,
    borderColor: COLORS.primaryGreen,
  },
  roleChipText: { fontSize: 13, fontWeight: '700', color: COLORS.ink },
  roleChipTextActive: { color: '#fff' },
  uniList: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  uniChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  uniChipActive: {
    backgroundColor: COLORS.deepGreen,
    borderColor: COLORS.deepGreen,
  },
  uniChipText: { fontSize: 11, fontWeight: '700', color: COLORS.ink },
  uniChipTextActive: { color: '#fff' },
  submitBtn: {
    backgroundColor: COLORS.primaryGreen,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  submitText: { color: '#fff', fontSize: 15, fontWeight: '800' },
});
