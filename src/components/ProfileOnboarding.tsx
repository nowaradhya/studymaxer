import { useState } from 'react';
import { ArrowLeft, ArrowRight, Download, Moon, Sparkles, Sun } from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';
import type { AppMode, AppRoute, StudentProfile } from '../types/study';
import { getBuildMetadata } from '../utils/buildInfo';
import { validateProfileInput } from '../utils/validation';

interface ProfileOnboardingProps {
  mode: AppMode;
  route: AppRoute;
  onLogin: (profile: StudentProfile) => void;
  onNavigateRoute: (route: AppRoute) => void;
  canOneClickInstall: boolean;
  isInstalled: boolean;
  onInstallClick: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const CLASS_PRESETS = ['Class 9', 'Class 10', 'Class 11', 'Class 12', 'College'];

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
  const [errors, setErrors] = useState<{ name?: string; className?: string }>({});

  const isSample = mode === 'sample';
  const buildInfo = getBuildMetadata();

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
              <p className="metric-sub" style={{ margin: '0.15rem 0 0', fontSize: '0.82rem' }}>
                {isSample
                  ? 'Enter Name & Class to explore pre-loaded demo data.'
                  : 'Enter your Name & Class. Saved locally—no password.'}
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
          <div className="demo-banner" style={{ marginBottom: '0.9rem' }}>
            <div className="demo-banner-text">
              <Sparkles size={15} />
              <span>Demo mode pre-seeded with fictional sessions &amp; syllabus.</span>
            </div>
            <button type="button" className="btn btn-sm" onClick={handleQuickDemoFill}>
              Auto-fill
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
              placeholder="e.g. Class 10"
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

          <button type="submit" className="btn btn-launch" style={{ width: '100%' }}>
            {isSample ? 'Enter Sample Planner' : 'Start Study Maxer'}
            <ArrowRight size={16} />
          </button>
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

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
              {buildInfo.version} ·{' '}
              <a
                href="https://nowaradhya.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="credit-link"
              >
                Aradhya
              </a>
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
          </div>
        </div>
      </div>
    </main>
  );
}
