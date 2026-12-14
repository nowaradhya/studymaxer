import { ArrowLeft, Pause, PictureInPicture2, Play, Square } from 'lucide-react';
import type { StudyRoomStatus } from '../hooks/useStudyRoomTimer';
import {
  computeDailyBalanceClock,
  formatStopwatchParts,
} from '../hooks/useStudyRoomTimer';
import { ModalPortal } from './ModalPortal';

interface StudyFullscreenOverlayProps {
  status: StudyRoomStatus;
  elapsedMs: number;
  selectedSubject: string;
  dailyGoalHours: number;
  todayLoggedMinutes: number;
  onTogglePause: () => void;
  onFloatTimer: () => void;
  onBackToApp: () => void;
  onStopAndLog: () => void;
}

export function StudyFullscreenOverlay({
  status,
  elapsedMs,
  selectedSubject,
  dailyGoalHours,
  todayLoggedMinutes,
  onTogglePause,
  onFloatTimer,
  onBackToApp,
  onStopAndLog,
}: StudyFullscreenOverlayProps) {
  const clock = formatStopwatchParts(elapsedMs);
  const daily = computeDailyBalanceClock(dailyGoalHours, todayLoggedMinutes, elapsedMs);

  return (
    <ModalPortal>
      <div
        className="study-fullscreen-overlay"
        role="region"
        aria-label="Full screen study timer"
        data-testid="study-fullscreen-overlay"
      >
        {/* Top Row: Live Daily Balance (+Overtime when exceeded) & Single Subject */}
        <header className="study-fs-topbar">
          <div
            className={`study-daily-pill mono ${daily.isOvertime ? 'is-overtime' : ''}`}
            data-testid="study-fs-daily-balance"
          >
            <span className="study-daily-label">{daily.label}</span>
            <strong>{daily.formattedClock}</strong>
          </div>

          <div className="study-fs-right-meta">
            <span className="pill-tag mono" data-testid="study-fs-subject">
              {selectedSubject || 'Single Subject'}
            </span>
            <span
              className={`pill-tag mono ${status === 'running' ? 'pill-tag--lime' : 'pill-tag--amber'}`}
              data-testid="study-fs-status"
            >
              <span
                className={`study-status-dot ${status === 'running' ? 'is-live' : ''}`}
                aria-hidden="true"
              />
              {status === 'running' ? 'Live' : 'Paused'}
            </span>
          </div>
        </header>

        {/* Centerpiece: Pure Tabular Clock */}
        <div className="study-fs-center">
          <div className="study-fs-clock mono" data-testid="study-fs-clock">
            {clock.full}
          </div>

          <div className="study-fs-actions">
            <button
              type="button"
              className={`btn study-main-btn ${status === 'running' ? 'btn-accent' : 'btn-primary'}`}
              onClick={(e) => {
                onTogglePause();
                e.currentTarget.blur();
              }}
              data-testid="study-fs-toggle-btn"
            >
              {status === 'running' ? <Pause size={17} /> : <Play size={17} />}
              {status === 'running' ? 'Pause' : 'Resume'}
            </button>

            <button
              type="button"
              className="btn btn-lime study-stop-btn"
              onClick={onStopAndLog}
              data-testid="study-fs-stop-btn"
            >
              <Square size={15} />
              Stop &amp; Log
            </button>
          </div>
        </div>

        {/* Bottom Mode Switcher: 2 Explicit Escape Options */}
        <footer className="study-fs-footer">
          <button
            type="button"
            className="btn btn-sm"
            onClick={onFloatTimer}
            data-testid="study-fs-float-btn"
          >
            <PictureInPicture2 size={14} />
            Float Timer
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={onBackToApp}
            data-testid="study-fs-back-btn"
          >
            <ArrowLeft size={14} />
            Back to App
          </button>
        </footer>
      </div>
    </ModalPortal>
  );
}
