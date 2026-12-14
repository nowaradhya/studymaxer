import type {
  AppMode,
  AppView,
  PersistedState,
  PersistedUiState,
  StreamOption,
  StudentProfile,
  StudyFilters,
  StudyLog,
  SyllabusChapter,
  SyllabusItem,
  SyllabusStatus,
  SyllabusSubject,
  SyllabusTopic,
  TargetGoal,
} from '../types/study';
import { addDaysISO, getLocalISODate, isValidISODate } from './dateUtils';
import {
  DEFAULT_DAILY_GOAL_HOURS,
  PRESET_SUBJECTS,
  normalizeSubject,
  SYLLABUS_STATUSES,
} from './validation';

export const MAIN_STORAGE_KEY = 'studymaxer_main_state_v1';
export const SAMPLE_STORAGE_KEY = 'studymaxer_sample_state_v1';
export const DEFAULT_WEEKLY_GOAL_HOURS = 10;
export { DEFAULT_DAILY_GOAL_HOURS };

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

/**
 * Generates fictional sample syllabus topics anchored relative to `todayISO`
 * to demonstrate confidence-weighted readiness and high-priority revision detection.
 */
export function createSampleSyllabusItems(todayISO: string = getLocalISODate()): SyllabusItem[] {
  const now = Date.now();
  return [
    {
      id: 'sample-topic-1',
      subject: 'History',
      topic: 'Industrial Revolution & Trade Routes',
      status: 'Needs Revision',
      targetDate: addDaysISO(todayISO, 2),
      createdAt: now - 1000 * 60 * 60 * 96,
      updatedAt: now - 1000 * 60 * 60 * 48,
      isSample: true,
    },
    {
      id: 'sample-topic-2',
      subject: 'Science',
      topic: 'Organic Reactions & Equilibrium',
      status: 'In Progress',
      targetDate: addDaysISO(todayISO, 5),
      createdAt: now - 1000 * 60 * 60 * 80,
      updatedAt: now - 1000 * 60 * 60 * 72,
      isSample: true,
    },
    {
      id: 'sample-topic-3',
      subject: 'Maths',
      topic: 'Integration & Differential Equations',
      status: 'In Progress',
      targetDate: addDaysISO(todayISO, 8),
      createdAt: now - 1000 * 60 * 60 * 70,
      updatedAt: now - 1000 * 60 * 60 * 24,
      isSample: true,
    },
    {
      id: 'sample-topic-4',
      subject: 'Computer Science',
      topic: 'Graphs, Trees & Dynamic Programming',
      status: 'Mastered',
      createdAt: now - 1000 * 60 * 60 * 60,
      updatedAt: now - 1000 * 60 * 60,
      isSample: true,
    },
    {
      id: 'sample-topic-5',
      subject: 'English',
      topic: 'Critical Essay Structure',
      status: 'Not Started',
      targetDate: addDaysISO(todayISO, 10),
      createdAt: now - 1000 * 60 * 60 * 50,
      updatedAt: now - 1000 * 60 * 60 * 50,
      isSample: true,
    },
  ];
}

export function createSampleTargetGoal(todayISO: string = getLocalISODate()): TargetGoal {
  return {
    targetTitle: 'Term Assessment Milestone',
    targetDate: addDaysISO(todayISO, 14),
    targetTime: '09:00',
    targetTotalHours: 20,
  };
}

export function createSampleSyllabusSubjects(): SyllabusSubject[] {
  return [
    {
      id: 'subj-sample-maths',
      name: 'Maths',
      chapters: [
        {
          id: 'ch-sample-maths-1',
          title: 'Quadratic Equations & Roots',
          theoryDone: true,
          practiceDone: true,
          topics: [],
          isSample: true,
        },
        {
          id: 'ch-sample-maths-2',
          title: 'Trigonometric Identities',
          theoryDone: true,
          practiceDone: false,
          topics: [
            {
              id: 'top-sample-trig-1',
              title: 'Angle Sum & Double-Angle Formulas',
              theoryDone: true,
              practiceDone: true,
            },
            {
              id: 'top-sample-trig-2',
              title: 'Heights & Distances Word Problems',
              theoryDone: true,
              practiceDone: false,
            },
          ],
          isSample: true,
        },
      ],
    },
    {
      id: 'subj-sample-science',
      name: 'Science',
      chapters: [
        {
          id: 'ch-sample-sci-1',
          title: 'Chemical Equilibrium & Kinetics',
          theoryDone: true,
          practiceDone: false,
          topics: [],
          isSample: true,
        },
        {
          id: 'ch-sample-sci-2',
          title: 'Current Electricity & Ohm’s Law',
          theoryDone: false,
          practiceDone: false,
          topics: [],
          isSample: true,
        },
      ],
    },
    {
      id: 'subj-sample-cs',
      name: 'Computer Science',
      chapters: [
        {
          id: 'ch-sample-cs-1',
          title: 'Recursion & Backtracking',
          theoryDone: true,
          practiceDone: true,
          topics: [],
          isSample: true,
        },
      ],
    },
    {
      id: 'subj-sample-history',
      name: 'History',
      chapters: [
        {
          id: 'ch-sample-hist-1',
          title: 'World History Timelines & Treaties',
          theoryDone: false,
          practiceDone: false,
          topics: [],
          isSample: true,
        },
      ],
    },
    {
      id: 'subj-sample-eng',
      name: 'English',
      chapters: [
        {
          id: 'ch-sample-eng-1',
          title: 'Analytical Reading & Essay Structure',
          theoryDone: true,
          practiceDone: false,
          topics: [],
          isSample: true,
        },
      ],
    },
  ];
}

export function buildEmptySyllabusSubjectsFromList(subjects: string[]): SyllabusSubject[] {
  return subjects.map((name, index) => ({
    id: `subj_${index + 1}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name: normalizeSubject(name),
    chapters: [],
  }));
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

function isValidSyllabusItem(item: unknown): item is SyllabusItem {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  const validTarget =
    candidate.targetDate === undefined ||
    candidate.targetDate === '' ||
    (typeof candidate.targetDate === 'string' && isValidISODate(candidate.targetDate));
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.subject === 'string' &&
    normalizeSubject(candidate.subject).length > 0 &&
    typeof candidate.topic === 'string' &&
    normalizeSubject(candidate.topic).length > 0 &&
    typeof candidate.status === 'string' &&
    SYLLABUS_STATUSES.includes(candidate.status as SyllabusStatus) &&
    validTarget &&
    typeof candidate.createdAt === 'number' &&
    Number.isFinite(candidate.createdAt) &&
    typeof candidate.updatedAt === 'number' &&
    Number.isFinite(candidate.updatedAt)
  );
}

function isValidTargetGoal(item: unknown): item is TargetGoal {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  const validTime =
    candidate.targetTime === undefined ||
    (typeof candidate.targetTime === 'string' && /^\d{2}:\d{2}$/.test(candidate.targetTime));
  return (
    typeof candidate.targetDate === 'string' &&
    isValidISODate(candidate.targetDate) &&
    typeof candidate.targetTotalHours === 'number' &&
    Number.isFinite(candidate.targetTotalHours) &&
    candidate.targetTotalHours > 0 &&
    validTime
  );
}

function normalizeSyllabusTopic(item: unknown): SyllabusTopic | null {
  if (!item || typeof item !== 'object') return null;
  const t = item as Record<string, unknown>;
  if (typeof t.id !== 'string' || typeof t.title !== 'string') return null;
  const title = normalizeSubject(t.title);
  if (!title) return null;
  return {
    id: t.id,
    title,
    theoryDone: Boolean(t.theoryDone),
    practiceDone: Boolean(t.practiceDone),
  };
}

function normalizeSyllabusChapter(item: unknown): SyllabusChapter | null {
  if (!item || typeof item !== 'object') return null;
  const c = item as Record<string, unknown>;
  if (typeof c.id !== 'string' || typeof c.title !== 'string') return null;
  const title = normalizeSubject(c.title);
  if (!title) return null;
  const topics = Array.isArray(c.topics)
    ? c.topics.map(normalizeSyllabusTopic).filter((t): t is SyllabusTopic => t !== null)
    : [];
  const theoryDone =
    topics.length > 0 ? topics.every((t) => t.theoryDone) : Boolean(c.theoryDone);
  const practiceDone =
    topics.length > 0 ? topics.every((t) => t.practiceDone) : Boolean(c.practiceDone);
  return {
    id: c.id,
    title,
    theoryDone,
    practiceDone,
    topics,
    isSample: Boolean(c.isSample),
  };
}

function normalizeSyllabusSubjects(raw: unknown): SyllabusSubject[] | null {
  if (!Array.isArray(raw)) return null;
  const parsed: SyllabusSubject[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const s = item as Record<string, unknown>;
    if (typeof s.id !== 'string' || typeof s.name !== 'string') continue;
    const name = normalizeSubject(s.name);
    if (!name) continue;
    const chapters = Array.isArray(s.chapters)
      ? s.chapters
          .map(normalizeSyllabusChapter)
          .filter((ch): ch is SyllabusChapter => ch !== null)
      : [];
    parsed.push({
      id: s.id,
      name,
      chapters,
    });
  }
  return parsed;
}

const VALID_APP_VIEWS: readonly AppView[] = [
  'overview',
  'study',
  'target',
  'syllabus',
  'log',
  'history',
];

function normalizeHistoryFilters(raw: unknown): StudyFilters | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const f = raw as Record<string, unknown>;
  const subject = typeof f.subject === 'string' && f.subject.trim() ? f.subject : 'ALL';
  const fromDate =
    typeof f.fromDate === 'string' && (f.fromDate === '' || isValidISODate(f.fromDate))
      ? f.fromDate
      : '';
  const toDate =
    typeof f.toDate === 'string' && (f.toDate === '' || isValidISODate(f.toDate))
      ? f.toDate
      : '';
  const query = typeof f.query === 'string' ? f.query : '';
  return { subject, fromDate, toDate, query };
}

function normalizeUiState(raw: unknown): PersistedUiState {
  if (!raw || typeof raw !== 'object') return {};
  const u = raw as Record<string, unknown>;

  const activeView =
    typeof u.activeView === 'string' && VALID_APP_VIEWS.includes(u.activeView as AppView)
      ? (u.activeView as AppView)
      : undefined;

  let syllabusAccordionState: Record<string, boolean> | undefined;
  if (u.syllabusAccordionState && typeof u.syllabusAccordionState === 'object') {
    const cleanMap: Record<string, boolean> = {};
    for (const [key, val] of Object.entries(u.syllabusAccordionState as Record<string, unknown>)) {
      if (typeof val === 'boolean') {
        cleanMap[key] = val;
      }
    }
    syllabusAccordionState = cleanMap;
  }

  const syllabusActiveSubjectId =
    typeof u.syllabusActiveSubjectId === 'string' && u.syllabusActiveSubjectId.trim()
      ? u.syllabusActiveSubjectId
      : undefined;
  const syllabusSearchQuery =
    typeof u.syllabusSearchQuery === 'string' ? u.syllabusSearchQuery : undefined;
  const historyFilters = normalizeHistoryFilters(u.historyFilters);
  const targetViewFilter =
    u.targetViewFilter === 'all' || u.targetViewFilter === 'priority'
      ? u.targetViewFilter
      : undefined;
  const chartScope = u.chartScope === 'all' || u.chartScope === '7d' ? u.chartScope : undefined;

  return {
    activeView,
    syllabusAccordionState,
    syllabusActiveSubjectId,
    syllabusSearchQuery,
    historyFilters,
    targetViewFilter,
    chartScope,
  };
}

function normalizePersistedProfile(item: unknown): StudentProfile | null {
  if (!item || typeof item !== 'object') return null;
  const candidate = item as Record<string, unknown>;
  if (
    typeof candidate.name !== 'string' ||
    normalizeSubject(candidate.name).length === 0 ||
    typeof candidate.className !== 'string' ||
    normalizeSubject(candidate.className).length === 0
  ) {
    return null;
  }

  const subjects = Array.isArray(candidate.subjects)
    ? candidate.subjects
        .filter((s): s is string => typeof s === 'string' && normalizeSubject(s).length > 0)
        .map((s) => normalizeSubject(s))
    : [...PRESET_SUBJECTS];

  const avatarDataUrl =
    typeof candidate.avatarDataUrl === 'string' &&
    candidate.avatarDataUrl.startsWith('data:image/')
      ? candidate.avatarDataUrl
      : undefined;

  const dailyGoalHours =
    typeof candidate.dailyGoalHours === 'number' &&
    Number.isFinite(candidate.dailyGoalHours) &&
    candidate.dailyGoalHours > 0 &&
    candidate.dailyGoalHours <= 24
      ? Math.round(candidate.dailyGoalHours * 100) / 100
      : DEFAULT_DAILY_GOAL_HOURS;

  return {
    name: normalizeSubject(candidate.name),
    className: normalizeSubject(candidate.className),
    stream: typeof candidate.stream === 'string' ? (candidate.stream as StreamOption) : undefined,
    subjects: subjects.length > 0 ? subjects : [...PRESET_SUBJECTS],
    avatarDataUrl,
    dailyGoalHours,
  };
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
      syllabusItems: createSampleSyllabusItems(todayISO),
      syllabusSubjects: createSampleSyllabusSubjects(),
      targetGoal: createSampleTargetGoal(todayISO),
    };
  }
  return {
    version: 1,
    hasInitialized: true,
    profile: null,
    weeklyGoalHours: DEFAULT_WEEKLY_GOAL_HOURS,
    logs: [],
    syllabusItems: [],
    syllabusSubjects: [],
    targetGoal: null,
  };
}

/**
 * Loads persisted state from localStorage for the requested route mode ('main' vs 'sample').
 * Safely backfills syllabusItems & targetGoal if migrating from an earlier saved payload.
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

    const validSyllabus = Array.isArray(parsed.syllabusItems)
      ? parsed.syllabusItems
          .filter(isValidSyllabusItem)
          .map((item) => ({
            ...item,
            targetDate: item.targetDate || undefined,
          }))
      : mode === 'sample' && parsed.syllabusItems === undefined
        ? createSampleSyllabusItems(todayISO)
        : [];

    const validTargetGoal = isValidTargetGoal(parsed.targetGoal)
      ? parsed.targetGoal
      : mode === 'sample' && parsed.targetGoal === undefined
        ? createSampleTargetGoal(todayISO)
        : null;

    const validProfile = normalizePersistedProfile(parsed.profile);
    const parsedSyllabusSubjects = normalizeSyllabusSubjects(parsed.syllabusSubjects);
    const validSyllabusSubjects =
      parsedSyllabusSubjects !== null
        ? parsedSyllabusSubjects
        : mode === 'sample'
          ? createSampleSyllabusSubjects()
          : validProfile
            ? buildEmptySyllabusSubjectsFromList(validProfile.subjects)
            : [];

    return {
      version: 1,
      hasInitialized: true,
      profile: validProfile,
      weeklyGoalHours: validGoal,
      logs: validLogs,
      syllabusItems: validSyllabus,
      syllabusSubjects: validSyllabusSubjects,
      targetGoal: validTargetGoal,
      uiState: normalizeUiState(parsed.uiState),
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

/**
 * Checks read-only whether a signed-in main profile already exists in localStorage.
 * Used at root URL (`/`) to launch returning students directly into `/app`.
 */
export function hasPersistedMainProfile(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(MAIN_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return normalizePersistedProfile(parsed.profile) !== null;
  } catch {
    return false;
  }
}
