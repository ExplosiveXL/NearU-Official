import { FormEvent, useState } from 'react';
import { UNIVERSITIES } from '../constants/theme';
import { NearULogo } from '../components/NearULogo';
import { useNearU } from '../context/NearUContext';
import { AccountType } from '../types/models';

export function AuthScreen() {
  const { signIn, signUp } = useNearU();
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('student');
  const [universityId, setUniversityId] = useState('ncu');
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (mode === 'login' && !password) {
      setError('Please enter your password.');
      return;
    }
    if (mode === 'register') {
      if (!firstName.trim() || !lastName.trim()) {
        setError('First and last name are required.');
        return;
      }
      if (password.length < 8 || password !== confirmPassword) {
        setError('Passwords must match and be at least 8 characters.');
        return;
      }
    }
    setBusy(true);
    try {
      if (mode === 'login') {
        await signIn(email, password);
      } else {
        await signUp({
          fullName: `${firstName.trim()} ${lastName.trim()}`.trim(),
          email,
          password,
          accountType,
          universityId,
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-screen">
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="auth-logo-wrap">
          <NearULogo size={42} />
          <p className="auth-tagline">
            NearU helps students find homes near and around campus
          </p>
        </div>

        <div className="role-switch">
          <button
            type="button"
            onClick={() => setAccountType('student')}
            className={`role-btn${accountType === 'student' ? ' active' : ''}`}
          >
            Student
          </button>
          <button
            type="button"
            onClick={() => setAccountType('landlord')}
            className={`role-btn${accountType === 'landlord' ? ' active' : ''}`}
          >
            Landlord
          </button>
        </div>

        {mode === 'register' && (
          <>
            <input
              type="text"
              className="auth-input"
              placeholder="First Name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
            <input
              type="text"
              className="auth-input"
              placeholder="Last Name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
          </>
        )}

        <input
          type="email"
          className="auth-input"
          placeholder="Email address"
          autoCapitalize="none"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        {mode === 'register' && (
          <div className="uni-row">
            {UNIVERSITIES.map((u) => (
              <button
                key={u.uniId}
                type="button"
                onClick={() => setUniversityId(u.uniId)}
                className={`uni-chip${universityId === u.uniId ? ' active' : ''}`}
              >
                {u.shortName}
              </button>
            ))}
          </div>
        )}

        <input
          type="password"
          className="auth-input"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {mode === 'register' && (
          <input
            type="password"
            className="auth-input"
            placeholder="Confirm Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        )}

        {error && <p className="error-text">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className={`auth-primary-btn ${mode}`}
        >
          {busy ? 'Please wait…' : mode === 'login' ? 'Login' : 'Create Account'}
        </button>

        <button
          type="button"
          onClick={() => {
            setError('');
            setMode(mode === 'login' ? 'register' : 'login');
          }}
          className="auth-secondary-btn"
        >
          {mode === 'login' ? 'Create Account' : 'Already have an account? Login'}
        </button>
      </form>
    </main>
  );
}
