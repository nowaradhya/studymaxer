export type ConfidenceLevel = 1 | 2 | 3 | 4 | 5;
export type AppMode = 'main' | 'sample';

export interface StudentProfile {
  name: string;
  className: string;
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

export interface StudyEntryDraft {
  date: string;
  subject: string;
  minutes: string;
  confidence: number | null;
}

export interface ValidationErrors {
  date?: string;
  subject?: string;
  minutes?: string;
  confidence?: string;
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

export type AlertSeverity = 'warning' | 'info' | 'success';
export type AlertCategory = 'inactivity' | 'goal' | 'confidence' | 'empty';

export interface SmartAlert {
  id: string;
  severity: AlertSeverity;
  category: AlertCategory;
  title: string;
  message: string;
}

export interface PersistedState {
  version: 1;
  hasInitialized: boolean;
  profile: StudentProfile | null;
  weeklyGoalHours: number;
  logs: StudyLog[];
}
