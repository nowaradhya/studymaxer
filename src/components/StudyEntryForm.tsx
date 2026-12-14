import { useEffect, useRef, useState } from 'react';
import { Pause, Play, PlusCircle, RotateCcw, Timer } from 'lucide-react';
import type { ConfidenceLevel, ValidationErrors } from '../types/study';
import { addDaysISO, getLocalISODate } from '../utils/dateUtils';
import {
  CONFIDENCE_LABELS,
  PRESET_SUBJECTS,
  validateStudyEntryInput,
} from '../utils/validation';

interface StudyEntryFormProps {
  subjectPresets?: readonly string[];
  prefillSubject?: string | null;
  onPrefillConsumed?: () => void;
  onAddSession: (entry: {
    date: string;
    subject: string;
    minutes: number;
    confidence: ConfidenceLevel;
  }) => void;
}

const DURATION_PRESETS = [25, 45, 60, 90];
type TimerPresetMode = 'stopwatch' | 25 | 45;

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const TIMER_STORAGE_KEY = 'studymaxer_focus_timer_v1';

interface SavedTimerSnapshot {
  timerOpen: boolean;
  timerMode: TimerPresetMode;
  isRunning: boolean;
  accumulatedMs: number;
  startedAtMs: number | null;
  sprintDone: boolean;
}

function loadTimerSnapshot(): SavedTimerSnapshot {
  const fallback: SavedTimerSnapshot = {
    timerOpen: false,
    timerMode: 25,
    isRunning: false,
    accumulatedMs: 0,
    startedAtMs: null,
    sprintDone: false,
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.sessionStorage.getItem(TIMER_STORAGE_KEY);
    if (!raw) return fallback;
    const p = JSON.parse(raw) as Partial<SavedTimerSnapshot>;
    const timerMode: TimerPresetMode =
      p.timerMode === 'stopwatch' || p.timerMode === 25 || p.timerMode === 45
        ? p.timerMode
        : 25;
    return {
      timerOpen: Boolean(p.timerOpen),
      timerMode,
      isRunning: Boolean(p.isRunning && typeof p.startedAtMs === 'number'),
      accumulatedMs:
        typeof p.accumulatedMs === 'number' && Number.isFinite(p.accumulatedMs)
          ? Math.max(0, p.accumulatedMs)
          : 0,
      startedAtMs: typeof p.startedAtMs === 'number' ? p.startedAtMs : null,
      sprintDone: Boolean(p.sprintDone),
    };
  } catch {
    return fallback;
  }
}

export function StudyEntryForm({
  subjectPresets = PRESET_SUBJECTS,
  prefillSubject,
  onPrefillConsumed,
  onAddSession,
}: StudyEntryFormProps) {
  const todayISO = getLocalISODate();
  const yesterdayISO = addDaysISO(todayISO, -1);

  const [date, setDate] = useState(todayISO);
  const [subject, setSubject] = useState('');
  const [minutes, setMinutes] = useState('45');
  const [confidence, setConfidence] = useState<number | null>(3);
  const [errors, setErrors] = useState<ValidationErrors>({});

  // Drift-free Focus Sprint Timer state (persisted across tab switches)
  const initialTimer = useRef<SavedTimerSnapshot | null>(null);
  if (initialTimer.current === null) {
    initialTimer.current = loadTimerSnapshot();
  }
  const [timerOpen, setTimerOpen] = useState(initialTimer.current.timerOpen);
  const [timerMode, setTimerMode] = useState<TimerPresetMode>(initialTimer.current.timerMode);
  const [isRunning, setIsRunning] = useState(initialTimer.current.isRunning);
  const [accumulatedMs, setAccumulatedMs] = useState(initialTimer.current.accumulatedMs);
  const [tickNow, setTickNow] = useState(() => Date.now());
  const startedAtRef = useRef<number | null>(initialTimer.current.startedAtMs);
  const [sprintDone, setSprintDone] = useState(initialTimer.current.sprintDone);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        TIMER_STORAGE_KEY,
        JSON.stringify({
          timerOpen,
          timerMode,
          isRunning,
          accumulatedMs,
          startedAtMs: startedAtRef.current,
          sprintDone,
        }),
      );
    } catch {
      // Ignore storage failures
    }
  }, [timerOpen, timerMode, isRunning, accumulatedMs, sprintDone]);

  const subjectInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (prefillSubject) {
      setSubject(prefillSubject);
      setErrors((prev) => ({ ...prev, subject: undefined }));
      subjectInputRef.current?.focus();
      onPrefillConsumed?.();
    }
  }, [prefillSubject, onPrefillConsumed]);

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setTickNow(Date.now());
    }, 500);
    return () => window.clearInterval(id);
  }, [isRunning]);

  const elapsedMs =
    accumulatedMs + (isRunning && startedAtRef.current ? Math.max(0, tickNow - startedAtRef.current) : 0);
  const elapsedSeconds = Math.floor(elapsedMs / 1000);
  const targetSeconds = timerMode === 'stopwatch' ? 0 : timerMode * 60;
  const remainingSeconds = timerMode === 'stopwatch' ? 0 : Math.max(0, targetSeconds - elapsedSeconds);

  useEffect(() => {
    if (isRunning && timerMode !== 'stopwatch' && elapsedSeconds >= targetSeconds) {
      setIsRunning(false);
      startedAtRef.current = null;
      setAccumulatedMs(targetSeconds * 1000);
      setSprintDone(true);
      setMinutes(String(timerMode));
      setErrors((p) => ({ ...p, minutes: undefined }));
    }
  }, [isRunning, timerMode, elapsedSeconds, targetSeconds]);

  const handleToggleTimer = () => {
    if (isRunning) {
      if (startedAtRef.current) {
        setAccumulatedMs((prev) => prev + Math.max(0, Date.now() - startedAtRef.current!));
        startedAtRef.current = null;
      }
      setIsRunning(false);
    } else {
      setSprintDone(false);
      const now = Date.now();
      startedAtRef.current = now;
      setTickNow(now);
      setIsRunning(true);
    }
  };

  const handleResetTimer = (nextMode: TimerPresetMode = timerMode) => {
    setIsRunning(false);
    startedAtRef.current = null;
    setAccumulatedMs(0);
    setSprintDone(false);
    setTimerMode(nextMode);
  };

  const handleApplyElapsedMinutes = () => {
    const computed = Math.max(1, Math.round(elapsedSeconds / 60));
    setMinutes(String(computed));
    setErrors((p) => ({ ...p, minutes: undefined }));
    if (isRunning) {
      handleToggleTimer();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateStudyEntryInput({
      date,
      subject,
      minutes,
      confidence,
    });

    if (!validation.isValid || !validation.parsed) {
      setErrors(validation.errors);
      return;
    }

    onAddSession(validation.parsed);
    setSubject('');
    setMinutes('45');
    setConfidence(3);
    setDate(getLocalISODate());
    setErrors({});
    handleResetTimer(timerMode);
  };

  const displayClock =
    timerMode === 'stopwatch' ? formatClock(elapsedSeconds) : formatClock(remainingSeconds);

  return (
    <section id="log-session" className="card" aria-label="Log a study session">
      <div className="card-header">
        <div>
          <p className="card-eyebrow">New Session</p>
          <h2 className="card-title">Log Study Session</h2>
        </div>
        <button
          type="button"
          className={`btn btn-sm ${timerOpen || isRunning ? 'btn-accent' : ''}`}
          onClick={() => setTimerOpen((prev) => !prev)}
          aria-expanded={timerOpen}
          data-testid="focus-timer-toggle"
        >
          <Timer size={13} />
          {isRunning ? displayClock : timerOpen ? 'Hide Timer' : 'Focus Timer'}
        </button>
      </div>

      {timerOpen && (
        <div className="timer-strip animate-pop" data-testid="focus-timer-panel">
          <div className="timer-strip-top">
            <div className="segmented" role="group" aria-label="Timer preset">
              {([25, 45, 'stopwatch'] as const).map((preset) => (
                <button
                  key={String(preset)}
                  type="button"
                  className={`segmented-btn ${timerMode === preset ? 'is-active' : ''}`}
                  onClick={() => handleResetTimer(preset)}
                >
                  {preset === 'stopwatch' ? 'Stopwatch' : `${preset}m`}
                </button>
              ))}
            </div>
            <span className="timer-clock mono" data-testid="focus-timer-clock">
              {displayClock}
            </span>
          </div>

          <div className="timer-strip-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={handleToggleTimer}>
              {isRunning ? <Pause size={13} /> : <Play size={13} />}
              {isRunning ? 'Pause' : elapsedSeconds > 0 ? 'Resume' : 'Start'}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => handleResetTimer(timerMode)}
              disabled={elapsedSeconds === 0 && !isRunning}
              aria-label="Reset timer"
            >
              <RotateCcw size={13} />
            </button>
            <button
              type="button"
              className="btn btn-accent btn-sm"
              onClick={handleApplyElapsedMinutes}
              disabled={elapsedSeconds === 0}
            >
              Use Time
            </button>
          </div>

          {sprintDone && (
            <span className="pill-tag pill-tag--lime mono" style={{ alignSelf: 'flex-start' }}>
              Sprint complete — minutes filled below!
            </span>
          )}
        </div>
      )}

      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        {/* Date */}
        <div className="field">
          <div className="field-label">
            <label htmlFor="entry-date">Session Date</label>
            <div className="chip-row">
              <button
                type="button"
                className={`chip ${date === todayISO ? 'is-selected' : ''}`}
                onClick={() => {
                  setDate(todayISO);
                  setErrors((p) => ({ ...p, date: undefined }));
                }}
              >
                Today
              </button>
              <button
                type="button"
                className={`chip ${date === yesterdayISO ? 'is-selected' : ''}`}
                onClick={() => {
                  setDate(yesterdayISO);
                  setErrors((p) => ({ ...p, date: undefined }));
                }}
              >
                Yesterday
              </button>
            </div>
          </div>
          <input
            id="entry-date"
            type="date"
            className={`input mono ${errors.date ? 'input--error' : ''}`}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setErrors((p) => ({ ...p, date: undefined }));
            }}
            aria-invalid={Boolean(errors.date)}
          />
          {errors.date && (
            <span className="field-error" role="alert">
              {errors.date}
            </span>
          )}
        </div>

        {/* Subject */}
        <div className="field">
          <label htmlFor="entry-subject" className="field-label">
            Subject
          </label>
          <div className="chip-row" aria-label="Preset subjects">
            {subjectPresets.map((preset) => (
              <button
                key={preset}
                type="button"
                className={`chip ${
                  subject.trim().toLowerCase() === preset.toLowerCase() ? 'is-selected' : ''
                }`}
                onClick={() => {
                  setSubject(preset);
                  setErrors((p) => ({ ...p, subject: undefined }));
                }}
              >
                {preset}
              </button>
            ))}
          </div>
          <input
            ref={subjectInputRef}
            id="entry-subject"
            type="text"
            placeholder="Select above or type any subject..."
            className={`input ${errors.subject ? 'input--error' : ''}`}
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              setErrors((p) => ({ ...p, subject: undefined }));
            }}
            aria-invalid={Boolean(errors.subject)}
          />
          {errors.subject && (
            <span className="field-error" role="alert">
              {errors.subject}
            </span>
          )}
        </div>

        {/* Minutes */}
        <div className="field">
          <div className="field-label">
            <label htmlFor="entry-minutes">Minutes Studied</label>
            <div className="chip-row">
              {DURATION_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`chip mono ${Number(minutes) === preset ? 'is-selected' : ''}`}
                  onClick={() => {
                    setMinutes(String(preset));
                    setErrors((p) => ({ ...p, minutes: undefined }));
                  }}
                >
                  {preset}m
                </button>
              ))}
            </div>
          </div>
          <input
            id="entry-minutes"
            type="number"
            min="1"
            step="any"
            placeholder="e.g. 45"
            className={`input mono ${errors.minutes ? 'input--error' : ''}`}
            value={minutes}
            onChange={(e) => {
              setMinutes(e.target.value);
              setErrors((p) => ({ ...p, minutes: undefined }));
            }}
            aria-invalid={Boolean(errors.minutes)}
          />
          {errors.minutes && (
            <span className="field-error" role="alert">
              {errors.minutes}
            </span>
          )}
        </div>

        {/* Confidence */}
        <div className="field">
          <span className="field-label" id="entry-confidence-label">
            Confidence Level (1–5)
          </span>
          <div
            className="confidence-grid"
            role="radiogroup"
            aria-labelledby="entry-confidence-label"
          >
            {([1, 2, 3, 4, 5] as ConfidenceLevel[]).map((level) => (
              <button
                key={level}
                type="button"
                role="radio"
                aria-checked={confidence === level}
                className={`conf-btn ${confidence === level ? 'is-active' : ''}`}
                onClick={() => {
                  setConfidence(level);
                  setErrors((p) => ({ ...p, confidence: undefined }));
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

        <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
          <PlusCircle size={16} />
          Save Study Session
        </button>
      </form>
    </section>
  );
}
