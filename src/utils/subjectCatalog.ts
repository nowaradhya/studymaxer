import type { StreamOption } from '../types/study';
import { normalizeSubject } from './validation';

export const STREAM_OPTIONS: readonly StreamOption[] = [
  'Science (PCM)',
  'Science (PCB)',
  'Commerce',
  'Humanities / Arts',
] as const;

export const STREAM_SUBJECTS: Record<StreamOption, readonly string[]> = {
  'Science (PCM)': ['Physics', 'Chemistry', 'Maths', 'English', 'Computer Science'],
  'Science (PCB)': ['Physics', 'Chemistry', 'Biology', 'English', 'Physical Education'],
  Commerce: ['Accountancy', 'Business Studies', 'Economics', 'Maths', 'English'],
  'Humanities / Arts': ['History', 'Political Science', 'Geography', 'Economics', 'English'],
};

export interface ExamPreset {
  id: string;
  label: string;
  keywords: readonly string[];
  subjects: readonly string[];
}

export const POPULAR_EXAM_PRESETS: readonly ExamPreset[] = [
  {
    id: 'jee',
    label: 'JEE',
    keywords: ['jee', 'iit', 'jee main', 'jee advanced'],
    subjects: ['Physics', 'Chemistry', 'Maths'],
  },
  {
    id: 'neet',
    label: 'NEET',
    keywords: ['neet', 'mbbs', 'aiims'],
    subjects: ['Physics', 'Chemistry', 'Biology'],
  },
  {
    id: 'upsc',
    label: 'UPSC',
    keywords: ['upsc', 'ias', 'ips', 'civil services', 'cse'],
    subjects: ['History', 'Polity', 'Geography', 'Economy', 'Current Affairs', 'CSAT'],
  },
  {
    id: 'cuet',
    label: 'CUET',
    keywords: ['cuet'],
    subjects: ['English', 'General Test', 'Domain 1', 'Domain 2', 'Domain 3'],
  },
  {
    id: 'ssc',
    label: 'SSC / Banking',
    keywords: ['ssc', 'cgl', 'chsl', 'bank', 'banking', 'ibps', 'sbi'],
    subjects: ['Quantitative Aptitude', 'Reasoning', 'English', 'General Awareness'],
  },
  {
    id: 'gate',
    label: 'GATE / B.Tech',
    keywords: ['gate', 'b.tech', 'btech', 'computer engineering'],
    subjects: ['DSA', 'Operating Systems', 'DBMS', 'Computer Networks', 'Engineering Maths'],
  },
  {
    id: 'cat',
    label: 'CAT / MBA',
    keywords: ['cat', 'mba', 'xat'],
    subjects: ['VARC', 'DILR', 'Quantitative Aptitude'],
  },
  {
    id: 'ca',
    label: 'CA Foundation',
    keywords: ['ca', 'ca foundation', 'ca inter', 'chartered'],
    subjects: ['Accounting', 'Business Laws', 'Quantitative Aptitude', 'Business Economics'],
  },
  {
    id: 'clat',
    label: 'CLAT',
    keywords: ['clat', 'law'],
    subjects: ['Legal Reasoning', 'Logical Reasoning', 'English', 'Current Affairs'],
  },
];

export const QUICK_STARTER_SUBJECTS = [
  'Maths',
  'Science',
  'English',
  'History',
  'Computer Science',
] as const;

export const CLASS_QUICK_CHIPS = [
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
  'JEE',
  'NEET',
  'UPSC',
  'GATE / B.Tech',
  'SSC / Banking',
] as const;

export type TrackMatchKind = 'school_1_10' | 'school_11_12' | 'exam' | 'custom';

export interface ResolvedTrack {
  kind: TrackMatchKind;
  displayLabel: string;
  requiresStream: boolean;
  defaultStream?: StreamOption;
  suggestedSubjects: string[];
}

function parseSchoolGrade(raw: string): number | null {
  const lower = raw.trim().toLowerCase();
  if (!lower) return null;

  // Matches "10", "10th", "class 10", "grade 8", "std 5", "1st", "2nd", "3rd", "12th"
  const match = /^(?:class|grade|std)?\s*(\d{1,2})(?:st|nd|rd|th)?$/i.exec(lower);
  if (!match) return null;

  const num = Number(match[1]);
  if (!Number.isInteger(num) || num < 1 || num > 12) return null;
  return num;
}

/**
 * Resolves a class, grade, or target exam string into smart subject suggestions:
 * - Class 1–10: grade-appropriate school subjects
 * - Class 11–12: prompts for stream (PCM, PCB, Commerce, Humanities / Arts)
 * - Popular exams (JEE, NEET, UPSC, CUET, SSC, GATE, CAT, CA, CLAT): exam subjects
 * - Unknown / empty: custom track where the student adds their own subjects freely
 */
export function resolveTrackSuggestions(
  rawClassOrExam: string,
  selectedStream?: StreamOption,
): ResolvedTrack {
  const cleaned = normalizeSubject(rawClassOrExam);
  const grade = parseSchoolGrade(cleaned);

  if (grade !== null) {
    if (grade <= 5) {
      return {
        kind: 'school_1_10',
        displayLabel: `Class ${grade}`,
        requiresStream: false,
        suggestedSubjects: ['Maths', 'English', 'EVS / Science', 'Hindi', 'Computer Basics'],
      };
    }
    if (grade <= 8) {
      return {
        kind: 'school_1_10',
        displayLabel: `Class ${grade}`,
        requiresStream: false,
        suggestedSubjects: [
          'Maths',
          'Science',
          'English',
          'Social Science',
          'Hindi',
          'Computer Science',
        ],
      };
    }
    if (grade <= 10) {
      return {
        kind: 'school_1_10',
        displayLabel: `Class ${grade}`,
        requiresStream: false,
        suggestedSubjects: [
          'Maths',
          'Science',
          'English',
          'Social Science',
          'Hindi',
          'Computer Applications',
        ],
      };
    }

    // Class 11 or 12 -> stream-based subjects
    const stream = selectedStream ?? 'Science (PCM)';
    return {
      kind: 'school_11_12',
      displayLabel: `Class ${grade}`,
      requiresStream: true,
      defaultStream: stream,
      suggestedSubjects: [...STREAM_SUBJECTS[stream]],
    };
  }

  const lower = cleaned.toLowerCase();
  if (lower) {
    for (const exam of POPULAR_EXAM_PRESETS) {
      if (
        exam.label.toLowerCase() === lower ||
        exam.keywords.some((kw) => lower === kw || lower.includes(kw))
      ) {
        return {
          kind: 'exam',
          displayLabel: exam.label,
          requiresStream: false,
          suggestedSubjects: [...exam.subjects],
        };
      }
    }
  }

  return {
    kind: 'custom',
    displayLabel: cleaned || 'Custom Track',
    requiresStream: false,
    suggestedSubjects: [],
  };
}
