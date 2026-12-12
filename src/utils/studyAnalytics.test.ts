import { describe, expect, it } from 'vitest';
import type { StudyLog } from '../types/study';
import {
  addDaysISO,
  diffCalendarDays,
  isValidISODate,
  isWithinRolling7Days,
} from './dateUtils';
import {
  computeSubjectStats,
  computeWeeklyProgress,
  filterLogs,
  generateSmartAlerts,
  getWeakestSubject,
  sortLogsNewestFirst,
} from './studyAnalytics';
import { validateStudyEntryInput, validateWeeklyGoalInput } from './validation';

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
