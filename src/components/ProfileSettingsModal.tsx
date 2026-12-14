import { useEffect, useState } from 'react';
import { BookOpen, Camera, Check, X } from 'lucide-react';
import type { StudentProfile } from '../types/study';
import { getDeterministicCartoonAvatar } from '../utils/cartoonAvatars';
import {
  DEFAULT_DAILY_GOAL_HOURS,
  deriveWeeklyGoalFromDaily,
  validateDailyGoalInput,
  validateProfileInput,
} from '../utils/validation';
import { ModalPortal } from './ModalPortal';

interface ProfileSettingsModalProps {
  isOpen: boolean;
  profile: StudentProfile;
  weeklyGoalHours: number;
  onClose: () => void;
  onSaveProfile: (
    updated: {
      name: string;
      className: string;
      dailyGoalHours: number;
    },
    syncWeeklyGoal: boolean,
  ) => void;
  onOpenDpEditor: () => void;
  onOpenSubjectPicker: () => void;
}

const DAILY_GOAL_CHIPS = [2, 3, 4, 6];

export function ProfileSettingsModal({
  isOpen,
  profile,
  weeklyGoalHours,
  onClose,
  onSaveProfile,
  onOpenDpEditor,
  onOpenSubjectPicker,
}: ProfileSettingsModalProps) {
  const [name, setName] = useState(profile.name);
  const [className, setClassName] = useState(profile.className);
  const [dailyGoalDraft, setDailyGoalDraft] = useState(
    String(profile.dailyGoalHours ?? DEFAULT_DAILY_GOAL_HOURS),
  );
  const [syncWeekly, setSyncWeekly] = useState(true);
  const [errors, setErrors] = useState<{
    name?: string;
    className?: string;
    dailyGoal?: string;
  }>({});

  useEffect(() => {
    if (!isOpen) return;
    setName(profile.name);
    setClassName(profile.className);
    setDailyGoalDraft(String(profile.dailyGoalHours ?? DEFAULT_DAILY_GOAL_HOURS));
    setSyncWeekly(true);
    setErrors({});
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const parsedDaily = Number(dailyGoalDraft);
  const previewWeekly =
    Number.isFinite(parsedDaily) && parsedDaily > 0 && parsedDaily <= 24
      ? deriveWeeklyGoalFromDaily(parsedDaily)
      : weeklyGoalHours;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const profileRes = validateProfileInput(name, className);
    const dailyRes = validateDailyGoalInput(dailyGoalDraft);

    if (!profileRes.isValid || !profileRes.parsed || !dailyRes.isValid || dailyRes.value === undefined) {
      setErrors({
        name: profileRes.errors.name,
        className: profileRes.errors.className,
        dailyGoal: dailyRes.error,
      });
      return;
    }

    onSaveProfile(
      {
        name: profileRes.parsed.name,
        className: className.trim() ? profileRes.parsed.className : 'General',
        dailyGoalHours: dailyRes.value,
      },
      syncWeekly,
    );
    onClose();
  };

  return (
    <ModalPortal onClose={onClose}>
      <div
        className="install-modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-settings-title"
      >
        <div className="install-modal" style={{ maxWidth: 460 }}>
          <div className="card-header" style={{ marginBottom: '0.8rem' }}>
            <div>
              <p className="card-eyebrow">Profile &amp; Daily Goal</p>
              <h2 id="profile-settings-title" className="card-title">
                Student Profile
              </h2>
            </div>
            <button
              type="button"
              className="btn btn-icon btn-sm"
              onClick={onClose}
              aria-label="Close profile settings"
            >
              <X size={14} />
            </button>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              marginBottom: '0.9rem',
              padding: '0.6rem 0.7rem',
              borderRadius: 'var(--radius-md)',
              background: 'var(--surface-muted)',
              border: '1.5px solid var(--border)',
            }}
          >
            <img
              src={profile.avatarDataUrl || getDeterministicCartoonAvatar(profile.name)}
              alt={`${profile.name} avatar`}
              width={44}
              height={44}
              style={{ borderRadius: '999px', objectFit: 'cover', border: '1.5px solid var(--border-strong)' }}
            />
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  onClose();
                  onOpenDpEditor();
                }}
              >
                <Camera size={12} />
                Edit DP
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  onClose();
                  onOpenSubjectPicker();
                }}
              >
                <BookOpen size={12} />
                Subjects ({profile.subjects.length})
              </button>
            </div>
          </div>

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="syllabus-form-row">
              <div className="field">
                <label htmlFor="settings-profile-name" className="field-label">
                  Name
                </label>
                <input
                  id="settings-profile-name"
                  type="text"
                  className={`input ${errors.name ? 'input--error' : ''}`}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setErrors((p) => ({ ...p, name: undefined }));
                  }}
                />
                {errors.name && (
                  <span className="field-error" role="alert">
                    {errors.name}
                  </span>
                )}
              </div>

              <div className="field">
                <label htmlFor="settings-profile-class" className="field-label">
                  Class / Exam
                </label>
                <input
                  id="settings-profile-class"
                  type="text"
                  className={`input ${errors.className ? 'input--error' : ''}`}
                  value={className}
                  onChange={(e) => {
                    setClassName(e.target.value);
                    setErrors((p) => ({ ...p, className: undefined }));
                  }}
                />
                {errors.className && (
                  <span className="field-error" role="alert">
                    {errors.className}
                  </span>
                )}
              </div>
            </div>

            <div className="field">
              <div className="field-label" style={{ justifyContent: 'space-between' }}>
                <label htmlFor="settings-daily-goal">Daily Study Goal (hours)</label>
                <span className="pill-tag pill-tag--lime mono">
                  Weekly: {previewWeekly}h
                </span>
              </div>
              <div className="chip-row">
                {DAILY_GOAL_CHIPS.map((hrs) => (
                  <button
                    key={hrs}
                    type="button"
                    className={`chip ${Number(dailyGoalDraft) === hrs ? 'is-selected' : ''}`}
                    onClick={() => {
                      setDailyGoalDraft(String(hrs));
                      setErrors((p) => ({ ...p, dailyGoal: undefined }));
                    }}
                  >
                    {hrs}h/day
                  </button>
                ))}
              </div>
              <input
                id="settings-daily-goal"
                type="number"
                step="0.5"
                min="0.5"
                max="24"
                className={`input mono ${errors.dailyGoal ? 'input--error' : ''}`}
                value={dailyGoalDraft}
                onChange={(e) => {
                  setDailyGoalDraft(e.target.value);
                  setErrors((p) => ({ ...p, dailyGoal: undefined }));
                }}
              />
              {errors.dailyGoal && (
                <span className="field-error" role="alert">
                  {errors.dailyGoal}
                </span>
              )}
            </div>

            <label className="reset-confirm-check" style={{ padding: '0.55rem 0.7rem' }}>
              <input
                type="checkbox"
                checked={syncWeekly}
                onChange={(e) => setSyncWeekly(e.target.checked)}
              />
              <span>
                Update Weekly Goal automatically ({previewWeekly}h/week). You can also edit
                Weekly Goal separately anytime.
              </span>
            </label>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" className="btn btn-sm" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm">
                <Check size={13} />
                Save Profile
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}
