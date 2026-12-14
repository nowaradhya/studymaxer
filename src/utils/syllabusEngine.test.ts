import { describe, expect, it } from 'vitest';
import type { SyllabusSubject } from '../types/study';
import {
  buildAiSyllabusPrompt,
  calculateSyllabusMatrixMetrics,
  formatTimeSavedBeforeDeadline,
  parsePlainSyllabusText,
  toggleChapterMilestoneInTree,
  toggleTopicMilestoneInTree,
} from './syllabusEngine';

describe('syllabusEngine', () => {
  it('computes Overall, Theory, and Practice percentages accurately across chapters and subtopics', () => {
    const subjects: SyllabusSubject[] = [
      {
        id: 's1',
        name: 'Maths',
        chapters: [
          {
            id: 'c1',
            title: 'Quadratics',
            theoryDone: true,
            practiceDone: false,
            topics: [],
          },
          {
            id: 'c2',
            title: 'Trigonometry',
            theoryDone: false,
            practiceDone: false,
            topics: [
              { id: 't1', title: 'Identities', theoryDone: true, practiceDone: true },
              { id: 't2', title: 'Equations', theoryDone: false, practiceDone: false },
            ],
          },
        ],
      },
    ];

    // Units: c1 contributes 1 theory + 1 practice; c2 has 2 subtopics -> 2 theory + 2 practice
    // Total = 3 theory (2 done -> 67%), 3 practice (1 done -> 33%), 6 total milestones (3 done -> 50%)
    const metrics = calculateSyllabusMatrixMetrics(subjects);
    expect(metrics.totalChapters).toBe(2);
    expect(metrics.completedChapters).toBe(0);
    expect(metrics.theoryPct).toBe(67);
    expect(metrics.practicePct).toBe(33);
    expect(metrics.masterPct).toBe(50);
    expect(metrics.subjectStats.s1.completionPct).toBe(50);
  });

  it('toggles chapter and subtopic Theory/Practice flags and syncs parent chapter mastery', () => {
    const initial: SyllabusSubject[] = [
      {
        id: 's1',
        name: 'Science',
        chapters: [
          {
            id: 'c1',
            title: 'Optics',
            theoryDone: false,
            practiceDone: false,
            topics: [
              { id: 't1', title: 'Reflection', theoryDone: false, practiceDone: false },
              { id: 't2', title: 'Refraction', theoryDone: true, practiceDone: true },
            ],
          },
        ],
      },
    ];

    const afterTheory = toggleTopicMilestoneInTree(initial, 's1', 'c1', 't1', 'theory');
    expect(afterTheory[0].chapters[0].theoryDone).toBe(true);
    expect(afterTheory[0].chapters[0].practiceDone).toBe(false);

    const afterPractice = toggleTopicMilestoneInTree(
      afterTheory,
      's1',
      'c1',
      't1',
      'practice',
    );
    expect(afterPractice[0].chapters[0].theoryDone).toBe(true);
    expect(afterPractice[0].chapters[0].practiceDone).toBe(true);

    // Toggling parent chapter toggles all subtopics uniformly
    const toggledBack = toggleChapterMilestoneInTree(afterPractice, 's1', 'c1', 'theory');
    expect(toggledBack[0].chapters[0].theoryDone).toBe(false);
    expect(toggledBack[0].chapters[0].topics.every((t) => !t.theoryDone)).toBe(true);
  });

  it('parses plain-text syllabus with subjects, numbered chapters, and subtopics', () => {
    const parsed = parsePlainSyllabusText(`
      # Physics
      1. Kinematics
      - Velocity & Acceleration
      - Projectile Motion
      2. Laws of Motion
      Maths:
      1. Determinants
    `);

    expect(parsed).toHaveLength(2);
    expect(parsed[0].name).toBe('Physics');
    expect(parsed[0].chapters).toHaveLength(2);
    expect(parsed[0].chapters[0].topics).toHaveLength(2);
    expect(parsed[1].name).toBe('Maths');
    expect(parsed[1].chapters[0].title).toBe('Determinants');
  });

  it('formats saved time before deadline cleanly', () => {
    const completion = new Date('2026-05-01T09:00:00Z').getTime();
    const deadline = completion + (2 * 24 + 5) * 60 * 60 * 1000 + 15 * 60 * 1000;
    expect(formatTimeSavedBeforeDeadline(deadline, completion)).toBe('2 Days, 5 Hours & 15 Mins');
  });

  it('builds a custom AI syllabus prompt with exact parser instructions', () => {
    const prompt = buildAiSyllabusPrompt('Class 12', ['Physics', 'Chemistry'], 'JEE Main');
    expect(prompt).toContain('JEE Main');
    expect(prompt).toContain('Physics, Chemistry');
    expect(prompt).toContain('# Subject Name');
    expect(prompt).toContain('1. Chapter Name');
    expect(prompt).toContain('- Subtopic Name');
  });
});
