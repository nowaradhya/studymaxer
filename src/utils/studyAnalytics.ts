import type {
  AlertEngineContext,
  BurnRateMetrics,
  ConfidenceLevel,
  SmartAlert,
  StreakMetrics,
  StudyFilters,
  StudyLog,
  SubjectReadinessSummary,
  SubjectStats,
  SyllabusItem,
  SyllabusItemReadiness,
  SyllabusStatus,
  SyllabusSummary,
  TargetGoal,
  WeeklyProgress,
} from '../types/study';
import {
  addDaysISO,
  diffCalendarDays,
  getLocalISODate,
  isValidISODate,
  isWithinRolling7Days,
} from './dateUtils';
import { calculateSyllabusMatrixMetrics } from './syllabusEngine';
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

const STATUS_BASE_SCORE: Record<SyllabusStatus, number> = {
  'Not Started': 0,
  'Needs Revision': 0.35,
  'In Progress': 0.5,
  Mastered: 1,
};

/**
 * Computes confidence-weighted syllabus readiness for every topic, per-subject rollups,
 * overall readiness %, and High-Priority Revision topics.
 *
 * Readiness formula per topic:
 * - If status is 'Not Started', readiness is 0%.
 * - Otherwise, when the subject has logged study sessions, readiness blends
 *   65% topic status score + 35% subject average confidence (normalized 0..1).
 * - If no sessions exist for that subject yet, readiness uses the status score directly.
 */
export function computeSyllabusSummary(
  syllabusItems: SyllabusItem[],
  logs: StudyLog[],
  todayISO: string = getLocalISODate(),
): SyllabusSummary {
  const subjectStats = computeSubjectStats(logs, todayISO);
  const statsByKey = new Map<string, SubjectStats>();
  for (const stat of subjectStats) {
    statsByKey.set(stat.subject.toLowerCase(), stat);
  }

  const itemsWithReadiness: SyllabusItemReadiness[] = syllabusItems.map((item) => {
    const key = normalizeSubject(item.subject).toLowerCase();
    const stat = statsByKey.get(key);
    const base = STATUS_BASE_SCORE[item.status];

    let readinessRatio: number;
    if (item.status === 'Not Started') {
      readinessRatio = 0;
    } else if (stat) {
      const confNorm = Math.min(1, Math.max(0, stat.averageConfidence / 5));
      readinessRatio = 0.65 * base + 0.35 * confNorm;
    } else {
      readinessRatio = base;
    }

    const readinessPercent = Math.round(readinessRatio * 100);
    const priorityReasons: string[] = [];

    if (item.status === 'Needs Revision') {
      priorityReasons.push('Marked Needs Revision');
    }
    if (stat && stat.averageConfidence <= 2 && item.status !== 'Not Started') {
      priorityReasons.push(`Low ${item.subject} confidence (${stat.averageConfidence.toFixed(1)}/5)`);
    }
    if (stat && item.status !== 'Mastered') {
      const daysSince = diffCalendarDays(stat.latestDate, todayISO);
      if (Number.isFinite(daysSince) && daysSince >= 3) {
        priorityReasons.push(`${item.subject} unstudied for ${daysSince}d`);
      }
    }
    if (item.targetDate && item.status !== 'Mastered') {
      const daysUntilTarget = diffCalendarDays(todayISO, item.targetDate);
      if (Number.isFinite(daysUntilTarget) && daysUntilTarget <= 0) {
        priorityReasons.push(
          daysUntilTarget === 0
            ? 'Revision target is today'
            : `Target date passed ${Math.abs(daysUntilTarget)}d ago`,
        );
      }
    }

    return {
      ...item,
      readinessPercent,
      subjectAverageConfidence: stat ? stat.averageConfidence : null,
      subjectLastStudiedDate: stat ? stat.latestDate : null,
      isHighPriorityRevision: priorityReasons.length > 0,
      priorityReasons,
    };
  });

  // Sort high-priority topics first, then lowest readiness %, then newest updated
  itemsWithReadiness.sort((a, b) => {
    if (a.isHighPriorityRevision !== b.isHighPriorityRevision) {
      return a.isHighPriorityRevision ? -1 : 1;
    }
    if (a.readinessPercent !== b.readinessPercent) {
      return a.readinessPercent - b.readinessPercent;
    }
    return b.updatedAt - a.updatedAt;
  });

  const totalTopics = itemsWithReadiness.length;
  const masteredCount = itemsWithReadiness.filter((i) => i.status === 'Mastered').length;
  const overallReadinessPercent =
    totalTopics > 0
      ? Math.round(
          itemsWithReadiness.reduce((sum, i) => sum + i.readinessPercent, 0) / totalTopics,
        )
      : 0;

  const highPriorityTopics = itemsWithReadiness.filter((i) => i.isHighPriorityRevision);

  const perSubjectMap = new Map<
    string,
    {
      subject: string;
      totalTopics: number;
      masteredCount: number;
      highPriorityCount: number;
      readinessSum: number;
      averageConfidence: number | null;
    }
  >();

  for (const item of itemsWithReadiness) {
    const cleaned = normalizeSubject(item.subject);
    const key = cleaned.toLowerCase();
    const existing = perSubjectMap.get(key);
    if (!existing) {
      perSubjectMap.set(key, {
        subject: cleaned,
        totalTopics: 1,
        masteredCount: item.status === 'Mastered' ? 1 : 0,
        highPriorityCount: item.isHighPriorityRevision ? 1 : 0,
        readinessSum: item.readinessPercent,
        averageConfidence: item.subjectAverageConfidence,
      });
    } else {
      existing.totalTopics += 1;
      if (item.status === 'Mastered') existing.masteredCount += 1;
      if (item.isHighPriorityRevision) existing.highPriorityCount += 1;
      existing.readinessSum += item.readinessPercent;
    }
  }

  const perSubject: SubjectReadinessSummary[] = Array.from(perSubjectMap.values())
    .map((entry) => ({
      subject: entry.subject,
      totalTopics: entry.totalTopics,
      masteredCount: entry.masteredCount,
      highPriorityCount: entry.highPriorityCount,
      readinessPercent: Math.round(entry.readinessSum / entry.totalTopics),
      averageConfidence: entry.averageConfidence,
    }))
    .sort((a, b) => a.readinessPercent - b.readinessPercent || a.subject.localeCompare(b.subject));

  return {
    overallReadinessPercent,
    totalTopics,
    masteredCount,
    highPriorityTopics,
    itemsWithReadiness,
    perSubject,
  };
}

/**
 * Computes Target-Date Burn Rate (required hours/minutes per day) from all logged hours
 * against a target date & target total hours milestone.
 */
export function computeBurnRate(
  logs: StudyLog[],
  targetGoal: TargetGoal | null | undefined,
  todayISO: string = getLocalISODate(),
): BurnRateMetrics {
  const totalMinutes = logs.reduce((sum, log) => sum + log.minutes, 0);
  const completedHours = Math.round((totalMinutes / 60) * 100) / 100;

  if (
    !targetGoal ||
    !isValidISODate(targetGoal.targetDate) ||
    !Number.isFinite(targetGoal.targetTotalHours) ||
    targetGoal.targetTotalHours <= 0
  ) {
    return {
      isConfigured: false,
      targetDate: '',
      targetTotalHours: 0,
      completedHours,
      remainingHours: 0,
      daysRemaining: 0,
      requiredHoursPerDay: null,
      requiredMinutesPerDay: null,
      status: 'unset',
      summaryMessage: 'Set a target date and total study hours to compute your daily pace.',
    };
  }

  const { targetDate, targetTotalHours } = targetGoal;
  const remainingHours = Math.max(0, Math.round((targetTotalHours - completedHours) * 100) / 100);
  const daysRemaining = diffCalendarDays(todayISO, targetDate);

  if (remainingHours <= 0) {
    return {
      isConfigured: true,
      targetDate,
      targetTotalHours,
      completedHours,
      remainingHours: 0,
      daysRemaining,
      requiredHoursPerDay: 0,
      requiredMinutesPerDay: 0,
      status: 'completed',
      summaryMessage: `Milestone complete! ${formatHoursLabel(completedHours)} logged against your ${formatHoursLabel(targetTotalHours)} target.`,
    };
  }

  if (daysRemaining < 0) {
    const overdueDays = Math.abs(daysRemaining);
    return {
      isConfigured: true,
      targetDate,
      targetTotalHours,
      completedHours,
      remainingHours,
      daysRemaining,
      requiredHoursPerDay: null,
      requiredMinutesPerDay: null,
      status: 'past_due',
      summaryMessage: `Target date passed ${overdueDays} ${overdueDays === 1 ? 'day' : 'days'} ago with ${formatHoursLabel(remainingHours)} left. Update your target date.`,
    };
  }

  if (daysRemaining === 0) {
    const minsToday = Math.ceil(remainingHours * 60);
    return {
      isConfigured: true,
      targetDate,
      targetTotalHours,
      completedHours,
      remainingHours,
      daysRemaining: 0,
      requiredHoursPerDay: remainingHours,
      requiredMinutesPerDay: minsToday,
      status: 'due_today',
      summaryMessage: `Due today! Study ${formatHoursLabel(remainingHours)} (${formatDuration(minsToday)}) today to reach ${formatHoursLabel(targetTotalHours)}.`,
    };
  }

  const requiredHoursPerDay = Math.round((remainingHours / daysRemaining) * 100) / 100;
  const requiredMinutesPerDay = Math.ceil((remainingHours * 60) / daysRemaining);

  return {
    isConfigured: true,
    targetDate,
    targetTotalHours,
    completedHours,
    remainingHours,
    daysRemaining,
    requiredHoursPerDay,
    requiredMinutesPerDay,
    status: 'on_track',
    summaryMessage: `Need ${requiredHoursPerDay.toFixed(1)}h/day (${formatDuration(requiredMinutesPerDay)}/day) across ${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'} to reach ${formatHoursLabel(targetTotalHours)}.`,
  };
}

/**
 * Computes Current Streak and Best Streak across consecutive calendar days with logged sessions.
 * Ignores future-dated entries (> todayISO).
 * A streak remains active if the user logged today OR yesterday (flagged as at-risk until today is logged).
 */
export function computeStudyStreaks(
  logs: StudyLog[],
  todayISO: string = getLocalISODate(),
): StreakMetrics {
  const uniqueDates = Array.from(
    new Set(
      logs
        .filter((log) => log.minutes > 0 && isValidISODate(log.date) && log.date <= todayISO)
        .map((log) => log.date),
    ),
  ).sort((a, b) => a.localeCompare(b));

  if (uniqueDates.length === 0) {
    return {
      currentStreak: 0,
      bestStreak: 0,
      studiedToday: false,
      streakAtRisk: false,
      lastStudyDate: null,
      explanation: 'Log a session today to start a study streak.',
    };
  }

  // Best streak over all unique study dates
  let bestStreak = 1;
  let running = 1;
  for (let i = 1; i < uniqueDates.length; i += 1) {
    if (diffCalendarDays(uniqueDates[i - 1], uniqueDates[i]) === 1) {
      running += 1;
      if (running > bestStreak) bestStreak = running;
    } else {
      running = 1;
    }
  }

  const dateSet = new Set(uniqueDates);
  const lastStudyDate = uniqueDates[uniqueDates.length - 1];
  const studiedToday = dateSet.has(todayISO);
  const yesterdayISO = addDaysISO(todayISO, -1);
  const studiedYesterday = dateSet.has(yesterdayISO);

  let currentStreak = 0;
  if (studiedToday || studiedYesterday) {
    let cursor = studiedToday ? todayISO : yesterdayISO;
    while (dateSet.has(cursor)) {
      currentStreak += 1;
      cursor = addDaysISO(cursor, -1);
    }
  }

  const streakAtRisk = !studiedToday && studiedYesterday && currentStreak > 0;
  let explanation: string;
  if (studiedToday) {
    explanation = `Active today — ${currentStreak} consecutive ${currentStreak === 1 ? 'day' : 'days'} logged.`;
  } else if (streakAtRisk) {
    explanation = `${currentStreak}-day streak active through yesterday. Log today to extend!`;
  } else {
    explanation = `Last studied ${lastStudyDate}. Log a session today to start a new streak.`;
  }

  return {
    currentStreak,
    bestStreak,
    studiedToday,
    streakAtRisk,
    lastStudyDate,
    explanation,
  };
}

export function computeTodayLoggedMinutes(
  logs: StudyLog[],
  todayISO: string = getLocalISODate(),
): number {
  let total = 0;
  for (const log of logs) {
    if (log.date === todayISO) {
      total += log.minutes;
    }
  }
  return Math.round(total * 100) / 100;
}

/**
 * Computes Smart Alerts (F6) across all student types, syllabi, daily goals, streaks, and pacing:
 * - Date-based subject inactivity detection (>= 3 days) & untouched enrolled subjects
 * - Daily goal remaining / overtime status
 * - Streak protection warnings
 * - Rolling 7-day weekly target shortfall / completion
 * - Target-date / exam burn-rate pacing vs daily goal
 * - Syllabus Mastery Matrix: Theory vs Practice imbalance, lagging subjects & 100% completion
 * - Weakest subject low-confidence spotlight & High-priority revision topics
 * - Weekly single-subject over-concentration balance check
 */
export function generateSmartAlerts(
  logs: StudyLog[],
  weeklyGoalHours: number,
  todayISO: string = getLocalISODate(),
  targetGoal?: TargetGoal | null,
  syllabusItems?: SyllabusItem[],
  context?: AlertEngineContext,
): SmartAlert[] {
  const alerts: SmartAlert[] = [];
  const stats = computeSubjectStats(logs, todayISO);
  const progress = computeWeeklyProgress(logs, weeklyGoalHours, todayISO);
  const streaks = computeStudyStreaks(logs, todayISO);
  const todayMinutes = computeTodayLoggedMinutes(logs, todayISO);
  const dailyGoalHours =
    context?.dailyGoalHours && context.dailyGoalHours > 0 ? context.dailyGoalHours : undefined;

  // 1. Date-based subject inactivity detection (>= 3 days)
  const overdueSubjects = stats
    .map((s) => ({
      subject: s.subject,
      daysSince: diffCalendarDays(s.latestDate, todayISO),
    }))
    .filter((item) => Number.isFinite(item.daysSince) && item.daysSince >= 3)
    .sort((a, b) => b.daysSince - a.daysSince || a.subject.localeCompare(b.subject));

  if (overdueSubjects.length > 0) {
    for (const overdue of overdueSubjects.slice(0, 2)) {
      alerts.push({
        id: `inactivity-${overdue.subject.toLowerCase()}`,
        severity: overdue.daysSince >= 5 ? 'warning' : 'info',
        category: 'inactivity',
        title: `${overdue.subject} inactivity`,
        message: `You haven’t studied ${overdue.subject} for ${overdue.daysSince} days. Time to revise it!`,
        actionLabel: `Study ${overdue.subject}`,
        actionView: 'study',
        actionSubject: overdue.subject,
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
      message: 'Start a session in Study Room or log study time to activate smart coaching signals.',
      actionLabel: 'Open Study Room',
      actionView: 'study',
    });
  }

  // 2. Daily Study Goal status (remaining vs overtime today)
  if (dailyGoalHours !== undefined) {
    const dailyGoalMins = Math.round(dailyGoalHours * 60);
    const remainingMins = dailyGoalMins - todayMinutes;
    if (remainingMins > 0) {
      alerts.push({
        id: 'daily-remaining',
        severity: todayMinutes === 0 ? 'warning' : 'info',
        category: 'daily',
        title: 'Today’s daily goal',
        message:
          todayMinutes === 0
            ? `${formatHoursLabel(dailyGoalHours)} left today — start your first session in Study Room.`
            : `${formatDuration(remainingMins)} remaining to reach today’s ${formatHoursLabel(dailyGoalHours)} goal.`,
        actionLabel: 'Start Study',
        actionView: 'study',
      });
    } else {
      const extraMins = Math.abs(Math.round(remainingMins));
      alerts.push({
        id: 'daily-complete',
        severity: 'success',
        category: 'daily',
        title: 'Daily goal hit',
        message:
          extraMins > 0
            ? `Completed today’s ${formatHoursLabel(dailyGoalHours)} target (+${formatDuration(extraMins)} extra studied).`
            : `Completed today’s ${formatHoursLabel(dailyGoalHours)} target!`,
      });
    }
  }

  // 3. Streak protection signal
  if (streaks.streakAtRisk && streaks.currentStreak >= 1) {
    alerts.push({
      id: 'streak-at-risk',
      severity: 'warning',
      category: 'streak',
      title: `${streaks.currentStreak}-day streak at risk`,
      message: `Log at least one session today to extend your ${streaks.currentStreak}-day study streak.`,
      actionLabel: 'Save Streak',
      actionView: 'study',
    });
  }

  // 4. Weekly target shortfall / completion alert
  if (progress.remainingHours > 0) {
    alerts.push({
      id: 'weekly-shortfall',
      severity: progress.percentComplete < 50 ? 'warning' : 'info',
      category: 'goal',
      title: 'Weekly target pace',
      message: `You’re ${formatHoursLabel(progress.remainingHours)} short of this week’s target.`,
      actionLabel: 'Start Study',
      actionView: 'study',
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

  // 5. Target-date burn rate pacing alert (and mismatch with daily goal)
  if (targetGoal) {
    const burnRate = computeBurnRate(logs, targetGoal, todayISO);
    if (burnRate.isConfigured) {
      const exceedsDaily =
        burnRate.status === 'on_track' &&
        dailyGoalHours !== undefined &&
        burnRate.requiredHoursPerDay !== null &&
        burnRate.requiredHoursPerDay > dailyGoalHours + 0.4;

      alerts.push({
        id: `burn-rate-${burnRate.status}`,
        severity:
          burnRate.status === 'completed'
            ? 'success'
            : burnRate.status === 'past_due' ||
                burnRate.status === 'due_today' ||
                exceedsDaily ||
                (burnRate.requiredHoursPerDay ?? 0) >= 3
              ? 'warning'
              : 'info',
        category: 'burn_rate',
        title: `Milestone pace (${burnRate.targetDate})`,
        message: exceedsDaily
          ? `${burnRate.summaryMessage} Daily pace exceeds your ${dailyGoalHours}h/d setting.`
          : burnRate.summaryMessage,
      });
    }
  }

  // 6. Weakest subject low-confidence spotlight
  const weakest = getWeakestSubject(stats);
  if (weakest && weakest.averageConfidence <= 2.5) {
    alerts.push({
      id: `confidence-${weakest.subject.toLowerCase()}`,
      severity: 'warning',
      category: 'confidence',
      title: 'Low confidence spotlight',
      message: `${weakest.subject} has your lowest confidence (${weakest.averageConfidence.toFixed(1)}/5 avg). Plan a focused review session.`,
      actionLabel: `Study ${weakest.subject}`,
      actionView: 'study',
      actionSubject: weakest.subject,
    });
  }

  // 7. Syllabus Mastery Matrix intelligence (Theory vs Practice gap & lagging subjects)
  if (context?.syllabusSubjects && context.syllabusSubjects.length > 0) {
    const matrix = calculateSyllabusMatrixMetrics(context.syllabusSubjects);
    if (matrix.totalChapters > 0) {
      if (matrix.masterPct === 100) {
        alerts.push({
          id: 'syllabus-matrix-complete',
          severity: 'success',
          category: 'syllabus',
          title: 'Syllabus 100% mastered',
          message: 'All syllabus Theory and Practice milestones are checked off. Focus on mock revisions!',
          actionLabel: 'View Syllabus',
          actionView: 'syllabus',
        });
      } else {
        const subjectList = Object.values(matrix.subjectStats).filter((s) => s.totalChapters > 0);
        if (matrix.theoryPct - matrix.practicePct >= 20) {
          const biggestGapSub = [...subjectList].sort(
            (a, b) => (b.theoryPct - b.practicePct) - (a.theoryPct - a.practicePct),
          )[0];
          alerts.push({
            id: 'syllabus-practice-gap',
            severity: 'warning',
            category: 'practice_gap',
            title: 'Theory–Practice gap',
            message: `Theory is ${matrix.theoryPct}% vs ${matrix.practicePct}% Practice${biggestGapSub ? ` (widest in ${biggestGapSub.name})` : ''}. Shift into question practice!`,
            actionLabel: 'Open Syllabus',
            actionView: 'syllabus',
          });
        }

        if (subjectList.length >= 2) {
          const sortedByMastery = [...subjectList].sort(
            (a, b) => a.completionPct - b.completionPct,
          );
          const lowestSub = sortedByMastery[0];
          const highestSub = sortedByMastery[sortedByMastery.length - 1];
          if (highestSub.completionPct - lowestSub.completionPct >= 25) {
            alerts.push({
              id: `syllabus-lag-${lowestSub.name.toLowerCase()}`,
              severity: 'info',
              category: 'syllabus',
              title: `${lowestSub.name} syllabus lagging`,
              message: `${lowestSub.name} is at ${lowestSub.completionPct}% mastery while ${highestSub.name} leads at ${highestSub.completionPct}%.`,
              actionLabel: 'Open Syllabus',
              actionView: 'syllabus',
            });
          }
        }
      }
    }
  }

  // 8. Enrolled subjects with zero logged sessions
  if (context?.profileSubjects && context.profileSubjects.length > 0 && logs.length > 0) {
    const loggedSet = new Set(stats.map((s) => s.subject.toLowerCase()));
    const untouched = context.profileSubjects.filter(
      (subj) => normalizeSubject(subj) && !loggedSet.has(normalizeSubject(subj).toLowerCase()),
    );
    if (untouched.length > 0) {
      const sampleNames = untouched.slice(0, 2).join(', ');
      const suffix = untouched.length > 2 ? ` (+${untouched.length - 2} more)` : '';
      alerts.push({
        id: 'untouched-subjects',
        severity: 'info',
        category: 'balance',
        title: `${untouched.length} ${untouched.length === 1 ? 'subject' : 'subjects'} unlogged`,
        message: `${sampleNames}${suffix} ${untouched.length === 1 ? 'has' : 'have'} 0 logged minutes so far.`,
        actionLabel: `Start ${untouched[0]}`,
        actionView: 'study',
        actionSubject: untouched[0],
      });
    }
  }

  // 9. Weekly single-subject over-concentration check (>= 70% of 7-day time on >= 3h week)
  if (progress.totalMinutesLast7Days >= 180) {
    const weeklyLogs = logs.filter((l) => isWithinRolling7Days(l.date, todayISO));
    const perSub7d = new Map<string, { label: string; mins: number }>();
    for (const l of weeklyLogs) {
      const cleaned = normalizeSubject(l.subject);
      const k = cleaned.toLowerCase();
      const prev = perSub7d.get(k);
      perSub7d.set(k, { label: prev?.label ?? cleaned, mins: (prev?.mins ?? 0) + l.minutes });
    }
    if (perSub7d.size >= 2) {
      const top = Array.from(perSub7d.values()).sort((a, b) => b.mins - a.mins)[0];
      const sharePct = Math.round((top.mins / progress.totalMinutesLast7Days) * 100);
      if (sharePct >= 70) {
        alerts.push({
          id: 'weekly-subject-skew',
          severity: 'info',
          category: 'balance',
          title: 'Subject balance check',
          message: `${top.label} accounts for ${sharePct}% of your last 7 days (${formatDuration(top.mins)}). Rotate another subject next.`,
          actionLabel: 'Start Study',
          actionView: 'study',
        });
      }
    }
  }

  // 10. High-priority syllabus revision alert (Target Tracker items)
  if (syllabusItems && syllabusItems.length > 0) {
    const summary = computeSyllabusSummary(syllabusItems, logs, todayISO);
    if (summary.highPriorityTopics.length > 0) {
      const top = summary.highPriorityTopics[0];
      alerts.push({
        id: 'syllabus-priority',
        severity: 'warning',
        category: 'syllabus',
        title: 'Priority revision due',
        message: `${summary.highPriorityTopics.length} target ${summary.highPriorityTopics.length === 1 ? 'topic needs' : 'topics need'} attention — start with "${top.topic}" (${top.subject}).`,
        actionLabel: `Study ${top.subject}`,
        actionView: 'study',
        actionSubject: top.subject,
      });
    }
  }

  const severityRank: Record<SmartAlert['severity'], number> = {
    warning: 0,
    info: 1,
    success: 2,
  };
  return alerts.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);
}

function escapeCSVCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return /[",\r\n]/.test(safe) ? `"${safe}"` : safe;
}

/**
 * Serializes study logs to a clean, spreadsheet-safe CSV string.
 */
export function serializeLogsToCSV(logs: StudyLog[]): string {
  const header = 'Date,Subject,Minutes,Duration,Confidence,ConfidenceLabel';
  const rows = logs.map((log) =>
    [
      escapeCSVCell(log.date),
      escapeCSVCell(log.subject),
      String(log.minutes),
      escapeCSVCell(formatDuration(log.minutes)),
      String(log.confidence),
      escapeCSVCell(CONFIDENCE_LABELS[log.confidence]),
    ].join(','),
  );
  return [header, ...rows].join('\r\n');
}
