import type {
  ConfidenceLevel,
  SmartAlert,
  StudyFilters,
  StudyLog,
  SubjectStats,
  WeeklyProgress,
} from '../types/study';
import {
  addDaysISO,
  diffCalendarDays,
  getLocalISODate,
  isValidISODate,
  isWithinRolling7Days,
} from './dateUtils';
import { CONFIDENCE_LABELS, normalizeSubject } from './validation';

/**
 * Formats minutes as a human-friendly hours + minutes string (e.g., "6h 30m", "45m").
 */
export function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

/**
 * Formats decimal hours cleanly (e.g., 7 -> "7 hours", 1 -> "1 hour", 4.5 -> "4.5 hours").
 */
export function formatHoursLabel(hours: number): string {
  const rounded = Math.round(hours * 10) / 10;
  const display = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return `${display} ${rounded === 1 ? 'hour' : 'hours'}`;
}

/**
 * Sorts study logs newest-first: primary by session `date` descending,
 * secondary by `createdAt` descending so same-day entries show most recently added first.
 */
export function sortLogsNewestFirst(logs: StudyLog[]): StudyLog[] {
  return [...logs].sort((a, b) => {
    const dateCmp = b.date.localeCompare(a.date);
    if (dateCmp !== 0) return dateCmp;
    return b.createdAt - a.createdAt;
  });
}

/**
 * Applies subject, date-range (`fromDate`..`toDate`), and keyword search filters.
 */
export function filterLogs(logs: StudyLog[], filters: StudyFilters): StudyLog[] {
  const query = filters.query.trim().toLowerCase();
  const targetSubject = filters.subject === 'ALL' ? null : filters.subject.toLowerCase();
  const fromValid = filters.fromDate && isValidISODate(filters.fromDate) ? filters.fromDate : null;
  const toValid = filters.toDate && isValidISODate(filters.toDate) ? filters.toDate : null;

  return logs.filter((log) => {
    if (targetSubject && normalizeSubject(log.subject).toLowerCase() !== targetSubject) {
      return false;
    }
    if (fromValid && log.date < fromValid) {
      return false;
    }
    if (toValid && log.date > toValid) {
      return false;
    }
    if (query) {
      const confLabel = CONFIDENCE_LABELS[log.confidence].toLowerCase();
      const haystack = [
        log.subject.toLowerCase(),
        log.date.toLowerCase(),
        `${log.confidence}/5`,
        `confidence ${log.confidence}`,
        confLabel,
        `${log.minutes}m`,
        formatDuration(log.minutes).toLowerCase(),
      ].join(' ');
      if (!haystack.includes(query)) {
        return false;
      }
    }
    return true;
  });
}

/**
 * Aggregates per-subject minutes, 7-day minutes, average/lowest confidence, and latest date.
 * Subject names are matched case-insensitively to avoid split buckets like "maths" vs "Maths".
 */
export function computeSubjectStats(
  logs: StudyLog[],
  todayISO: string = getLocalISODate(),
): SubjectStats[] {
  const buckets = new Map<
    string,
    {
      displaySubject: string;
      latestDisplayAt: number;
      totalMinutes: number;
      last7DaysMinutes: number;
      sessionCount: number;
      confidenceSum: number;
      lowestConfidence: ConfidenceLevel;
      latestDate: string;
    }
  >();

  for (const log of logs) {
    const cleaned = normalizeSubject(log.subject);
    const key = cleaned.toLowerCase();
    const inLast7Days = isWithinRolling7Days(log.date, todayISO);
    const existing = buckets.get(key);

    if (!existing) {
      buckets.set(key, {
        displaySubject: cleaned,
        latestDisplayAt: log.createdAt,
        totalMinutes: log.minutes,
        last7DaysMinutes: inLast7Days ? log.minutes : 0,
        sessionCount: 1,
        confidenceSum: log.confidence,
        lowestConfidence: log.confidence,
        latestDate: log.date,
      });
    } else {
      if (log.createdAt >= existing.latestDisplayAt) {
        existing.displaySubject = cleaned;
        existing.latestDisplayAt = log.createdAt;
      }
      existing.totalMinutes += log.minutes;
      if (inLast7Days) {
        existing.last7DaysMinutes += log.minutes;
      }
      existing.sessionCount += 1;
      existing.confidenceSum += log.confidence;
      if (log.confidence < existing.lowestConfidence) {
        existing.lowestConfidence = log.confidence;
      }
      if (log.date > existing.latestDate) {
        existing.latestDate = log.date;
      }
    }
  }

  return Array.from(buckets.values())
    .map((b) => ({
      subject: b.displaySubject,
      totalMinutes: Math.round(b.totalMinutes * 100) / 100,
      last7DaysMinutes: Math.round(b.last7DaysMinutes * 100) / 100,
      sessionCount: b.sessionCount,
      averageConfidence: Math.round((b.confidenceSum / b.sessionCount) * 100) / 100,
      lowestConfidence: b.lowestConfidence,
      latestDate: b.latestDate,
    }))
    .sort((a, b) => b.totalMinutes - a.totalMinutes || a.subject.localeCompare(b.subject));
}

/**
 * Identifies the subject with the lowest recorded confidence.
 * Ranks by lowest average confidence, breaking ties by lowest single-session
 * confidence, then oldest study date, then alphabetical order.
 */
export function getWeakestSubject(subjectStats: SubjectStats[]): SubjectStats | null {
  if (subjectStats.length === 0) return null;

  return [...subjectStats].sort((a, b) => {
    if (a.averageConfidence !== b.averageConfidence) {
      return a.averageConfidence - b.averageConfidence;
    }
    if (a.lowestConfidence !== b.lowestConfidence) {
      return a.lowestConfidence - b.lowestConfidence;
    }
    if (a.latestDate !== b.latestDate) {
      return a.latestDate.localeCompare(b.latestDate);
    }
    return a.subject.localeCompare(b.subject);
  })[0];
}

/**
 * Computes rolling 7-day study totals and weekly goal progress.
 * Rolling week = [todayISO - 6 days, todayISO] inclusive.
 */
export function computeWeeklyProgress(
  logs: StudyLog[],
  weeklyGoalHours: number,
  todayISO: string = getLocalISODate(),
): WeeklyProgress {
  const safeGoal = weeklyGoalHours > 0 ? weeklyGoalHours : 1;
  const windowStartISO = addDaysISO(todayISO, -6);
  const windowEndISO = todayISO;

  let totalMinutesLast7Days = 0;
  let sessionsLast7Days = 0;

  for (const log of logs) {
    if (isWithinRolling7Days(log.date, todayISO)) {
      totalMinutesLast7Days += log.minutes;
      sessionsLast7Days += 1;
    }
  }

  const totalHoursLast7Days = Math.round((totalMinutesLast7Days / 60) * 100) / 100;
  const remainingHours = Math.max(0, Math.round((safeGoal - totalHoursLast7Days) * 100) / 100);
  const percentComplete = Math.round((totalHoursLast7Days / safeGoal) * 100);
  const clampedPercent = Math.min(100, Math.max(0, percentComplete));

  return {
    totalMinutesLast7Days: Math.round(totalMinutesLast7Days * 100) / 100,
    totalHoursLast7Days,
    goalHours: safeGoal,
    remainingHours,
    percentComplete,
    clampedPercent,
    sessionsLast7Days,
    windowStartISO,
    windowEndISO,
  };
}

/**
 * Generates dynamic, context-aware smart alerts (F6):
 * 1. Date-based inactivity detection per subject (>= 3 days since last session).
 * 2. Weekly target shortfall or completion alert from the rolling 7-day window.
 * 3. Low-confidence subject nudge when average confidence <= 2.5.
 */
export function generateSmartAlerts(
  logs: StudyLog[],
  weeklyGoalHours: number,
  todayISO: string = getLocalISODate(),
): SmartAlert[] {
  const alerts: SmartAlert[] = [];
  const stats = computeSubjectStats(logs, todayISO);
  const progress = computeWeeklyProgress(logs, weeklyGoalHours, todayISO);

  // 1. Date-based subject inactivity detection (>= 3 days)
  const overdueSubjects = stats
    .map((s) => ({
      subject: s.subject,
      daysSince: diffCalendarDays(s.latestDate, todayISO),
    }))
    .filter((item) => Number.isFinite(item.daysSince) && item.daysSince >= 3)
    .sort((a, b) => b.daysSince - a.daysSince || a.subject.localeCompare(b.subject));

  if (overdueSubjects.length > 0) {
    for (const overdue of overdueSubjects.slice(0, 3)) {
      alerts.push({
        id: `inactivity-${overdue.subject.toLowerCase()}`,
        severity: overdue.daysSince >= 5 ? 'warning' : 'info',
        category: 'inactivity',
        title: `${overdue.subject} inactivity`,
        message: `You haven’t studied ${overdue.subject} for ${overdue.daysSince} days. Time to revise it!`,
      });
    }
  } else if (stats.length > 0) {
    alerts.push({
      id: 'inactivity-all-fresh',
      severity: 'success',
      category: 'inactivity',
      title: 'Subject cadence on track',
      message: 'All tracked subjects have been studied within the last 2 days.',
    });
  } else {
    alerts.push({
      id: 'empty-cadence',
      severity: 'info',
      category: 'empty',
      title: 'No sessions logged yet',
      message: 'Log your first study session to activate subject inactivity alerts and analytics.',
    });
  }

  // 2. Weekly target shortfall / completion alert
  if (progress.remainingHours > 0) {
    alerts.push({
      id: 'weekly-shortfall',
      severity: progress.percentComplete < 50 ? 'warning' : 'info',
      category: 'goal',
      title: 'Weekly target pace',
      message: `You’re ${formatHoursLabel(progress.remainingHours)} short of this week’s target.`,
    });
  } else {
    alerts.push({
      id: 'weekly-complete',
      severity: 'success',
      category: 'goal',
      title: 'Weekly goal reached',
      message: `Target crushed! You’ve studied ${formatHoursLabel(progress.totalHoursLast7Days)} in the last 7 days (goal: ${formatHoursLabel(progress.goalHours)}).`,
    });
  }

  // 3. Weakest subject low-confidence spotlight
  const weakest = getWeakestSubject(stats);
  if (weakest && weakest.averageConfidence <= 2.5) {
    alerts.push({
      id: `confidence-${weakest.subject.toLowerCase()}`,
      severity: 'warning',
      category: 'confidence',
      title: 'Low confidence spotlight',
      message: `${weakest.subject} has your lowest confidence (${weakest.averageConfidence.toFixed(1)}/5 avg). Plan a targeted review block.`,
    });
  }

  return alerts;
}
