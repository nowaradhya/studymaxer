import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  Info,
  Pencil,
  Target,
  Zap,
} from 'lucide-react';
import type { SmartAlert, SubjectStats, WeeklyProgress } from '../types/study';
import { formatDuration, formatHoursLabel } from '../utils/studyAnalytics';
import { validateWeeklyGoalInput } from '../utils/validation';

interface DashboardOverviewProps {
  weeklyProgress: WeeklyProgress;
  weakestSubject: SubjectStats | null;
  alerts: SmartAlert[];
  onUpdateGoal: (newGoalHours: number) => void;
  onQuickLogSubject: (subject: string) => void;
}

export function DashboardOverview({
  weeklyProgress,
  weakestSubject,
  alerts,
  onUpdateGoal,
  onQuickLogSubject,
}: DashboardOverviewProps) {
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(String(weeklyProgress.goalHours));
  const [goalError, setGoalError] = useState<string | undefined>();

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

  const isGoalMet = weeklyProgress.remainingHours === 0;

  return (
    <section id="dashboard" aria-label="Study dashboard overview" className="kpi-grid">
      {/* KPI 1 & 4: Rolling 7-Day Total & Weekly Goal Progress */}
      <article className="card">
        <div className="card-header">
          <div>
            <p className="card-eyebrow">Rolling Last 7 Days</p>
            <h2 className="card-title">Weekly Sprint Pace</h2>
          </div>
          {!isEditingGoal && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={startEditGoal}
              aria-label="Edit weekly study hours goal"
            >
              <Pencil size={13} />
              Edit Goal
            </button>
          )}
        </div>

        <div className="metric-hero">
          <span className="metric-value mono" data-testid="weekly-hours-total">
            {formatDuration(weeklyProgress.totalMinutesLast7Days)}
          </span>
          <span className="metric-sub mono">
            ({weeklyProgress.totalHoursLast7Days.toFixed(1)}h across{' '}
            {weeklyProgress.sessionsLast7Days}{' '}
            {weeklyProgress.sessionsLast7Days === 1 ? 'session' : 'sessions'})
          </span>
        </div>

        <div className="progress-wrap">
          <div className="progress-meta">
            <span className="mono">
              {weeklyProgress.totalHoursLast7Days.toFixed(1)}h / {weeklyProgress.goalHours}h goal
            </span>
            <span
              className={`pill-tag mono ${isGoalMet ? 'pill-tag--lime' : 'pill-tag--cobalt'}`}
              data-testid="weekly-progress-percent"
            >
              <Target size={12} />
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
          <p className="metric-sub" style={{ margin: '0.45rem 0 0', fontSize: '0.78rem' }}>
            {isGoalMet
              ? 'Target achieved for this 7-day rolling window!'
              : `${formatHoursLabel(weeklyProgress.remainingHours)} remaining (${weeklyProgress.windowStartISO} to ${weeklyProgress.windowEndISO})`}
          </p>
        </div>

        {isEditingGoal && (
          <form className="goal-editor" onSubmit={handleSaveGoal} noValidate>
            <label htmlFor="weekly-goal-input" className="field-label">
              Weekly target (hours / 7 days)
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
            <p className="card-eyebrow">Confidence Check</p>
            <h2 className="card-title">Weakest Subject</h2>
          </div>
          <span className="pill-tag pill-tag--coral">
            <Flame size={12} />
            Needs Focus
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
            <p className="metric-sub" style={{ margin: 0, fontSize: '0.82rem' }}>
              Total logged: <strong className="mono">{formatDuration(weakestSubject.totalMinutes)}</strong>
              {' · '}Last studied <span className="mono">{weakestSubject.latestDate}</span>
            </p>
            <div>
              <button
                type="button"
                className="btn btn-accent btn-sm"
                onClick={() => onQuickLogSubject(weakestSubject.subject)}
              >
                <Zap size={13} />
                Log {weakestSubject.subject} sprint
              </button>
            </div>
          </div>
        ) : (
          <div className="empty-state" style={{ padding: '1.1rem' }}>
            <p style={{ margin: 0, fontSize: '0.86rem', fontWeight: 600 }}>
              No sessions recorded yet
            </p>
            <p className="metric-sub" style={{ margin: 0, fontSize: '0.78rem' }}>
              Log a study session to identify which subject needs reinforcement.
            </p>
          </div>
        )}
      </article>

      {/* F6: Smart Alerts Radar */}
      <article className="card" aria-live="polite">
        <div className="card-header">
          <div>
            <p className="card-eyebrow">Dynamic Signals</p>
            <h2 className="card-title">Smart Alerts</h2>
          </div>
          <span className="pill-tag mono">{alerts.length} active</span>
        </div>

        <div className="alerts-list" data-testid="smart-alerts-list">
          {alerts.map((alert) => (
            <div key={alert.id} className={`alert-item alert-item--${alert.severity}`}>
              <span className="alert-icon" aria-hidden="true">
                {alert.severity === 'warning' && <AlertTriangle size={16} />}
                {alert.severity === 'info' && <Info size={16} />}
                {alert.severity === 'success' && <CheckCircle2 size={16} />}
              </span>
              <div>
                <div className="alert-title">{alert.title}</div>
                <div>{alert.message}</div>
              </div>
            </div>
          ))}
        </div>
      </article>
    </section>
  );
}
