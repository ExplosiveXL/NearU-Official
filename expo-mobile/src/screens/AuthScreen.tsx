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
          { paddingTop: Math.max(insets.top, 20) + 16, paddingBottom: Math.max(insets.bottom, 20) + 16 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <View style={styles.logoWrap}>
            <NearULogo size={44} />
            <Text style={styles.tagline}>
              Safe, campus-verified student housing across Jamaica.
            </Text>
          </View>

          <View style={styles.roleSwitch}>
            <Pressable
              onPress={() => {
                setMode('login');
                setError(null);
              }}
              style={[styles.roleBtn, mode === 'login' && styles.roleBtnActive]}
            >
              <Text style={[styles.roleBtnText, mode === 'login' && styles.roleBtnTextActive]}>
                Sign In
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setMode('signup');
                setError(null);
              }}
              style={[styles.roleBtn, mode === 'signup' && styles.roleBtnActive]}
            >
              <Text style={[styles.roleBtnText, mode === 'signup' && styles.roleBtnTextActive]}>
                Register
              </Text>
            </Pressable>
          </View>

          {mode === 'signup' ? (
            <>
              <View style={styles.roleSwitch}>
                {(['student', 'landlord'] as AccountType[]).map((role) => (
                  <Pressable
                    key={role}
                    onPress={() => setAccountType(role)}
                    style={[styles.roleBtn, accountType === role && styles.roleBtnActive]}
                  >
                    <Text
                      style={[
                        styles.roleBtnText,
                        accountType === role && styles.roleBtnTextActive,
                      ]}
                    >
                      {role === 'student' ? 'Student' : 'Landlord'}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <TextInput
                style={styles.input}
                value={fullName}
                onChangeText={setFullName}
                placeholder="Full Name"
                placeholderTextColor={COLORS.mutedInk}
              />

              <View style={styles.uniRow}>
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
            </>
          ) : null}

          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="Email address"
            placeholderTextColor={COLORS.mutedInk}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="Password (min 8 chars)"
            placeholderTextColor={COLORS.mutedInk}
            secureTextEntry
          />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Pressable
            onPress={handleSubmit}
            disabled={loading}
            style={({ pressed }) => [
              styles.primaryBtn,
              mode === 'login' ? styles.loginBtn : styles.registerBtn,
              pressed && { opacity: 0.9 },
            ]}
          >
            {loading ? (
              <ActivityIndicator color={mode === 'login' ? COLORS.ink : '#FFFFFF'} />
            ) : (
              <Text
                style={[
                  styles.primaryBtnText,
                  mode === 'login' ? styles.loginBtnText : styles.registerBtnText,
                ]}
              >
                {mode === 'login' ? 'Sign In' : 'Create Account'}
              </Text>
            )}
          </Pressable>

          <Pressable
            onPress={() => {
              setMode(mode === 'login' ? 'signup' : 'login');
              setError(null);
            }}
            style={styles.secondaryBtn}
          >
            <Text style={styles.secondaryBtnText}>
              {mode === 'login' ? 'Need an account? Register' : 'Already have an account? Sign In'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.primaryGreen },
  container: { flex: 1, backgroundColor: COLORS.primaryGreen },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 24,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 6,
  },
  logoWrap: {
    alignItems: 'center',
    marginBottom: 20,
  },
  tagline: {
    marginTop: 10,
    fontSize: 13,
    color: COLORS.mutedInk,
    textAlign: 'center',
    fontWeight: '500',
  },
  roleSwitch: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 4,
    marginBottom: 14,
  },
  roleBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  roleBtnActive: {
    backgroundColor: COLORS.surface,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  roleBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.mutedInk,
  },
  roleBtnTextActive: {
    color: COLORS.ink,
  },
  input: {
    width: '100%',
    height: 46,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 23,
    paddingHorizontal: 16,
    fontSize: 14,
    color: COLORS.ink,
    marginBottom: 10,
    backgroundColor: COLORS.background,
  },
  uniRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  uniChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  uniChipActive: {
    backgroundColor: COLORS.softGreenBg,
    borderColor: COLORS.primaryGreen,
  },
  uniChipText: {
    fontSize: 11,
    color: COLORS.mutedInk,
    fontWeight: '600',
  },
  uniChipTextActive: {
    color: COLORS.deepGreen,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 12,
    marginBottom: 10,
    textAlign: 'center',
  },
  primaryBtn: {
    width: '100%',
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  loginBtn: {
    backgroundColor: COLORS.accentGold,
  },
  registerBtn: {
    backgroundColor: COLORS.primaryGreen,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  loginBtnText: { color: COLORS.ink },
  registerBtnText: { color: '#FFFFFF' },
  secondaryBtn: {
    width: '100%',
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primaryGreen,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  secondaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
