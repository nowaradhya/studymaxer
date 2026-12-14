import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import type { SubjectStats } from '../types/study';
import { formatDuration } from '../utils/studyAnalytics';

interface SubjectChartProps {
  subjectStats: SubjectStats[];
  scope?: 'all' | '7d';
  onScopeChange?: (next: 'all' | '7d') => void;
}

const BAR_COLORS = ['#2563eb', '#c8f96f', '#ff4d2e', '#f59e0b', '#10b981', '#8b5cf6'];

export function SubjectChart({
  subjectStats,
  scope: controlledScope,
  onScopeChange,
}: SubjectChartProps) {
  const [localScope, setLocalScope] = useState<'all' | '7d'>('all');
  const scope = controlledScope ?? localScope;
  const setScope = (next: 'all' | '7d') => {
    if (onScopeChange) onScopeChange(next);
    else setLocalScope(next);
  };

  const rows = subjectStats
    .map((stat, index) => ({
      ...stat,
      minutes: scope === '7d' ? stat.last7DaysMinutes : stat.totalMinutes,
      color: BAR_COLORS[index % BAR_COLORS.length],
    }))
    .filter((row) => (scope === '7d' ? row.minutes > 0 : true))
    .sort((a, b) => b.minutes - a.minutes || a.subject.localeCompare(b.subject));

  const maxMinutes = rows.reduce((max, row) => Math.max(max, row.minutes), 0);
  const totalMinutes = rows.reduce((sum, row) => sum + row.minutes, 0);

  return (
    <section className="card" aria-label="Study time per subject chart">
      <div className="card-header">
        <div>
          <p className="card-eyebrow">Distribution</p>
          <h2 className="card-title">By Subject</h2>
        </div>

        <div className="segmented" role="group" aria-label="Chart time range">
          <button
            type="button"
            className={`segmented-btn ${scope === 'all' ? 'is-active' : ''}`}
            onClick={() => setScope('all')}
          >
            All
          </button>
          <button
            type="button"
            className={`segmented-btn ${scope === '7d' ? 'is-active' : ''}`}
            onClick={() => setScope('7d')}
          >
            7d
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="empty-state" style={{ padding: '1.5rem 1rem' }}>
          <BarChart3 size={24} />
          <p style={{ margin: 0, fontWeight: 600, fontSize: '0.9rem' }}>
            {scope === '7d'
              ? 'No study sessions logged in the last 7 days.'
              : 'No study sessions logged yet.'}
          </p>
        </div>
      ) : (
        <>
          <div className="chart-list" data-testid="subject-chart">
            {rows.map((row, index) => {
              const barPct = maxMinutes > 0 ? Math.max(4, (row.minutes / maxMinutes) * 100) : 0;
              const sharePct = totalMinutes > 0 ? Math.round((row.minutes / totalMinutes) * 100) : 0;

              return (
                <div key={row.subject} className="chart-row">
                  <div className="chart-row-head">
                    <span className="chart-subject-label">
                      <span
                        aria-hidden="true"
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 2,
                          border: '1.5px solid #111',
                          backgroundColor: row.color,
                          flexShrink: 0,
                        }}
                      />
                      <span className="chart-subject-name">{row.subject}</span>
                    </span>
                    <span className="mono" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                      {formatDuration(row.minutes)} · {sharePct}%
                    </span>
                  </div>
                  <div className="chart-bar-track" title={`${row.subject}: ${formatDuration(row.minutes)}`}>
                    <div
                      className="chart-bar-fill chart-bar-fill--animated"
                      style={{
                        width: `${barPct}%`,
                        backgroundColor: row.color,
                        animationDelay: `${index * 95}ms`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="chart-legend-note mono">
            <span>
              Total ({scope === '7d' ? '7 days' : 'all sessions'}): {formatDuration(totalMinutes)}
            </span>
            <span>{rows.length} {rows.length === 1 ? 'subject' : 'subjects'}</span>
          </div>
        </>
      )}
    </section>
  );
}
