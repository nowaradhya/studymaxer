import { useState } from 'react';
import { Check, Download, Pencil, RotateCcw, Search, Trash2, X } from 'lucide-react';
import type {
  ConfidenceLevel,
  StudyFilters,
  StudyLog,
  ValidationErrors,
} from '../types/study';
import { formatReadableDate, getLocalISODate } from '../utils/dateUtils';
import { formatDuration, serializeLogsToCSV } from '../utils/studyAnalytics';
import { CONFIDENCE_LABELS, validateStudyEntryInput } from '../utils/validation';

interface StudyHistoryProps {
  logs: StudyLog[];
  totalCount: number;
  availableSubjects: string[];
  filters: StudyFilters;
  onFiltersChange: (next: StudyFilters) => void;
  onUpdateSession: (
    id: string,
    updated: {
      date: string;
      subject: string;
      minutes: number;
      confidence: ConfidenceLevel;
    },
  ) => void;
  onDeleteSession: (id: string) => void;
}

function getConfidencePillClass(confidence: ConfidenceLevel): string {
  if (confidence <= 2) return 'pill-tag--coral';
  if (confidence === 3) return 'pill-tag--amber';
  return 'pill-tag--emerald';
}

export function StudyHistory({
  logs,
  totalCount,
  availableSubjects,
  filters,
  onFiltersChange,
  onUpdateSession,
  onDeleteSession,
}: StudyHistoryProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editSubject, setEditSubject] = useState('');
  const [editMinutes, setEditMinutes] = useState('');
  const [editConfidence, setEditConfidence] = useState<ConfidenceLevel>(3);
  const [editErrors, setEditErrors] = useState<ValidationErrors>({});

  const hasActiveFilters =
    filters.subject !== 'ALL' ||
    filters.fromDate !== '' ||
    filters.toDate !== '' ||
    filters.query.trim() !== '';

  const startEdit = (log: StudyLog) => {
    setEditingId(log.id);
    setEditDate(log.date);
    setEditSubject(log.subject);
    setEditMinutes(String(log.minutes));
    setEditConfidence(log.confidence);
    setEditErrors({});
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditErrors({});
  };

  const handleSaveEdit = (e: React.FormEvent, id: string) => {
    e.preventDefault();
    const res = validateStudyEntryInput({
      date: editDate,
      subject: editSubject,
      minutes: editMinutes,
      confidence: editConfidence,
    });
    if (!res.isValid || !res.parsed) {
      setEditErrors(res.errors);
      return;
    }
    onUpdateSession(id, res.parsed);
    setEditingId(null);
    setEditErrors({});
  };

  const handleExportCSV = () => {
    if (logs.length === 0) return;
    const csv = serializeLogsToCSV(logs);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `studymaxer-sessions-${getLocalISODate()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section id="history" className="card" aria-label="Saved study session history">
      <div className="card-header">
        <div>
          <p className="card-eyebrow">Newest First</p>
          <h2 className="card-title">Study History</h2>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <span className="pill-tag mono">
            {logs.length} / {totalCount}
          </span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={handleExportCSV}
            disabled={logs.length === 0}
            title="Export visible sessions as CSV"
          >
            <Download size={13} />
            Export
          </button>
        </div>
      </div>

      {/* F4: Filter & Search Controls */}
      <div className="filter-toolbar" role="search" aria-label="Filter study history">
        <div className="field">
          <label htmlFor="filter-query" className="field-label">
            Search
          </label>
          <div style={{ position: 'relative' }}>
            <Search
              size={15}
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#4b5563',
                pointerEvents: 'none',
              }}
            />
            <input
              id="filter-query"
              type="search"
              placeholder="Subject, date, confidence..."
              className="input"
              style={{ paddingLeft: '2rem' }}
              value={filters.query}
              onChange={(e) => onFiltersChange({ ...filters, query: e.target.value })}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="filter-subject" className="field-label">
            Subject
          </label>
          <select
            id="filter-subject"
            className="select"
            value={filters.subject}
            onChange={(e) => onFiltersChange({ ...filters, subject: e.target.value })}
          >
            <option value="ALL">All subjects</option>
            {availableSubjects.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-dates">
          <div className="field">
            <label htmlFor="filter-from" className="field-label">
              From Date
            </label>
            <input
              id="filter-from"
              type="date"
              className="input mono"
              value={filters.fromDate}
              onChange={(e) => onFiltersChange({ ...filters, fromDate: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="filter-to" className="field-label">
              To Date
            </label>
            <input
              id="filter-to"
              type="date"
              className="input mono"
              value={filters.toDate}
              onChange={(e) => onFiltersChange({ ...filters, toDate: e.target.value })}
            />
          </div>
        </div>
      </div>

      <div className="filter-meta">
        <span>
          Showing <strong className="mono">{logs.length}</strong> of{' '}
          <strong className="mono">{totalCount}</strong> saved sessions
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            className="btn btn-sm"
            onClick={() =>
              onFiltersChange({
                subject: 'ALL',
                fromDate: '',
                toDate: '',
                query: '',
              })
            }
          >
            <RotateCcw size={13} />
            Clear filters
          </button>
        )}
      </div>

      {logs.length === 0 ? (
        <div className="empty-state">
          <p style={{ margin: 0, fontWeight: 700, fontSize: '0.98rem' }}>
            {totalCount === 0
              ? 'Your study log is empty.'
              : 'No sessions match your current filters.'}
          </p>
          <p className="metric-sub" style={{ margin: 0, fontSize: '0.84rem' }}>
            {totalCount === 0
              ? 'Use the Log Study Session form to record your first sprint.'
              : 'Try broadening the date range, clearing the search query, or picking All subjects.'}
          </p>
        </div>
      ) : (
        <div className="history-list" data-testid="history-list">
          {logs.map((log) => {
            const isEditing = editingId === log.id;
            return (
              <article key={log.id} className="history-item" data-testid={`history-item-${log.id}`}>
                <div className="history-item-main">
                  <div className="history-left">
                    <div className="history-subject-row">
                      <span className="history-subject">{log.subject}</span>
                      <span className={`pill-tag mono ${getConfidencePillClass(log.confidence)}`}>
                        {log.confidence}/5 · {CONFIDENCE_LABELS[log.confidence]}
                      </span>
                      {log.isSample && (
                        <span className="pill-tag" title="Seeded fictional sample session">
                          Sample
                        </span>
                      )}
                    </div>
                    <div className="history-date mono">
                      {formatReadableDate(log.date)} · {log.date}
                    </div>
                  </div>

                  <div className="history-right">
                    <span className="history-duration mono" title={`${log.minutes} minutes`}>
                      {formatDuration(log.minutes)}
                    </span>
                    <div className="history-actions">
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => (isEditing ? cancelEdit() : startEdit(log))}
                        aria-label={`Edit ${log.subject} session on ${log.date}`}
                      >
                        <Pencil size={13} />
                        {isEditing ? 'Close' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => onDeleteSession(log.id)}
                        aria-label={`Delete ${log.subject} session on ${log.date}`}
                      >
                        <Trash2 size={13} />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>

                {isEditing && (
                  <form
                    className="edit-panel"
                    onSubmit={(e) => handleSaveEdit(e, log.id)}
                    noValidate
                  >
                    <div className="edit-grid">
                      <div className="field">
                        <label htmlFor={`edit-date-${log.id}`} className="field-label">
                          Date
                        </label>
                        <input
                          id={`edit-date-${log.id}`}
                          type="date"
                          className={`input mono ${editErrors.date ? 'input--error' : ''}`}
                          value={editDate}
                          onChange={(e) => {
                            setEditDate(e.target.value);
                            setEditErrors((p) => ({ ...p, date: undefined }));
                          }}
                        />
                        {editErrors.date && (
                          <span className="field-error" role="alert">
                            {editErrors.date}
                          </span>
                        )}
                      </div>

                      <div className="field">
                        <label htmlFor={`edit-subject-${log.id}`} className="field-label">
                          Subject
                        </label>
                        <input
                          id={`edit-subject-${log.id}`}
                          type="text"
                          className={`input ${editErrors.subject ? 'input--error' : ''}`}
                          value={editSubject}
                          onChange={(e) => {
                            setEditSubject(e.target.value);
                            setEditErrors((p) => ({ ...p, subject: undefined }));
                          }}
                        />
                        {editErrors.subject && (
                          <span className="field-error" role="alert">
                            {editErrors.subject}
                          </span>
                        )}
                      </div>

                      <div className="field">
                        <label htmlFor={`edit-minutes-${log.id}`} className="field-label">
                          Minutes
                        </label>
                        <input
                          id={`edit-minutes-${log.id}`}
                          type="number"
                          min="1"
                          step="any"
                          className={`input mono ${editErrors.minutes ? 'input--error' : ''}`}
                          value={editMinutes}
                          onChange={(e) => {
                            setEditMinutes(e.target.value);
                            setEditErrors((p) => ({ ...p, minutes: undefined }));
                          }}
                        />
                        {editErrors.minutes && (
                          <span className="field-error" role="alert">
                            {editErrors.minutes}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="field">
                      <span className="field-label">Confidence (1–5)</span>
                      <div className="confidence-grid">
                        {([1, 2, 3, 4, 5] as ConfidenceLevel[]).map((level) => (
                          <button
                            key={level}
                            type="button"
                            className={`conf-btn ${editConfidence === level ? 'is-active' : ''}`}
                            onClick={() => {
                              setEditConfidence(level);
                              setEditErrors((p) => ({ ...p, confidence: undefined }));
                            }}
                          >
                            <span className="conf-btn-num">{level}</span>
                            <span className="conf-btn-label">{CONFIDENCE_LABELS[level]}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                      <button type="button" className="btn btn-sm" onClick={cancelEdit}>
                        <X size={13} />
                        Cancel
                      </button>
                      <button type="submit" className="btn btn-primary btn-sm">
                        <Check size={13} />
                        Save Changes
                      </button>
                    </div>
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
