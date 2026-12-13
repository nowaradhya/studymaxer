import { Box } from 'lucide-react';
import type { StudyLog } from '../types/study';
import { addDaysISO, getLocalISODate, parseStrictISODate } from '../utils/dateUtils';
import { formatDuration } from '../utils/studyAnalytics';

interface Weekly3DTrackerProps {
  logs: StudyLog[];
  todayISO?: string;
  compact?: boolean;
}

interface DayColumn {
  iso: string;
  dayLabel: string;
  minutes: number;
  sessions: number;
  isToday: boolean;
}

export function Weekly3DTracker({
  logs,
  todayISO = getLocalISODate(),
  compact = false,
}: Weekly3DTrackerProps) {
  const days: DayColumn[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const iso = addDaysISO(todayISO, offset);
    const parsed = parseStrictISODate(iso);
    const dayLabel = parsed
      ? new Date(parsed.year, parsed.month - 1, parsed.day).toLocaleDateString('en-US', {
          weekday: 'short',
        })
      : iso.slice(5);

    let minutes = 0;
    let sessions = 0;
    for (const log of logs) {
      if (log.date === iso) {
        minutes += log.minutes;
        sessions += 1;
      }
    }

    days.push({
      iso,
      dayLabel: offset === 0 ? 'Today' : dayLabel,
      minutes,
      sessions,
      isToday: offset === 0,
    });
  }

  const maxMinutes = days.reduce((max, d) => Math.max(max, d.minutes), 0);
  const totalWeekMinutes = days.reduce((sum, d) => sum + d.minutes, 0);

  return (
    <section
      className="card"
      aria-label="3D 7-day study volume tracker"
      data-testid="weekly-3d-tracker"
    >
      <div className="card-header" style={{ marginBottom: '0.65rem' }}>
        <div>
          <p className="card-eyebrow">3D Rolling Pulse</p>
          <h2 className="card-title">7-Day Volume</h2>
        </div>
        <span className="pill-tag mono">
          <Box size={12} />
          {formatDuration(totalWeekMinutes)}
        </span>
      </div>

      <div className={`iso3d-stage ${compact ? 'iso3d-stage--compact' : ''}`}>
        {days.map((day) => {
          const maxHeight = compact ? 72 : 96;
          const barHeight =
            day.minutes <= 0
              ? 10
              : Math.max(22, Math.round((day.minutes / Math.max(60, maxMinutes)) * maxHeight));

          return (
            <div
              key={day.iso}
              className="iso3d-col"
              title={`${day.iso}: ${formatDuration(day.minutes)} (${day.sessions} ${day.sessions === 1 ? 'session' : 'sessions'})`}
            >
              <span className="iso3d-value mono">
                {day.minutes > 0 ? formatDuration(day.minutes) : '·'}
              </span>
              <div className="iso3d-bar-slot" style={{ height: `${maxHeight + 12}px` }}>
                <div
                  className={`iso3d-bar iso3d-bar--animated ${
                    day.minutes === 0
                      ? 'iso3d-bar--empty'
                      : day.isToday
                        ? 'iso3d-bar--today'
                        : 'iso3d-bar--active'
                  }`}
                  style={{
                    height: `${barHeight}px`,
                    animationDelay: `${days.indexOf(day) * 55}ms`,
                  }}
                >
                  <span className="iso3d-cap" aria-hidden="true" />
                  <span className="iso3d-side" aria-hidden="true" />
                </div>
              </div>
              <span className={`iso3d-day mono ${day.isToday ? 'is-today' : ''}`}>
                {day.dayLabel}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
