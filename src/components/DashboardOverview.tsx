import { useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  Flame,
  Headphones,
  Info,
  Pencil,
  Play,
  Target,
  Trash2,
  Zap,
} from 'lucide-react';
import type {
  BurnRateMetrics,
  SmartAlert,
  StreakMetrics,
  SubjectStats,
  TargetGoal,
  WeeklyProgress,
} from '../types/study';
import { addDaysISO, getLocalISODate } from '../utils/dateUtils';
import { computeDailyBalanceClock } from '../hooks/useStudyRoomTimer';
import { formatDuration, formatHoursLabel } from '../utils/studyAnalytics';
import { validateTargetGoalInput, validateWeeklyGoalInput } from '../utils/validation';

interface DashboardOverviewProps {
  weeklyProgress: WeeklyProgress;
  weakestSubject: SubjectStats | null;
  alerts: SmartAlert[];
  burnRate: BurnRateMetrics;
  streaks: StreakMetrics;
  syllabusReadinessPercent: number;
  syllabusTotalTopics: number;
  dailyGoalHours?: number;
  todayLoggedMinutes?: number;
  studyRoomHasSession?: boolean;
  studyRoomFloatingVisible?: boolean;
  studyRoomClock?: string;
  studyRoomElapsedMs?: number;
  onUpdateGoal: (newGoalHours: number) => void;
  onUpdateTargetGoal: (goal: TargetGoal | null) => void;
  onQuickLogSubject: (subject: string) => void;
  onOpenStudyRoom?: () => void;
  onAlertAction?: (alert: SmartAlert) => void;
  onOpenSyllabus?: () => void;
  onOpenProfileSettings?: () => void;
}

export function DashboardOverview({
  weeklyProgress,
  weakestSubject,
  alerts,
  burnRate,
  streaks,
  syllabusReadinessPercent,
  syllabusTotalTopics,
  dailyGoalHours,
  todayLoggedMinutes = 0,
  studyRoomHasSession,
  studyRoomFloatingVisible,
  studyRoomClock,
  studyRoomElapsedMs = 0,
  onUpdateGoal,
  onUpdateTargetGoal,
  onQuickLogSubject,
  onOpenStudyRoom,
  onAlertAction,
  onOpenSyllabus,
  onOpenProfileSettings,
}: DashboardOverviewProps) {
  const [alertFilter, setAlertFilter] = useState<'all' | 'priority'>('all');
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(String(weeklyProgress.goalHours));
  const [goalError, setGoalError] = useState<string | undefined>();

  const [isEditingTarget, setIsEditingTarget] = useState(false);
  const [targetDateDraft, setTargetDateDraft] = useState(
    burnRate.targetDate || addDaysISO(getLocalISODate(), 14),
  );
  const [targetHoursDraft, setTargetHoursDraft] = useState(
    burnRate.targetTotalHours > 0 ? String(burnRate.targetTotalHours) : '20',
  );
  const [targetErrors, setTargetErrors] = useState<{
    targetDate?: string;
    targetTotalHours?: string;
  }>({});

  const startEditGoal = () => {
    setGoalDraft(String(weeklyProgress.goalHours));
    setGoalError(undefined);
    setIsEditingGoal(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateWeeklyGoalInput(goalDraft);
    if (!res.isValid || res.value === undefined) {
      setGoalError(res.error);
      return;
    }
    onUpdateGoal(res.value);
    setIsEditingGoal(false);
    setGoalError(undefined);
  };

  const startEditTarget = () => {
    setTargetDateDraft(burnRate.targetDate || addDaysISO(getLocalISODate(), 14));
    setTargetHoursDraft(burnRate.targetTotalHours > 0 ? String(burnRate.targetTotalHours) : '20');
    setTargetErrors({});
    setIsEditingTarget(true);
  };

  const handleSaveTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateTargetGoalInput(targetDateDraft, targetHoursDraft);
    if (!res.isValid || !res.parsed) {
      setTargetErrors(res.errors);
      return;
    }
    onUpdateTargetGoal(res.parsed);
    setIsEditingTarget(false);
    setTargetErrors({});
  };

  const isGoalMet = weeklyProgress.remainingHours === 0;
  const dailyBalance = computeDailyBalanceClock(
    dailyGoalHours ?? 3,
    todayLoggedMinutes,
    studyRoomElapsedMs,
  );
  const priorityAlerts = alerts.filter((a) => a.severity === 'warning');
  const visibleAlerts = alertFilter === 'priority' ? priorityAlerts : alerts;

  const formatAlertCategory = (cat: SmartAlert['category']): string => {
    switch (cat) {
      case 'practice_gap':
        return 'PRACTICE GAP';
      case 'burn_rate':
        return 'MILESTONE';
      default:
        return cat.toUpperCase();
    }
  };

  return (
    <section id="dashboard" aria-label="Study dashboard overview" className="dashboard-stack">
      {onOpenStudyRoom && (
        <div className="study-home-launcher">
          <div className="study-home-launcher-copy">
            <span className="study-home-icon" aria-hidden="true">
              <Headphones size={16} />
            </span>
            <div>
              <strong>Live Study Room</strong>
              <span>1 subject per timer · Spacebar &amp; Full-Screen</span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span
              className={`study-daily-pill mono ${dailyBalance.isOvertime ? 'is-overtime' : ''}`}
              data-testid="overview-daily-balance"
            >
              <span className="study-daily-label">{dailyBalance.label}</span>
              <strong>{dailyBalance.formattedClock}</strong>
            </span>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onOpenStudyRoom}
              data-testid="overview-open-study-btn"
            >
              <Play size={13} />
              {studyRoomHasSession
                ? studyRoomFloatingVisible
                  ? 'Study Room'
                  : `Resume ${studyRoomClock}`
                : 'Start Study'}
            </button>
          </div>
        </div>
      )}

      <div className="kpi-grid">
        {/* KPI 1 & 4: Rolling 7-Day Total & Weekly Goal Progress */}
        <article className="card">
          <div className="card-header">
            <div>
              <p className="card-eyebrow">Last 7 Days</p>
              <h2 className="card-title">Weekly Goal</h2>
            </div>
            {!isEditingGoal && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={startEditGoal}
                aria-label="Edit weekly study hours goal"
              >
                <Pencil size={12} />
                Goal
              </button>
            )}
          </div>

          <div className="metric-hero">
            <span className="metric-value mono" data-testid="weekly-hours-total">
              {formatDuration(weeklyProgress.totalMinutesLast7Days)}
            </span>
            <span className="metric-sub mono">
              {weeklyProgress.sessionsLast7Days}{' '}
              {weeklyProgress.sessionsLast7Days === 1 ? 'session' : 'sessions'}
            </span>
          </div>

          <div className="progress-wrap">
            <div className="progress-meta">
              <span className="mono">
                {weeklyProgress.totalHoursLast7Days.toFixed(1)}h / {weeklyProgress.goalHours}h
              </span>
              <span
                className={`pill-tag mono ${isGoalMet ? 'pill-tag--lime' : 'pill-tag--cobalt'}`}
                data-testid="weekly-progress-percent"
              >
                <Target size={11} />
                {weeklyProgress.percentComplete}%
              </span>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={weeklyProgress.clampedPercent}
              aria-label="Weekly study hours goal progress"
            >
              <div
                className={`progress-fill ${isGoalMet ? 'progress-fill--complete' : ''}`}
                style={{ width: `${weeklyProgress.clampedPercent}%` }}
              />
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                flexWrap: 'wrap',
                marginTop: '0.4rem',
              }}
            >
              <p className="metric-sub" style={{ margin: 0, fontSize: '0.76rem' }}>
                {isGoalMet
                  ? 'Goal hit for the 7-day window'
                  : `${formatHoursLabel(weeklyProgress.remainingHours)} left`}
              </p>
              {dailyGoalHours !== undefined && (
                <button
                  type="button"
                  className="pill-tag mono"
                  style={{ cursor: onOpenProfileSettings ? 'pointer' : 'default' }}
                  onClick={onOpenProfileSettings}
                  title="Edit daily study goal in Profile"
                >
                  Daily: {dailyGoalHours}h/d
                </button>
              )}
            </div>
          </div>

          {isEditingGoal && (
            <form className="goal-editor" onSubmit={handleSaveGoal} noValidate>
              <label htmlFor="weekly-goal-input" className="field-label">
                Weekly target (hours)
              </label>
              <div className="goal-editor-row">
                <input
                  id="weekly-goal-input"
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="168"
                  className={`input goal-input mono ${goalError ? 'input--error' : ''}`}
                  value={goalDraft}
                  onChange={(e) => {
                    setGoalDraft(e.target.value);
                    setGoalError(undefined);
                  }}
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  Save
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setIsEditingGoal(false);
                    setGoalError(undefined);
                  }}
                >
                  Cancel
                </button>
              </div>
              {goalError && (
                <span className="field-error" role="alert">
                  {goalError}
                </span>
              )}
            </form>
          )}
        </article>

        {/* KPI 3: Weakest Subject Spotlight */}
        <article className="card">
          <div className="card-header">
            <div>
              <p className="card-eyebrow">Lowest Confidence</p>
              <h2 className="card-title">Weakest Subject</h2>
            </div>
            <span className="pill-tag pill-tag--coral">
              <Flame size={11} />
              Focus
            </span>
          </div>

          {weakestSubject ? (
            <div className="weakest-box">
              <div className="weakest-subject-name" data-testid="weakest-subject-name">
                {weakestSubject.subject}
              </div>
              <div className="weakest-stats-row">
                <span className="pill-tag pill-tag--coral mono">
                  Avg {weakestSubject.averageConfidence.toFixed(1)}/5
                </span>
                <span className="pill-tag mono">
                  Min {weakestSubject.lowestConfidence}/5
                </span>
                <span className="pill-tag mono">
                  {weakestSubject.sessionCount}{' '}
                  {weakestSubject.sessionCount === 1 ? 'session' : 'sessions'}
                </span>
              </div>
              <p className="metric-sub mono" style={{ margin: 0, fontSize: '0.76rem' }}>
                {formatDuration(weakestSubject.totalMinutes)} total · {weakestSubject.latestDate}
              </p>
              <div>
                <button
                  type="button"
                  className="btn btn-accent btn-sm"
                  onClick={() => onQuickLogSubject(weakestSubject.subject)}
                >
                  <Zap size={13} />
                  Revise {weakestSubject.subject}
                </button>
              </div>
            </div>
          ) : (
            <p className="metric-sub" style={{ margin: 0, fontSize: '0.84rem' }}>
              Log a session to detect your lowest-confidence subject.
            </p>
          )}
        </article>

        {/* F6: Expanded Smart Coaching & Offline Alerts Board */}
        <article className="card alerts-logic-card" aria-live="polite">
          <div className="card-header">
            <div>
              <p className="card-eyebrow">Offline Coaching Engine</p>
              <h2 className="card-title">Smart Alerts &amp; Signals</h2>
            </div>
            <div className="segmented" role="tablist" aria-label="Filter smart alerts">
              <button
                type="button"
                role="tab"
                aria-selected={alertFilter === 'all'}
                className={`segmented-btn ${alertFilter === 'all' ? 'is-active' : ''}`}
                onClick={() => setAlertFilter('all')}
              >
                All ({alerts.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={alertFilter === 'priority'}
                className={`segmented-btn ${alertFilter === 'priority' ? 'is-active' : ''}`}
                onClick={() => setAlertFilter('priority')}
              >
                Priority ({priorityAlerts.length})
              </button>
            </div>
          </div>

          <div className="alerts-list alerts-logic-grid" data-testid="smart-alerts-list">
            {visibleAlerts.length === 0 ? (
              <div className="alert-item alert-item--success">
                <span className="alert-icon" aria-hidden="true">
                  <CheckCircle2 size={15} />
                </span>
                <div>
                  <div className="alert-title">No urgent warnings</div>
                  <div>All priority checks are clear. Switch to All to inspect coaching signals.</div>
                </div>
              </div>
            ) : (
              visibleAlerts.map((alert) => (
                <div key={alert.id} className={`alert-item alert-item--${alert.severity}`}>
                  <span className="alert-icon" aria-hidden="true">
                    {alert.severity === 'warning' && <AlertTriangle size={15} />}
                    {alert.severity === 'info' && <Info size={15} />}
                    {alert.severity === 'success' && <CheckCircle2 size={15} />}
                  </span>
                  <div className="alert-body">
                    <div className="alert-title-row">
                      <span className="alert-title">{alert.title}</span>
                      <span className="alert-cat-tag mono">
                        {formatAlertCategory(alert.category)}
                      </span>
                    </div>
                    <div className="alert-msg">{alert.message}</div>
                    {alert.actionLabel && onAlertAction && (
                      <button
                        type="button"
                        className="alert-action-link mono"
                        onClick={() => onAlertAction(alert)}
                      >
                        <Zap size={11} />
                        {alert.actionLabel}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </article>
      </div>

      {/* Feature 2: Target-Date Burn Rate & Study Streak Engine */}
      <div className="pacing-grid">
        {/* Target-Date Burn Rate Card */}
        <article className="card" aria-label="Target-date burn rate planner">
          <div className="card-header">
            <div>
              <p className="card-eyebrow">Milestone Pace</p>
              <h2 className="card-title">Daily Burn Rate</h2>
            </div>
            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
              {burnRate.isConfigured && !isEditingTarget && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => onUpdateTargetGoal(null)}
                  aria-label="Clear target milestone"
                  title="Remove target date milestone"
                >
                  <Trash2 size={12} />
                </button>
              )}
              {!isEditingTarget && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={startEditTarget}
                  aria-label="Edit target date milestone"
                >
                  <CalendarClock size={12} />
                  {burnRate.isConfigured ? 'Edit' : 'Set Target'}
                </button>
              )}
            </div>
          </div>

          {burnRate.isConfigured ? (
            <div>
              <div className="metric-hero">
                <span className="metric-value mono" data-testid="burn-rate-pace">
                  {burnRate.status === 'completed'
                    ? 'Done'
                    : burnRate.status === 'past_due'
                      ? 'Past Due'
                      : `${(burnRate.requiredHoursPerDay ?? 0).toFixed(1)}h/d`}
                </span>
                {burnRate.requiredMinutesPerDay !== null && burnRate.status !== 'completed' && (
                  <span className="pill-tag pill-tag--cobalt mono">
                    {formatDuration(burnRate.requiredMinutesPerDay)}/day
                  </span>
                )}
                {burnRate.status === 'completed' && (
                  <span className="pill-tag pill-tag--lime mono">Hit</span>
                )}
              </div>

              <div className="weakest-stats-row" style={{ marginTop: '0.5rem' }}>
                <span className="pill-tag mono">{burnRate.targetDate}</span>
                <span className="pill-tag mono">
                  {burnRate.completedHours.toFixed(1)}h / {burnRate.targetTotalHours}h
                </span>
                {burnRate.daysRemaining >= 0 && (
                  <span className="pill-tag mono">
                    {burnRate.daysRemaining === 0
                      ? 'Today'
                      : `${burnRate.daysRemaining}d left`}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <p className="metric-sub" style={{ margin: 0, fontSize: '0.82rem' }}>
              Set deadline &amp; goal hours for daily pace.
            </p>
          )}

          {isEditingTarget && (
            <form className="goal-editor" onSubmit={handleSaveTarget} noValidate>
              <div className="target-edit-grid">
                <div className="field">
                  <label htmlFor="target-goal-date" className="field-label">
                    Target Date
                  </label>
                  <input
                    id="target-goal-date"
                    type="date"
                    className={`input mono ${targetErrors.targetDate ? 'input--error' : ''}`}
                    value={targetDateDraft}
                    onChange={(e) => {
                      setTargetDateDraft(e.target.value);
                      setTargetErrors((p) => ({ ...p, targetDate: undefined }));
                    }}
                  />
                  {targetErrors.targetDate && (
                    <span className="field-error" role="alert">
                      {targetErrors.targetDate}
                    </span>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="target-goal-hours" className="field-label">
                    Total Hours
                  </label>
                  <input
                    id="target-goal-hours"
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="2000"
                    className={`input mono ${targetErrors.targetTotalHours ? 'input--error' : ''}`}
                    value={targetHoursDraft}
                    onChange={(e) => {
                      setTargetHoursDraft(e.target.value);
                      setTargetErrors((p) => ({ ...p, targetTotalHours: undefined }));
                    }}
                  />
                  {targetErrors.targetTotalHours && (
                    <span className="field-error" role="alert">
                      {targetErrors.targetTotalHours}
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.45rem', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setIsEditingTarget(false);
                    setTargetErrors({});
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Save
                </button>
              </div>
            </form>
          )}
        </article>

        {/* Study Streak & Syllabus Snapshot Card */}
        <article className="card" aria-label="Study streak tracker">
          <div className="card-header">
            <div>
              <p className="card-eyebrow">Consistency</p>
              <h2 className="card-title">Study Streak</h2>
            </div>
            <span
              className={`pill-tag mono ${
                streaks.studiedToday
                  ? 'pill-tag--lime'
                  : streaks.streakAtRisk
                    ? 'pill-tag--amber'
                    : ''
              }`}
            >
              <Flame size={11} />
              {streaks.studiedToday
                ? 'Active'
                : streaks.streakAtRisk
                  ? 'At Risk'
                  : 'Ready'}
            </span>
          </div>

          <div className="streak-row">
            <div className="streak-stat">
              <span className="metric-value mono" data-testid="current-streak-value">
                {streaks.currentStreak}d
              </span>
              <span className="metric-sub" style={{ fontSize: '0.76rem' }}>
                Current
              </span>
            </div>

            <div className="streak-divider" aria-hidden="true" />

            <div className="streak-stat">
              <span className="metric-value mono" data-testid="best-streak-value">
                {streaks.bestStreak}d
              </span>
              <span className="metric-sub" style={{ fontSize: '0.76rem' }}>
                <Award size={11} style={{ verticalAlign: '-1px', marginRight: 3 }} />
                Best
              </span>
            </div>

            <div className="streak-divider" aria-hidden="true" />

            <button
              type="button"
              onClick={onOpenSyllabus}
              className="streak-stat streak-link"
              style={{ textAlign: 'left' }}
            >
              <span className="metric-value mono" style={{ fontSize: '1.45rem' }}>
                {syllabusReadinessPercent}%
              </span>
              <span className="metric-sub" style={{ fontSize: '0.74rem' }}>
                <BookOpenCheck size={11} style={{ verticalAlign: '-1px', marginRight: 3 }} />
                Syllabus ({syllabusTotalTopics})
              </span>
            </button>
          </div>

          <p className="metric-sub" style={{ margin: '0.45rem 0 0', fontSize: '0.76rem' }}>
            {streaks.explanation}
          </p>
        </article>
      </div>
    </section>
  );
}
