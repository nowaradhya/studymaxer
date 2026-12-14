import { describe, expect, it } from 'vitest';
import type { StudyLog, SyllabusItem, SyllabusSubject } from '../types/study';
import { computeDailyBalanceClock, formatStopwatchParts } from '../hooks/useStudyRoomTimer';
import {
  addDaysISO,
  diffCalendarDays,
  isValidISODate,
  isWithinRolling7Days,
} from './dateUtils';
import {
  computeBurnRate,
  computeStudyStreaks,
  computeSubjectStats,
  computeSyllabusSummary,
  computeTodayLoggedMinutes,
  computeWeeklyProgress,
  filterLogs,
  generateSmartAlerts,
  getWeakestSubject,
  serializeLogsToCSV,
  sortLogsNewestFirst,
} from './studyAnalytics';
import {
  hasMultipleSubjectsPattern,
  validateStudyEntryInput,
  validateSyllabusItemInput,
  validateTargetGoalInput,
  validateWeeklyGoalInput,
} from './validation';
import { resolveTrackSuggestions } from './subjectCatalog';

const TODAY = '2026-12-12';

describe('dateUtils', () => {
  it('validates strict YYYY-MM-DD and rejects impossible calendar dates', () => {
    expect(isValidISODate('2026-12-12')).toBe(true);
    expect(isValidISODate('2024-02-29')).toBe(true); // leap year
    expect(isValidISODate('2025-02-29')).toBe(false); // non-leap year
    expect(isValidISODate('2026-02-30')).toBe(false);
    expect(isValidISODate('2026-04-31')).toBe(false);
    expect(isValidISODate('2026-13-01')).toBe(false);
    expect(isValidISODate('12-12-2026')).toBe(false);
    expect(isValidISODate('')).toBe(false);
  });

  it('computes rolling 7-day boundaries accurately [today - 6, today]', () => {
    expect(isWithinRolling7Days(TODAY, TODAY)).toBe(true); // day 1 (today)
    expect(isWithinRolling7Days(addDaysISO(TODAY, -6), TODAY)).toBe(true); // day 7
    expect(isWithinRolling7Days(addDaysISO(TODAY, -7), TODAY)).toBe(false); // 8th day (excluded)
    expect(isWithinRolling7Days(addDaysISO(TODAY, 1), TODAY)).toBe(false); // future (excluded)
    expect(diffCalendarDays('2026-12-09', TODAY)).toBe(3);
  });
});

describe('validation', () => {
  it('accepts valid study entry inputs', () => {
    const res = validateStudyEntryInput({
      date: '2026-12-12',
      subject: '  Computer   Science ',
      minutes: '45',
      confidence: 4,
    });
    expect(res.isValid).toBe(true);
    expect(res.parsed).toEqual({
      date: '2026-12-12',
      subject: 'Computer Science',
      minutes: 45,
      confidence: 4,
    });
  });

  it('rejects blank fields, impossible dates, non-positive/NaN minutes, and bad confidence', () => {
    const res = validateStudyEntryInput({
      date: '2026-02-30',
      subject: '   ',
      minutes: '0',
      confidence: 6,
    });
    expect(res.isValid).toBe(false);
    expect(res.errors.date).toBeDefined();
    expect(res.errors.subject).toBeDefined();
    expect(res.errors.minutes).toBeDefined();
    expect(res.errors.confidence).toBeDefined();

    expect(
      validateStudyEntryInput({
        date: '2026-12-12',
        subject: 'Maths',
        minutes: '-15',
        confidence: 3,
      }).errors.minutes,
    ).toBeDefined();

    expect(
      validateStudyEntryInput({
        date: '2026-12-12',
        subject: 'Maths',
        minutes: 'abc',
        confidence: 0,
      }).isValid,
    ).toBe(false);
  });

  it('validates weekly goal bounds strictly', () => {
    expect(validateWeeklyGoalInput('10').isValid).toBe(true);
    expect(validateWeeklyGoalInput('0').isValid).toBe(false);
    expect(validateWeeklyGoalInput('-4').isValid).toBe(false);
    expect(validateWeeklyGoalInput('200').isValid).toBe(false);
    expect(validateWeeklyGoalInput('').isValid).toBe(false);
  });
});

describe('studyAnalytics', () => {
  const sampleLogs: StudyLog[] = [
    {
      id: '1',
      date: TODAY,
      subject: 'Maths',
      minutes: 120,
      confidence: 4,
      createdAt: 300,
    },
    {
      id: '2',
      date: addDaysISO(TODAY, -3),
      subject: 'Science',
      minutes: 60,
      confidence: 2,
      createdAt: 200,
    },
    {
      id: '3',
      date: addDaysISO(TODAY, -8),
      subject: 'History',
      minutes: 90,
      confidence: 1,
      createdAt: 100,
    },
  ];

  it('sorts newest-first by date then createdAt', () => {
    const sameDay: StudyLog[] = [
      { id: 'a', date: TODAY, subject: 'Maths', minutes: 30, confidence: 3, createdAt: 100 },
      { id: 'b', date: TODAY, subject: 'Science', minutes: 30, confidence: 3, createdAt: 200 },
    ];
    const sorted = sortLogsNewestFirst(sameDay);
    expect(sorted.map((s) => s.id)).toEqual(['b', 'a']);
  });

  it('computes 7-day rolling progress excluding sessions older than 6 days ago', () => {
    const progress = computeWeeklyProgress(sampleLogs, 10, TODAY);
    expect(progress.totalMinutesLast7Days).toBe(180);
    expect(progress.totalHoursLast7Days).toBe(3);
    expect(progress.remainingHours).toBe(7);
    expect(progress.percentComplete).toBe(30);
    expect(progress.sessionsLast7Days).toBe(2);
  });

  it('identifies weakest subject and handles case-insensitive grouping', () => {
    const stats = computeSubjectStats(sampleLogs, TODAY);
    const weakest = getWeakestSubject(stats);
    expect(weakest?.subject).toBe('History');
    expect(weakest?.averageConfidence).toBe(1);
  });

  it('filters by subject, date range, and search query', () => {
    expect(
      filterLogs(sampleLogs, { subject: 'Maths', fromDate: '', toDate: '', query: '' }),
    ).toHaveLength(1);
    expect(
      filterLogs(sampleLogs, {
        subject: 'ALL',
        fromDate: addDaysISO(TODAY, -5),
        toDate: TODAY,
        query: '',
      }),
    ).toHaveLength(2);
    expect(
      filterLogs(sampleLogs, { subject: 'ALL', fromDate: '', toDate: '', query: 'struggling' }),
    ).toHaveLength(1);
  });

  it('generates date-based inactivity alerts and removes them when a fresh session is logged', () => {
    const alertsBefore = generateSmartAlerts(sampleLogs, 10, TODAY);
    expect(alertsBefore.some((a) => a.message.includes("Science for 3 days"))).toBe(true);
    expect(alertsBefore.some((a) => a.message.includes("7 hours short"))).toBe(true);

    const updatedLogs: StudyLog[] = [
      ...sampleLogs,
      {
        id: '4',
        date: TODAY,
        subject: 'Science',
        minutes: 420,
        confidence: 5,
        createdAt: 400,
      },
    ];
    const alertsAfter = generateSmartAlerts(updatedLogs, 10, TODAY);
    expect(alertsAfter.some((a) => a.message.includes('Science for 3 days'))).toBe(false);
    expect(alertsAfter.some((a) => a.category === 'goal' && a.severity === 'success')).toBe(true);
  });
});

describe('syllabus readiness, target-date burn rate & streak engine', () => {
  const sampleLogs: StudyLog[] = [
    { id: '1', date: TODAY, subject: 'Maths', minutes: 120, confidence: 5, createdAt: 300 },
    {
      id: '2',
      date: addDaysISO(TODAY, -1),
      subject: 'History',
      minutes: 60,
      confidence: 2,
      createdAt: 200,
    },
    {
      id: '3',
      date: addDaysISO(TODAY, -2),
      subject: 'Maths',
      minutes: 60,
      confidence: 4,
      createdAt: 100,
    },
  ];

  it('validates syllabus items and target-date inputs strictly', () => {
    expect(
      validateSyllabusItemInput({
        subject: ' ',
        topic: '',
        status: 'In Progress',
        targetDate: '2026-02-30',
      }).isValid,
    ).toBe(false);

    expect(
      validateSyllabusItemInput({
        subject: 'Maths',
        topic: 'Matrices',
        status: 'In Progress',
        targetDate: '2026-12-20',
      }).isValid,
    ).toBe(true);

    expect(validateTargetGoalInput('2026-02-30', '20').isValid).toBe(false);
    expect(validateTargetGoalInput('2026-12-20', '0').isValid).toBe(false);
    expect(validateTargetGoalInput('2026-12-20', '25').isValid).toBe(true);
  });

  it('computes confidence-weighted syllabus readiness and flags high-priority revision topics', () => {
    const items: SyllabusItem[] = [
      {
        id: 't1',
        subject: 'History',
        topic: 'World Wars',
        status: 'In Progress',
        createdAt: 1,
        updatedAt: 1,
      },
      {
        id: 't2',
        subject: 'Maths',
        topic: 'Calculus',
        status: 'Mastered',
        createdAt: 2,
        updatedAt: 2,
      },
      {
        id: 't3',
        subject: 'English',
        topic: 'Poetry',
        status: 'Not Started',
        targetDate: TODAY,
        createdAt: 3,
        updatedAt: 3,
      },
    ];

    const summary = computeSyllabusSummary(items, sampleLogs, TODAY);
    // History: 0.65*0.5 + 0.35*(2/5) = 0.465 -> 47%, flagged high-priority due to low confidence (2/5)
    // Maths: 0.65*1.0 + 0.35*(4.5/5) = 0.965 -> 97%
    // English: Not Started -> 0%, flagged high-priority due to targetDate === TODAY
    expect(summary.masteredCount).toBe(1);
    expect(summary.highPriorityTopics.map((t) => t.id)).toEqual(['t3', 't1']);
    expect(summary.overallReadinessPercent).toBe(Math.round((47 + 97 + 0) / 3));
  });

  it('computes burn rate across on_track, due_today, past_due, and completed edge cases', () => {
    // sampleLogs total = 240 mins = 4 hours
    const onTrack = computeBurnRate(
      sampleLogs,
      { targetDate: addDaysISO(TODAY, 4), targetTotalHours: 12 },
      TODAY,
    );
    expect(onTrack.status).toBe('on_track');
    expect(onTrack.daysRemaining).toBe(4);
    expect(onTrack.remainingHours).toBe(8);
    expect(onTrack.requiredHoursPerDay).toBe(2);

    const dueToday = computeBurnRate(
      sampleLogs,
      { targetDate: TODAY, targetTotalHours: 6 },
      TODAY,
    );
    expect(dueToday.status).toBe('due_today');
    expect(dueToday.requiredHoursPerDay).toBe(2);

    const pastDue = computeBurnRate(
      sampleLogs,
      { targetDate: addDaysISO(TODAY, -2), targetTotalHours: 10 },
      TODAY,
    );
    expect(pastDue.status).toBe('past_due');
    expect(pastDue.requiredHoursPerDay).toBeNull();

    const completed = computeBurnRate(
      sampleLogs,
      { targetDate: addDaysISO(TODAY, 2), targetTotalHours: 4 },
      TODAY,
    );
    expect(completed.status).toBe('completed');
    expect(completed.remainingHours).toBe(0);
  });

  it('computes current and best study streaks including yesterday-at-risk and future-date exclusion', () => {
    const streakActive = computeStudyStreaks(sampleLogs, TODAY);
    expect(streakActive.currentStreak).toBe(3);
    expect(streakActive.bestStreak).toBe(3);
    expect(streakActive.studiedToday).toBe(true);

    const onlyYesterdayAndBefore: StudyLog[] = [
      { id: 'a', date: addDaysISO(TODAY, -1), subject: 'Maths', minutes: 30, confidence: 3, createdAt: 1 },
      { id: 'b', date: addDaysISO(TODAY, -2), subject: 'Maths', minutes: 30, confidence: 3, createdAt: 2 },
      { id: 'c', date: addDaysISO(TODAY, 2), subject: 'Maths', minutes: 30, confidence: 3, createdAt: 3 },
    ];
    const atRisk = computeStudyStreaks(onlyYesterdayAndBefore, TODAY);
    expect(atRisk.currentStreak).toBe(2);
    expect(atRisk.streakAtRisk).toBe(true);
    expect(atRisk.bestStreak).toBe(2);
  });
});

describe('subjectCatalog track & stream resolver', () => {
  it('resolves Class 1–10 grades without requiring a stream', () => {
    const class4 = resolveTrackSuggestions('Class 4');
    expect(class4.kind).toBe('school_1_10');
    expect(class4.requiresStream).toBe(false);
    expect(class4.suggestedSubjects).toContain('EVS / Science');

    const class10 = resolveTrackSuggestions('10th');
    expect(class10.kind).toBe('school_1_10');
    expect(class10.suggestedSubjects).toContain('Social Science');
  });

  it('resolves Class 11–12 with stream selection (PCM, PCB, Commerce, Humanities)', () => {
    const pcm = resolveTrackSuggestions('Class 12', 'Science (PCM)');
    expect(pcm.kind).toBe('school_11_12');
    expect(pcm.requiresStream).toBe(true);
    expect(pcm.suggestedSubjects).toContain('Physics');
    expect(pcm.suggestedSubjects).toContain('Maths');

    const commerce = resolveTrackSuggestions('11th', 'Commerce');
    expect(commerce.suggestedSubjects).toContain('Accountancy');
    expect(commerce.suggestedSubjects).toContain('Business Studies');
  });

  it('resolves popular exams and leaves unknown tracks empty for custom entry', () => {
    const neet = resolveTrackSuggestions('NEET');
    expect(neet.kind).toBe('exam');
    expect(neet.suggestedSubjects).toEqual(['Physics', 'Chemistry', 'Biology']);

    const upsc = resolveTrackSuggestions('UPSC CSE');
    expect(upsc.kind).toBe('exam');
    expect(upsc.suggestedSubjects).toContain('Polity');

    const unknown = resolveTrackSuggestions('Japanese JLPT N3');
    expect(unknown.kind).toBe('custom');
    expect(unknown.suggestedSubjects).toEqual([]);
  });

  it('serializes study logs cleanly to RFC-compliant CSV with escaping', () => {
    const csv = serializeLogsToCSV([
      {
        id: '1',
        date: TODAY,
        subject: 'Maths, "Algebra"',
        minutes: 90,
        confidence: 4,
        createdAt: 100,
      },
    ]);
    const lines = csv.split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe('Date,Subject,Minutes,Duration,Confidence,ConfidenceLabel');
    expect(lines[1]).toBe(`${TODAY},"Maths, ""Algebra""",90,1h 30m,4,Solid`);
  });

  it('computes daily remaining vs overtime (+HH:MM:SS), single-subject guard, and rich syllabus/streak coaching alerts', () => {
    // 3h daily goal (10,800s); 120m logged today -> 01:00:00 left, then +00:15:30 once 75.5m elapse
    const beforeQuota = computeDailyBalanceClock(3, 120, 0);
    expect(beforeQuota.isOvertime).toBe(false);
    expect(beforeQuota.formattedClock).toBe('01:00:00');

    const afterQuota = computeDailyBalanceClock(3, 120, (75 * 60 + 30) * 1000);
    expect(afterQuota.isOvertime).toBe(true);
    expect(afterQuota.formattedClock).toBe('+00:15:30');

    expect(hasMultipleSubjectsPattern('Maths, Science')).toBe(true);
    expect(hasMultipleSubjectsPattern('Physics + Chemistry')).toBe(true);
    expect(hasMultipleSubjectsPattern('Computer Science')).toBe(false);
    expect(hasMultipleSubjectsPattern('C++')).toBe(false);

    const syllabusSubjects: SyllabusSubject[] = [
      {
        id: 's-phys',
        name: 'Physics',
        chapters: [
          { id: 'c1', title: 'Electrostatics', theoryDone: true, practiceDone: false, topics: [] },
          { id: 'c2', title: 'Magnetism', theoryDone: true, practiceDone: false, topics: [] },
        ],
      },
      {
        id: 's-chem',
        name: 'Chemistry',
        chapters: [
          { id: 'c3', title: 'Solutions', theoryDone: true, practiceDone: true, topics: [] },
        ],
      },
    ];

    const logs: StudyLog[] = [
      { id: '1', date: addDaysISO(TODAY, -1), subject: 'Physics', minutes: 190, confidence: 4, createdAt: 100 },
      { id: '2', date: addDaysISO(TODAY, -1), subject: 'Chemistry', minutes: 30, confidence: 3, createdAt: 110 },
    ];
    expect(computeTodayLoggedMinutes(logs, TODAY)).toBe(0);

    const richAlerts = generateSmartAlerts(logs, 10, TODAY, null, undefined, {
      dailyGoalHours: 3,
      profileSubjects: ['Physics', 'Chemistry', 'Mathematics'],
      syllabusSubjects,
    });
    expect(richAlerts.some((a) => a.category === 'streak' && a.severity === 'warning')).toBe(true);
    expect(richAlerts.some((a) => a.category === 'practice_gap')).toBe(true);
    expect(richAlerts.some((a) => a.category === 'daily')).toBe(true);
    expect(richAlerts.some((a) => a.id === 'untouched-subjects' && a.message.includes('Mathematics'))).toBe(true);
    expect(richAlerts.some((a) => a.id === 'weekly-subject-skew' && a.message.includes('Physics'))).toBe(true);

    // Floating clock compact format omits hour digits until >= 1h, then widens smoothly to H:MM:SS
    expect(formatStopwatchParts(42 * 1000).compact).toBe('00:42');
    expect(formatStopwatchParts((59 * 60 + 59) * 1000).compact).toBe('59:59');
    expect(formatStopwatchParts(3605 * 1000).compact).toBe('1:00:05');
  });
});
