import { useState } from 'react';
import { ArrowRight, Download, Sparkles, WifiOff } from 'lucide-react';
import type { AppMode, StudentProfile } from '../types/study';
import { validateProfileInput } from '../utils/validation';

interface ProfileOnboardingProps {
  mode: AppMode;
  onLogin: (profile: StudentProfile) => void;
  onSwitchMode: (targetMode: AppMode) => void;
  canOneClickInstall: boolean;
  isInstalled: boolean;
  onInstallClick: () => void;
}

const CLASS_PRESETS = ['Class 9', 'Class 10', 'Class 11', 'Class 12', 'College / Uni'];

export function ProfileOnboarding({
  mode,
  onLogin,
  onSwitchMode,
  canOneClickInstall,
  isInstalled,
  onInstallClick,
}: ProfileOnboardingProps) {
  const [name, setName] = useState('');
  const [className, setClassName] = useState('');
  const [errors, setErrors] = useState<{ name?: string; className?: string }>({});

  const isSample = mode === 'sample';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateProfileInput(name, className);
    if (!res.isValid || !res.parsed) {
      setErrors(res.errors);
      return;
    }
    onLogin(res.parsed);
  };

  const handleQuickDemoFill = () => {
    setName('Demo Learner');
    setClassName('Class 10');
    setErrors({});
  };

  return (
    <main className="onboarding-wrap">
      <div className="onboarding-card card">
        <div className="onboarding-head">
          <img
            src="/logo.svg"
            alt="Study Maxer logo"
            className="onboarding-logo"
            width={56}
            height={56}
          />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
              <h1 className="brand-title" style={{ fontSize: '1.45rem' }}>
                Study Maxer
              </h1>
              {isSample ? (
                <span className="pill-tag pill-tag--lime mono">
                  <Sparkles size={12} />
                  /sample Demo
                </span>
              ) : (
                <span className="pill-tag pill-tag--cobalt mono">
                  <WifiOff size={12} />
                  100% Offline
                </span>
              )}
            </div>
            <p className="metric-sub" style={{ margin: '0.2rem 0 0' }}>
              Smart Study Planner — no password, no account, saved locally on your device.
            </p>
          </div>
        </div>

        {isSample && (
          <div className="demo-banner" style={{ marginBottom: '1rem' }}>
            <div className="demo-banner-text">
              <Sparkles size={16} />
              <span>
                <strong>Sample Walkthrough:</strong> Enter any Name & Class below to open the
                planner pre-loaded with fictional demo study sessions.
              </span>
            </div>
            <button type="button" className="btn btn-sm" onClick={handleQuickDemoFill}>
              Auto-fill Demo
            </button>
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="profile-name" className="field-label">
              Your Name
            </label>
            <input
              id="profile-name"
              type="text"
              placeholder="e.g. Aarav or Sam"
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

          <div className="field">
            <label htmlFor="profile-class" className="field-label">
              Class / Grade
            </label>
            <div className="chip-row" aria-label="Quick class options">
              {CLASS_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`chip ${
                    className.trim().toLowerCase() === preset.toLowerCase() ? 'is-selected' : ''
                  }`}
                  onClick={() => {
                    setClassName(preset);
                    setErrors((p) => ({ ...p, className: undefined }));
                  }}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              id="profile-class"
              type="text"
              placeholder="e.g. Class 10, B.Sc, Grade 11..."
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

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            {isSample ? 'Enter Sample Planner' : 'Start Study Maxer'}
            <ArrowRight size={16} />
          </button>
        </form>

        <div className="onboarding-footer">
          {isSample ? (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onSwitchMode('main')}
            >
              Switch to Clean Main App (/)
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-accent btn-sm"
              onClick={() => onSwitchMode('sample')}
            >
              <Sparkles size={13} />
              Try Demo with Sample Data (/sample)
            </button>
          )}

          {!isInstalled && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={onInstallClick}
              title={
                canOneClickInstall
                  ? 'Install Study Maxer on your device in one click'
                  : 'How to install Study Maxer offline on your device'
              }
            >
              <Download size={13} />
              Install App
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
