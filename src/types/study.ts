export type ConfidenceLevel = 1 | 2 | 3 | 4 | 5;
export type AppMode = 'main' | 'sample';
export type AppRoute = 'landing' | 'app' | 'sample' | 'demo';
export type AppView = 'overview' | 'study' | 'target' | 'syllabus' | 'log' | 'history';

export type StreamOption =
  | 'Science (PCM)'
  | 'Science (PCB)'
  | 'Commerce'
  | 'Humanities / Arts';

export type SyllabusStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Needs Revision'
  | 'Mastered';

export interface StudentProfile {
  name: string;
  className: string;
  stream?: StreamOption;
  subjects: string[];
  avatarDataUrl?: string;
  dailyGoalHours?: number;
}

export interface StudyLog {
  id: string;
  date: string; // YYYY-MM-DD (local calendar date)
  subject: string;
  minutes: number; // positive finite number (> 0)
  confidence: ConfidenceLevel;
  createdAt: number; // epoch ms for deterministic newest-first tie-breaking
  isSample?: boolean;
}

export interface SyllabusItem {
  id: string;
  subject: string;
  topic: string;
  status: SyllabusStatus;
  targetDate?: string; // optional YYYY-MM-DD
  createdAt: number;
  updatedAt: number;
  isSample?: boolean;
}

export interface TargetGoal {
  targetTitle?: string;
  targetDate: string; // YYYY-MM-DD or '' when unset
  targetTime?: string; // HH:mm optional (defaults to 09:00)
  targetTotalHours: number; // positive finite number (> 0) or 0 when unset
}

export interface SyllabusTopic {
  id: string;
  title: string;
  theoryDone: boolean;
  practiceDone: boolean;
}

export interface SyllabusChapter {
  id: string;
  title: string;
  theoryDone: boolean;
  practiceDone: boolean;
  topics: SyllabusTopic[];
  isSample?: boolean;
}

export interface SyllabusSubject {
  id: string;
  name: string;
  chapters: SyllabusChapter[];
}

export interface SyllabusSubjectMetric {
  subjectId: string;
  name: string;
  totalChapters: number;
  masteredChapters: number;
  totalMilestones: number;
  completedMilestones: number;
  completionPct: number;
  theoryPct: number;
  practicePct: number;
}

export interface SyllabusMatrixMetrics {
  totalSubjects: number;
  totalChapters: number;
  completedChapters: number;
  fullTheoryChapters: number;
  fullPracticeChapters: number;
  totalSubtopics: number;
  doneSubtopics: number;
  doneSubtopicTheory: number;
  doneSubtopicPractice: number;
  totalTheoryUnits: number;
  completedTheoryUnits: number;
  totalPracticeUnits: number;
  completedPracticeUnits: number;
  totalMilestones: number;
  completedMilestones: number;
  masterPct: number;
  theoryPct: number;
  practicePct: number;
  subjectStats: Record<string, SyllabusSubjectMetric>;
}

export interface StudyEntryDraft {
  date: string;
  subject: string;
  minutes: string;
  confidence: number | null;
}

export interface SyllabusDraft {
  subject: string;
  topic: string;
  status: SyllabusStatus;
  targetDate: string;
}

export interface ValidationErrors {
  date?: string;
  subject?: string;
  minutes?: string;
  confidence?: string;
}

export interface SyllabusValidationErrors {
  subject?: string;
  topic?: string;
  status?: string;
  targetDate?: string;
}

export interface StudyFilters {
  subject: string; // 'ALL' or subject name
  fromDate: string; // '' or YYYY-MM-DD
  toDate: string; // '' or YYYY-MM-DD
  query: string;
}

export interface SubjectStats {
  subject: string;
  totalMinutes: number;
  last7DaysMinutes: number;
  sessionCount: number;
  averageConfidence: number;
  lowestConfidence: ConfidenceLevel;
  latestDate: string;
}

export interface WeeklyProgress {
  totalMinutesLast7Days: number;
  totalHoursLast7Days: number;
  goalHours: number;
  remainingHours: number;
  percentComplete: number;
  clampedPercent: number;
  sessionsLast7Days: number;
  windowStartISO: string;
  windowEndISO: string;
}

export interface SyllabusItemReadiness extends SyllabusItem {
  readinessPercent: number;
  subjectAverageConfidence: number | null;
  subjectLastStudiedDate: string | null;
  isHighPriorityRevision: boolean;
  priorityReasons: string[];
}

export interface SubjectReadinessSummary {
  subject: string;
  totalTopics: number;
  masteredCount: number;
  highPriorityCount: number;
  readinessPercent: number;
  averageConfidence: number | null;
}

export interface SyllabusSummary {
  overallReadinessPercent: number;
  totalTopics: number;
  masteredCount: number;
  highPriorityTopics: SyllabusItemReadiness[];
  itemsWithReadiness: SyllabusItemReadiness[];
  perSubject: SubjectReadinessSummary[];
}

export interface BurnRateMetrics {
  isConfigured: boolean;
  targetDate: string;
  targetTotalHours: number;
  completedHours: number;
  remainingHours: number;
  daysRemaining: number;
  requiredHoursPerDay: number | null;
  requiredMinutesPerDay: number | null;
  status: 'unset' | 'completed' | 'past_due' | 'due_today' | 'on_track';
  summaryMessage: string;
}

export interface StreakMetrics {
  currentStreak: number;
  bestStreak: number;
  studiedToday: boolean;
  streakAtRisk: boolean;
  lastStudyDate: string | null;
  explanation: string;
}

export type AlertSeverity = 'warning' | 'info' | 'success';
export type AlertCategory =
  | 'inactivity'
  | 'daily'
  | 'streak'
  | 'goal'
  | 'confidence'
  | 'empty'
  | 'burn_rate'
  | 'syllabus'
  | 'practice_gap'
  | 'balance';

export interface SmartAlert {
  id: string;
  severity: AlertSeverity;
  category: AlertCategory;
  title: string;
  message: string;
  actionLabel?: string;
  actionView?: AppView;
  actionSubject?: string;
}

export interface AlertEngineContext {
  profileSubjects?: string[];
  dailyGoalHours?: number;
  className?: string;
  syllabusSubjects?: SyllabusSubject[];
}

export interface PersistedUiState {
  activeView?: AppView;
  syllabusAccordionState?: Record<string, boolean>;
  syllabusActiveSubjectId?: string;
  syllabusSearchQuery?: string;
  historyFilters?: StudyFilters;
  targetViewFilter?: 'all' | 'priority';
  chartScope?: 'all' | '7d';
}

export interface PersistedState {
  version: 1;
  hasInitialized: boolean;
  profile: StudentProfile | null;
  weeklyGoalHours: number;
  logs: StudyLog[];
  syllabusItems: SyllabusItem[];
  syllabusSubjects: SyllabusSubject[];
  targetGoal: TargetGoal | null;
  uiState?: PersistedUiState;
}
