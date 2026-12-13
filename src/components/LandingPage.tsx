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
import { useScrollReveal } from '../hooks/useScrollReveal';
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

const HERO_WORDS = ['Sharper.', 'Faster.', 'Smarter.', 'Consistent.'] as const;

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
    tag: '01',
    title: 'Class & Exam Presets',
    text: 'Auto-loads Class 1–12 streams or JEE, NEET, UPSC & GATE subjects.',
  },
  {
    icon: Box,
    tag: '02',
    title: '3D 7-Day Pulse',
    text: 'Visual rolling 7-day volume paired with weekly hour targets.',
  },
  {
    icon: BookOpenCheck,
    tag: '03',
    title: 'Syllabus Readiness',
    text: 'Confidence-weighted chapter tracking flags urgent revision.',
  },
  {
    icon: CalendarClock,
    tag: '04',
    title: 'Burn Rate & Streaks',
    text: 'Daily pace to your exam date plus current and best streaks.',
  },
  {
    icon: BellRing,
    tag: '05',
    title: 'Smart Alerts',
    text: 'Catches untouched subjects, goal shortfalls, and low confidence.',
  },
  {
    icon: WifiOff,
    tag: '06',
    title: '100% Offline PWA',
    text: 'One-click install, Dark/Light themes, zero backend or login.',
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
  const featuresReveal = useScrollReveal<HTMLElement>();
  const ctaReveal = useScrollReveal<HTMLElement>();

  useEffect(() => {
    const timer = window.setInterval(() => {
      setWordIndex((prev) => (prev + 1) % HERO_WORDS.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, []);

  const activeWord = HERO_WORDS[wordIndex];

  return (
    <div className="landing-page">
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
                Offline Study OS
              </span>

              <h1 className="landing-editorial-headline animate-rise delay-1">
                <span className="headline-sans">Study</span>
                <br />
                <span className="hero-word-mask">
                  <span key={activeWord} className="hero-accent hero-word-swap">
                    {activeWord}
                  </span>
                </span>
              </h1>

              <p className="landing-editorial-sub animate-rise delay-2">
                Offline study planner for focus, syllabus &amp; streaks.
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

            {/* Minimal Graphic 3D Sprint Card — Sequential Bar Entrance */}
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
                          className={`iso3d-bar iso3d-bar--sequential ${
                            bar.today ? 'iso3d-bar--today' : 'iso3d-bar--active'
                          }`}
                          style={{
                            height: `${bar.height}px`,
                            animationDelay: `${180 + idx * 120}ms`,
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

          <a href="#features" className="scroll-cue mono animate-rise delay-3 hide-xs-flex">
            <span>Explore features</span>
            <ArrowDown size={14} />
          </a>
        </section>

        {/* Scroll-Reveal Features Section */}
        <section
          id="features"
          ref={featuresReveal.ref}
          aria-label="Study Maxer features"
          className={`landing-section scroll-reveal ${featuresReveal.isVisible ? 'is-visible' : ''}`}
        >
          <div className="landing-section-head">
            <span className="pill-tag mono">Features</span>
            <h2 className="landing-section-title">
              Built for focus. <span className="hero-accent-inline">Zero noise.</span>
            </h2>
          </div>

          <div className="landing-features-grid">
            {CORE_HIGHLIGHTS.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <article
                  key={feat.title}
                  className="landing-feature-item scroll-reveal-card"
                  style={{ transitionDelay: `${idx * 75}ms` }}
                >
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

        {/* Scroll-Reveal Bottom CTA */}
        <section
          ref={ctaReveal.ref}
          className={`card landing-bottom-cta scroll-reveal ${ctaReveal.isVisible ? 'is-visible' : ''}`}
          aria-label="Start using Study Maxer"
        >
          <div>
            <p className="card-eyebrow">Quick Setup</p>
            <h2 className="landing-bottom-title">Name &amp; Class—start in seconds.</h2>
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
          <span className="mono" data-testid="build-version-badge">
            {buildInfo.version}
          </span>

          <div className="landing-footer-credit">
            <span>by </span>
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
