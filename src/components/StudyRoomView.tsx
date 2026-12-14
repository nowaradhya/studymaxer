import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  History,
  Keyboard,
  Maximize2,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  Square,
} from 'lucide-react';
import type { StudyRoomStatus } from '../hooks/useStudyRoomTimer';
import {
  computeDailyBalanceClock,
  formatStopwatchParts,
} from '../hooks/useStudyRoomTimer';
import {
  PRESET_SUBJECTS,
  hasMultipleSubjectsPattern,
  normalizeSubject,
} from '../utils/validation';

interface StudyRoomViewProps {
  status: StudyRoomStatus;
  elapsedMs: number;
  selectedSubject: string;
  subjectPresets: string[];
  dailyGoalHours: number;
  todayLoggedMinutes: number;
  lastSavedSummary: string | null;
  onDismissSavedSummary: () => void;
  onSelectSubject: (subject: string) => void;
  onStart: () => void;
  onPause: () => void;
  onEnterFullscreen: () => void;
  onFloatTimer: () => void;
  onReset: () => void;
  onRequestStopModal: () => void;
  onOpenHistory: () => void;
}

export function StudyRoomView({
  status,
  elapsedMs,
  selectedSubject,
  subjectPresets,
  dailyGoalHours,
  todayLoggedMinutes,
  lastSavedSummary,
  onDismissSavedSummary,
  onSelectSubject,
  onStart,
  onPause,
  onEnterFullscreen,
  onFloatTimer,
  onReset,
  onRequestStopModal,
  onOpenHistory,
}: StudyRoomViewProps) {
  const [customDraft, setCustomDraft] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [subjectError, setSubjectError] = useState<string | null>(null);

  const presets = subjectPresets.length > 0 ? subjectPresets : [...PRESET_SUBJECTS];
  const clock = formatStopwatchParts(elapsedMs);
  const daily = computeDailyBalanceClock(dailyGoalHours, todayLoggedMinutes, elapsedMs);
  const hasElapsed = status !== 'idle' || elapsedMs >= 1000;
  const activeSubject = normalizeSubject(selectedSubject) || presets[0];

  // Auto-ensure one default subject is selected in idle if user has none chosen yet
  useEffect(() => {
    if (!selectedSubject && presets.length > 0) {
      onSelectSubject(presets[0]);
    }
  }, [selectedSubject, presets, onSelectSubject]);

  const handleApplyCustom = () => {
    const cleaned = normalizeSubject(customDraft);
    if (!cleaned) {
      setSubjectError('Enter 1 subject name.');
      return;
    }
    if (hasMultipleSubjectsPattern(cleaned)) {
      setSubjectError('Only 1 subject per timer — finish this before starting another.');
      return;
    }
    setSubjectError(null);
    onSelectSubject(cleaned);
    setShowCustomInput(false);
    setCustomDraft('');
  };

  const handleStartClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    if (!activeSubject) {
      setSubjectError('Pick 1 subject before starting.');
      return;
    }
    if (hasMultipleSubjectsPattern(activeSubject)) {
      setSubjectError('Only 1 subject allowed per timer.');
      return;
    }
    setSubjectError(null);
    onDismissSavedSummary();
    onSelectSubject(activeSubject);
    onStart();
  };

  return (
    <section className="study-room-layout" aria-label="Study Room">
      <div className={`card study-room-stage ${status === 'running' ? 'is-running' : ''}`}>
        {/* Top Row: Live Daily Remaining / +Overtime + Status */}
        <div className="study-room-head">
          <div className="study-room-status-group">
            <div
              className={`study-daily-pill mono ${daily.isOvertime ? 'is-overtime' : ''}`}
              data-testid="study-room-daily-balance"
            >
              <span className="study-daily-label">{daily.label}</span>
              <strong>{daily.formattedClock}</strong>
            </div>

            <span
              className={`pill-tag mono ${
                status === 'running'
                  ? 'pill-tag--lime'
                  : status === 'paused'
                    ? 'pill-tag--amber'
                    : ''
              }`}
              data-testid="study-room-status"
            >
              <span
                className={`study-status-dot ${status === 'running' ? 'is-live' : ''}`}
                aria-hidden="true"
              />
              {status === 'running' ? 'Live' : status === 'paused' ? 'Paused' : 'Ready'}
            </span>
          </div>

          <span className="study-shortcut-hint mono">
            <Keyboard size={13} />
            Space: Start / Pause
          </span>
        </div>

        {/* Pure Tabular Stopwatch */}
        <div className="study-clock-center">
          <div className={`study-clock-ring ${status === 'running' ? 'is-active' : ''}`}>
            <p className="study-clock-eyebrow mono">{activeSubject}</p>
            <div className="study-clock-readout mono" data-testid="study-room-clock">
              {clock.full}
            </div>
          </div>
        </div>

        {/* Pre-Start Single-Subject Logic (clean 1-line rule + single-select chips) */}
        <div className="study-subject-bar" aria-label="Single subject selector">
          <span className="study-single-rule mono" data-testid="study-single-subject-rule">
            1 subject per timer · finish &amp; stop before starting next subject
          </span>

          <div className="chip-row" role="radiogroup" aria-label="Select one subject">
            {presets.map((subj) => {
              const isSelected = activeSubject === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={hasElapsed}
                  className={`chip ${isSelected ? 'is-selected' : ''}`}
                  onClick={(e) => {
                    onSelectSubject(subj);
                    setSubjectError(null);
                    setShowCustomInput(false);
                    e.currentTarget.blur();
                  }}
                >
                  {subj}
                </button>
              );
            })}
            {!hasElapsed && !presets.includes(activeSubject) && activeSubject && (
              <span className="chip is-selected">{activeSubject}</span>
            )}
            {!hasElapsed && (
              <button
                type="button"
                className="chip"
                onClick={() => {
                  setShowCustomInput((prev) => !prev);
                  setSubjectError(null);
                }}
              >
                + Other
              </button>
            )}
          </div>

          {showCustomInput && !hasElapsed && (
            <div className="study-custom-subject-row">
              <input
                type="text"
                className="input input-sm"
                placeholder="1 subject name"
                maxLength={60}
                value={customDraft}
                onChange={(e) => {
                  setCustomDraft(e.target.value);
                  setSubjectError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleApplyCustom();
                  }
                }}
              />
              <button type="button" className="btn btn-primary btn-sm" onClick={handleApplyCustom}>
                Set
              </button>
            </div>
          )}

          {subjectError && (
            <span className="field-error" role="alert">
              {subjectError}
            </span>
          )}
        </div>

        {/* Controls */}
        <div className="study-controls-row">
          {status !== 'running' ? (
            <button
              type="button"
              className="btn btn-primary study-main-btn"
              onClick={handleStartClick}
              data-testid="study-start-btn"
            >
              <Play size={16} />
              {status === 'paused' ? 'Resume Full Screen' : 'Start Study'}
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-primary study-main-btn"
                onClick={onEnterFullscreen}
              >
                <Maximize2 size={15} />
                Full Screen
              </button>
              <button
                type="button"
                className="btn btn-accent study-main-btn"
                onClick={(e) => {
                  onPause();
                  e.currentTarget.blur();
                }}
                data-testid="study-pause-btn"
              >
                <Pause size={16} />
                Pause
              </button>
            </>
          )}

          {hasElapsed && (
            <>
              <button type="button" className="btn btn-sm" onClick={onFloatTimer}>
                <PictureInPicture2 size={14} />
                Float Timer
              </button>

              <button
                type="button"
                className="btn btn-lime study-stop-btn"
                onClick={onRequestStopModal}
                data-testid="study-finish-btn"
              >
                <Square size={14} />
                Stop &amp; Log
              </button>

              <button
                type="button"
                className="btn"
                onClick={(e) => {
                  onReset();
                  e.currentTarget.blur();
                }}
                aria-label="Reset study timer"
                data-testid="study-reset-btn"
              >
                <RotateCcw size={14} />
                Reset
              </button>
            </>
          )}
        </div>

        {lastSavedSummary && (
          <div className="study-saved-toast" role="status" data-testid="study-room-saved-toast">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <CheckCircle2 size={16} />
              {lastSavedSummary} — ready for next subject
            </span>
            <button type="button" className="btn btn-sm" onClick={onOpenHistory}>
              <History size={13} />
              History
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
