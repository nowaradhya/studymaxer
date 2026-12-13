import {
  ArrowRight,
  CheckCircle2,
  Download,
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
            <img src="/logo.svg" alt="Study Maxer logo" width={34} height={34} />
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
            <span className="pill-tag pill-tag--lime mono">Offline · Zero Login</span>

            <h1 className="landing-editorial-headline">
              Study
              <br />
              <span className="hero-accent">Sharper.</span>
            </h1>

            <p className="landing-editorial-sub">
              Track focus, spot weak topics, pace every deadline.
            </p>

            <div className="landing-editorial-actions">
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

          <div className="landing-visual-anchor" aria-hidden="true">
            <div className="iso3d-stage landing-visual-stage">
              {ACCENT_BARS.map((height, idx) => (
                <div key={idx} className="iso3d-col">
                  <div className="iso3d-bar-slot" style={{ height: '124px' }}>
                    <div
                      className={`iso3d-bar ${
                        idx === ACCENT_BARS.length - 1 ? 'iso3d-bar--today' : 'iso3d-bar--active'
                      }`}
                      style={{ height: `${height}px` }}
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
