import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  Download,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';
import type { AppMode, AppRoute, StreamOption, StudentProfile } from '../types/study';
import { getBuildMetadata } from '../utils/buildInfo';
import { getDeterministicCartoonAvatar, getRandomCartoonAvatar } from '../utils/cartoonAvatars';
import { CLASS_QUICK_CHIPS, resolveTrackSuggestions } from '../utils/subjectCatalog';
import {
  DEFAULT_DAILY_GOAL_HOURS,
  deriveWeeklyGoalFromDaily,
  validateDailyGoalInput,
  validateProfileInput,
} from '../utils/validation';
import { AvatarCropModal } from './AvatarCropModal';
import { SubjectPickerModal } from './SubjectPickerModal';

interface ProfileOnboardingProps {
  mode: AppMode;
  route: AppRoute;
  onLogin: (profile: StudentProfile, options?: { syncWeeklyFromDaily?: boolean }) => void;
  onNavigateRoute: (route: AppRoute) => void;
  canOneClickInstall: boolean;
  isInstalled: boolean;
  onInstallClick: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function ProfileOnboarding({
  mode,
  route,
  onLogin,
  onNavigateRoute,
  canOneClickInstall,
  isInstalled,
  onInstallClick,
  theme,
  onToggleTheme,
}: ProfileOnboardingProps) {
  const [name, setName] = useState('');
  const [className, setClassName] = useState('');
  const [stream, setStream] = useState<StreamOption | undefined>();
  const [subjects, setSubjects] = useState<string[]>([]);
  const [subjectsCustomized, setSubjectsCustomized] = useState(false);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isDpModalOpen, setIsDpModalOpen] = useState(false);
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | undefined>();
  const [dailyGoalDraft, setDailyGoalDraft] = useState(String(DEFAULT_DAILY_GOAL_HOURS));
  const [dailyGoalChanged, setDailyGoalChanged] = useState(false);
  const [pendingSubmitAfterPicker, setPendingSubmitAfterPicker] = useState(false);
  const [errors, setErrors] = useState<{
    name?: string;
    className?: string;
    dailyGoal?: string;
  }>({});

  const isSample = mode === 'sample';
  const buildInfo = getBuildMetadata();

  const openSubjectPopupFor = (trackValue: string, autoSubmitOnConfirm = false) => {
    const resolved = resolveTrackSuggestions(trackValue, stream);
    setStream(resolved.requiresStream ? (stream ?? resolved.defaultStream) : undefined);
    setSubjects(
      resolved.suggestedSubjects.length > 0 ? resolved.suggestedSubjects : subjects,
    );
    setPendingSubmitAfterPicker(autoSubmitOnConfirm);
    setIsPickerOpen(true);
  };

  const handleTrackChipClick = (preset: string) => {
    setClassName(preset);
    setErrors((p) => ({ ...p, className: undefined }));
    const resolved = resolveTrackSuggestions(preset);
    setStream(resolved.defaultStream);
    setSubjects(resolved.suggestedSubjects);
    setSubjectsCustomized(false);
    setPendingSubmitAfterPicker(false);
    setIsPickerOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateProfileInput(name, className);
    const dailyRes = validateDailyGoalInput(dailyGoalDraft);
    if (!res.isValid || !res.parsed || !dailyRes.isValid || dailyRes.value === undefined) {
      setErrors({
        ...res.errors,
        dailyGoal: dailyRes.error,
      });
      return;
    }

    const resolved = resolveTrackSuggestions(className, stream);
    const activeSubjects =
      subjectsCustomized && subjects.length > 0
        ? subjects
        : resolved.suggestedSubjects;

    // If subjects haven't been customized yet or custom track has 0 subjects, open the popup smoothly
    if (!subjectsCustomized || activeSubjects.length === 0) {
      setStream(resolved.defaultStream);
      setSubjects(activeSubjects);
      setPendingSubmitAfterPicker(true);
      setIsPickerOpen(true);
      return;
    }

    onLogin(
      {
        name: res.parsed.name,
        className: className.trim() ? res.parsed.className : 'General',
        stream: resolved.requiresStream ? stream : undefined,
        subjects: activeSubjects,
        avatarDataUrl:
          avatarDataUrl || getDeterministicCartoonAvatar(res.parsed.name),
        dailyGoalHours: dailyRes.value,
      },
      { syncWeeklyFromDaily: mode === 'main' || dailyGoalChanged },
    );
  };

  const handleQuickDemoFill = () => {
    const resolved = resolveTrackSuggestions('Class 10');
    setName('Demo Learner');
    setClassName('Class 10');
    setStream(undefined);
    setSubjects(resolved.suggestedSubjects);
    setAvatarDataUrl(getRandomCartoonAvatar().dataUrl);
    setSubjectsCustomized(true);
    setErrors({});
  };

  return (
    <main className="onboarding-wrap">
      <div className="onboarding-card card animate-pop">
        <div className="onboarding-head" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', minWidth: 0 }}>
            <img
              src="/logo.svg"
              alt="Study Maxer logo"
              className="onboarding-logo"
              width={48}
              height={48}
            />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                <h1 className="brand-title" style={{ fontSize: '1.3rem' }}>
                  Study Maxer
                </h1>
                {isSample && (
                  <span className="pill-tag pill-tag--lime mono">
                    <Sparkles size={11} />
                    {route === 'demo' ? '/demo' : '/sample'}
                  </span>
                )}
              </div>
              <p className="metric-sub" style={{ margin: '0.15rem 0 0', fontSize: '0.8rem' }}>
                {isSample ? 'Demo planner preview' : 'Name & Class setup'}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-icon btn-sm"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>

        {isSample && (
          <div className="demo-banner" style={{ marginBottom: '0.8rem' }}>
            <div className="demo-banner-text">
              <Sparkles size={15} />
              <span>Demo data ready</span>
            </div>
            <button type="button" className="btn btn-sm" onClick={handleQuickDemoFill}>
              Auto-fill
            </button>
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="dp-onboarding-row">
            <button
              type="button"
              className="dp-avatar-trigger"
              onClick={() => setIsDpModalOpen(true)}
              aria-label={avatarDataUrl ? 'Edit profile DP' : 'Add profile DP'}
              title="Pick cartoon or upload DP"
            >
              <img
                src={avatarDataUrl || getDeterministicCartoonAvatar(name || 'Study Maxer')}
                alt="Student DP"
                className="dp-avatar-img"
              />
              <span className="dp-avatar-edit-dot" aria-hidden="true">
                <Camera size={10} />
              </span>
            </button>

            <div className="field" style={{ flex: 1, minWidth: 0 }}>
              <label htmlFor="profile-name" className="field-label">
                Your Name
              </label>
              <input
                id="profile-name"
                type="text"
                placeholder="e.g. Sam"
                className={`input ${errors.name ? 'input--error' : ''}`}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setErrors((p) => ({ ...p, name: undefined }));
                }}
                autoFocus
              />
              {errors.name && (
                <span className="field-error" role="alert">
                  {errors.name}
                </span>
              )}
            </div>
          </div>

          <div className="field">
            <label htmlFor="profile-class" className="field-label">
              Class / Target Exam
              <span style={{ fontWeight: 500, fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                Optional
              </span>
            </label>
            <div className="chip-row" aria-label="Popular class and exam tracks">
              {CLASS_QUICK_CHIPS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`chip ${
                    className.trim().toLowerCase() === preset.toLowerCase() ? 'is-selected' : ''
                  }`}
                  onClick={() => handleTrackChipClick(preset)}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              id="profile-class"
              type="text"
              placeholder="Class 1–12, JEE, NEET, UPSC, or custom..."
              className={`input ${errors.className ? 'input--error' : ''}`}
              value={className}
              onChange={(e) => {
                setClassName(e.target.value);
                setSubjectsCustomized(false);
                setErrors((p) => ({ ...p, className: undefined }));
              }}
            />
            {errors.className && (
              <span className="field-error" role="alert">
                {errors.className}
              </span>
            )}
          </div>

          <div className="field">
            <div className="field-label" style={{ justifyContent: 'space-between' }}>
              <label htmlFor="profile-daily-goal">Daily Study Goal (hours)</label>
              <span className="pill-tag pill-tag--lime mono">
                Weekly:{' '}
                {Number.isFinite(Number(dailyGoalDraft)) &&
                Number(dailyGoalDraft) > 0 &&
                Number(dailyGoalDraft) <= 24
                  ? deriveWeeklyGoalFromDaily(Number(dailyGoalDraft))
                  : deriveWeeklyGoalFromDaily(DEFAULT_DAILY_GOAL_HOURS)}
                h
              </span>
            </div>
            <div className="chip-row" aria-label="Daily study goal presets">
              {[2, 3, 4, 6].map((hrs) => (
                <button
                  key={hrs}
                  type="button"
                  className={`chip ${Number(dailyGoalDraft) === hrs ? 'is-selected' : ''}`}
                  onClick={() => {
                    setDailyGoalDraft(String(hrs));
                    setDailyGoalChanged(true);
                    setErrors((p) => ({ ...p, dailyGoal: undefined }));
                  }}
                >
                  {hrs}h/day
                </button>
              ))}
            </div>
            <input
              id="profile-daily-goal"
              type="number"
              step="0.5"
              min="0.5"
              max="24"
              className={`input mono ${errors.dailyGoal ? 'input--error' : ''}`}
              value={dailyGoalDraft}
              onChange={(e) => {
                setDailyGoalDraft(e.target.value);
                setDailyGoalChanged(true);
                setErrors((p) => ({ ...p, dailyGoal: undefined }));
              }}
            />
            {errors.dailyGoal && (
              <span className="field-error" role="alert">
                {errors.dailyGoal}
              </span>
            )}
          </div>

          {subjectsCustomized && subjects.length > 0 && (
            <div className="selected-subjects-preview">
              <div className="field-label">
                <span>
                  Subjects ({subjects.length})
                  {stream ? ` · ${stream}` : ''}
                </span>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => openSubjectPopupFor(className, false)}
                >
                  <BookOpen size={12} />
                  Edit
                </button>
              </div>
              <div className="chip-row">
                {subjects.map((subj) => (
                  <span key={subj} className="pill-tag mono">
                    {subj}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {!subjectsCustomized && (
              <button
                type="button"
                className="btn btn-sm"
                style={{ flex: '0 0 auto' }}
                onClick={() => openSubjectPopupFor(className, false)}
              >
                <BookOpen size={14} />
                Pick Subjects
              </button>
            )}
            <button type="submit" className="btn btn-launch" style={{ flex: 1 }}>
              {isSample ? 'Enter Sample Planner' : 'Start Study Maxer'}
              <ArrowRight size={16} />
            </button>
          </div>
        </form>

        <div className="onboarding-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onNavigateRoute('landing')}
            >
              <ArrowLeft size={13} />
              Home
            </button>

            {isSample && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onNavigateRoute('app')}
              >
                Main App (/app)
              </button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginLeft: 'auto' }}>
            <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
              {buildInfo.version}
            </span>
            {!isInstalled && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={onInstallClick}
                title={
                  canOneClickInstall
                    ? 'Install Study Maxer on your device'
                    : 'Offline install guide'
                }
              >
                <Download size={13} />
                Install
              </button>
            )}
            <a
              href="https://nowaradhya.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="credit-link mono"
              style={{ fontSize: '0.72rem' }}
            >
              by Aradhya
            </a>
          </div>
        </div>
      </div>

      <SubjectPickerModal
        isOpen={isPickerOpen}
        classOrExam={className}
        initialStream={stream}
        initialSubjects={subjects}
        confirmLabel={
          pendingSubmitAfterPicker
            ? isSample
              ? 'Save & Enter Demo'
              : 'Save & Launch App'
            : 'Apply Subjects'
        }
        onClose={() => {
          setIsPickerOpen(false);
          setPendingSubmitAfterPicker(false);
        }}
        onConfirm={({ stream: nextStream, subjects: nextSubjects }) => {
          setStream(nextStream);
          setSubjects(nextSubjects);
          setSubjectsCustomized(true);
          setIsPickerOpen(false);

          if (pendingSubmitAfterPicker) {
            const res = validateProfileInput(name, className);
            const dailyRes = validateDailyGoalInput(dailyGoalDraft);
            if (res.isValid && res.parsed && dailyRes.isValid && dailyRes.value !== undefined) {
              onLogin(
                {
                  name: res.parsed.name,
                  className: className.trim() ? res.parsed.className : 'General',
                  stream: nextStream,
                  subjects: nextSubjects,
                  avatarDataUrl:
                    avatarDataUrl || getDeterministicCartoonAvatar(res.parsed.name),
                  dailyGoalHours: dailyRes.value,
                },
                { syncWeeklyFromDaily: mode === 'main' || dailyGoalChanged },
              );
            } else {
              setErrors({
                ...res.errors,
                dailyGoal: dailyRes.error,
              });
            }
          }
          setPendingSubmitAfterPicker(false);
        }}
      />

      <AvatarCropModal
        isOpen={isDpModalOpen}
        currentAvatarUrl={avatarDataUrl}
        studentName={name || 'Student'}
        onClose={() => setIsDpModalOpen(false)}
        onSaveAvatar={(nextUrl) => setAvatarDataUrl(nextUrl)}
      />
    </main>
  );
}
