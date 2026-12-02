import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Camera,
  CheckCircle2,
  Compass,
  Gem,
  GraduationCap,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { useStudent } from '../../context/StudentContext';
import { GEMSTONE_ASSETS } from '../../assets/manifest';
import { TRACKS_DATA } from '../../data/tracks';
import type { TrackCode } from '../../types';
import { profileValues, validateProfile, PROFILE_LIMITS, studentProgress, type ProfileValues } from '../../utils/studentControls';
import { AVATAR_OPTIONS } from '../../utils/avatarOptions';
import { uploadStudentAvatar, removeStudentAvatar } from '../../lib/supabase';
import { ControlCard, StudentAvatar, DiscardDialog } from './ControlShared';
import { AchievementCollectionBoard } from './AchievementCollectionPanel';
import { ProgressBar } from '../shared/ProgressBar';
import {
  NtTrackBadge,
  BaTrackBadge,
  SmTrackBadge,
} from '../shared/PixelArt';
import { getEffectiveStreak, loadStreakState } from '../../utils/streakManager';
import {
  ProfileStreakHeatmapBox,
  ProfileStreakSummary,
} from '../streak/ProfileStreakWidget';

const PROFILE_PROGRAM = 'BSIT';

export function StudentProfile({ onDirty }: { onDirty: (dirty: boolean) => void }) {
  const { state, updateProfile, updateAvatarUrl, authSession, signOutSession } = useStudent();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(() => profileValues(state));
  const [errors, setErrors] = useState<Partial<Record<keyof ProfileValues, string>>>({});
  const [message, setMessage] = useState('');
  const [discard, setDiscard] = useState(false);
  const [showStreakBox, setShowStreakBox] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [streakSnapshot, setStreakSnapshot] = useState(() => ({
    ...getEffectiveStreak(),
    activeDates: loadStreakState().activeDates,
  }));
  const dirty = editing && JSON.stringify(draft) !== JSON.stringify(profileValues(state));

  useEffect(() => {
    onDirty(dirty);
  }, [dirty, onDirty]);

  useEffect(() => () => onDirty(false), [onDirty]);

  useEffect(() => {
    const syncStreak = () => {
      setStreakSnapshot({
        ...getEffectiveStreak(),
        activeDates: loadStreakState().activeDates,
      });
    };
    window.addEventListener('ctrl_streak_updated', syncStreak);
    window.addEventListener('ctrl_streak_celebrate', syncStreak);
    window.addEventListener('storage', syncStreak);
    return () => {
      window.removeEventListener('ctrl_streak_updated', syncStreak);
      window.removeEventListener('ctrl_streak_celebrate', syncStreak);
      window.removeEventListener('storage', syncStreak);
    };
  }, []);

  const cancel = () => {
    setEditing(false);
    setDiscard(false);
    setPhotoError('');
    setMessage('Edits canceled. Your saved profile is unchanged.');
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || photoBusy) return;

    setPhotoError('');
    setMessage('');
    setPhotoBusy(true);
    try {
      const publicUrl = await uploadStudentAvatar(file);
      const res = updateAvatarUrl(publicUrl);
      if (res.ok) {
        setMessage('Profile picture updated!');
      } else {
        setPhotoError(res.message);
      }
    } catch (err: unknown) {
      setPhotoError(err instanceof Error ? err.message : 'Could not upload profile picture.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    if (photoBusy) return;
    setPhotoError('');
    setMessage('');
    setPhotoBusy(true);
    try {
      await removeStudentAvatar();
      updateAvatarUrl('');
      setMessage('Profile picture removed. Using character avatar.');
    } catch (err: unknown) {
      setPhotoError(err instanceof Error ? err.message : 'Could not remove profile picture.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const renderAvatarDisplay = (name: string, style: typeof state.avatarStyle, avatarUrl?: string, size = 68) => {
    if (avatarUrl) {
      return (
        <span
          className="student-avatar"
          role="img"
          aria-label={`${name || 'Student'} profile photo`}
          style={{
            width: `${size}px`,
            height: `${size}px`,
            overflow: 'hidden',
            flexShrink: 0,
          }}
        >
          <img
            src={avatarUrl}
            alt=""
            className="student-avatar-img"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              borderRadius: 'inherit',
            }}
          />
        </span>
      );
    }
    return <StudentAvatar name={name} style={style} ignoreUploadedPhoto />;
  };

  const labels = {
    name: 'Display name',
    program: 'Program',
    yearLevel: 'Academic year level',
    section: 'Section',
    biography: 'Short biography',
  };

  const { collection } = studentProgress(state);

  const trackCodes: TrackCode[] = ['NT', 'BA', 'SM'];
  const formattedSection = state.section ? state.section.trim().replace(/^section\s+/i, '') : '';

  return (
    <ControlCard>
      {!editing ? (
        <div className="control-profile-sections">
          {/* Identity Banner */}
          <div className="control-profile-banner">
            <div className="control-profile-banner-top">
              <div className="control-profile">
                {renderAvatarDisplay(state.name, state.avatarStyle, state.avatarUrl, 68)}
                <div className="control-profile-meta">
                  <h3 className="control-profile-name">{state.name || 'Set up your profile'}</h3>
                  {(state.program || state.yearLevel || formattedSection) && (
                    <div className="control-profile-chips">
                      {state.program && (
                        <span className="control-profile-chip">
                          <GraduationCap size={14} aria-hidden="true" />
                          <span>{state.program}</span>
                        </span>
                      )}
                      {state.yearLevel && (
                        <span className="control-profile-chip">
                          <Calendar size={14} aria-hidden="true" />
                          <span>{state.yearLevel}</span>
                        </span>
                      )}
                      {formattedSection && (
                        <span className="control-profile-chip">
                          <Users size={14} aria-hidden="true" />
                          <span>{formattedSection}</span>
                        </span>
                      )}
                    </div>
                  )}
                  <div className="control-profile-auth-row">
                    <span className="control-profile-chip is-auth">
                      {authSession ? (
                        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                          <path
                            fill="#4285F4"
                            d="M22.5 12.3c0-.8-.1-1.5-.2-2.2H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8.1z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 23c3 0 5.4-1 7.2-2.7l-3.5-2.7c-1 .7-2.2 1-3.7 1-2.8 0-5.2-1.9-6-4.5H2.4v2.8A11 11 0 0 0 12 23z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M6 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.4a11 11 0 0 0 0 9.8z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 5.4c1.6 0 3 .6 4.1 1.6l3.1-3.1A11 11 0 0 0 2.4 7.1L6 9.9c.8-2.6 3.2-4.5 6-4.5z"
                          />
                        </svg>
                      ) : (
                        <ShieldCheck size={14} aria-hidden="true" />
                      )}
                      <span>{authSession ? `Signed in: ${authSession.email}` : 'Local profile'}</span>
                    </span>
                  </div>
                </div>
              </div>

              <ProfileStreakSummary
                streakCount={streakSnapshot.streakCount}
                isExpanded={showStreakBox}
                onToggle={() => setShowStreakBox((prev) => !prev)}
              />
            </div>

            {state.biography && <p className="community-prose control-profile-bio">{state.biography}</p>}

            <div className="control-actions">
              <button
                className="vault-primary-button"
                onClick={() => {
                  setDraft(profileValues(state));
                  setErrors({});
                  setPhotoError('');
                  setMessage('');
                  setEditing(true);
                }}
              >
                Edit profile
              </button>
              {authSession ? (
                <>
                  <Link to="/login" className="community-secondary-button">
                    Switch account
                  </Link>
                  <button
                    type="button"
                    className="community-secondary-button"
                    onClick={async () => {
                      await signOutSession();
                      navigate('/login');
                    }}
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <Link to="/login" className="community-secondary-button">
                  Sign in
                </Link>
              )}
            </div>

            {showStreakBox && (
              <ProfileStreakHeatmapBox
                activeDates={streakSnapshot.activeDates}
                streakCount={streakSnapshot.streakCount}
                isActiveToday={streakSnapshot.isActiveToday}
              />
            )}
          </div>

          {/* Subsection 1: Achievement Collection */}
          <div className="control-profile-subsection">
            <div className="control-profile-subhead">
              <div className="control-profile-subhead-title">
                <span className="control-profile-subicon is-gem" aria-hidden="true">
                  <Gem size={17} />
                </span>
                <h3>Achievement Collection</h3>
              </div>
              <Link to="/achievements" className="community-text-link">
                <span>Open Achievement Vault ({collection.unlocked}/{GEMSTONE_ASSETS.length})</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>

            <AchievementCollectionBoard />
          </div>

          {/* Subsection 2: Track Exploration Progress */}
          <div className="control-profile-subsection">
            <div className="control-profile-subhead">
              <div className="control-profile-subhead-title">
                <span className="control-profile-subicon is-track" aria-hidden="true">
                  <Compass size={17} />
                </span>
                <h3>Track Exploration Progress</h3>
              </div>
              <Link to="/tracks" className="community-text-link">
                <span>Open Track Explorer</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>

            <div className="control-profile-tracks-grid">
              {trackCodes.map((code) => {
                const track = TRACKS_DATA[code];
                const isExplored = state.exploredTracks[code];
                const progress = state.trackProgress[code] || 0;
                const recordedCount = state.moduleCompletions.filter((m) => m.track === code).length;
                const totalModules = track.modules.length;
                const badge =
                  code === 'NT' ? (
                    <NtTrackBadge size={36} className="shrink-0 rounded-xl shadow-xs" />
                  ) : code === 'BA' ? (
                    <BaTrackBadge size={36} className="shrink-0 rounded-xl shadow-xs" />
                  ) : (
                    <SmTrackBadge size={36} className="shrink-0 rounded-xl shadow-xs" />
                  );

                return (
                  <article
                    key={code}
                    className={`control-profile-track-card is-${code.toLowerCase()}`}
                  >
                    <div className="control-profile-track-top">
                      <div className="control-profile-track-id">
                        {badge}
                        <div className="min-w-0">
                          <h4>{track.name}</h4>
                          <span>BSIT Specialization</span>
                        </div>
                      </div>
                      {isExplored ? (
                        <span className="control-profile-track-status is-explored">
                          <CheckCircle2 size={12} aria-hidden="true" />
                          <span>Explored</span>
                        </span>
                      ) : (
                        <span className="control-profile-track-status">Unexplored</span>
                      )}
                    </div>

                    <div className="control-profile-track-meter">
                      <div className="control-profile-track-stats">
                        <span>
                          <BookOpen size={13} aria-hidden="true" />
                          <span>
                            {recordedCount}/{totalModules} Modules
                          </span>
                        </span>
                        <strong>{progress}% Progress</strong>
                      </div>
                      <ProgressBar
                        value={progress}
                        variant={code.toLowerCase() as 'nt' | 'ba' | 'sm'}
                        size="sm"
                      />
                    </div>

                    <Link
                      to={`/tracks?track=${code}`}
                      className={`control-profile-track-btn is-${code.toLowerCase()}`}
                    >
                      <span>Explore Track</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const submittedDraft = { ...draft, program: PROFILE_PROGRAM };
            const invalid = validateProfile(submittedDraft);
            setErrors(invalid);
            if (Object.keys(invalid).length) {
              setMessage('Please correct the highlighted fields.');
              return;
            }
            const result = updateProfile(submittedDraft);
            setMessage(result.message);
            if (result.ok) setEditing(false);
          }}
        >
          {/* Profile Photo Upload Section */}
          <fieldset className="control-avatar-options" style={{ marginBottom: '1.25rem' }}>
            <legend>Profile photo</legend>
            <p>
              {authSession
                ? 'Upload your own picture (JPG, PNG, or WebP, max 2MB) or use a character avatar below.'
                : 'Sign in with your BatStateU GSuite account to upload a profile photo, or choose a character avatar below.'}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginTop: '0.75rem' }}>
              {renderAvatarDisplay(draft.name, draft.avatarStyle, state.avatarUrl, 72)}

              {authSession && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    style={{ display: 'none' }}
                  />
                  <button
                    type="button"
                    className="vault-primary-button"
                    disabled={photoBusy}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Camera size={16} aria-hidden="true" />
                    <span>{photoBusy ? 'Uploading…' : state.avatarUrl ? 'Change photo' : 'Upload photo'}</span>
                  </button>

                  {state.avatarUrl && (
                    <button
                      type="button"
                      className="control-danger-button"
                      disabled={photoBusy}
                      onClick={handleRemovePhoto}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                      <span>Remove photo</span>
                    </button>
                  )}
                </div>
              )}
            </div>
            {photoError && (
              <p role="alert" className="control-field-error" style={{ marginTop: '0.5rem' }}>
                {photoError}
              </p>
            )}
          </fieldset>

          <div className="control-form-grid">
            {(Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
              <label
                key={key}
                className={key === 'biography' ? 'control-wide' : ''}
                htmlFor={`profile-${key}`}
              >
                <span id={`profile-label-${key}`} className="control-field-label">
                  {labels[key]} {key !== 'name' && <small>(optional)</small>}
                </span>
                {key === 'biography' ? (
                  <textarea
                    id={`profile-${key}`}
                    aria-labelledby={`profile-label-${key}`}
                    rows={4}
                    maxLength={PROFILE_LIMITS[key]}
                    value={draft[key]}
                    onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                    aria-invalid={!!errors[key]}
                    aria-describedby={errors[key] ? `error-${key}` : undefined}
                  />
                ) : (
                  <input
                    id={`profile-${key}`}
                    aria-labelledby={`profile-label-${key}`}
                    value={key === 'program' ? PROFILE_PROGRAM : draft[key]}
                    maxLength={PROFILE_LIMITS[key]}
                    required={key === 'name'}
                    autoComplete={key === 'name' ? 'nickname' : 'off'}
                    readOnly={key === 'program'}
                    onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                    aria-invalid={!!errors[key]}
                    aria-describedby={errors[key] ? `error-${key}` : undefined}
                  />
                )}
                {errors[key] && (
                  <span id={`error-${key}`} className="control-field-error">
                    {errors[key]}
                  </span>
                )}
              </label>
            ))}
          </div>

          <fieldset className="control-avatar-options">
            <legend>Fallback character avatar</legend>
            <p>Used whenever no custom profile photo is uploaded.</p>
            <div className="control-avatar-grid">
              {AVATAR_OPTIONS.map((option) => (
                <label
                  key={option.id}
                  className={`control-avatar-option${draft.avatarStyle === option.id ? ' is-selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="avatarStyle"
                    value={option.id}
                    checked={draft.avatarStyle === option.id}
                    onChange={() => setDraft({ ...draft, avatarStyle: option.id })}
                  />
                  <StudentAvatar name={draft.name} style={option.id} ignoreUploadedPhoto />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="control-actions">
            <button type="submit" className="vault-primary-button">
              Save profile
            </button>
            <button
              type="button"
              className="community-secondary-button"
              onClick={() => (dirty ? setDiscard(true) : cancel())}
            >
              Cancel editing
            </button>
            {dirty && <span>Unsaved changes</span>}
          </div>
        </form>
      )}
      <p className="control-feedback" role="status">
        {message}
      </p>
      {discard && <DiscardDialog onKeep={() => setDiscard(false)} onDiscard={cancel} />}
    </ControlCard>
  );
}