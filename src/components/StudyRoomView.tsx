import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Headphones,
  History,
  Keyboard,
  Pause,
  Play,
  RotateCcw,
  Square,
  X,
} from 'lucide-react';
import type { StudyRoomStatus } from '../hooks/useStudyRoomTimer';
import { formatStopwatchParts } from '../hooks/useStudyRoomTimer';
import type { ConfidenceLevel, ValidationErrors } from '../types/study';
import { getLocalISODate } from '../utils/dateUtils';
import { CONFIDENCE_LABELS, PRESET_SUBJECTS, validateStudyEntryInput } from '../utils/validation';
import { ModalPortal } from './ModalPortal';

interface StudyRoomViewProps {
  isActive: boolean;
  status: StudyRoomStatus;
  elapsedMs: number;
  selectedSubject: string;
  subjectPresets: string[];
  dailyGoalHours: number;
  onSelectSubject: (subject: string) => void;
  onStart: () => void;
  onPause: () => void;
  onToggle: () => void;
  onReset: () => void;
  onAddSession: (entry: {
    date: string;
    subject: string;
    minutes: number;
    confidence: ConfidenceLevel;
  }) => void;
  onOpenHistory: () => void;
}

const CONFIDENCE_LEVELS: ConfidenceLevel[] = [1, 2, 3, 4, 5];

export function StudyRoomView({
  isActive,
  status,
  elapsedMs,
  selectedSubject,
  subjectPresets,
  dailyGoalHours,
  onSelectSubject,
  onStart,
  onPause,
  onToggle,
  onReset,
  onAddSession,
  onOpenHistory,
}: StudyRoomViewProps) {
  const [isFinishModalOpen, setIsFinishModalOpen] = useState(false);
  const [logDate, setLogDate] = useState(() => getLocalISODate());
  const [logSubject, setLogSubject] = useState(selectedSubject);
  const [logMinutes, setLogMinutes] = useState('1');
  const [logConfidence, setLogConfidence] = useState<ConfidenceLevel | null>(4);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const presets = subjectPresets.length > 0 ? subjectPresets : [...PRESET_SUBJECTS];
  const clock = formatStopwatchParts(elapsedMs);
  const hasElapsed = status !== 'idle' || elapsedMs >= 1000;

  // Laptop Spacebar shortcut: Start / Pause / Resume without pre-setting duration
  useEffect(() => {
    if (!isActive || isFinishModalOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' && event.key !== ' ') return;
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      event.preventDefault();
      setSavedNotice(null);
      onToggle();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive, isFinishModalOpen, onToggle]);

  const handleOpenFinishModal = () => {
    if (status === 'running') {
      onPause();
    }
    const autoMinutes = Math.max(1, Math.round(elapsedMs / 60000));
    setLogDate(getLocalISODate());
    setLogSubject(selectedSubject || '');
    setLogMinutes(String(autoMinutes));
    setLogConfidence(4);
    setErrors({});
    setIsFinishModalOpen(true);
  };

  const handleSaveCompletedSession = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateStudyEntryInput({
      date: logDate,
      subject: logSubject,
      minutes: logMinutes,
      confidence: logConfidence,
    });

    if (!validation.isValid || !validation.parsed) {
      setErrors(validation.errors);
      return;
    }

    onAddSession(validation.parsed);
    setIsFinishModalOpen(false);
    setErrors({});
    onReset();
    setSavedNotice(`Saved ${validation.parsed.subject} · ${validation.parsed.minutes}m to your study log.`);
  };

  const handleDiscardSession = () => {
    setIsFinishModalOpen(false);
    setErrors({});
    onReset();
  };

  return (
    <section className="study-room-layout" aria-label="Live Study Environment">
      <div className={`card study-room-stage ${status === 'running' ? 'is-running' : ''}`}>
        <div className="study-room-head">
          <div className="study-room-status-group">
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
              {status === 'running'
                ? 'Live Studying'
                : status === 'paused'
                  ? 'Paused'
                  : 'Ready to Start'}
            </span>
            <span className="pill-tag mono">Daily Goal: {dailyGoalHours}h</span>
          </div>

          <span className="study-shortcut-hint mono" title="Press Spacebar on keyboard to Start or Pause">
            <Keyboard size={13} />
            Space: Start / Pause
          </span>
        </div>

        {/* Central Distraction-Free Clock */}
        <div className="study-clock-center">
          <div className={`study-clock-ring ${status === 'running' ? 'is-active' : ''}`}>
            <p className="study-clock-eyebrow mono">
              {selectedSubject ? `Focus · ${selectedSubject}` : 'Open Session · No Time Limit'}
            </p>
            <div className="study-clock-readout mono" data-testid="study-room-clock">
              {clock.full}
            </div>
            <p className="study-clock-sub">
              {status === 'idle'
                ? 'Just sit down and start. Log what you studied when you stop.'
                : status === 'running'
                  ? 'Timer running in background across tabs. Press Space or Pause anytime.'
                  : 'Session paused. Resume or click Stop & Log to save your minutes.'}
            </p>
          </div>
        </div>

        {/* Optional Quick Subject Focus Chips */}
        <div className="study-subject-bar" aria-label="Focus subject tag">
          <span className="field-label" style={{ marginBottom: 0 }}>
            Studying now (optional):
          </span>
          <div className="chip-row">
            {presets.map((subj) => {
              const active = selectedSubject === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  className={`chip ${active ? 'is-selected' : ''}`}
                  onClick={(e) => {
                    onSelectSubject(active ? '' : subj);
                    e.currentTarget.blur();
                  }}
                >
                  {subj}
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Controls */}
        <div className="study-controls-row">
          {status !== 'running' ? (
            <button
              type="button"
              className="btn btn-primary study-main-btn"
              onClick={(e) => {
                setSavedNotice(null);
                onStart();
                e.currentTarget.blur();
              }}
              data-testid="study-start-btn"
            >
              <Play size={16} />
              {status === 'paused' ? 'Resume Study' : 'Start Study'}
            </button>
          ) : (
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
          )}

          {hasElapsed && (
            <>
              <button
                type="button"
                className="btn btn-lime study-stop-btn"
                onClick={handleOpenFinishModal}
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

        {savedNotice && (
          <div className="study-saved-toast" role="status" data-testid="study-room-saved-toast">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <CheckCircle2 size={16} />
              {savedNotice}
            </span>
            <button type="button" className="btn btn-sm" onClick={onOpenHistory}>
              <History size={13} />
              View History
            </button>
          </div>
        )}
      </div>

      {/* Compact How-It-Works Cards */}
      <div className="study-room-tips">
        <div className="study-tip-card">
          <Headphones size={16} />
          <div>
            <strong>Zero pre-set timer</strong>
            <span>Start studying right away. Your session minutes flow automatically into your log.</span>
          </div>
        </div>
        <div className="study-tip-card">
          <Keyboard size={16} />
          <div>
            <strong>Spacebar control</strong>
            <span>Tap Space on desktop to start or pause instantly while your hands stay on the desk.</span>
          </div>
        </div>
        <div className="study-tip-card">
          <Clock size={16} />
          <div>
            <strong>Auto-filled session prompt</strong>
            <span>Hit Stop &amp; Log to answer “What did you study?” with subject, minutes &amp; confidence.</span>
          </div>
        </div>
      </div>

      {/* End-Session Modal: "What did you study?" */}
      {isFinishModalOpen && (
        <ModalPortal onClose={() => setIsFinishModalOpen(false)}>
          <div
            className="install-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="finish-study-title"
          >
            <div className="install-modal" style={{ maxWidth: 520, maxHeight: '90vh', overflowY: 'auto' }}>
              <div className="card-header" style={{ marginBottom: '0.85rem' }}>
                <div>
                  <p className="card-eyebrow">Session Ended · Recorded {clock.full}</p>
                  <h3 id="finish-study-title" className="card-title">
                    What did you study?
                  </h3>
                </div>
                <button
                  type="button"
                  className="btn btn-icon btn-sm"
                  onClick={() => setIsFinishModalOpen(false)}
                  aria-label="Keep studying"
                >
                  <X size={14} />
                </button>
              </div>

              <form onSubmit={handleSaveCompletedSession} className="form-stack" noValidate>
                <div className="study-modal-duration-pill mono">
                  <Clock size={14} />
                  <span>
                    Timer elapsed: <strong>{clock.full}</strong> &rarr; auto-filled{' '}
                    <strong>{Math.max(1, Math.round(elapsedMs / 60000))} min</strong>
                  </span>
                </div>

                <div className="study-modal-row">
                  <div className="field">
                    <label htmlFor="study-finish-date" className="field-label">
                      Date
                    </label>
                    <input
                      id="study-finish-date"
                      type="date"
                      className={`input mono ${errors.date ? 'input--error' : ''}`}
                      value={logDate}
                      onChange={(e) => {
                        setLogDate(e.target.value);
                        setErrors((prev) => ({ ...prev, date: undefined }));
                      }}
                    />
                    {errors.date && (
                      <span className="field-error" role="alert">
                        {errors.date}
                      </span>
                    )}
                  </div>

                  <div className="field">
                    <label htmlFor="study-finish-minutes" className="field-label">
                      Minutes Studied
                    </label>
                    <input
                      id="study-finish-minutes"
                      type="number"
                      min="1"
                      max="1440"
                      step="1"
                      className={`input mono ${errors.minutes ? 'input--error' : ''}`}
                      value={logMinutes}
                      onChange={(e) => {
                        setLogMinutes(e.target.value);
                        setErrors((prev) => ({ ...prev, minutes: undefined }));
                      }}
                    />
                    {errors.minutes && (
                      <span className="field-error" role="alert">
                        {errors.minutes}
                      </span>
                    )}
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="study-finish-subject" className="field-label">
                    Subject Studied
                  </label>
                  <div className="chip-row" style={{ marginBottom: '0.35rem' }}>
                    {presets.map((subj) => (
                      <button
                        key={subj}
                        type="button"
                        className={`chip ${logSubject === subj ? 'is-selected' : ''}`}
                        onClick={() => {
                          setLogSubject(subj);
                          setErrors((prev) => ({ ...prev, subject: undefined }));
                        }}
                      >
                        {subj}
                      </button>
                    ))}
                  </div>
                  <input
                    id="study-finish-subject"
                    type="text"
                    placeholder="Pick a subject above or type here"
                    maxLength={60}
                    className={`input ${errors.subject ? 'input--error' : ''}`}
                    value={logSubject}
                    onChange={(e) => {
                      setLogSubject(e.target.value);
                      setErrors((prev) => ({ ...prev, subject: undefined }));
                    }}
                  />
                  {errors.subject && (
                    <span className="field-error" role="alert">
                      {errors.subject}
                    </span>
                  )}
                </div>

                <div className="field">
                  <span className="field-label" id="study-finish-conf-label">
                    Confidence After Session (1–5)
                  </span>
                  <div
                    className="confidence-grid"
                    role="radiogroup"
                    aria-labelledby="study-finish-conf-label"
                  >
                    {CONFIDENCE_LEVELS.map((level) => (
                      <button
                        key={level}
                        type="button"
                        role="radio"
                        aria-checked={logConfidence === level}
                        className={`conf-btn ${logConfidence === level ? 'is-active' : ''}`}
                        onClick={() => {
                          setLogConfidence(level);
                          setErrors((prev) => ({ ...prev, confidence: undefined }));
                        }}
                      >
                        <span className="conf-btn-num">{level}</span>
                        <span className="conf-btn-label">{CONFIDENCE_LABELS[level]}</span>
                      </button>
                    ))}
                  </div>
                  {errors.confidence && (
                    <span className="field-error" role="alert">
                      {errors.confidence}
                    </span>
                  )}
                </div>

                <div className="study-modal-actions">
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={handleDiscardSession}
                    style={{ color: 'var(--coral-ink)' }}
                  >
                    Discard Timer
                  </button>
                  <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => setIsFinishModalOpen(false)}
                    >
                      Keep Studying
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      data-testid="study-save-session-btn"
                    >
                      <CheckCircle2 size={14} />
                      Save Study Session
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </ModalPortal>
      )}
    </section>
  );
}
