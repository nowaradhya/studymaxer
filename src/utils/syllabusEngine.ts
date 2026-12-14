import type {
  SyllabusChapter,
  SyllabusMatrixMetrics,
  SyllabusSubject,
  SyllabusSubjectMetric,
  SyllabusTopic,
} from '../types/study';
import { normalizeSubject } from './validation';

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Normalizes a chapter's aggregate theoryDone/practiceDone flags when subtopics exist,
 * then computes Overall (Master), Theory, Practice, and per-subject completion percentages.
 */
export function calculateSyllabusMatrixMetrics(
  subjects: SyllabusSubject[],
): SyllabusMatrixMetrics {
  let totalChapters = 0;
  let completedChapters = 0;
  let fullTheoryChapters = 0;
  let fullPracticeChapters = 0;

  let totalSubtopics = 0;
  let doneSubtopics = 0;
  let doneSubtopicTheory = 0;
  let doneSubtopicPractice = 0;

  let totalTheoryUnits = 0;
  let completedTheoryUnits = 0;
  let totalPracticeUnits = 0;
  let completedPracticeUnits = 0;

  const subjectStats: Record<string, SyllabusSubjectMetric> = {};

  for (const sub of subjects) {
    let subMasteredChapters = 0;
    let subTheoryUnits = 0;
    let subTheoryDone = 0;
    let subPracticeUnits = 0;
    let subPracticeDone = 0;

    for (const ch of sub.chapters) {
      totalChapters += 1;
      const topics = ch.topics ?? [];
      let chTheoryDone = false;
      let chPracticeDone = false;

      if (topics.length > 0) {
        let tDoneCount = 0;
        let pDoneCount = 0;
        for (const t of topics) {
          totalSubtopics += 1;
          totalTheoryUnits += 1;
          totalPracticeUnits += 1;
          subTheoryUnits += 1;
          subPracticeUnits += 1;

          if (t.theoryDone) {
            completedTheoryUnits += 1;
            doneSubtopicTheory += 1;
            subTheoryDone += 1;
            tDoneCount += 1;
          }
          if (t.practiceDone) {
            completedPracticeUnits += 1;
            doneSubtopicPractice += 1;
            subPracticeDone += 1;
            pDoneCount += 1;
          }
          if (t.theoryDone && t.practiceDone) {
            doneSubtopics += 1;
          }
        }
        chTheoryDone = tDoneCount === topics.length;
        chPracticeDone = pDoneCount === topics.length;
      } else {
        totalTheoryUnits += 1;
        totalPracticeUnits += 1;
        subTheoryUnits += 1;
        subPracticeUnits += 1;

        chTheoryDone = Boolean(ch.theoryDone);
        chPracticeDone = Boolean(ch.practiceDone);
        if (chTheoryDone) {
          completedTheoryUnits += 1;
          subTheoryDone += 1;
        }
        if (chPracticeDone) {
          completedPracticeUnits += 1;
          subPracticeDone += 1;
        }
      }

      if (chTheoryDone) fullTheoryChapters += 1;
      if (chPracticeDone) fullPracticeChapters += 1;
      if (chTheoryDone && chPracticeDone) {
        completedChapters += 1;
        subMasteredChapters += 1;
      }
    }

    const subTotalMilestones = subTheoryUnits + subPracticeUnits;
    const subCompletedMilestones = subTheoryDone + subPracticeDone;
    const completionPct =
      subTotalMilestones > 0
        ? Math.round((subCompletedMilestones / subTotalMilestones) * 100)
        : 0;
    const theoryPct =
      subTheoryUnits > 0 ? Math.round((subTheoryDone / subTheoryUnits) * 100) : 0;
    const practicePct =
      subPracticeUnits > 0 ? Math.round((subPracticeDone / subPracticeUnits) * 100) : 0;

    subjectStats[sub.id] = {
      subjectId: sub.id,
      name: sub.name,
      totalChapters: sub.chapters.length,
      masteredChapters: subMasteredChapters,
      totalMilestones: subTotalMilestones,
      completedMilestones: subCompletedMilestones,
      completionPct,
      theoryPct,
      practicePct,
    };
  }

  const totalMilestones = totalTheoryUnits + totalPracticeUnits;
  const completedMilestones = completedTheoryUnits + completedPracticeUnits;

  const masterPct =
    totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0;
  const theoryPct =
    totalTheoryUnits > 0 ? Math.round((completedTheoryUnits / totalTheoryUnits) * 100) : 0;
  const practicePct =
    totalPracticeUnits > 0
      ? Math.round((completedPracticeUnits / totalPracticeUnits) * 100)
      : 0;

  return {
    totalSubjects: subjects.length,
    totalChapters,
    completedChapters,
    fullTheoryChapters,
    fullPracticeChapters,
    totalSubtopics,
    doneSubtopics,
    doneSubtopicTheory,
    doneSubtopicPractice,
    totalTheoryUnits,
    completedTheoryUnits,
    totalPracticeUnits,
    completedPracticeUnits,
    totalMilestones,
    completedMilestones,
    masterPct,
    theoryPct,
    practicePct,
    subjectStats,
  };
}

/**
 * Toggles a top-level chapter's Theory or Practice milestone immutably.
 */
export function toggleChapterMilestoneInTree(
  subjects: SyllabusSubject[],
  subjectId: string,
  chapterId: string,
  milestone: 'theory' | 'practice',
): SyllabusSubject[] {
  return subjects.map((sub) => {
    if (sub.id !== subjectId) return sub;
    return {
      ...sub,
      chapters: sub.chapters.map((ch) => {
        if (ch.id !== chapterId) return ch;
        if (ch.topics.length > 0) {
          const allDone =
            milestone === 'theory'
              ? ch.topics.every((t) => t.theoryDone)
              : ch.topics.every((t) => t.practiceDone);
          const nextValue = !allDone;
          const nextTopics = ch.topics.map((t) =>
            milestone === 'theory'
              ? { ...t, theoryDone: nextValue }
              : { ...t, practiceDone: nextValue },
          );
          return {
            ...ch,
            topics: nextTopics,
            theoryDone: nextTopics.every((t) => t.theoryDone),
            practiceDone: nextTopics.every((t) => t.practiceDone),
          };
        }
        return milestone === 'theory'
          ? { ...ch, theoryDone: !ch.theoryDone }
          : { ...ch, practiceDone: !ch.practiceDone };
      }),
    };
  });
}

/**
 * Toggles a subtopic's Theory or Practice milestone and keeps parent chapter completion synced.
 */
export function toggleTopicMilestoneInTree(
  subjects: SyllabusSubject[],
  subjectId: string,
  chapterId: string,
  topicId: string,
  milestone: 'theory' | 'practice',
): SyllabusSubject[] {
  return subjects.map((sub) => {
    if (sub.id !== subjectId) return sub;
    return {
      ...sub,
      chapters: sub.chapters.map((ch) => {
        if (ch.id !== chapterId) return ch;
        const nextTopics = ch.topics.map((topic) => {
          if (topic.id !== topicId) return topic;
          return milestone === 'theory'
            ? { ...topic, theoryDone: !topic.theoryDone }
            : { ...topic, practiceDone: !topic.practiceDone };
        });
        return {
          ...ch,
          topics: nextTopics,
          theoryDone: nextTopics.length > 0 && nextTopics.every((t) => t.theoryDone),
          practiceDone: nextTopics.length > 0 && nextTopics.every((t) => t.practiceDone),
        };
      }),
    };
  });
}

const CHAPTER_REGEX =
  /^(?:(?:chapter|ch|unit|module|lesson|part)\s*\d+[\s.:\-–—]*|\d+[\s.:)\-–—/]+|[ivxlcdm]+[\s.:)\-–—]+)\s*(.+)$/i;
const SUBTOPIC_REGEX =
  /^(?:[ \t]*(?:[-*•+–—>]|[a-z][\s.:)\-–—]+|\([a-z0-9]+\)|\d+\.\d+[\s.:)\-–—]+))\s*(.+)$/i;

function isExplicitSubjectHeader(line: string): boolean {
  return (
    /^#+\s+/.test(line) ||
    /^subject\s*:\s*/i.test(line) ||
    /^\[.+\]$/.test(line) ||
    /^[A-Za-z0-9\s&,/-]+:\s*$/.test(line)
  );
}

function cleanSubjectHeader(line: string): string {
  return line
    .replace(/^#+\s*/, '')
    .replace(/^subject\s*:\s*/i, '')
    .replace(/^\[\s*|\s*\]$/g, '')
    .replace(/:\s*$/, '')
    .replace(/\*{1,3}/g, '')
    .replace(/[_~`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanTitleText(raw: string): string {
  let cleaned = raw
    .replace(/\*{1,3}/g, '')
    .replace(/[_~`]/g, '')
    .replace(/^[–—\-•*+>\s.:/]+/, '')
    .replace(/[\s.;,:\-–—]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length > 0 && cleaned === cleaned.toLowerCase()) {
    cleaned = cleaned.replace(/\b\w/g, (ch) => ch.toUpperCase());
  }
  return cleaned;
}

/**
 * Plain-text syllabus parser supporting headings (`# Physics`, `Maths:`),
 * numbered chapters (`1. Calculus`), and subtopics (`- Integration`).
 */
export function parsePlainSyllabusText(rawText: string): SyllabusSubject[] {
  if (!rawText.trim()) {
    throw new Error('Paste or write your syllabus before importing.');
  }

  const rawLines = rawText.split(/\r?\n/);
  const nonEmptyIndents = rawLines
    .filter((l) => l.trim().length > 0)
    .map((l) => (l.match(/^[ \t]*/) || [''])[0].length);
  const minIndent = nonEmptyIndents.length > 0 ? Math.min(...nonEmptyIndents) : 0;
  const lines = rawLines.map((l) => l.slice(minIndent));
  const subjectMap = new Map<string, SyllabusSubject>();
  let currentSubjectName = 'General';
  let currentChapter: SyllabusChapter | null = null;
  let chapterCount = 0;

  const ensureSubject = (name: string): SyllabusSubject => {
    const clean = normalizeSubject(name) || 'General';
    const key = clean.toLowerCase();
    const existing = subjectMap.get(key);
    if (existing) return existing;
    const created: SyllabusSubject = {
      id: makeId('subj'),
      name: clean,
      chapters: [],
    };
    subjectMap.set(key, created);
    return created;
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const isIndented = /^[ \t]+/.test(rawLine);

    if (isExplicitSubjectHeader(trimmed)) {
      const subj = cleanSubjectHeader(trimmed);
      if (subj) {
        currentSubjectName = subj;
        currentChapter = null;
        ensureSubject(subj);
      }
      continue;
    }

    const chMatch = trimmed.match(CHAPTER_REGEX);
    if (chMatch && !isIndented) {
      const chapterTitle = cleanTitleText(chMatch[1] || trimmed);
      if (chapterTitle) {
        const subject = ensureSubject(currentSubjectName);
        currentChapter = {
          id: makeId('ch'),
          title: chapterTitle,
          theoryDone: false,
          practiceDone: false,
          topics: [],
        };
        subject.chapters.push(currentChapter);
        chapterCount += 1;
      }
      continue;
    }

    const bulletMatch = trimmed.match(SUBTOPIC_REGEX);
    if ((bulletMatch || isIndented) && currentChapter) {
      const topicTitle = cleanTitleText(bulletMatch ? bulletMatch[1] : trimmed);
      if (topicTitle) {
        const topic: SyllabusTopic = {
          id: makeId('top'),
          title: topicTitle,
          theoryDone: false,
          practiceDone: false,
        };
        currentChapter.topics.push(topic);
      }
      continue;
    }

    // Standalone plain line without bullets: treat as subject header if next line is a chapter,
    // or as a chapter under the current subject when no chapters exist yet
    if (trimmed.length <= 45 && !/[.!?]$/.test(trimmed)) {
      currentSubjectName = cleanSubjectHeader(trimmed) || currentSubjectName;
      currentChapter = null;
      ensureSubject(currentSubjectName);
    } else {
      const subject = ensureSubject(currentSubjectName);
      const fallbackTitle = cleanTitleText(trimmed);
      if (fallbackTitle) {
        currentChapter = {
          id: makeId('ch'),
          title: fallbackTitle,
          theoryDone: false,
          practiceDone: false,
          topics: [],
        };
        subject.chapters.push(currentChapter);
        chapterCount += 1;
      }
    }
  }

  const results = Array.from(subjectMap.values()).filter((s) => s.chapters.length > 0);
  if (chapterCount === 0 || results.length === 0) {
    throw new Error(
      'Add numbered chapters (e.g. "1. Algebra") under a subject name to import.',
    );
  }
  return results;
}

export function detectPlainSyllabusStats(rawText: string): {
  subjectCount: number;
  chapterCount: number;
  subtopicCount: number;
} {
  if (!rawText.trim()) {
    return { subjectCount: 0, chapterCount: 0, subtopicCount: 0 };
  }
  try {
    const parsed = parsePlainSyllabusText(rawText);
    let chapterCount = 0;
    let subtopicCount = 0;
    for (const s of parsed) {
      chapterCount += s.chapters.length;
      for (const c of s.chapters) {
        subtopicCount += c.topics.length;
      }
    }
    return { subjectCount: parsed.length, chapterCount, subtopicCount };
  } catch {
    return { subjectCount: 0, chapterCount: 0, subtopicCount: 0 };
  }
}

export function formatTimeSavedBeforeDeadline(
  deadlineMs: number,
  completionMs: number = Date.now(),
): string {
  const diff = Math.max(0, deadlineMs - completionMs);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  if (days > 0) {
    return `${days} ${days === 1 ? 'Day' : 'Days'}, ${hours} ${hours === 1 ? 'Hour' : 'Hours'} & ${mins} Mins`;
  }
  if (hours > 0) {
    return `${hours} ${hours === 1 ? 'Hour' : 'Hours'} & ${mins} Mins`;
  }
  return `${Math.max(1, mins)} Mins`;
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Generates a ready-to-copy prompt for any AI assistant (ChatGPT, Gemini, Claude)
 * tailored to the student's class/exam so the AI outputs the exact format expected by `parsePlainSyllabusText`.
 */
export function buildAiSyllabusPrompt(
  className: string,
  subjects: string[],
  targetTitle?: string,
): string {
  const trackLabel = [targetTitle?.trim(), className?.trim()]
    .filter(Boolean)
    .filter((v, i, arr) => arr.indexOf(v) === i)
    .join(' — ') || 'My Class / Target Exam';
  const subjectList =
    subjects.length > 0 ? subjects.join(', ') : 'my subjects';

  return `Generate the complete chapter-by-chapter syllabus for "${trackLabel}" covering ${subjectList}.

STRICT OUTPUT RULES (follow exact format, no intro text, no notes, no markdown code fences):
- Start each subject with: # Subject Name
- List chapters cleanly as numbered lines: 1. Chapter Name
- List key subtopics under each chapter starting with a hyphen: - Subtopic Name

Example format:
# Physics
1. Electrostatics
- Coulomb Law
- Electric Field
2. Current Electricity
- Ohm Law`;
}

/**
 * Generates an offline PNG Progress Snapshot card on Canvas with user DP (or initials),
 * Master / Theory / Practice percentages, and per-subject progress bars.
 */
export async function generateShareProgressCardDataUrl(options: {
  studentName: string;
  targetTitle: string;
  avatarDataUrl?: string;
  metrics: SyllabusMatrixMetrics;
  subjects: SyllabusSubject[];
}): Promise<string> {
  const { studentName, targetTitle, avatarDataUrl, metrics, subjects } = options;
  const visibleSubjects = subjects.slice(0, 6);
  const width = 1080;
  const height = Math.max(1180, 690 + visibleSubjects.length * 88 + 140);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is not available in this browser.');
  }

  // Deep crisp slate background
  ctx.fillStyle = '#090b0f';
  ctx.fillRect(0, 0, width, height);

  // Subtle lime top accent glow
  const glow = ctx.createRadialGradient(180, 120, 10, 180, 120, 420);
  glow.addColorStop(0, 'rgba(198, 255, 61, 0.14)');
  glow.addColorStop(1, 'rgba(9, 11, 15, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, 540);

  // Header brand
  ctx.fillStyle = '#c6ff3d';
  ctx.font = '700 28px Inter, system-ui, sans-serif';
  ctx.fillText('STUDY MAXER', 72, 86);

  ctx.fillStyle = '#9ca3af';
  ctx.font = '500 20px Inter, system-ui, sans-serif';
  ctx.fillText('SYLLABUS MASTERY SNAPSHOT · 100% OFFLINE', 72, 118);

  // Profile card
  drawRoundedRect(ctx, 72, 156, width - 144, 140, 24);
  ctx.fillStyle = '#131720';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.stroke();

  // Avatar circle
  const avatarCx = 148;
  const avatarCy = 226;
  const avatarR = 44;
  ctx.save();
  ctx.beginPath();
  ctx.arc(avatarCx, avatarCy, avatarR, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  const loadedAvatar = avatarDataUrl ? await loadImageElement(avatarDataUrl) : null;
  if (loadedAvatar) {
    ctx.drawImage(
      loadedAvatar,
      avatarCx - avatarR,
      avatarCy - avatarR,
      avatarR * 2,
      avatarR * 2,
    );
  } else {
    ctx.fillStyle = '#c6ff3d';
    ctx.fillRect(avatarCx - avatarR, avatarCy - avatarR, avatarR * 2, avatarR * 2);
    ctx.fillStyle = '#090b0f';
    ctx.font = '800 34px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((studentName || 'S').slice(0, 1).toUpperCase(), avatarCx, avatarCy + 2);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
  ctx.restore();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 34px Inter, system-ui, sans-serif';
  ctx.fillText(studentName || 'Student', 216, 218);

  ctx.fillStyle = '#c6ff3d';
  ctx.font = '600 22px Inter, system-ui, sans-serif';
  ctx.fillText(targetTitle || 'Target Study Plan', 216, 256);

  // 3 Percentage Metric Tiles
  const cardW = (width - 144 - 36) / 3;
  const metricCards = [
    {
      label: 'OVERALL PROGRESS',
      pct: metrics.masterPct,
      sub: `${metrics.completedChapters}/${metrics.totalChapters} chapters`,
      color: '#c6ff3d',
    },
    {
      label: 'THEORY & CONCEPTS',
      pct: metrics.theoryPct,
      sub: `${metrics.completedTheoryUnits}/${metrics.totalTheoryUnits} units`,
      color: '#38bdf8',
    },
    {
      label: 'QUESTION PRACTICE',
      pct: metrics.practicePct,
      sub: `${metrics.completedPracticeUnits}/${metrics.totalPracticeUnits} units`,
      color: '#34d399',
    },
  ];

  metricCards.forEach((card, idx) => {
    const x = 72 + idx * (cardW + 18);
    const y = 330;
    drawRoundedRect(ctx, x, y, cardW, 200, 22);
    ctx.fillStyle = '#131720';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 17px Inter, system-ui, sans-serif';
    ctx.fillText(card.label, x + 24, y + 42);

    ctx.fillStyle = card.color;
    ctx.font = '800 62px Inter, system-ui, sans-serif';
    ctx.fillText(`${card.pct}%`, x + 24, y + 122);

    // Track
    drawRoundedRect(ctx, x + 24, y + 144, cardW - 48, 10, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();

    if (card.pct > 0) {
      drawRoundedRect(
        ctx,
        x + 24,
        y + 144,
        Math.max(12, ((cardW - 48) * card.pct) / 100),
        10,
        5,
      );
      ctx.fillStyle = card.color;
      ctx.fill();
    }

    ctx.fillStyle = '#9ca3af';
    ctx.font = '500 18px Inter, system-ui, sans-serif';
    ctx.fillText(card.sub, x + 24, y + 180);
  });

  // Subjects Breakdown
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 24px Inter, system-ui, sans-serif';
  ctx.fillText('Subject Mastery Breakdown', 72, 588);

  visibleSubjects.forEach((sub, idx) => {
    const stat = metrics.subjectStats[sub.id];
    const pct = stat ? stat.completionPct : 0;
    const rowY = 620 + idx * 88;
    drawRoundedRect(ctx, 72, rowY, width - 144, 72, 16);
    ctx.fillStyle = '#131720';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 22px Inter, system-ui, sans-serif';
    ctx.fillText(sub.name.slice(0, 28), 98, rowY + 34);

    ctx.fillStyle = '#c6ff3d';
    ctx.font = '800 22px Inter, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${pct}%`, width - 98, rowY + 34);
    ctx.textAlign = 'left';

    drawRoundedRect(ctx, 98, rowY + 48, width - 196, 8, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    if (pct > 0) {
      drawRoundedRect(
        ctx,
        98,
        rowY + 48,
        Math.max(10, ((width - 196) * pct) / 100),
        8,
        4,
      );
      ctx.fillStyle = '#c6ff3d';
      ctx.fill();
    }
  });

  // Footer
  ctx.fillStyle = '#64748b';
  ctx.font = '600 19px Inter, system-ui, sans-serif';
  ctx.fillText('Study Maxer · Built by Aradhya', 72, height - 48);

  return canvas.toDataURL('image/png');
}
