import type {
  ConfidenceLevel,
  StudyEntryDraft,
  SyllabusDraft,
  SyllabusStatus,
  SyllabusValidationErrors,
  ValidationErrors,
} from '../types/study';
import { isValidISODate } from './dateUtils';

export const SYLLABUS_STATUSES: readonly SyllabusStatus[] = [
  'Not Started',
  'In Progress',
  'Needs Revision',
  'Mastered',
] as const;

export const PRESET_SUBJECTS = [
  'Maths',
  'Science',
  'English',
  'History',
  'Computer Science',
] as const;

export const CONFIDENCE_LABELS: Record<ConfidenceLevel, string> = {
  1: 'Struggling',
  2: 'Shaky',
  3: 'Okay',
  4: 'Solid',
  5: 'Mastered',
};

export function normalizeSubject(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

/**
 * Flags obvious multi-subject lists (e.g. "Maths, Science" or "Physics + Chemistry")
 * while keeping legitimate single subjects such as "C++" or "Computer Science" valid.
 */
export function hasMultipleSubjectsPattern(raw: string): boolean {
  const cleaned = normalizeSubject(raw);
  if (!cleaned) return false;
  if (/[,;]/.test(cleaned)) return true;
  if (/\s+\+\s+|\s+&\s+|\s+\/\s+|\s+and\s+/i.test(cleaned)) return true;
  return false;
}

export function validateStudyEntryInput(draft: StudyEntryDraft): {
  isValid: boolean;
  errors: ValidationErrors;
  parsed?: {
    date: string;
    subject: string;
    minutes: number;
    confidence: ConfidenceLevel;
  };
} {
  const errors: ValidationErrors = {};

  const trimmedDate = draft.date.trim();
  if (!trimmedDate) {
    errors.date = 'Please choose a study date (YYYY-MM-DD).';
  } else if (!isValidISODate(trimmedDate)) {
    errors.date = 'Enter a valid calendar date in YYYY-MM-DD format.';
  }

  const normalizedSubject = normalizeSubject(draft.subject);
  if (!normalizedSubject) {
    errors.subject = 'Please select or enter a subject name.';
  } else if (normalizedSubject.length > 60) {
    errors.subject = 'Subject name must be 60 characters or fewer.';
  }

  const rawMinutes = draft.minutes.trim();
  const parsedMinutes = Number(rawMinutes);
  if (!rawMinutes) {
    errors.minutes = 'Please enter minutes studied.';
  } else if (!Number.isFinite(parsedMinutes) || parsedMinutes <= 0) {
    errors.minutes = 'Minutes studied must be a positive number greater than 0.';
  } else if (parsedMinutes > 1440) {
    errors.minutes = 'A single session cannot exceed 1,440 minutes (24 hours).';
  }

  const conf = draft.confidence;
  if (conf === null || conf === undefined || !Number.isInteger(conf) || conf < 1 || conf > 5) {
    errors.confidence = 'Please rate your confidence from 1 to 5.';
  }

  const isValid = Object.keys(errors).length === 0;
  if (!isValid) {
    return { isValid: false, errors };
  }

  return {
    isValid: true,
    errors,
    parsed: {
      date: trimmedDate,
      subject: normalizedSubject,
      minutes: Math.round(parsedMinutes * 100) / 100,
      confidence: conf as ConfidenceLevel,
    },
  };
}

export const DEFAULT_DAILY_GOAL_HOURS = 3;

export function deriveWeeklyGoalFromDaily(dailyHours: number): number {
  return Math.round(dailyHours * 7 * 100) / 100;
}

export function validateDailyGoalInput(raw: string): {
  isValid: boolean;
  error?: string;
  value?: number;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { isValid: false, error: 'Daily study goal cannot be empty.' };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num <= 0) {
    return { isValid: false, error: 'Daily goal must be greater than 0 hours.' };
  }
  if (num > 24) {
    return { isValid: false, error: 'Daily study goal cannot exceed 24 hours.' };
  }
  return {
    isValid: true,
    value: Math.round(num * 100) / 100,
  };
}

export function validateWeeklyGoalInput(raw: string): {
  isValid: boolean;
  error?: string;
  value?: number;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { isValid: false, error: 'Weekly goal cannot be empty.' };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num <= 0) {
    return { isValid: false, error: 'Weekly goal must be greater than 0 hours.' };
  }
  if (num > 168) {
    return { isValid: false, error: 'Weekly goal cannot exceed 168 hours (total hours in a week).' };
  }
  return {
    isValid: true,
    value: Math.round(num * 100) / 100,
  };
}

export function validateProfileInput(rawName: string, rawClass: string): {
  isValid: boolean;
  errors: { name?: string; className?: string };
  parsed?: { name: string; className: string };
} {
  const errors: { name?: string; className?: string } = {};
  const name = normalizeSubject(rawName);
  const className = normalizeSubject(rawClass) || 'General';

  if (!name) {
    errors.name = 'Please enter your name.';
  } else if (name.length > 40) {
    errors.name = 'Name must be 40 characters or fewer.';
  }

  if (className.length > 40) {
    errors.className = 'Class / exam must be 40 characters or fewer.';
  }

  if (Object.keys(errors).length > 0) {
    return { isValid: false, errors };
  }

  return {
    isValid: true,
    errors,
    parsed: { name, className },
  };
}

export function validateSyllabusItemInput(draft: SyllabusDraft): {
  isValid: boolean;
  errors: SyllabusValidationErrors;
  parsed?: {
    subject: string;
    topic: string;
    status: SyllabusStatus;
    targetDate?: string;
  };
} {
  const errors: SyllabusValidationErrors = {};
  const subject = normalizeSubject(draft.subject);
  const topic = normalizeSubject(draft.topic);
  const targetDate = draft.targetDate.trim();

  if (!subject) {
    errors.subject = 'Please select or enter a subject.';
  } else if (subject.length > 60) {
    errors.subject = 'Subject must be 60 characters or fewer.';
  }

  if (!topic) {
    errors.topic = 'Please enter a topic or chapter name.';
  } else if (topic.length > 100) {
    errors.topic = 'Topic name must be 100 characters or fewer.';
  }

  if (!SYLLABUS_STATUSES.includes(draft.status)) {
    errors.status = 'Choose a valid syllabus status.';
  }

  if (targetDate && !isValidISODate(targetDate)) {
    errors.targetDate = 'Enter a valid target date (YYYY-MM-DD).';
  }

  if (Object.keys(errors).length > 0) {
    return { isValid: false, errors };
  }

  return {
    isValid: true,
    errors,
    parsed: {
      subject,
      topic,
      status: draft.status,
      targetDate: targetDate || undefined,
    },
  };
}

export function validateTargetGoalInput(rawDate: string, rawHours: string): {
  isValid: boolean;
  errors: { targetDate?: string; targetTotalHours?: string };
  parsed?: { targetDate: string; targetTotalHours: number };
} {
  const errors: { targetDate?: string; targetTotalHours?: string } = {};
  const trimmedDate = rawDate.trim();
  const trimmedHours = rawHours.trim();

  if (!trimmedDate) {
    errors.targetDate = 'Please select a target date.';
  } else if (!isValidISODate(trimmedDate)) {
    errors.targetDate = 'Enter a valid calendar date (YYYY-MM-DD).';
  }

  const hours = Number(trimmedHours);
  if (!trimmedHours) {
    errors.targetTotalHours = 'Please enter target total hours.';
  } else if (!Number.isFinite(hours) || hours <= 0) {
    errors.targetTotalHours = 'Target hours must be greater than 0.';
  } else if (hours > 2000) {
    errors.targetTotalHours = 'Target hours must be 2,000 or fewer.';
  }

  if (Object.keys(errors).length > 0) {
    return { isValid: false, errors };
  }

  return {
    isValid: true,
    errors,
    parsed: {
      targetDate: trimmedDate,
      targetTotalHours: Math.round(hours * 100) / 100,
    },
  };
}
