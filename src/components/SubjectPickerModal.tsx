import { useEffect, useState } from 'react';
import { BookPlus, Check, Plus, Sparkles, X } from 'lucide-react';
import type { StreamOption } from '../types/study';
import {
  QUICK_STARTER_SUBJECTS,
  resolveTrackSuggestions,
  STREAM_OPTIONS,
} from '../utils/subjectCatalog';
import { normalizeSubject } from '../utils/validation';

interface SubjectPickerModalProps {
  isOpen: boolean;
  classOrExam: string;
  initialStream?: StreamOption;
  initialSubjects: string[];
  confirmLabel?: string;
  onClose: () => void;
  onConfirm: (result: { stream?: StreamOption; subjects: string[] }) => void;
}

export function SubjectPickerModal({
  isOpen,
  classOrExam,
  initialStream,
  initialSubjects,
  confirmLabel = 'Save Subjects',
  onClose,
  onConfirm,
}: SubjectPickerModalProps) {
  const [stream, setStream] = useState<StreamOption | undefined>(initialStream);
  const [subjects, setSubjects] = useState<string[]>(initialSubjects);
  const [customInput, setCustomInput] = useState('');
  const [error, setError] = useState<string | undefined>();

  const resolved = resolveTrackSuggestions(classOrExam, stream);

  useEffect(() => {
    if (!isOpen) return;
    const nextResolved = resolveTrackSuggestions(classOrExam, initialStream);
    setStream(nextResolved.requiresStream ? (initialStream ?? nextResolved.defaultStream) : undefined);
    setSubjects(
      initialSubjects.length > 0 ? initialSubjects : nextResolved.suggestedSubjects,
    );
    setCustomInput('');
    setError(undefined);
  }, [isOpen, classOrExam, initialStream, initialSubjects]);

  if (!isOpen) return null;

  const handleSelectStream = (nextStream: StreamOption) => {
    setStream(nextStream);
    const nextResolved = resolveTrackSuggestions(classOrExam, nextStream);
    setSubjects(nextResolved.suggestedSubjects);
    setError(undefined);
  };

  const handleRemoveSubject = (target: string) => {
    setSubjects((prev) => prev.filter((s) => s.toLowerCase() !== target.toLowerCase()));
    setError(undefined);
  };

  const handleAddSubject = (raw: string) => {
    const cleaned = normalizeSubject(raw);
    if (!cleaned) {
      setError('Enter a subject name first.');
      return;
    }
    if (cleaned.length > 60) {
      setError('Subject name must be 60 characters or fewer.');
      return;
    }
    if (subjects.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      setError(`"${cleaned}" is already in your list.`);
      return;
    }
    setSubjects((prev) => [...prev, cleaned]);
    setCustomInput('');
    setError(undefined);
  };

  const handleConfirm = () => {
    if (subjects.length === 0) {
      setError('Keep or add at least 1 subject to continue.');
      return;
    }
    onConfirm({
      stream: resolved.requiresStream ? (stream ?? 'Science (PCM)') : undefined,
      subjects,
    });
  };

  const addableSuggestions =
    resolved.suggestedSubjects.length > 0
      ? resolved.suggestedSubjects.filter(
          (s) => !subjects.some((chosen) => chosen.toLowerCase() === s.toLowerCase()),
        )
      : QUICK_STARTER_SUBJECTS.filter(
          (s) => !subjects.some((chosen) => chosen.toLowerCase() === s.toLowerCase()),
        );

  return (
    <div
      className="install-modal-backdrop animate-fade"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subject-picker-title"
    >
      <div className="install-modal subject-modal animate-pop">
        <div className="card-header">
          <div>
            <p className="card-eyebrow">
              {resolved.kind === 'custom'
                ? 'Custom Track'
                : `${resolved.displayLabel} Curriculum`}
            </p>
            <h2 id="subject-picker-title" className="card-title">
              Customize Subjects
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-icon btn-sm"
            onClick={onClose}
            aria-label="Close subject customizer"
          >
            <X size={14} />
          </button>
        </div>

        {/* Class 11 & 12 Stream Selector */}
        {resolved.requiresStream && (
          <div className="field" style={{ marginBottom: '0.85rem' }}>
            <span className="field-label">Select Stream ({resolved.displayLabel})</span>
            <div className="chip-row" role="group" aria-label="Select stream">
              {STREAM_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`chip ${stream === opt ? 'is-selected' : ''}`}
                  onClick={() => handleSelectStream(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}

        {resolved.kind === 'custom' && (
          <div className="demo-banner" style={{ marginBottom: '0.85rem' }}>
            <div className="demo-banner-text">
              <Sparkles size={14} />
              <span>
                No built-in syllabus found for{' '}
                <strong>{classOrExam.trim() || 'this track'}</strong>—add your own subjects below.
              </span>
            </div>
          </div>
        )}

        {/* Active Subject Chips (click × to subtract) */}
        <div className="field" style={{ marginBottom: '0.85rem' }}>
          <span className="field-label">
            Active Subjects ({subjects.length})
            <span style={{ fontWeight: 500, fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
              Tap × to remove
            </span>
          </span>
          {subjects.length === 0 ? (
            <p className="metric-sub" style={{ margin: '0.25rem 0', fontSize: '0.8rem' }}>
              No subjects selected yet. Add one below.
            </p>
          ) : (
            <div className="chip-row" data-testid="modal-selected-subjects">
              {subjects.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  className="chip is-selected subject-chip-removable"
                  onClick={() => handleRemoveSubject(subj)}
                  aria-label={`Remove ${subj}`}
                  title={`Remove ${subj}`}
                >
                  <span>{subj}</span>
                  <X size={12} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Add Custom Subject */}
        <div className="field" style={{ marginBottom: '0.85rem' }}>
          <label htmlFor="custom-subject-input" className="field-label">
            Add Custom Subject
          </label>
          <div style={{ display: 'flex', gap: '0.45rem' }}>
            <input
              id="custom-subject-input"
              type="text"
              placeholder="Type subject name..."
              className={`input ${error ? 'input--error' : ''}`}
              value={customInput}
              onChange={(e) => {
                setCustomInput(e.target.value);
                setError(undefined);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSubject(customInput);
                }
              }}
            />
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => handleAddSubject(customInput)}
            >
              <Plus size={14} />
              Add
            </button>
          </div>
          {error && (
            <span className="field-error" role="alert">
              {error}
            </span>
          )}
        </div>

        {/* Quick Re-add / Starter Chips */}
        {addableSuggestions.length > 0 && (
          <div className="field" style={{ marginBottom: '1rem' }}>
            <span className="field-label" style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
              {resolved.kind === 'custom' ? 'Quick Starters' : 'Restore Suggested'}
            </span>
            <div className="chip-row">
              {addableSuggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="chip"
                  onClick={() => handleAddSubject(s)}
                >
                  + {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-launch btn-sm" onClick={handleConfirm}>
            <Check size={14} />
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SubjectManagerTrigger({
  count,
  onClick,
}: {
  count: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="btn btn-sm"
      onClick={onClick}
      title="Add or remove your subjects"
    >
      <BookPlus size={13} />
      Subjects ({count})
    </button>
  );
}
