import { useMemo, useState } from 'react';
import {
  AVATAR_COLORS,
  LIFESTYLE_TAGS,
  MOVE_IN_TERMS,
  UNIVERSITIES,
} from '../constants/theme';
import { NearULogo } from '../components/NearULogo';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useNearU } from '../context/NearUContext';
import {
  CleanlinessLevel,
  RoomType,
  SleepSchedule,
  StudyPreference,
} from '../types/models';

export function SettingsScreen() {
  const {
    user,
    switchRole,
    updateProfile,
    signOut,
    browserNotifyEnabled,
    enableBrowserNotifications,
  } = useNearU();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phoneNumber || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [budget, setBudget] = useState(user?.monthlyBudget ? String(user.monthlyBudget) : '45000');
  const [preferredRoomType, setPreferredRoomType] = useState<RoomType | 'Any'>(
    user?.preferredRoomType || 'Any',
  );
  const [moveInTerm, setMoveInTerm] = useState(user?.moveInTerm || MOVE_IN_TERMS[0]);
  const [sleepSchedule, setSleepSchedule] = useState<SleepSchedule>(
    user?.sleepSchedule || 'Balanced',
  );
  const [cleanliness, setCleanliness] = useState<CleanlinessLevel>(user?.cleanliness || 'Tidy');
  const [studyPreference, setStudyPreference] = useState<StudyPreference>(
    user?.studyPreference || 'Flexible',
  );
  const [lifestyleTags, setLifestyleTags] = useState<string[]>(user?.lifestyleTags || []);
  const [lookingForRoommate, setLookingForRoommate] = useState(
    Boolean(user?.lookingForRoommate),
  );
  const [avatarColor, setAvatarColor] = useState(user?.avatarColor || AVATAR_COLORS[0]);
  const [savedToast, setSavedToast] = useState('');

  const completionPct = useMemo(() => {
    const checks = [
      Boolean(fullName.trim()),
      Boolean(phone.trim()),
      Boolean(bio.trim()),
      Boolean(Number(budget) > 0),
      Boolean(moveInTerm),
      lifestyleTags.length > 0,
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [fullName, phone, bio, budget, moveInTerm, lifestyleTags]);

  if (!user) return null;

  const toggleTag = (tag: string) => {
    setLifestyleTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const saveChanges = () => {
    updateProfile({
      fullName: fullName.trim() || user.fullName,
      phoneNumber: phone.trim(),
      bio: bio.trim(),
      monthlyBudget: Math.max(0, Number(budget) || 0),
      preferredRoomType,
      moveInTerm,
      sleepSchedule,
      cleanliness,
      studyPreference,
      lifestyleTags,
      lookingForRoommate,
      avatarColor,
    });
    setSavedToast('Personalized profile saved to Appwrite.');
    setTimeout(() => setSavedToast(''), 2500);
  };

  return (
    <div className="nearu-screen">
      <header className="nearu-header">
        <NearULogo size={30} lightText />
      </header>
      <div className="nearu-body-surface">
        <div className="nearu-scroll">
          <div className="nearu-content" style={{ maxWidth: 640, paddingBottom: 40 }}>
            <h2 className="page-title">Profile & Preferences</h2>

            <div className="profile-hero-card">
              <div
                className="profile-avatar-lg"
                style={{ backgroundColor: avatarColor }}
              >
                {(fullName || user.fullName).slice(0, 1).toUpperCase()}
              </div>
              <div style={{ flex: 1 }}>
                <p className="chat-name" style={{ fontSize: 17 }}>{fullName || user.fullName}</p>
                <p className="landlord-sub">{user.email}</p>
                <div className="calc-bar-track" style={{ marginTop: 8, height: 6 }}>
                  <div
                    className="calc-bar-fill comfortable"
                    style={{ width: `${completionPct}%` }}
                  />
                </div>
                <p className="landlord-sub" style={{ marginTop: 4 }}>
                  Profile completion: <strong>{completionPct}%</strong> — used for housing & roommate recommendations
                </p>
              </div>
            </div>

            <span className="settings-label">Avatar Color</span>
            <div className="color-picker-row">
              {AVATAR_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAvatarColor(c)}
                  className={`color-swatch${avatarColor === c ? ' active' : ''}`}
                  style={{ backgroundColor: c }}
                  aria-label={`Select color ${c}`}
                />
              ))}
            </div>

            <span className="settings-label">Account Role</span>
            <div className="settings-role-row">
              <button
                type="button"
                onClick={() => switchRole('student')}
                className={`settings-role-btn${user.accountType === 'student' ? ' active' : ''}`}
              >
                Student
              </button>
              <button
                type="button"
                onClick={() => switchRole('landlord')}
                className={`settings-role-btn${user.accountType === 'landlord' ? ' active' : ''}`}
              >
                Landlord
              </button>
            </div>

            <label className="settings-label" htmlFor="nearu-full-name">
              Full Name
            </label>
            <input
              id="nearu-full-name"
              type="text"
              className="settings-input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />

            <label className="settings-label" htmlFor="nearu-phone">
              Phone Number
            </label>
            <input
              id="nearu-phone"
              type="tel"
              className="settings-input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="876-555-0192"
            />

            <label className="settings-label" htmlFor="nearu-bio">
              About Me / Housing Bio
            </label>
            <textarea
              id="nearu-bio"
              className="form-textarea"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="e.g. Final-year CS student looking for a quiet place close to campus."
            />

            <span className="settings-label">Primary Campus</span>
            <div className="chip-row">
              {UNIVERSITIES.map((u) => (
                <button
                  key={u.uniId}
                  type="button"
                  onClick={() => updateProfile({ universityId: u.uniId, universityName: u.name })}
                  className={`chip${user.universityId === u.uniId ? ' active' : ''}`}
                >
                  {u.shortName}
                </button>
              ))}
            </div>

            <label className="settings-label" htmlFor="nearu-budget">
              Target Monthly Housing Budget (JMD)
            </label>
            <input
              id="nearu-budget"
              type="number"
              className="settings-input"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="45000"
            />

            <span className="settings-label">Preferred Room Type</span>
            <div className="chip-row">
              {(['Any', 'Single', 'Shared', 'Studio', 'Apartment'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setPreferredRoomType(r)}
                  className={`chip${preferredRoomType === r ? ' active' : ''}`}
                >
                  {r}
                </button>
              ))}
            </div>

            <span className="settings-label">Move-in Term</span>
            <div className="chip-row">
              {MOVE_IN_TERMS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setMoveInTerm(t)}
                  className={`chip${moveInTerm === t ? ' active' : ''}`}
                >
                  {t}
                </button>
              ))}
            </div>

            <span className="settings-label">Lifestyle Preferences (for Roommate Matching)</span>
            <div className="chip-row" style={{ marginBottom: 6 }}>
              {(['Early Bird', 'Balanced', 'Night Owl'] as SleepSchedule[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSleepSchedule(s)}
                  className={`chip${sleepSchedule === s ? ' active' : ''}`}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="chip-row" style={{ marginBottom: 6 }}>
              {(['Relaxed', 'Tidy', 'Very Neat'] as CleanlinessLevel[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCleanliness(c)}
                  className={`chip${cleanliness === c ? ' active' : ''}`}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="chip-row" style={{ marginBottom: 8 }}>
              {(['Quiet', 'Flexible', 'Group Study'] as StudyPreference[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStudyPreference(st)}
                  className={`chip${studyPreference === st ? ' active' : ''}`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="chip-row">
              {LIFESTYLE_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`chip${lifestyleTags.includes(tag) ? ' active' : ''}`}
                >
                  {tag}
                </button>
              ))}
            </div>

            <label className="toggle-label" style={{ marginTop: 14 }}>
              <input
                type="checkbox"
                checked={lookingForRoommate}
                onChange={(e) => setLookingForRoommate(e.target.checked)}
              />
              Open to roommate matching
            </label>

            <div style={{ marginTop: 14, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={enableBrowserNotifications}
                className="chip"
              >
                {browserNotifyEnabled ? 'Push Notifications Active ✓' : 'Enable Push Notifications'}
              </button>
              <PWAInstallButton />
            </div>

            <button type="button" onClick={saveChanges} className="settings-save-btn">
              Save Profile & Preferences
            </button>

            {savedToast && <p className="settings-toast">{savedToast}</p>}

            <button type="button" onClick={signOut} className="settings-logout-btn">
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
