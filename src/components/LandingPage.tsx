import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  BellRing,
  BookOpenCheck,
  Box,
  Camera,
  Check,
  CheckCircle2,
  Circle,
  Download,
  GraduationCap,
  Moon,
  Play,
  Sun,
  Target,
  Timer,
  WifiOff,
} from 'lucide-react';
import { useScrollReveal } from '../hooks/useScrollReveal';
import type { ThemeMode } from '../hooks/useTheme';
import { getBuildMetadata } from '../utils/buildInfo';
import { getDeterministicCartoonAvatar } from '../utils/cartoonAvatars';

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
  { day: 'M', height: 28, today: false },
  { day: 'T', height: 50, today: false },
  { day: 'W', height: 36, today: false },
  { day: 'T', height: 68, today: false },
  { day: 'F', height: 46, today: false },
  { day: 'S', height: 82, today: false },
  { day: 'S', height: 102, today: true },
];

const ALL_APP_TILES = [
  {
    id: 'target',
    icon: Target,
    tag: '01',
    title: 'Target & Pace',
    summary: 'Exam deadline countdown + required min/day burn rate & subject status.',
  },
  {
    id: 'syllabus',
    icon: BookOpenCheck,
    tag: '02',
    title: 'Syllabus %',
    summary: 'Track chapters & subtopics across Theory %, Practice %, and Overall Mastery.',
  },
  {
    id: 'focus',
    icon: Timer,
    tag: '03',
    title: 'Focus Timer',
    summary: '25m / 45m sprints, stopwatch & 1-click session logging with CSV export.',
  },
  {
    id: 'pulse',
    icon: Box,
    tag: '04',
    title: '7-Day 3D Pulse',
    summary: 'Rolling 7-day volume bars, subject chart & weakest-subject spotlight.',
  },
  {
    id: 'presets',
    icon: GraduationCap,
    tag: '05',
    title: 'Smart Presets',
    summary: 'Auto-loads Class 1–12 streams, JEE, NEET, UPSC, CUET or custom subjects.',
  },
  {
    id: 'alerts',
    icon: BellRing,
    tag: '06',
    title: 'Smart Alerts',
    summary: 'Flags unstudied subjects, weekly goal shortfalls & low confidence.',
  },
  {
    id: 'dp',
    icon: Camera,
    tag: '07',
    title: 'DP Studio',
    summary: 'Crop, rotate & zoom your photo offline or pick built-in cartoon avatars.',
  },
  {
    id: 'offline',
    icon: WifiOff,
    tag: '08',
    title: '100% Offline PWA',
    summary: 'One-click install, Dark/Light themes, PNG share card & zero login.',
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
  const [previewTab, setPreviewTab] = useState<'pulse' | 'syllabus' | 'dp'>('pulse');
  const [demoTheoryDone, setDemoTheoryDone] = useState(true);
  const [demoPracticeDone, setDemoPracticeDone] = useState(false);
  const [activeTileId, setActiveTileId] = useState<string>('target');

  const featuresReveal = useScrollReveal<HTMLElement>();
  const ctaReveal = useScrollReveal<HTMLElement>();

  useEffect(() => {
    const timer = window.setInterval(() => {
      setWordIndex((prev) => (prev + 1) % HERO_WORDS.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, []);

  const activeWord = HERO_WORDS[wordIndex];
  const activeTile =
    ALL_APP_TILES.find((t) => t.id === activeTileId) ?? ALL_APP_TILES[0];
  const sandboxPct = (demoTheoryDone ? 50 : 0) + (demoPracticeDone ? 50 : 0);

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

              <h1 className="landing-editorial-headline">
                <span className="headline-sans">Study</span>
                <br />
                <span className="hero-word-mask">
                  <span key={activeWord} className="hero-accent hero-word-swap">
                    {activeWord}
                  </span>
                </span>
              </h1>

              <p className="landing-editorial-sub animate-rise delay-2">
                Targets, syllabus %, focus &amp; streaks—100% offline.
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

            {/* Interactive Live Preview Card */}
            <div className="landing-visual-anchor animate-rise delay-2">
              <div className="card landing-visual-card">
                <div className="landing-visual-head">
                  <div className="segmented" role="tablist" aria-label="Interactive landing preview">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={previewTab === 'pulse'}
                      className={`segmented-btn ${previewTab === 'pulse' ? 'is-active' : ''}`}
                      onClick={() => setPreviewTab('pulse')}
                    >
                      Pulse
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={previewTab === 'syllabus'}
                      className={`segmented-btn ${previewTab === 'syllabus' ? 'is-active' : ''}`}
                      onClick={() => setPreviewTab('syllabus')}
                    >
                      Syllabus %
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={previewTab === 'dp'}
                      className={`segmented-btn ${previewTab === 'dp' ? 'is-active' : ''}`}
                      onClick={() => setPreviewTab('dp')}
                    >
                      Target &amp; DP
                    </button>
                  </div>
                  <span className="pill-tag pill-tag--lime mono">4d Streak</span>
                </div>

                {previewTab === 'pulse' && (
                  <div className="iso3d-stage landing-visual-stage">
                    {ACCENT_BARS.map((bar, idx) => (
                      <div key={idx} className="iso3d-col">
                        <div className="iso3d-bar-slot landing-visual-bar-slot">
                          <div
                            className={`iso3d-bar ${
                              bar.today ? 'iso3d-bar--today' : 'iso3d-bar--active'
                            }`}
                            style={{
                              height: `${bar.height}px`,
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
                )}

                {previewTab === 'syllabus' && (
                  <div className="landing-sandbox-panel">
                    <div className="landing-sandbox-top">
                      <span className="card-eyebrow">Tap to test progress %</span>
                      <strong className="mono" style={{ fontSize: '1.15rem', color: 'var(--lime-text)' }}>
                        {sandboxPct}%
                      </strong>
                    </div>
                    <div className="progress-track" style={{ marginBottom: '0.65rem' }}>
                      <div className="progress-fill" style={{ width: `${sandboxPct}%` }} />
                    </div>
                    <div className="landing-sandbox-row">
                      <span style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                        Trigonometry Ch. 2
                      </span>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <button
                          type="button"
                          className={`milestone-btn milestone-btn--sm milestone-btn--theory ${
                            demoTheoryDone ? 'is-done' : ''
                          }`}
                          onClick={() => setDemoTheoryDone((v) => !v)}
                        >
                          {demoTheoryDone ? <Check size={11} /> : <Circle size={11} />}
                          Theory
                        </button>
                        <button
                          type="button"
                          className={`milestone-btn milestone-btn--sm milestone-btn--practice ${
                            demoPracticeDone ? 'is-done' : ''
                          }`}
                          onClick={() => setDemoPracticeDone((v) => !v)}
                        >
                          {demoPracticeDone ? <Check size={11} /> : <Circle size={11} />}
                          Practice
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {previewTab === 'dp' && (
                  <div className="landing-sandbox-panel">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      <img
                        src={getDeterministicCartoonAvatar('Study Maxer')}
                        alt="Cartoon study avatar"
                        width={46}
                        height={46}
                        style={{ borderRadius: '999px', border: '1.5px solid var(--border-strong)' }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ display: 'block', fontSize: '0.9rem' }}>
                          Cartoon &amp; Crop DP Studio
                        </strong>
                        <span className="mono" style={{ fontSize: '0.73rem', color: 'var(--ink-muted)' }}>
                          Target: 14d left · 62m/day pace
                        </span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.65rem' }}>
                      <span className="pill-tag pill-tag--lime mono">25m Sprint</span>
                      <span className="pill-tag mono">Offline PNG Share</span>
                    </div>
                  </div>
                )}

                <div className="landing-visual-metrics mono">
                  <div>
                    <span>Target</span>
                    <strong>62m/d</strong>
                  </div>
                  <div>
                    <span>Mastery</span>
                    <strong>{previewTab === 'syllabus' ? `${sandboxPct}%` : '74%'}</strong>
                  </div>
                  <div>
                    <span>Mode</span>
                    <strong>Offline</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <a href="#features" className="scroll-cue mono animate-rise delay-3 hide-xs-flex">
            <span>All features</span>
            <ArrowDown size={14} />
          </a>
        </section>

        {/* Compact Interactive All-Features Tile Grid */}
        <section
          id="features"
          ref={featuresReveal.ref}
          aria-label="Study Maxer features"
          className={`landing-section scroll-reveal ${featuresReveal.isVisible ? 'is-visible' : ''}`}
        >
          <div className="landing-section-head landing-section-head--row">
            <div>
              <span className="pill-tag mono">8 Built-in Tools</span>
              <h2 className="landing-section-title">
                Everything in <span className="hero-accent-inline">one workspace.</span>
              </h2>
            </div>

            <button type="button" className="btn btn-sm" onClick={onOpenDemo}>
              <Play size={12} />
              Try Live Demo
            </button>
          </div>

          <div className="landing-tiles-grid" role="tablist" aria-label="Interactive feature tiles">
            {ALL_APP_TILES.map((tile, idx) => {
              const Icon = tile.icon;
              const isSelected = activeTileId === tile.id;
              return (
                <button
                  key={tile.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`landing-tile-btn scroll-reveal-card ${
                    isSelected ? 'is-selected' : ''
                  }`}
                  style={{ transitionDelay: `${idx * 45}ms` }}
                  onClick={() => setActiveTileId(tile.id)}
                >
                  <div className="landing-feature-top">
                    <span className="landing-feature-icon" aria-hidden="true">
                      <Icon size={15} />
                    </span>
                    <span className="mono landing-feature-tag">{tile.tag}</span>
                  </div>
                  <span className="landing-tile-title">{tile.title}</span>
                </button>
              );
            })}
          </div>

          <div className="landing-tile-detail" role="tabpanel" aria-live="polite">
            <span className="pill-tag pill-tag--lime mono">{activeTile.tag}</span>
            <span className="landing-tile-detail-text">
              <strong>{activeTile.title}:</strong> {activeTile.summary}
            </span>
          </div>
        </section>

        {/* Compact Bottom CTA */}
        <section
          ref={ctaReveal.ref}
          className={`card landing-bottom-cta scroll-reveal ${ctaReveal.isVisible ? 'is-visible' : ''}`}
          aria-label="Start using Study Maxer"
        >
          <div>
            <p className="card-eyebrow">Zero Sign-Up</p>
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
