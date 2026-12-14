import { useState } from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  CalendarClock,
  Check,
  Pencil,
  Plus,
  Target,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type {
  BurnRateMetrics,
  SyllabusItem,
  SyllabusStatus,
  SyllabusSummary,
  SyllabusValidationErrors,
  TargetGoal,
} from '../types/study';
import { addDaysISO, getLocalISODate } from '../utils/dateUtils';
import { formatHoursLabel } from '../utils/studyAnalytics';
import {
  PRESET_SUBJECTS,
  SYLLABUS_STATUSES,
  validateSyllabusItemInput,
  validateTargetGoalInput,
} from '../utils/validation';

interface SyllabusTrackerProps {
  summary: SyllabusSummary;
  subjectPresets?: readonly string[];
  targetGoal?: TargetGoal | null;
  burnRate?: BurnRateMetrics;
  defaultTargetTitle?: string;
  onUpdateTargetGoal?: (goal: TargetGoal | null) => void;
  onOpenSyllabus?: () => void;
  onAddTopic: (item: {
    subject: string;
    topic: string;
    status: SyllabusStatus;
    targetDate?: string;
  }) => void;
  onUpdateTopic: (
    id: string,
    updated: {
      subject: string;
      topic: string;
      status: SyllabusStatus;
      targetDate?: string;
    },
  ) => void;
  onChangeTopicStatus: (id: string, status: SyllabusStatus) => void;
  onDeleteTopic: (id: string) => void;
  onQuickReviseSubject: (subject: string) => void;
}

function getStatusPillClass(status: SyllabusStatus): string {
  switch (status) {
    case 'Mastered':
      return 'pill-tag--emerald';
    case 'Needs Revision':
      return 'pill-tag--coral';
    case 'In Progress':
      return 'pill-tag--cobalt';
    default:
      return '';
  }
}

export function SyllabusTracker({
  summary,
  subjectPresets = PRESET_SUBJECTS,
  targetGoal = null,
  burnRate,
  defaultTargetTitle = '',
  onUpdateTargetGoal,
  onOpenSyllabus,
  onAddTopic,
  onUpdateTopic,
  onChangeTopicStatus,
  onDeleteTopic,
  onQuickReviseSubject,
}: SyllabusTrackerProps) {
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [targetTitleDraft, setTargetTitleDraft] = useState(
    targetGoal?.targetTitle ?? defaultTargetTitle,
  );
  const [targetDateDraft, setTargetDateDraft] = useState(
    targetGoal?.targetDate || addDaysISO(getLocalISODate(), 14),
  );
  const [targetTimeDraft, setTargetTimeDraft] = useState(targetGoal?.targetTime || '09:00');
  const [targetHoursDraft, setTargetHoursDraft] = useState(
    targetGoal?.targetTotalHours ? String(targetGoal.targetTotalHours) : '20',
  );
  const [targetGoalErrors, setTargetGoalErrors] = useState<{
    targetDate?: string;
    targetTotalHours?: string;
  }>({});

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [viewFilter, setViewFilter] = useState<'all' | 'priority'>('all');

  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [status, setStatus] = useState<SyllabusStatus>('Not Started');
  const [targetDate, setTargetDate] = useState('');
  const [errors, setErrors] = useState<SyllabusValidationErrors>({});

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editSubject, setEditSubject] = useState('');
  const [editTopic, setEditTopic] = useState('');
  const [editStatus, setEditStatus] = useState<SyllabusStatus>('Not Started');
  const [editTargetDate, setEditTargetDate] = useState('');
  const [editErrors, setEditErrors] = useState<SyllabusValidationErrors>({});

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateSyllabusItemInput({ subject, topic, status, targetDate });
    if (!res.isValid || !res.parsed) {
      setErrors(res.errors);
      return;
    }
    onAddTopic(res.parsed);
    setSubject('');
    setTopic('');
    setStatus('Not Started');
    setTargetDate('');
    setErrors({});
    setIsAddOpen(false);
  };

  const startEdit = (item: SyllabusItem) => {
    setEditingId(item.id);
    setEditSubject(item.subject);
    setEditTopic(item.topic);
    setEditStatus(item.status);
    setEditTargetDate(item.targetDate ?? '');
    setEditErrors({});
  };

  const handleEditSubmit = (e: React.FormEvent, id: string) => {
    e.preventDefault();
    const res = validateSyllabusItemInput({
      subject: editSubject,
      topic: editTopic,
      status: editStatus,
      targetDate: editTargetDate,
    });
    if (!res.isValid || !res.parsed) {
      setEditErrors(res.errors);
      return;
    }
    onUpdateTopic(id, res.parsed);
    setEditingId(null);
    setEditErrors({});
  };

  const startEditTargetGoal = () => {
    setTargetTitleDraft(targetGoal?.targetTitle ?? defaultTargetTitle);
    setTargetDateDraft(targetGoal?.targetDate || addDaysISO(getLocalISODate(), 14));
    setTargetTimeDraft(targetGoal?.targetTime || '09:00');
    setTargetHoursDraft(
      targetGoal?.targetTotalHours ? String(targetGoal.targetTotalHours) : '20',
    );
    setTargetGoalErrors({});
    setIsEditingGoal(true);
  };

  const handleSaveTargetGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateTargetGoal) return;
    const res = validateTargetGoalInput(targetDateDraft, targetHoursDraft);
    if (!res.isValid || !res.parsed) {
      setTargetGoalErrors(res.errors);
      return;
    }
    onUpdateTargetGoal({
      targetTitle: targetTitleDraft.trim() || defaultTargetTitle || 'Target Exam',
      targetDate: res.parsed.targetDate,
      targetTime: targetTimeDraft || '09:00',
      targetTotalHours: res.parsed.targetTotalHours,
    });
    setIsEditingGoal(false);
    setTargetGoalErrors({});
  };

  const visibleItems =
    viewFilter === 'priority'
      ? summary.highPriorityTopics
      : summary.itemsWithReadiness;

  return (
    <div className="view-stack" id="target">
      {/* Target Exam & Burn Rate Goal Setter */}
      {onUpdateTargetGoal && (
        <section className="card" aria-label="Target deadline and hours goal">
          <div className="card-header">
            <div>
              <p className="card-eyebrow">Target &amp; Pace</p>
              <h2 className="card-title">
                {targetGoal?.targetTitle || defaultTargetTitle || 'Exam & Study Target'}
              </h2>
            </div>

            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              {onOpenSyllabus && (
                <button type="button" className="btn btn-sm" onClick={onOpenSyllabus}>
                  <BookOpenCheck size={13} />
                  Open Syllabus
                </button>
              )}
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() =>
                  isEditingGoal ? setIsEditingGoal(false) : startEditTargetGoal()
                }
              >
                <Target size={13} />
                {isEditingGoal ? 'Close' : targetGoal ? 'Edit Target' : 'Set Target'}
              </button>
              {targetGoal && !isEditingGoal && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => onUpdateTargetGoal(null)}
                  aria-label="Clear target goal"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          </div>

          {burnRate?.isConfigured ? (
            <div className="target-summary-grid">
              <div className="target-stat-pill">
                <span className="card-eyebrow">Deadline</span>
                <strong className="mono">
                  {burnRate.targetDate}
                  {targetGoal?.targetTime ? ` · ${targetGoal.targetTime}` : ''}
                </strong>
                <span className="metric-sub" style={{ fontSize: '0.75rem' }}>
                  {burnRate.daysRemaining > 0
                    ? `${burnRate.daysRemaining} days left`
                    : burnRate.daysRemaining === 0
                      ? 'Due today'
                      : `${Math.abs(burnRate.daysRemaining)}d past`}
                </span>
              </div>
              <div className="target-stat-pill">
                <span className="card-eyebrow">Study Target</span>
                <strong className="mono">
                  {formatHoursLabel(burnRate.completedHours)} /{' '}
                  {formatHoursLabel(burnRate.targetTotalHours)}
                </strong>
                <span className="metric-sub" style={{ fontSize: '0.75rem' }}>
                  {burnRate.remainingHours > 0
                    ? `${formatHoursLabel(burnRate.remainingHours)} remaining`
                    : 'Hours target achieved'}
                </span>
              </div>
              <div className="target-stat-pill">
                <span className="card-eyebrow">Daily Pace</span>
                <strong className="mono" style={{ color: 'var(--lime-text)' }}>
                  {burnRate.requiredMinutesPerDay !== null
                    ? `${burnRate.requiredMinutesPerDay} min/day`
                    : burnRate.status === 'completed'
                      ? 'Done'
                      : 'Overdue'}
                </strong>
                <span className="metric-sub" style={{ fontSize: '0.75rem' }}>
                  {burnRate.summaryMessage}
                </span>
              </div>
            </div>
          ) : (
            <div className="empty-inline-row" style={{ marginTop: '0.2rem' }}>
              <span className="metric-sub" style={{ fontSize: '0.82rem' }}>
                <CalendarClock size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                Set your target exam, deadline date, and total study hours to unlock the live
                Syllabus countdown and daily pace alerts.
              </span>
            </div>
          )}

          {isEditingGoal && (
            <form className="syllabus-form" style={{ marginTop: '0.85rem' }} onSubmit={handleSaveTargetGoal} noValidate>
              <div className="syllabus-form-row">
                <div className="field">
                  <label htmlFor="target-title-input" className="field-label">
                    Target Title / Exam
                  </label>
                  <input
                    id="target-title-input"
                    type="text"
                    className="input"
                    placeholder="e.g. Finals, JEE Main, Midterm"
                    value={targetTitleDraft}
                    onChange={(e) => setTargetTitleDraft(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="target-page-date-input" className="field-label">
                    Target Date
                  </label>
                  <input
                    id="target-page-date-input"
                    type="date"
                    className={`input mono ${targetGoalErrors.targetDate ? 'input--error' : ''}`}
                    value={targetDateDraft}
                    onChange={(e) => {
                      setTargetDateDraft(e.target.value);
                      setTargetGoalErrors((p) => ({ ...p, targetDate: undefined }));
                    }}
                  />
                  {targetGoalErrors.targetDate && (
                    <span className="field-error" role="alert">
                      {targetGoalErrors.targetDate}
                    </span>
                  )}
                </div>
                <div className="field">
                  <label htmlFor="target-page-time-input" className="field-label">
                    Target Time
                  </label>
                  <input
                    id="target-page-time-input"
                    type="time"
                    className="input mono"
                    value={targetTimeDraft}
                    onChange={(e) => setTargetTimeDraft(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="target-page-hours-input" className="field-label">
                    Goal Hours
                  </label>
                  <input
                    id="target-page-hours-input"
                    type="number"
                    min="1"
                    max="2000"
                    step="0.5"
                    className={`input mono ${targetGoalErrors.targetTotalHours ? 'input--error' : ''}`}
                    value={targetHoursDraft}
                    onChange={(e) => {
                      setTargetHoursDraft(e.target.value);
                      setTargetGoalErrors((p) => ({ ...p, targetTotalHours: undefined }));
                    }}
                  />
                  {targetGoalErrors.targetTotalHours && (
                    <span className="field-error" role="alert">
                      {targetGoalErrors.targetTotalHours}
                    </span>
                  )}
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.45rem' }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setIsEditingGoal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Save Target
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      <section
        id="syllabus"
        className="card"
        aria-label="Target subjects and current status"
      >
        <div className="card-header">
          <div>
            <p className="card-eyebrow">Confidence-Weighted Status</p>
            <h2 className="card-title">Target Subjects &amp; Status</h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            <span
              className={`pill-tag mono ${
                summary.overallReadinessPercent >= 75
                  ? 'pill-tag--lime'
                  : summary.highPriorityTopics.length > 0
                    ? 'pill-tag--coral'
                    : 'pill-tag--cobalt'
              }`}
              data-testid="syllabus-readiness-percent"
            >
              <BookOpenCheck size={12} />
              {summary.overallReadinessPercent}% Ready
            </span>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setIsAddOpen((prev) => !prev)}
              aria-expanded={isAddOpen}
            >
              {isAddOpen ? <X size={13} /> : <Plus size={13} />}
              {isAddOpen ? 'Close' : 'Add Subject Target'}
            </button>
          </div>
        </div>

      {/* Overall Readiness Bar + Per-Subject Rollups */}
      {summary.totalTopics > 0 && (
        <div style={{ marginBottom: '0.9rem' }}>
          <div className="progress-meta">
            <span className="mono">
              {summary.masteredCount} / {summary.totalTopics} mastered
            </span>
            <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
              {summary.highPriorityTopics.length} priority revision
            </span>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={summary.overallReadinessPercent}
            aria-label="Overall syllabus readiness"
          >
            <div
              className={`progress-fill ${
                summary.overallReadinessPercent >= 80 ? 'progress-fill--complete' : ''
              }`}
              style={{ width: `${summary.overallReadinessPercent}%` }}
            />
          </div>

          <div className="chip-row" style={{ marginTop: '0.6rem' }}>
            {summary.perSubject.map((subj) => (
              <span
                key={subj.subject}
                className={`pill-tag mono ${
                  subj.highPriorityCount > 0 ? 'pill-tag--amber' : ''
                }`}
                title={
                  subj.averageConfidence !== null
                    ? `Avg session confidence: ${subj.averageConfidence.toFixed(1)}/5`
                    : 'No study sessions logged yet for this subject'
                }
              >
                {subj.subject}: {subj.readinessPercent}% ({subj.masteredCount}/{subj.totalTopics})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* High-Priority Revision Callout */}
      {summary.highPriorityTopics.length > 0 && (
        <div className="priority-box" data-testid="high-priority-revision-box">
          <div className="priority-box-head">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <AlertCircle size={15} />
              <strong>High-Priority Revision ({summary.highPriorityTopics.length})</strong>
            </span>
            <div className="segmented" role="group" aria-label="Filter syllabus topics">
              <button
                type="button"
                className={`segmented-btn ${viewFilter === 'all' ? 'is-active' : ''}`}
                onClick={() => setViewFilter('all')}
              >
                All ({summary.totalTopics})
              </button>
              <button
                type="button"
                className={`segmented-btn ${viewFilter === 'priority' ? 'is-active' : ''}`}
                onClick={() => setViewFilter('priority')}
              >
                Priority ({summary.highPriorityTopics.length})
              </button>
            </div>
          </div>
          <div className="priority-chips">
            {summary.highPriorityTopics.slice(0, 3).map((item) => (
              <div key={item.id} className="priority-chip-row">
                <div>
                  <strong>{item.topic}</strong>{' '}
                  <span className="mono" style={{ fontSize: '0.76rem' }}>
                    ({item.subject} · {item.priorityReasons[0]})
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-accent btn-sm"
                  onClick={() => onQuickReviseSubject(item.subject)}
                >
                  <Zap size={12} />
                  Revise
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Collapsible Add Topic Form */}
      {isAddOpen && (
        <form
          className="syllabus-form"
          onSubmit={handleAddSubmit}
          noValidate
          aria-label="Add syllabus topic"
        >
          <div className="field">
            <label htmlFor="syllabus-subject" className="field-label">
              Subject
            </label>
            <div className="chip-row">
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
              id="syllabus-subject"
              type="text"
              placeholder="Subject name..."
              className={`input ${errors.subject ? 'input--error' : ''}`}
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setErrors((p) => ({ ...p, subject: undefined }));
              }}
            />
            {errors.subject && (
              <span className="field-error" role="alert">
                {errors.subject}
              </span>
            )}
          </div>

          <div className="syllabus-form-row">
            <div className="field">
              <label htmlFor="syllabus-topic" className="field-label">
                Topic / Chapter
              </label>
              <input
                id="syllabus-topic"
                type="text"
                placeholder="e.g. Quadratic Equations"
                className={`input ${errors.topic ? 'input--error' : ''}`}
                value={topic}
                onChange={(e) => {
                  setTopic(e.target.value);
                  setErrors((p) => ({ ...p, topic: undefined }));
                }}
              />
              {errors.topic && (
                <span className="field-error" role="alert">
                  {errors.topic}
                </span>
              )}
            </div>

            <div className="field">
              <label htmlFor="syllabus-status" className="field-label">
                Status
              </label>
              <select
                id="syllabus-status"
                className="select"
                value={status}
                onChange={(e) => setStatus(e.target.value as SyllabusStatus)}
              >
                {SYLLABUS_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="syllabus-target-date" className="field-label">
                Target Date (Optional)
              </label>
              <input
                id="syllabus-target-date"
                type="date"
                className={`input mono ${errors.targetDate ? 'input--error' : ''}`}
                value={targetDate}
                onChange={(e) => {
                  setTargetDate(e.target.value);
                  setErrors((p) => ({ ...p, targetDate: undefined }));
                }}
              />
              {errors.targetDate && (
                <span className="field-error" role="alert">
                  {errors.targetDate}
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setIsAddOpen(false);
                setErrors({});
              }}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              Save Topic
            </button>
          </div>
        </form>
      )}

      {/* Topic List */}
      {visibleItems.length === 0 ? (
        <div className="empty-state">
          <p style={{ margin: 0, fontWeight: 700, fontSize: '0.94rem' }}>
            {summary.totalTopics === 0
              ? 'No target subjects or milestones added yet.'
              : 'No high-priority revision topics right now.'}
          </p>
          <p className="metric-sub" style={{ margin: 0, fontSize: '0.82rem' }}>
            {summary.totalTopics === 0
              ? 'Click "Add Subject Target" to add subjects or topics and track their current status.'
              : 'All tracked target items are on schedule.'}
          </p>
        </div>
      ) : (
        <div className="history-list" data-testid="syllabus-list">
          {visibleItems.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <article key={item.id} className="history-item">
                <div className="history-item-main">
                  <div className="history-left">
                    <div className="history-subject-row">
                      <span className="history-subject">{item.topic}</span>
                      <span className="pill-tag mono">{item.subject}</span>
                      <span className={`pill-tag mono ${getStatusPillClass(item.status)}`}>
                        {item.status}
                      </span>
                      {item.isHighPriorityRevision && (
                        <span className="pill-tag pill-tag--coral mono">Priority</span>
                      )}
                    </div>
                    <div className="history-date mono">
                      Readiness: <strong>{item.readinessPercent}%</strong>
                      {item.subjectAverageConfidence !== null
                        ? ` · Subject conf ${item.subjectAverageConfidence.toFixed(1)}/5`
                        : ' · No sessions yet'}
                      {item.targetDate ? ` · Target ${item.targetDate}` : ''}
                    </div>
                  </div>

                  <div className="history-right">
                    <select
                      aria-label={`Status for ${item.topic}`}
                      className="select select-compact"
                      value={item.status}
                      onChange={(e) =>
                        onChangeTopicStatus(item.id, e.target.value as SyllabusStatus)
                      }
                    >
                      {SYLLABUS_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <div className="history-actions">
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => (isEditing ? setEditingId(null) : startEdit(item))}
                        aria-label={`Edit topic ${item.topic}`}
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => onDeleteTopic(item.id)}
                        aria-label={`Delete topic ${item.topic}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>

                {isEditing && (
                  <form
                    className="edit-panel"
                    onSubmit={(e) => handleEditSubmit(e, item.id)}
                    noValidate
                  >
                    <div className="edit-grid">
                      <div className="field">
                        <label htmlFor={`edit-syl-subject-${item.id}`} className="field-label">
                          Subject
                        </label>
                        <input
                          id={`edit-syl-subject-${item.id}`}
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
                        <label htmlFor={`edit-syl-topic-${item.id}`} className="field-label">
                          Topic
                        </label>
                        <input
                          id={`edit-syl-topic-${item.id}`}
                          type="text"
                          className={`input ${editErrors.topic ? 'input--error' : ''}`}
                          value={editTopic}
                          onChange={(e) => {
                            setEditTopic(e.target.value);
                            setEditErrors((p) => ({ ...p, topic: undefined }));
                          }}
                        />
                        {editErrors.topic && (
                          <span className="field-error" role="alert">
                            {editErrors.topic}
                          </span>
                        )}
                      </div>

                      <div className="field">
                        <label htmlFor={`edit-syl-date-${item.id}`} className="field-label">
                          Target Date
                        </label>
                        <input
                          id={`edit-syl-date-${item.id}`}
                          type="date"
                          className={`input mono ${editErrors.targetDate ? 'input--error' : ''}`}
                          value={editTargetDate}
                          onChange={(e) => {
                            setEditTargetDate(e.target.value);
                            setEditErrors((p) => ({ ...p, targetDate: undefined }));
                          }}
                        />
                        {editErrors.targetDate && (
                          <span className="field-error" role="alert">
                            {editErrors.targetDate}
                          </span>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => setEditingId(null)}
                      >
                        <X size={13} />
                        Cancel
                      </button>
                      <button type="submit" className="btn btn-primary btn-sm">
                        <Check size={13} />
                        Save Topic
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
    </div>
  );
}
