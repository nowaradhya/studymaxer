import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  BellRing,
  BookOpenCheck,
  Box,
  CalendarClock,
  CheckCircle2,
  Download,
  GraduationCap,
  Moon,
  Play,
  Sun,
  WifiOff,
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

const HERO_WORDS = ['Sharper.', 'Faster.', 'Smarter.', 'Focused.'] as const;

const ACCENT_BARS = [
  { day: 'M', height: 30, today: false },
  { day: 'T', height: 54, today: false },
  { day: 'W', height: 38, today: false },
  { day: 'T', height: 72, today: false },
  { day: 'F', height: 48, today: false },
  { day: 'S', height: 86, today: false },
  { day: 'S', height: 108, today: true },
];

const CORE_HIGHLIGHTS = [
  {
    icon: GraduationCap,
    tag: '01 · Curriculum',
    title: 'Class & Exam Presets',
    text: 'Auto-loads Class 1–10 subjects, Class 11–12 streams (PCM/PCB/Commerce/Arts), or JEE, NEET, UPSC & GATE—with instant add/remove.',
  },
  {
    icon: Box,
    tag: '02 · Analytics',
    title: '3D 7-Day Volume & Goals',
    text: 'Track rolling 7-day study hours against your weekly target with an interactive 3D pulse and per-subject breakdown.',
  },
  {
    icon: BookOpenCheck,
    tag: '03 · Readiness',
    title: 'Confidence-Weighted Syllabus',
    text: 'Blend chapter progress with 1–5 session confidence to surface High-Priority Revision topics automatically.',
  },
  {
    icon: CalendarClock,
    tag: '04 · Pacing',
    title: 'Burn Rate & Streaks',
    text: 'Set an exam milestone date to see exact daily minutes required plus your current and best study streaks.',
  },
  {
    icon: BellRing,
    tag: '05 · Signals',
    title: 'Date-Aware Smart Alerts',
    text: 'Dynamic alerts warn you when a subject goes untouched for 3+ days, weekly hours lag behind, or confidence drops.',
  },
  {
    icon: WifiOff,
    tag: '06 · Privacy',
    title: '100% Offline & Local',
    text: 'One-click PWA install, Dark & Light themes, zero passwords, zero servers—saved privately in browser storage.',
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
  const [wordIndex, setWordIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setWordIndex((prev) => (prev + 1) % HERO_WORDS.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, []);

  const activeWord = HERO_WORDS[wordIndex];

  return (
    <div className="landing-page">
      {/* Clean Header — No Version Badge */}
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <img
              src="/logo.svg"
              alt="Study Maxer logo"
              width={34}
              height={34}
              className="brand-logo-img"
            />
            <span className="brand-title">Study Maxer</span>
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

      <main className="landing-scroll-main">
        {/* Hero Viewport */}
        <section className="landing-hero-viewport">
          <div className="landing-editorial-grid">
            <div className="landing-editorial-copy">
              <span className="pill-tag pill-tag--lime mono animate-rise">
                <span className="pulse-dot" aria-hidden="true" />
                Offline Study OS · Zero Login
              </span>

              <h1 className="landing-editorial-headline animate-rise delay-1">
                <span className="headline-sans">Study</span>
                <br />
                <span key={activeWord} className="hero-accent hero-word-swap">
                  {activeWord}
                </span>
              </h1>

              <p className="landing-editorial-sub animate-rise delay-2">
                Minimalist planner for sessions, weak topics, syllabus readiness, and daily exam
                pacing—built to run offline anywhere.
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

            {/* Minimal Graphic 3D Sprint Card */}
            <div className="landing-visual-anchor animate-rise delay-2" aria-hidden="true">
              <div className="card landing-visual-card">
                <div className="landing-visual-head">
                  <span className="card-eyebrow">Rolling 7-Day Pulse</span>
                  <span className="pill-tag pill-tag--lime mono">4d Streak</span>
                </div>

                <div className="iso3d-stage landing-visual-stage">
                  {ACCENT_BARS.map((bar, idx) => (
                    <div key={idx} className="iso3d-col">
                      <div className="iso3d-bar-slot" style={{ height: '126px' }}>
                        <div
                          className={`iso3d-bar iso3d-bar--animated ${
                            bar.today ? 'iso3d-bar--today' : 'iso3d-bar--active'
                          }`}
                          style={{
                            height: `${bar.height}px`,
                            animationDelay: `${idx * 55}ms`,
                          }}
                        >
                          <span className="iso3d-cap" />
                          <span className="iso3d-side" />
                        </div>
                      </div>
                      <span className={`iso3d-day mono ${bar.today ? 'is-today' : ''}`}>
                        {bar.day}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="landing-visual-metrics mono">
                  <div>
                    <span>Readiness</span>
                    <strong>74%</strong>
                  </div>
                  <div>
                    <span>Burn Rate</span>
                    <strong>1.2h/d</strong>
                  </div>
                  <div>
                    <span>Focus</span>
                    <strong>History</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <a href="#features" className="scroll-cue mono animate-rise delay-3">
            <span>Explore features</span>
            <ArrowDown size={14} />
          </a>
        </section>

        {/* Scrollable Features Section */}
        <section id="features" aria-label="Study Maxer features" className="landing-section">
          <div className="landing-section-head">
            <span className="pill-tag mono">Built for Focus</span>
            <h2 className="landing-section-title">
              Everything you need. <span className="hero-accent-inline">Zero noise.</span>
            </h2>
          </div>

          <div className="landing-features-grid">
            {CORE_HIGHLIGHTS.map((feat) => {
              const Icon = feat.icon;
              return (
                <article key={feat.title} className="landing-feature-item">
                  <div className="landing-feature-top">
                    <div className="landing-feature-icon" aria-hidden="true">
                      <Icon size={16} />
                    </div>
                    <span className="mono landing-feature-tag">{feat.tag}</span>
                  </div>
                  <h3 className="landing-feature-title">{feat.title}</h3>
                  <p className="landing-feature-desc">{feat.text}</p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Bottom Launch Banner */}
        <section className="card landing-bottom-cta" aria-label="Start using Study Maxer">
          <div>
            <p className="card-eyebrow">Ready in 15 Seconds</p>
            <h2 className="landing-bottom-title">Enter your Name &amp; Class—start tracking.</h2>
          </div>
          <div className="landing-editorial-actions" style={{ marginTop: 0 }}>
            <button type="button" className="btn btn-launch" onClick={onOpenApp}>
              Launch App
              <ArrowRight size={16} />
            </button>
            <button type="button" className="btn btn-outline-lg" onClick={onOpenDemo}>
              <Play size={14} />
              Try Demo
            </button>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="landing-footer-meta mono" data-testid="build-version-badge">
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
