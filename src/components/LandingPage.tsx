import {
  ArrowRight,
  BellRing,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  Download,
  GraduationCap,
  Moon,
  Play,
  Sun,
} from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';
import { getBuildMetadata } from '../utils/buildInfo';

interface LandingPageProps {
  onOpenApp: () => void;
  onOpenDemo: () => void;
  canOneClickInstall: boolean;
  isInstalled: boolean;
  onInstallClick: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const ACCENT_BARS = [30, 54, 38, 72, 48, 86, 108];

const CORE_HIGHLIGHTS = [
  {
    icon: GraduationCap,
    title: 'Class & Exam Presets',
    text: 'Auto-loads Class 1–12 streams or JEE, NEET, UPSC, GATE—fully editable.',
  },
  {
    icon: BookOpenCheck,
    title: 'Syllabus Readiness',
    text: 'Confidence-weighted topic tracking highlights high-priority chapters.',
  },
  {
    icon: CalendarClock,
    title: 'Burn Rate & Streaks',
    text: 'Daily hours needed by your target date plus active study streaks.',
  },
  {
    icon: BellRing,
    title: 'Smart Alerts',
    text: 'Instant inactivity nudges, weekly shortfalls, and 3D 7-day pulse.',
  },
] as const;

export function LandingPage({
  onOpenApp,
  onOpenDemo,
  canOneClickInstall,
  isInstalled,
  onInstallClick,
  theme,
  onToggleTheme,
}: LandingPageProps) {
  const buildInfo = getBuildMetadata();

  return (
    <div className="landing-page">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <img src="/logo.svg" alt="Study Maxer logo" width={34} height={34} className="brand-logo-img" />
            <div className="brand-inline">
              <span className="brand-title">Study Maxer</span>
              <span className="pill-tag mono" data-testid="build-version-badge">
                {buildInfo.version}
              </span>
            </div>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn btn-icon btn-sm"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>

            {!isInstalled ? (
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
                <span className="hide-xs">Install</span>
              </button>
            ) : (
              <span className="pill-tag pill-tag--emerald mono">
                <CheckCircle2 size={11} />
                <span className="hide-xs">Installed</span>
              </span>
            )}

            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenApp}>
              Launch App
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </header>

      <main className="landing-minimal-main">
        <section className="landing-editorial-grid">
          <div className="landing-editorial-copy">
            <span className="pill-tag pill-tag--lime mono animate-rise">
              <span className="pulse-dot" aria-hidden="true" />
              Offline PWA · Zero Login
            </span>

            <h1 className="landing-editorial-headline animate-rise delay-1">
              Study
              <br />
              <span className="hero-accent">Sharper.</span>
            </h1>

            <p className="landing-editorial-sub animate-rise delay-2">
              Track focus, spot weak topics, pace every deadline.
            </p>

            <div className="landing-editorial-actions animate-rise delay-3">
              <button type="button" className="btn btn-launch" onClick={onOpenApp}>
                Launch App
                <ArrowRight size={16} />
              </button>

              <button type="button" className="btn btn-outline-lg" onClick={onOpenDemo}>
                <Play size={14} />
                Try Demo
              </button>
            </div>
          </div>

          <div className="landing-visual-anchor animate-rise delay-2" aria-hidden="true">
            <div className="iso3d-stage landing-visual-stage">
              {ACCENT_BARS.map((height, idx) => (
                <div key={idx} className="iso3d-col">
                  <div className="iso3d-bar-slot" style={{ height: '124px' }}>
                    <div
                      className={`iso3d-bar iso3d-bar--animated ${
                        idx === ACCENT_BARS.length - 1 ? 'iso3d-bar--today' : 'iso3d-bar--active'
                      }`}
                      style={{
                        height: `${height}px`,
                        animationDelay: `${idx * 65}ms`,
                      }}
                    >
                      <span className="iso3d-cap" />
                      <span className="iso3d-side" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Minimalist Feature Row */}
        <section aria-label="Core features" className="landing-features-row animate-rise delay-3">
          {CORE_HIGHLIGHTS.map((feat) => {
            const Icon = feat.icon;
            return (
              <article key={feat.title} className="landing-feature-item">
                <div className="landing-feature-icon" aria-hidden="true">
                  <Icon size={16} />
                </div>
                <h2 className="landing-feature-title">{feat.title}</h2>
                <p className="landing-feature-desc">{feat.text}</p>
              </article>
            );
          })}
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="landing-footer-meta mono">
            <span>{buildInfo.version}</span>
            <span>·</span>
            <span>Last deployed {buildInfo.deployedLabel}</span>
          </div>

          <div className="landing-footer-credit">
            <span>Developed by </span>
            <a
              href="https://nowaradhya.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="credit-link"
            >
              Aradhya
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
