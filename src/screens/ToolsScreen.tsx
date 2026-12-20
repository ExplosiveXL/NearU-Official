import { useMemo, useState } from 'react';
import {
  IoAdd,
  IoCalculatorOutline,
  IoCalendarOutline,
  IoCallOutline,
  IoCheckmarkCircle,
  IoPeopleOutline,
  IoShieldCheckmarkOutline,
  IoTrashOutline,
  IoWarningOutline,
} from 'react-icons/io5';
import {
  AVATAR_COLORS,
  COLORS,
  LIFESTYLE_TAGS,
  MOVE_IN_TERMS,
  SAFETY_RED_FLAGS,
  UNIVERSITIES,
  VIEWING_CHECKLIST,
  VIEWING_TIME_SLOTS,
} from '../constants/theme';
import { NearULogo } from '../components/NearULogo';
import { AffordabilityCalculator } from '../components/AffordabilityCalculator';
import { useNearU } from '../context/NearUContext';
import {
  CleanlinessLevel,
  RoomType,
  SleepSchedule,
  StudyPreference,
} from '../types/models';
import { computeRoommateCompatibility } from '../utils/roommates';

export type HubSection = 'roommates' | 'calculator' | 'viewings' | 'safety';

interface ToolsScreenProps {
  initialSection?: HubSection;
  onOpenListing: (listingId: string) => void;
  onOpenSettings: () => void;
}

export function ToolsScreen({
  initialSection = 'roommates',
  onOpenListing,
  onOpenSettings,
}: ToolsScreenProps) {
  const {
    user,
    appointments,
    updateViewingStatus,
    deleteViewing,
    roommateProfiles,
    addRoommateProfile,
    removeRoommateProfile,
  } = useNearU();

  const [section, setSection] = useState<HubSection>(initialSection);

  // Roommate matcher form state
  const [showAddRoommate, setShowAddRoommate] = useState(false);
  const [rmName, setRmName] = useState('');
  const [rmProgram, setRmProgram] = useState('');
  const [rmYear, setRmYear] = useState('2nd Year');
  const [rmUni, setRmUni] = useState(user?.universityId || 'ncu');
  const [rmBudget, setRmBudget] = useState(String(user?.monthlyBudget || 40000));
  const [rmRoomType, setRmRoomType] = useState<RoomType | 'Any'>('Shared');
  const [rmTerm, setRmTerm] = useState(MOVE_IN_TERMS[0]);
  const [rmSleep, setRmSleep] = useState<SleepSchedule>('Balanced');
  const [rmClean, setRmClean] = useState<CleanlinessLevel>('Tidy');
  const [rmStudy, setRmStudy] = useState<StudyPreference>('Quiet');
  const [rmTags, setRmTags] = useState<string[]>(['Non-Smoker', 'Quiet Hours']);
  const [rmBio, setRmBio] = useState('');
  const [rmContact, setRmContact] = useState('');
  const [rmError, setRmError] = useState('');
  const [cardCopied, setCardCopied] = useState('');

  // Safety checklist state
  const [checkedItems, setCheckedItems] = useState<number[]>([]);

  // Reschedule state
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleSlot, setRescheduleSlot] = useState(VIEWING_TIME_SLOTS[0]);

  const rankedRoommates = useMemo(() => {
    if (!user) return [];
    return roommateProfiles
      .map((profile) => ({
        profile,
        match: computeRoommateCompatibility(user, profile),
      }))
      .sort((a, b) => b.match.score - a.match.score);
  }, [roommateProfiles, user]);

  const toggleRmTag = (tag: string) => {
    setRmTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const handleAddRoommate = () => {
    setRmError('');
    if (!rmName.trim()) {
      setRmError('Name is required.');
      return;
    }
    addRoommateProfile({
      fullName: rmName.trim(),
      universityId: rmUni,
      program: rmProgram.trim() || 'Student',
      yearOfStudy: rmYear,
      monthlyBudget: Math.max(1000, Number(rmBudget) || 40000),
      preferredRoomType: rmRoomType,
      moveInTerm: rmTerm,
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
    setRmBio('');
    setRmContact('');
    setShowAddRoommate(false);
  };

  const handleCopyMyCard = async () => {
    if (!user) return;
    const text = [
      `NearU Roommate Card — ${user.fullName}`,
      `Campus: ${user.universityName}`,
      `Budget: $${(user.monthlyBudget || 45000).toLocaleString()} JMD/mo`,
      `Preferred Room: ${user.preferredRoomType || 'Any'}`,
      `Move-in: ${user.moveInTerm || 'Flexible'}`,
      `Style: ${user.sleepSchedule || 'Balanced'} · ${user.cleanliness || 'Tidy'} · ${user.studyPreference || 'Flexible'}`,
      user.lifestyleTags?.length ? `Tags: ${user.lifestyleTags.join(', ')}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCardCopied('Your roommate card was copied to clipboard.');
      setTimeout(() => setCardCopied(''), 2500);
    } catch {
      setCardCopied('Unable to copy automatically — edit your details in Settings.');
    }
  };

  const safetyProgress = Math.round((checkedItems.length / VIEWING_CHECKLIST.length) * 100);

  return (
    <div className="nearu-screen">
      <header className="nearu-header">
        <NearULogo size={30} lightText />
      </header>

      <div className="nearu-body-surface">
        <div className="hub-tabs">
          <button
            type="button"
            onClick={() => setSection('roommates')}
            className={`hub-tab${section === 'roommates' ? ' active' : ''}`}
          >
            <IoPeopleOutline size={16} />
            Roommates
          </button>
          <button
            type="button"
            onClick={() => setSection('calculator')}
            className={`hub-tab${section === 'calculator' ? ' active' : ''}`}
          >
            <IoCalculatorOutline size={16} />
            Budget
          </button>
          <button
            type="button"
            onClick={() => setSection('viewings')}
            className={`hub-tab${section === 'viewings' ? ' active' : ''}`}
          >
            <IoCalendarOutline size={16} />
            Viewings {appointments.length > 0 ? `(${appointments.length})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setSection('safety')}
            className={`hub-tab${section === 'safety' ? ' active' : ''}`}
          >
            <IoShieldCheckmarkOutline size={16} />
            Safety
          </button>
        </div>

        <div className="nearu-scroll">
          <div className="nearu-content" style={{ paddingBottom: 40 }}>
            {section === 'roommates' && (
              <div>
                <div className="hub-section-head">
                  <div>
                    <h2 className="page-title" style={{ marginBottom: 4 }}>
                      Roommate Matching
                    </h2>
                    <p className="hub-sub">
                      Compare prospective roommates against your budget, campus, and lifestyle saved in Settings.
                    </p>
                  </div>
                </div>

                {user && (
                  <div className="self-rm-card">
                    <div
                      className="chat-avatar"
                      style={{
                        backgroundColor: user.avatarColor || COLORS.deepGreen,
                        color: '#FFFFFF',
                      }}
                    >
                      {user.fullName.slice(0, 1).toUpperCase()}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p className="chat-name">{user.fullName} (You)</p>
                      <p className="landlord-sub">
                        Budget: ${(user.monthlyBudget || 45000).toLocaleString()} JMD/mo ·{' '}
                        {user.sleepSchedule || 'Balanced'} · {user.cleanliness || 'Tidy'}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button type="button" onClick={onOpenSettings} className="chip">
                        Edit Mine
                      </button>
                      <button type="button" onClick={handleCopyMyCard} className="chip active">
                        Copy Card
                      </button>
                    </div>
                  </div>
                )}
                {cardCopied && <p className="share-toast">{cardCopied}</p>}

                <div className="rm-actions-bar">
                  <button
                    type="button"
                    onClick={() => setShowAddRoommate(!showAddRoommate)}
                    className="rm-add-btn"
                  >
                    <IoAdd size={18} />
                    {showAddRoommate ? 'Close Form' : 'Add Roommate Profile'}
                  </button>
                </div>

                {showAddRoommate && (
                  <div className="rm-form-card">
                    <h3 className="detail-section-title" style={{ marginTop: 0 }}>
                      Add Candidate Profile (Saved on this device)
                    </h3>
                    <div className="two-col">
                      <input
                        className="form-input"
                        placeholder="Full name"
                        value={rmName}
                        onChange={(e) => setRmName(e.target.value)}
                      />
                      <input
                        className="form-input"
                        placeholder="Major / Program"
                        value={rmProgram}
                        onChange={(e) => setRmProgram(e.target.value)}
                      />
                    </div>
                    <div className="two-col">
                      <input
                        type="number"
                        className="form-input"
                        placeholder="Monthly budget (JMD)"
                        value={rmBudget}
                        onChange={(e) => setRmBudget(e.target.value)}
                      />
                      <input
                        className="form-input"
                        placeholder="Year (e.g. 2nd Year)"
                        value={rmYear}
                        onChange={(e) => setRmYear(e.target.value)}
                      />
                    </div>

                    <p className="filter-label">Campus</p>
                    <div className="chip-row">
                      {UNIVERSITIES.map((u) => (
                        <button
                          key={u.uniId}
                          type="button"
                          onClick={() => setRmUni(u.uniId)}
                          className={`chip${rmUni === u.uniId ? ' active' : ''}`}
                        >
                          {u.shortName}
                        </button>
                      ))}
                    </div>

                    <p className="filter-label">Preferred Room</p>
                    <div className="chip-row">
                      {(['Any', 'Single', 'Shared', 'Studio', 'Apartment'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setRmRoomType(r)}
                          className={`chip${rmRoomType === r ? ' active' : ''}`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>

                    <p className="filter-label">Move-in Term</p>
                    <div className="chip-row">
                      {MOVE_IN_TERMS.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setRmTerm(t)}
                          className={`chip${rmTerm === t ? ' active' : ''}`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>

                    <p className="filter-label">Sleep · Cleanliness · Study Style</p>
                    <div className="chip-row" style={{ marginBottom: 6 }}>
                      {(['Early Bird', 'Balanced', 'Night Owl'] as SleepSchedule[]).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setRmSleep(s)}
                          className={`chip${rmSleep === s ? ' active' : ''}`}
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
                          onClick={() => setRmClean(c)}
                          className={`chip${rmClean === c ? ' active' : ''}`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                    <div className="chip-row">
                      {(['Quiet', 'Flexible', 'Group Study'] as StudyPreference[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setRmStudy(st)}
                          className={`chip${rmStudy === st ? ' active' : ''}`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>

                    <p className="filter-label">Lifestyle Tags</p>
                    <div className="chip-row">
                      {LIFESTYLE_TAGS.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleRmTag(tag)}
                          className={`chip${rmTags.includes(tag) ? ' active' : ''}`}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>

                    <input
                      className="form-input"
                      style={{ marginTop: 10 }}
                      placeholder="Short bio (optional)"
                      value={rmBio}
                      onChange={(e) => setRmBio(e.target.value)}
                    />
                    <input
                      className="form-input"
                      placeholder="Contact info (e.g. phone or email, optional)"
                      value={rmContact}
                      onChange={(e) => setRmContact(e.target.value)}
                    />

                    {rmError && <p className="error-text">{rmError}</p>}

                    <button type="button" onClick={handleAddRoommate} className="apply-btn" style={{ width: '100%', marginTop: 6 }}>
                      Save & Calculate Match
                    </button>
                  </div>
                )}

                {rankedRoommates.length === 0 ? (
                  <div className="empty-card">
                    <IoPeopleOutline size={32} color={COLORS.mutedInk} />
                    <p className="empty-text" style={{ marginTop: 8, marginBottom: 4 }}>
                      No roommate profiles added yet.
                    </p>
                    <p className="hub-sub" style={{ textAlign: 'center' }}>
                      Add prospective roommate profiles above to score budget & lifestyle compatibility.
                      (Cross-device roommate discovery requires adding a <code>roommates</code> collection in Appwrite.)
                    </p>
                  </div>
                ) : (
                  <div className="rm-list">
                    {rankedRoommates.map(({ profile, match }) => {
                      const uni = UNIVERSITIES.find((u) => u.uniId === profile.universityId);
                      return (
                        <div key={profile.id} className="rm-card">
                          <div className="rm-card-top">
                            <div
                              className="chat-avatar"
                              style={{ backgroundColor: profile.avatarColor, color: '#FFFFFF' }}
                            >
                              {profile.fullName.slice(0, 1).toUpperCase()}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <p className="chat-name">{profile.fullName}</p>
                              <p className="landlord-sub">
                                {profile.program} · {profile.yearOfStudy} · {uni?.shortName}
                              </p>
                            </div>
                            <div className="match-badge">{match.score}% match</div>
                          </div>

                          <p className="rm-meta">
                            Budget: <strong>${profile.monthlyBudget.toLocaleString()} JMD/mo</strong> ·{' '}
                            {profile.preferredRoomType} · {profile.moveInTerm}
                          </p>
                          <p className="rm-meta">
                            {profile.sleepSchedule} · {profile.cleanliness} · {profile.studyPreference}
                          </p>
                          {profile.bio && <p className="rm-bio">{profile.bio}</p>}

                          <div className="compat-grid">
                            {match.breakdown.map((b) => (
                              <div key={b.label} className="compat-item">
                                <div className="compat-label-row">
                                  <span>{b.label}</span>
                                  <span>{b.score}%</span>
                                </div>
                                <div className="calc-bar-track" style={{ height: 5 }}>
                                  <div
                                    className="calc-bar-fill comfortable"
                                    style={{ width: `${b.score}%` }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="rm-footer">
                            <div className="chip-row">
                              {profile.lifestyleTags.map((tag) => (
                                <span
                                  key={tag}
                                  className={`mini-tag${match.sharedTags.includes(tag) ? ' shared' : ''}`}
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() => removeRoommateProfile(profile.id)}
                              className="icon-danger-btn"
                              aria-label={`Remove ${profile.fullName}`}
                            >
                              <IoTrashOutline size={16} />
                            </button>
                          </div>
                          {profile.contactInfo && (
                            <p className="rm-contact">Contact: {profile.contactInfo}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {section === 'calculator' && (
              <div>
                <h2 className="page-title">Affordability Planner</h2>
                <p className="hub-sub" style={{ marginBottom: 14 }}>
                  Estimate your true monthly student living cost including utilities, commute, deposit, and roommate splits.
                </p>
                <AffordabilityCalculator initialBudget={user?.monthlyBudget || 75000} />
              </div>
            )}

            {section === 'viewings' && (
              <div>
                <h2 className="page-title">Property Viewing Appointments</h2>
                <p className="hub-sub" style={{ marginBottom: 14 }}>
                  Each request and status update is automatically posted into your Appwrite chat thread with the landlord or student.
                </p>

                {appointments.length === 0 ? (
                  <div className="empty-card">
                    <IoCalendarOutline size={32} color={COLORS.mutedInk} />
                    <p className="empty-text" style={{ marginTop: 8 }}>
                      No viewing appointments yet. Open any listing and tap <strong>Reserve / Book Viewing</strong> to schedule a tour.
                    </p>
                  </div>
                ) : (
                  appointments.map((appt) => {
                    const isLandlordView = user?.uid === appt.landlordId || user?.accountType === 'landlord';
                    return (
                      <div key={appt.appointmentId} className="appt-card">
                        <div className="appt-top">
                          <div>
                            <button
                              type="button"
                              onClick={() => onOpenListing(appt.listingId)}
                              className="appt-listing-link"
                            >
                              {appt.listingTitle}
                            </button>
                            <p className="landlord-sub">{appt.listingAddress}</p>
                          </div>
                          <span className={`appt-status ${appt.status}`}>
                            {appt.status.toUpperCase()}
                          </span>
                        </div>

                        <p className="appt-detail">
                          <strong>{appt.date}</strong> at <strong>{appt.timeSlot}</strong> ·{' '}
                          {appt.visitType === 'virtual' ? 'Virtual Video Tour' : 'In-Person Viewing'}
                        </p>
                        <p className="landlord-sub">
                          Student: {appt.studentName} · Landlord: {appt.landlordName}
                        </p>
                        {appt.note && <p className="rm-bio" style={{ marginTop: 6 }}>“{appt.note}”</p>}

                        <div className="appt-actions">
                          {isLandlordView && appt.status !== 'confirmed' && (
                            <button
                              type="button"
                              onClick={() => updateViewingStatus(appt.appointmentId, 'confirmed')}
                              className="appt-btn confirm"
                            >
                              Confirm
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setRescheduleId(
                                rescheduleId === appt.appointmentId ? null : appt.appointmentId,
                              );
                              setRescheduleDate(appt.date);
                              setRescheduleSlot(appt.timeSlot);
                            }}
                            className="appt-btn"
                          >
                            Reschedule
                          </button>
                          {appt.status !== 'declined' && (
                            <button
                              type="button"
                              onClick={() => updateViewingStatus(appt.appointmentId, 'declined')}
                              className="appt-btn danger"
                            >
                              Decline
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteViewing(appt.appointmentId)}
                            className="icon-danger-btn"
                            aria-label="Delete appointment"
                          >
                            <IoTrashOutline size={16} />
                          </button>
                        </div>

                        {rescheduleId === appt.appointmentId && (
                          <div className="reschedule-box">
                            <input
                              type="date"
                              className="form-input"
                              value={rescheduleDate}
                              onChange={(e) => setRescheduleDate(e.target.value)}
                            />
                            <div className="chip-row" style={{ marginBottom: 8 }}>
                              {VIEWING_TIME_SLOTS.map((slot) => (
                                <button
                                  key={slot}
                                  type="button"
                                  onClick={() => setRescheduleSlot(slot)}
                                  className={`chip${rescheduleSlot === slot ? ' active' : ''}`}
                                >
                                  {slot}
                                </button>
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                if (rescheduleDate) {
                                  updateViewingStatus(
                                    appt.appointmentId,
                                    'rescheduled',
                                    rescheduleDate,
                                    rescheduleSlot,
                                  );
                                  setRescheduleId(null);
                                }
                              }}
                              className="apply-btn"
                              style={{ width: '100%' }}
                            >
                              Save New Time
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {section === 'safety' && (
              <div>
                <h2 className="page-title">Rental Safety Guidance</h2>
                <p className="hub-sub" style={{ marginBottom: 14 }}>
                  Protect yourself before signing a lease or paying a deposit around campus.
                </p>

                <div className="safety-hero">
                  <div className="safety-progress-top">
                    <span>
                      <IoCheckmarkCircle size={16} color={COLORS.primaryGreen} /> Pre-Lease Viewing Checklist
                    </span>
                    <strong>{safetyProgress}% done</strong>
                  </div>
                  <div className="calc-bar-track" style={{ marginTop: 8, marginBottom: 12 }}>
                    <div
                      className="calc-bar-fill comfortable"
                      style={{ width: `${safetyProgress}%` }}
                    />
                  </div>
                  {VIEWING_CHECKLIST.map((item, idx) => {
                    const checked = checkedItems.includes(idx);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() =>
                          setCheckedItems((prev) =>
                            checked ? prev.filter((i) => i !== idx) : [...prev, idx],
                          )
                        }
                        className={`checklist-row${checked ? ' checked' : ''}`}
                      >
                        <span className="checklist-box">{checked ? '✓' : ''}</span>
                        <span>{item}</span>
                      </button>
                    );
                  })}
                </div>

                <h3 className="detail-section-title" style={{ marginTop: 18 }}>
                  Scam Red Flags to Watch Out For
                </h3>
                <div className="safety-grid">
                  {SAFETY_RED_FLAGS.map((flag) => (
                    <div key={flag.title} className="safety-flag-card">
                      <IoWarningOutline size={20} color={COLORS.accentGoldDark} style={{ flexShrink: 0 }} />
                      <div>
                        <p className="safety-flag-title">{flag.title}</p>
                        <p className="safety-flag-detail">{flag.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <h3 className="detail-section-title" style={{ marginTop: 18 }}>
                  Campus Security & Emergency Contacts
                </h3>
                <div className="safety-contacts">
                  {UNIVERSITIES.map((uni) => (
                    <a key={uni.uniId} href={`tel:${uni.safetyPhone}`} className="safety-contact-row">
                      <div>
                        <p className="chat-name" style={{ fontSize: 14 }}>{uni.shortName}</p>
                        <p className="landlord-sub">{uni.location}</p>
                      </div>
                      <span className="safety-phone-pill">
                        <IoCallOutline size={14} /> {uni.safetyPhone}
                      </span>
                    </a>
                  ))}
                  <a href="tel:119" className="safety-contact-row emergency">
                    <div>
                      <p className="chat-name" style={{ fontSize: 14, color: COLORS.danger }}>
                        Jamaica Police / Emergency
                      </p>
                      <p className="landlord-sub">24/7 Emergency Response</p>
                    </div>
                    <span className="safety-phone-pill emergency">
                      <IoCallOutline size={14} /> 119
                    </span>
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
