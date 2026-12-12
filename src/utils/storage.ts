import type { AppMode, PersistedState, StudentProfile, StudyLog } from '../types/study';
import { addDaysISO, getLocalISODate, isValidISODate } from './dateUtils';
import { normalizeSubject } from './validation';

export const MAIN_STORAGE_KEY = 'studymaxer_main_state_v1';
export const SAMPLE_STORAGE_KEY = 'studymaxer_sample_state_v1';
export const DEFAULT_WEEKLY_GOAL_HOURS = 10;

export function getStorageKey(mode: AppMode): string {
  return mode === 'sample' ? SAMPLE_STORAGE_KEY : MAIN_STORAGE_KEY;
}

/**
 * Generates clean, clearly labeled fictional sample study logs anchored relative to `todayISO`
 * for the /sample experience:
 * - Rolling 7-day progress (300 mins = 5 hours of 10h goal -> 5 hours short)
 * - Science last studied 3 days ago (triggers date-based inactivity alert immediately)
 * - History as weakest confidence subject (avg 1.5/5, min 1/5)
 * - One older entry outside the 7-day rolling window
 */
export function createSampleLogs(todayISO: string = getLocalISODate()): StudyLog[] {
  const now = Date.now();
  return [
    {
      id: 'sample-1',
      date: todayISO,
      subject: 'Computer Science',
      minutes: 90,
      confidence: 5,
      createdAt: now - 1000 * 60 * 60,
      isSample: true,
    },
    {
      id: 'sample-2',
      date: addDaysISO(todayISO, -1),
      subject: 'Maths',
      minutes: 60,
      confidence: 4,
      createdAt: now - 1000 * 60 * 60 * 24,
      isSample: true,
    },
    {
      id: 'sample-3',
      date: addDaysISO(todayISO, -1),
      subject: 'English',
      minutes: 45,
      confidence: 4,
      createdAt: now - 1000 * 60 * 60 * 28,
      isSample: true,
    },
    {
      id: 'sample-4',
      date: addDaysISO(todayISO, -2),
      subject: 'History',
      minutes: 45,
      confidence: 1,
      createdAt: now - 1000 * 60 * 60 * 48,
      isSample: true,
    },
    {
      id: 'sample-5',
      date: addDaysISO(todayISO, -3),
      subject: 'Science',
      minutes: 60,
      confidence: 3,
      createdAt: now - 1000 * 60 * 60 * 72,
      isSample: true,
    },
    {
      id: 'sample-6',
      date: addDaysISO(todayISO, -9),
      subject: 'History',
      minutes: 40,
      confidence: 2,
      createdAt: now - 1000 * 60 * 60 * 216,
      isSample: true,
    },
  ];
}

function isValidPersistedLog(item: unknown): item is StudyLog {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.date === 'string' &&
    isValidISODate(candidate.date) &&
    typeof candidate.subject === 'string' &&
    normalizeSubject(candidate.subject).length > 0 &&
    typeof candidate.minutes === 'number' &&
    Number.isFinite(candidate.minutes) &&
    candidate.minutes > 0 &&
    typeof candidate.confidence === 'number' &&
    Number.isInteger(candidate.confidence) &&
    candidate.confidence >= 1 &&
    candidate.confidence <= 5 &&
    typeof candidate.createdAt === 'number' &&
    Number.isFinite(candidate.createdAt)
  );
}

function isValidProfile(item: unknown): item is StudentProfile {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.name === 'string' &&
    normalizeSubject(candidate.name).length > 0 &&
    typeof candidate.className === 'string' &&
    normalizeSubject(candidate.className).length > 0
  );
}

export function createInitialState(
  mode: AppMode,
  todayISO: string = getLocalISODate(),
): PersistedState {
  if (mode === 'sample') {
    return {
      version: 1,
      hasInitialized: true,
      profile: null,
      weeklyGoalHours: DEFAULT_WEEKLY_GOAL_HOURS,
      logs: createSampleLogs(todayISO),
    };
  }
  return {
    version: 1,
    hasInitialized: true,
    profile: null,
    weeklyGoalHours: DEFAULT_WEEKLY_GOAL_HOURS,
    logs: [],
  };
}

/**
 * Loads persisted state from localStorage for the requested route mode ('main' vs 'sample').
 * - Main mode (/): clean personal workspace starting on Name + Class login (zero credentials).
 * - Sample mode (/sample): starts on Name + Class login pre-seeded with fictional sample data.
 */
export function loadPlannerState(
  mode: AppMode,
  todayISO: string = getLocalISODate(),
): PersistedState {
  const key = getStorageKey(mode);
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      const initial = createInitialState(mode, todayISO);
      savePlannerState(mode, initial);
      return initial;
    }

    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const validGoal =
      typeof parsed.weeklyGoalHours === 'number' &&
      Number.isFinite(parsed.weeklyGoalHours) &&
      parsed.weeklyGoalHours > 0 &&
      parsed.weeklyGoalHours <= 168
        ? parsed.weeklyGoalHours
        : DEFAULT_WEEKLY_GOAL_HOURS;

    const validLogs = Array.isArray(parsed.logs)
      ? parsed.logs.filter(isValidPersistedLog)
      : [];

    const validProfile = isValidProfile(parsed.profile) ? parsed.profile : null;

    return {
      version: 1,
      hasInitialized: true,
      profile: validProfile,
      weeklyGoalHours: validGoal,
      logs: validLogs,
    };
  } catch {
    const fallback = createInitialState(mode, todayISO);
    savePlannerState(mode, fallback);
    return fallback;
  }
}

export function savePlannerState(mode: AppMode, state: PersistedState): void {
  try {
    window.localStorage.setItem(getStorageKey(mode), JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode restrictions gracefully
  }
}
