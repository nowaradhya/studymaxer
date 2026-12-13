import { useEffect, useRef, useState } from 'react';
import { PlusCircle } from 'lucide-react';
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

  const subjectInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (prefillSubject) {
      setSubject(prefillSubject);
      setErrors((prev) => ({ ...prev, subject: undefined }));
      subjectInputRef.current?.focus();
      onPrefillConsumed?.();
    }
  }, [prefillSubject, onPrefillConsumed]);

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
  };

  return (
    <section id="log-session" className="card" aria-label="Log a study session">
      <div className="card-header">
        <div>
          <p className="card-eyebrow">New Session</p>
          <h2 className="card-title">Log Study Session</h2>
        </div>
      </div>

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
