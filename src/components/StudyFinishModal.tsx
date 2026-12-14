import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, X } from 'lucide-react';
import { formatStopwatchParts } from '../hooks/useStudyRoomTimer';
import type { ConfidenceLevel, ValidationErrors } from '../types/study';
import { getLocalISODate } from '../utils/dateUtils';
import {
  CONFIDENCE_LABELS,
  PRESET_SUBJECTS,
  hasMultipleSubjectsPattern,
  validateStudyEntryInput,
} from '../utils/validation';
import { ModalPortal } from './ModalPortal';

interface StudyFinishModalProps {
  isOpen: boolean;
  elapsedMs: number;
  initialSubject: string;
  subjectPresets: string[];
  onKeepStudying: () => void;
  onDiscard: () => void;
  onSaveSession: (entry: {
    date: string;
    subject: string;
    minutes: number;
    confidence: ConfidenceLevel;
  }) => void;
}

const CONFIDENCE_LEVELS: ConfidenceLevel[] = [1, 2, 3, 4, 5];

export function StudyFinishModal({
  isOpen,
  elapsedMs,
  initialSubject,
  subjectPresets,
  onKeepStudying,
  onDiscard,
  onSaveSession,
}: StudyFinishModalProps) {
  const [logDate, setLogDate] = useState(() => getLocalISODate());
  const [logSubject, setLogSubject] = useState(initialSubject);
  const [logMinutes, setLogMinutes] = useState('1');
  const [logConfidence, setLogConfidence] = useState<ConfidenceLevel | null>(4);
  const [errors, setErrors] = useState<ValidationErrors>({});

  const presets = subjectPresets.length > 0 ? subjectPresets : [...PRESET_SUBJECTS];
  const clock = formatStopwatchParts(elapsedMs);
  const autoMinutes = Math.max(1, Math.round(elapsedMs / 60000));

  useEffect(() => {
    if (!isOpen) return;
    setLogDate(getLocalISODate());
    setLogSubject(initialSubject || '');
    setLogMinutes(String(Math.max(1, Math.round(elapsedMs / 60000))));
    setLogConfidence(4);
    setErrors({});
  }, [isOpen, initialSubject, elapsedMs]);

  if (!isOpen) return null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (hasMultipleSubjectsPattern(logSubject)) {
      setErrors({
        subject:
          'Log 1 subject per timer. Finish this session first, then start a new timer for the next subject.',
      });
      return;
    }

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

    onSaveSession(validation.parsed);
  };

  return (
    <ModalPortal onClose={onKeepStudying}>
      <div
        className="install-modal-backdrop"
        style={{ zIndex: 105 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="finish-study-title"
      >
        <div
          className="install-modal"
          style={{ maxWidth: 520, maxHeight: '90vh', overflowY: 'auto' }}
        >
          <div className="card-header" style={{ marginBottom: '0.75rem' }}>
            <div>
              <p className="card-eyebrow">Recorded {clock.full} · Single Subject</p>
              <h3 id="finish-study-title" className="card-title">
                What did you study?
              </h3>
            </div>
            <button
              type="button"
              className="btn btn-icon btn-sm"
              onClick={onKeepStudying}
              aria-label="Keep studying"
            >
              <X size={14} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="form-stack" noValidate>
            <div className="study-modal-duration-pill mono">
              <Clock size={14} />
              <span>
                Elapsed: <strong>{clock.full}</strong> &rarr; <strong>{autoMinutes} min</strong> ·
                1 subject per session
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
                Subject Studied (1 only)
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
                placeholder="Pick 1 subject or type 1 subject name"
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
                Confidence (1–5)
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
                onClick={onDiscard}
                style={{ color: 'var(--coral-ink)' }}
              >
                Discard
              </button>
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-sm" onClick={onKeepStudying}>
                  Keep Studying
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  data-testid="study-save-session-btn"
                >
                  <CheckCircle2 size={14} />
                  Save Session
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
}
