import {
  ArrowRight,
  BellRing,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  Download,
  Flame,
  Layers,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { getBuildMetadata } from '../utils/buildInfo';

interface LandingPageProps {
  onOpenApp: () => void;
  canOneClickInstall: boolean;
  isInstalled: boolean;
  onInstallClick: () => void;
}

const PREVIEW_BARS = [
  { label: 'Mon', height: 34, active: false },
  { label: 'Tue', height: 52, active: false },
  { label: 'Wed', height: 24, active: false },
  { label: 'Thu', height: 64, active: false },
  { label: 'Fri', height: 42, active: false },
  { label: 'Sat', height: 74, active: false },
  { label: 'Today', height: 84, active: true },
];

export function LandingPage({
  onOpenApp,
  canOneClickInstall,
  isInstalled,
  onInstallClick,
}: LandingPageProps) {
  const buildInfo = getBuildMetadata();

  return (
    <div className="landing-page">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <img src="/logo.svg" alt="Study Maxer logo" width={38} height={38} />
            <div>
              <span className="brand-title" style={{ display: 'block' }}>
                Study Maxer
              </span>
              <div className="brand-sub">
                <span>Smart Study Planner</span>
                <span className="pill-tag mono" data-testid="build-version-badge">
                  {buildInfo.version} · {buildInfo.deployedLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="topbar-actions">
            {!isInstalled ? (
              <button
                type="button"
                className="btn btn-sm"
                onClick={onInstallClick}
                title={
                  canOneClickInstall
                    ? 'Install Study Maxer onto your device in 1 click'
                    : 'Install Study Maxer for offline use'
                }
              >
                <Download size={13} />
                Install App
              </button>
            ) : (
              <span className="pill-tag pill-tag--emerald mono">
                <CheckCircle2 size={11} />
                Installed
              </span>
            )}
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenApp}>
              Open App
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </header>

      <main className="landing-main">
        {/* Hero */}
        <section className="landing-hero">
          <div className="landing-hero-copy">
            <div className="chip-row" style={{ marginBottom: '0.85rem' }}>
              <span className="pill-tag pill-tag--lime mono">
                <WifiOff size={12} />
                100% Offline PWA
              </span>
              <span className="pill-tag pill-tag--cobalt mono">
                <ShieldCheck size={12} />
                Zero Login Credentials
              </span>
            </div>

            <h1 className="landing-headline">
              Track focus. Spot weak topics. Hit every exam deadline.
            </h1>

            <p className="landing-subhead">
              Study Maxer turns your daily study sessions into an actionable cockpit—combining
              rolling 7-day targets, confidence-weighted syllabus readiness, target-date burn
              rates, and automatic revision alerts directly in your browser.
            </p>

            <div className="landing-cta-row">
              <button
                type="button"
                className="btn btn-primary landing-cta-btn"
                onClick={onOpenApp}
              >
                Open Study Maxer (/app)
                <ArrowRight size={16} />
              </button>

              {!isInstalled && (
                <button
                  type="button"
                  className="btn btn-accent landing-cta-btn"
                  onClick={onInstallClick}
                >
                  <Download size={16} />
                  Install Offline App
                </button>
              )}
            </div>
          </div>

          {/* Minimal 3D Tactile App Preview */}
          <div className="card landing-preview-card" aria-label="Study Maxer interface preview">
            <div className="card-header">
              <div>
                <p className="card-eyebrow">Live Workspace Preview</p>
                <h2 className="card-title">3D 7-Day Sprint Cockpit</h2>
              </div>
              <span className="pill-tag pill-tag--lime mono">4d Streak</span>
            </div>

            <div className="iso3d-stage iso3d-stage--compact" style={{ marginBottom: '0.9rem' }}>
              {PREVIEW_BARS.map((bar) => (
                <div key={bar.label} className="iso3d-col">
                  <div className="iso3d-bar-slot" style={{ height: '92px' }}>
                    <div
                      className={`iso3d-bar ${bar.active ? 'iso3d-bar--today' : 'iso3d-bar--active'}`}
                      style={{ height: `${bar.height}px` }}
                    >
                      <span className="iso3d-cap" aria-hidden="true" />
                      <span className="iso3d-side" aria-hidden="true" />
                    </div>
                  </div>
                  <span className={`iso3d-day mono ${bar.active ? 'is-today' : ''}`}>
                    {bar.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="landing-preview-stats">
              <div className="landing-mini-stat">
                <span className="card-eyebrow">Syllabus Ready</span>
                <strong className="mono">74%</strong>
              </div>
              <div className="landing-mini-stat">
                <span className="card-eyebrow">Daily Burn Rate</span>
                <strong className="mono">1.2h/day</strong>
              </div>
              <div className="landing-mini-stat">
                <span className="card-eyebrow">Weakest Subject</span>
                <strong className="mono">History</strong>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Bento Grid */}
        <section aria-label="Core capabilities" className="landing-bento">
          <article className="card">
            <div className="landing-icon-badge" style={{ background: 'var(--lime)' }}>
              <Layers size={18} />
            </div>
            <h2 className="card-title">Multi-View App Workspace</h2>
            <p className="metric-sub" style={{ margin: '0.4rem 0 0', fontSize: '0.86rem' }}>
              Switch smoothly between Overview, Log Session, Syllabus, and History without endless
              one-page scrolling on desktop or mobile.
            </p>
          </article>

          <article className="card">
            <div className="landing-icon-badge" style={{ background: 'var(--cobalt-soft)' }}>
              <BookOpenCheck size={18} />
            </div>
            <h2 className="card-title">Confidence-Weighted Syllabus</h2>
            <p className="metric-sub" style={{ margin: '0.4rem 0 0', fontSize: '0.86rem' }}>
              Pair chapter status with your 1–5 session confidence ratings to automatically flag
              high-priority revision topics.
            </p>
          </article>

          <article className="card">
            <div className="landing-icon-badge" style={{ background: 'var(--amber-soft)' }}>
              <CalendarClock size={18} />
            </div>
            <h2 className="card-title">Burn Rate &amp; Streak Engine</h2>
            <p className="metric-sub" style={{ margin: '0.4rem 0 0', fontSize: '0.86rem' }}>
              Set an exam target date and total study hours to see exact daily minutes required plus
              your active and best streaks.
            </p>
          </article>

          <article className="card">
            <div className="landing-icon-badge" style={{ background: 'var(--coral-soft)' }}>
              <BellRing size={18} />
            </div>
            <h2 className="card-title">Date-Aware Smart Alerts</h2>
            <p className="metric-sub" style={{ margin: '0.4rem 0 0', fontSize: '0.86rem' }}>
              Automatically catches neglected subjects, weekly shortfalls, and urgent revision
              deadlines the moment your logs change.
            </p>
          </article>
        </section>

        {/* How it works */}
        <section className="card landing-steps" aria-label="How Study Maxer works">
          <div className="card-header">
            <div>
              <p className="card-eyebrow">30-Second Setup</p>
              <h2 className="card-title">How It Works</h2>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={onOpenApp}>
              Launch Now
              <ArrowRight size={13} />
            </button>
          </div>
          <div className="landing-steps-grid">
            <div className="landing-step">
              <span className="pill-tag pill-tag--lime mono">01</span>
              <h3>Enter Name &amp; Class</h3>
              <p className="metric-sub" style={{ margin: 0, fontSize: '0.84rem' }}>
                No passwords, emails, or accounts. Your profile and logs stay safely in browser{' '}
                <code>localStorage</code>.
              </p>
            </div>
            <div className="landing-step">
              <span className="pill-tag pill-tag--cobalt mono">02</span>
              <h3>Log Sessions &amp; Syllabus</h3>
              <p className="metric-sub" style={{ margin: 0, fontSize: '0.84rem' }}>
                Record study duration, 1–5 confidence, chapters, and target milestones with strict
                validation.
              </p>
            </div>
            <div className="landing-step">
              <span className="pill-tag pill-tag--coral mono">03</span>
              <h3>Act on Live Signals</h3>
              <p className="metric-sub" style={{ margin: 0, fontSize: '0.84rem' }}>
                Follow your 3D 7-day pulse, daily burn rate, streak tracker, and smart revision
                alerts—even offline.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <strong>Study Maxer</strong>
            <span className="pill-tag mono">
              <Flame size={11} />
              {buildInfo.version}
            </span>
            <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
              Last deployed: {buildInfo.deployedLabel}
            </span>
          </div>
          <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
            Offline-first PWA · Zero backend · Zero tracking
          </span>
        </div>
      </footer>
    </div>
  );
}
