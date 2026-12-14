import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  Download,
  FileText,
  Layers,
  Plus,
  Search,
  Share2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  StudentProfile,
  SyllabusChapter,
  SyllabusSubject,
  TargetGoal,
} from '../types/study';
import {
  calculateSyllabusMatrixMetrics,
  detectPlainSyllabusStats,
  formatTimeSavedBeforeDeadline,
  generateShareProgressCardDataUrl,
  parsePlainSyllabusText,
  toggleChapterMilestoneInTree,
  toggleTopicMilestoneInTree,
} from '../utils/syllabusEngine';
import { normalizeSubject } from '../utils/validation';

interface SyllabusMatrixViewProps {
  subjects: SyllabusSubject[];
  profile: StudentProfile;
  targetGoal: TargetGoal | null;
  onChangeSubjects: (nextSubjects: SyllabusSubject[], toastMsg?: string) => void;
  onOpenTargetTab: () => void;
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

interface CountdownParts {
  hasTarget: boolean;
  concluded: boolean;
  days: string;
  hours: string;
  mins: string;
  secs: string;
  deadlineMs: number | null;
  targetDisplay: string;
}

function computeCountdown(targetGoal: TargetGoal | null): CountdownParts {
  if (!targetGoal || !targetGoal.targetDate) {
    return {
      hasTarget: false,
      concluded: false,
      days: '00',
      hours: '00',
      mins: '00',
      secs: '00',
      deadlineMs: null,
      targetDisplay: 'No target set',
    };
  }
  const timeStr = targetGoal.targetTime || '09:00';
  const targetDateTime = new Date(`${targetGoal.targetDate}T${timeStr}:00`);
  const deadlineMs = targetDateTime.getTime();
  if (Number.isNaN(deadlineMs)) {
    return {
      hasTarget: false,
      concluded: false,
      days: '00',
      hours: '00',
      mins: '00',
      secs: '00',
      deadlineMs: null,
      targetDisplay: targetGoal.targetDate,
    };
  }

  const targetDisplay = `${targetDateTime.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })} · ${timeStr}`;

  const diff = deadlineMs - Date.now();
  if (diff <= 0) {
    return {
      hasTarget: true,
      concluded: true,
      days: '00',
      hours: '00',
      mins: '00',
      secs: '00',
      deadlineMs,
      targetDisplay,
    };
  }

  const d = Math.floor(diff / (1000 * 60 * 60 * 24));
  const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const s = Math.floor((diff % (1000 * 60)) / 1000);

  return {
    hasTarget: true,
    concluded: false,
    days: String(d).padStart(2, '0'),
    hours: String(h).padStart(2, '0'),
    mins: String(m).padStart(2, '0'),
    secs: String(s).padStart(2, '0'),
    deadlineMs,
    targetDisplay,
  };
}

export function SyllabusMatrixView({
  subjects,
  profile,
  targetGoal,
  onChangeSubjects,
  onOpenTargetTab,
}: SyllabusMatrixViewProps) {
  const [activeSubjectId, setActiveSubjectId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSubjects, setExpandedSubjects] = useState<Record<string, boolean>>({});
  const [addingTopicForChapter, setAddingTopicForChapter] = useState<string | null>(null);
  const [inlineTopicDraft, setInlineTopicDraft] = useState('');

  // Live countdown ticker
  const [countdown, setCountdown] = useState<CountdownParts>(() =>
    computeCountdown(targetGoal),
  );
  useEffect(() => {
    setCountdown(computeCountdown(targetGoal));
    const timer = window.setInterval(() => {
      setCountdown(computeCountdown(targetGoal));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [targetGoal]);

  // Add Chapter Modal
  const [isAddChapterOpen, setIsAddChapterOpen] = useState(false);
  const [modalSubjectId, setModalSubjectId] = useState<string>('');
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [newSubtopicsCsv, setNewSubtopicsCsv] = useState('');
  const [chapterFormError, setChapterFormError] = useState<string | undefined>();

  // Paste Syllabus Parser Modal
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pasteMode, setPasteMode] = useState<'merge' | 'replace'>('merge');
  const [pasteError, setPasteError] = useState<string | undefined>();

  // Share Card Modal
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [shareCardUrl, setShareCardUrl] = useState<string | null>(null);
  const [isGeneratingCard, setIsGeneratingCard] = useState(false);

  // Silent Early Completion Victory Modal (strictly zero audio/sound!)
  const [isVictoryOpen, setIsVictoryOpen] = useState(false);
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevMasterPctRef = useRef<number | null>(null);

  const metrics = useMemo(() => calculateSyllabusMatrixMetrics(subjects), [subjects]);

  // Trigger silent confetti celebration when hitting 100% from < 100%
  useEffect(() => {
    const prev = prevMasterPctRef.current;
    if (
      prev !== null &&
      prev < 100 &&
      metrics.masterPct === 100 &&
      metrics.totalChapters > 0
    ) {
      setIsVictoryOpen(true);
    }
    prevMasterPctRef.current = metrics.masterPct;
  }, [metrics.masterPct, metrics.totalChapters]);

  // Silent Confetti animation when Victory Modal is open
  useEffect(() => {
    if (!isVictoryOpen || !confettiCanvasRef.current) return;
    const canvas = confettiCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = 480;
    canvas.height = 360;
    const colors = ['#c6ff3d', '#38bdf8', '#34d399', '#f59e0b', '#fb7185'];
    const particles = Array.from({ length: 48 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height * 0.5,
      w: 5 + Math.random() * 5,
      h: 7 + Math.random() * 6,
      vy: 1.8 + Math.random() * 2.4,
      vx: -1.1 + Math.random() * 2.2,
      rot: Math.random() * Math.PI * 2,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    let rafId = 0;
    const step = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += 0.05;
        if (p.y > canvas.height + 20) {
          p.y = -12;
          p.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [isVictoryOpen]);

  const pastePreviewStats = useMemo(() => detectPlainSyllabusStats(pasteText), [pasteText]);

  const cleanSearch = searchQuery.trim().toLowerCase();

  const filteredSubjects = useMemo(() => {
    const scope =
      activeSubjectId === 'all'
        ? subjects
        : subjects.filter((s) => s.id === activeSubjectId);

    if (!cleanSearch) return scope;

    return scope
      .map((sub) => {
        const subMatches = sub.name.toLowerCase().includes(cleanSearch);
        if (subMatches) return sub;
        const matchingChapters = sub.chapters.filter((ch) => {
          if (ch.title.toLowerCase().includes(cleanSearch)) return true;
          return ch.topics.some((t) => t.title.toLowerCase().includes(cleanSearch));
        });
        return { ...sub, chapters: matchingChapters };
      })
      .filter((sub) => sub.chapters.length > 0);
  }, [subjects, activeSubjectId, cleanSearch]);

  const isSubjectExpanded = (subjectId: string, index: number): boolean => {
    if (activeSubjectId !== 'all' || cleanSearch.length > 0) return true;
    if (expandedSubjects[subjectId] !== undefined) return expandedSubjects[subjectId];
    return index === 0;
  };

  const handleToggleChapterMilestone = (
    subjectId: string,
    chapterId: string,
    milestone: 'theory' | 'practice',
  ) => {
    const next = toggleChapterMilestoneInTree(subjects, subjectId, chapterId, milestone);
    onChangeSubjects(next);
  };

  const handleToggleTopicMilestone = (
    subjectId: string,
    chapterId: string,
    topicId: string,
    milestone: 'theory' | 'practice',
  ) => {
    const next = toggleTopicMilestoneInTree(
      subjects,
      subjectId,
      chapterId,
      topicId,
      milestone,
    );
    onChangeSubjects(next);
  };

  const handleOpenAddChapter = () => {
    if (activeSubjectId !== 'all') {
      setModalSubjectId(activeSubjectId);
    } else if (subjects.length > 0) {
      setModalSubjectId(subjects[0].id);
    } else {
      setModalSubjectId('__new__');
    }
    setNewSubjectName('');
    setNewChapterTitle('');
    setNewSubtopicsCsv('');
    setChapterFormError(undefined);
    setIsAddChapterOpen(true);
  };

  const handleSaveChapter = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = normalizeSubject(newChapterTitle);
    if (!cleanTitle) {
      setChapterFormError('Enter a chapter or unit name.');
      return;
    }

    const parsedTopics = newSubtopicsCsv
      .split(',')
      .map((t) => normalizeSubject(t))
      .filter(Boolean)
      .map((title) => ({
        id: makeId('top'),
        title,
        theoryDone: false,
        practiceDone: false,
      }));

    const newChapter: SyllabusChapter = {
      id: makeId('ch'),
      title: cleanTitle,
      theoryDone: false,
      practiceDone: false,
      topics: parsedTopics,
      isSample: false,
    };

    if (modalSubjectId === '__new__') {
      const cleanSubj = normalizeSubject(newSubjectName);
      if (!cleanSubj) {
        setChapterFormError('Enter a subject name.');
        return;
      }
      const existing = subjects.find(
        (s) => s.name.toLowerCase() === cleanSubj.toLowerCase(),
      );
      if (existing) {
        const next = subjects.map((s) =>
          s.id === existing.id ? { ...s, chapters: [...s.chapters, newChapter] } : s,
        );
        onChangeSubjects(next, `Added "${cleanTitle}" to ${existing.name}`);
      } else {
        const createdSubject: SyllabusSubject = {
          id: makeId('subj'),
          name: cleanSubj,
          chapters: [newChapter],
        };
        onChangeSubjects(
          [...subjects, createdSubject],
          `Added ${cleanSubj} · ${cleanTitle}`,
        );
        setExpandedSubjects((prev) => ({ ...prev, [createdSubject.id]: true }));
      }
    } else {
      const next = subjects.map((s) =>
        s.id === modalSubjectId ? { ...s, chapters: [...s.chapters, newChapter] } : s,
      );
      onChangeSubjects(next, `Added chapter "${cleanTitle}"`);
      setExpandedSubjects((prev) => ({ ...prev, [modalSubjectId]: true }));
    }

    setIsAddChapterOpen(false);
  };

  const handleAddInlineTopic = (subjectId: string, chapterId: string) => {
    const cleanTopic = normalizeSubject(inlineTopicDraft);
    if (!cleanTopic) return;
    const next = subjects.map((s) => {
      if (s.id !== subjectId) return s;
      return {
        ...s,
        chapters: s.chapters.map((ch) => {
          if (ch.id !== chapterId) return ch;
          const nextTopics = [
            ...ch.topics,
            {
              id: makeId('top'),
              title: cleanTopic,
              theoryDone: false,
              practiceDone: false,
            },
          ];
          return {
            ...ch,
            topics: nextTopics,
            theoryDone: false,
            practiceDone: false,
          };
        }),
      };
    });
    onChangeSubjects(next, `Added subtopic "${cleanTopic}"`);
    setInlineTopicDraft('');
    setAddingTopicForChapter(null);
  };

  const handleDeleteTopic = (subjectId: string, chapterId: string, topicId: string) => {
    const next = subjects.map((s) => {
      if (s.id !== subjectId) return s;
      return {
        ...s,
        chapters: s.chapters.map((ch) => {
          if (ch.id !== chapterId) return ch;
          const nextTopics = ch.topics.filter((t) => t.id !== topicId);
          return {
            ...ch,
            topics: nextTopics,
            theoryDone:
              nextTopics.length > 0 ? nextTopics.every((t) => t.theoryDone) : ch.theoryDone,
            practiceDone:
              nextTopics.length > 0
                ? nextTopics.every((t) => t.practiceDone)
                : ch.practiceDone,
          };
        }),
      };
    });
    onChangeSubjects(next, 'Removed subtopic');
  };

  const handleDeleteChapter = (subjectId: string, chapterId: string) => {
    const next = subjects.map((s) =>
      s.id === subjectId
        ? { ...s, chapters: s.chapters.filter((ch) => ch.id !== chapterId) }
        : s,
    );
    onChangeSubjects(next, 'Removed chapter');
  };

  const handleImportPlainSyllabus = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const imported = parsePlainSyllabusText(pasteText);
      if (pasteMode === 'replace') {
        onChangeSubjects(
          imported,
          `Imported ${imported.length} subject${imported.length === 1 ? '' : 's'}`,
        );
      } else {
        const merged = [...subjects];
        for (const incSub of imported) {
          const existingIdx = merged.findIndex(
            (s) => s.name.toLowerCase() === incSub.name.toLowerCase(),
          );
          if (existingIdx >= 0) {
            merged[existingIdx] = {
              ...merged[existingIdx],
              chapters: [...merged[existingIdx].chapters, ...incSub.chapters],
            };
          } else {
            merged.push(incSub);
          }
        }
        onChangeSubjects(
          merged,
          `Merged ${imported.length} subject${imported.length === 1 ? '' : 's'}`,
        );
      }
      setIsPasteModalOpen(false);
      setPasteText('');
      setPasteError(undefined);
    } catch (err) {
      setPasteError(err instanceof Error ? err.message : 'Unable to parse syllabus text.');
    }
  };

  const handleOpenShareCard = async () => {
    setIsShareOpen(true);
    setIsGeneratingCard(true);
    try {
      const dataUrl = await generateShareProgressCardDataUrl({
        studentName: profile.name,
        targetTitle: targetGoal?.targetTitle || profile.className,
        avatarDataUrl: profile.avatarDataUrl,
        metrics,
        subjects,
      });
      setShareCardUrl(dataUrl);
    } finally {
      setIsGeneratingCard(false);
    }
  };

  const handleSeedFromProfileSubjects = () => {
    const seeded: SyllabusSubject[] = profile.subjects.map((subName) => ({
      id: makeId('subj'),
      name: subName,
      chapters: [
        {
          id: makeId('ch'),
          title: 'Unit 1: Core Fundamentals',
          theoryDone: false,
          practiceDone: false,
          topics: [],
          isSample: false,
        },
      ],
    }));
    onChangeSubjects(seeded, `Initialized ${seeded.length} subjects`);
  };

  const timeSavedText = countdown.deadlineMs
    ? formatTimeSavedBeforeDeadline(countdown.deadlineMs, Date.now())
    : 'Ahead of target schedule';

  return (
    <div className="view-stack" data-testid="syllabus-matrix-view">
      {/* 1. Live Target Countdown Banner */}
      <section className="card syllabus-countdown-card" aria-label="Target exam countdown">
        <div className="syllabus-countdown-head">
          <div>
            <p className="card-eyebrow">
              <Clock size={11} style={{ verticalAlign: '-1px', marginRight: 4 }} />
              {targetGoal?.targetTitle || profile.className || 'Exam Target'} Countdown
            </p>
            <p className="metric-sub mono" style={{ margin: '0.15rem 0 0', fontSize: '0.76rem' }}>
              {countdown.hasTarget
                ? `Target: ${countdown.targetDisplay}`
                : 'No deadline configured yet'}
            </p>
          </div>

          {!countdown.hasTarget ? (
            <button type="button" className="btn btn-accent btn-sm" onClick={onOpenTargetTab}>
              <CalendarClock size={13} />
              Set Target Date
            </button>
          ) : (
            <button type="button" className="btn btn-sm" onClick={onOpenTargetTab}>
              <CalendarClock size={13} />
              Edit Target
            </button>
          )}
        </div>

        {countdown.hasTarget && !countdown.concluded && (
          <div className="countdown-digits-row" aria-label="Time remaining until target deadline">
            {[
              { val: countdown.days, lbl: 'Days' },
              { val: countdown.hours, lbl: 'Hours' },
              { val: countdown.mins, lbl: 'Mins' },
              { val: countdown.secs, lbl: 'Secs' },
            ].map((cell) => (
              <div key={cell.lbl} className="countdown-digit-box">
                <span className="countdown-digit-val mono">{cell.val}</span>
                <span className="countdown-digit-lbl">{cell.lbl}</span>
              </div>
            ))}
          </div>
        )}

        {countdown.hasTarget && countdown.concluded && (
          <div className="pill-tag pill-tag--amber mono" style={{ marginTop: '0.6rem' }}>
            Target examination deadline concluded — update date in Target tab if needed.
          </div>
        )}
      </section>

      {/* 2. 3-Card Percentage Matrix (Overall %, Theory %, Practice %) */}
      <section className="matrix-grid-3" aria-label="Syllabus percentage matrix">
        <article className="card matrix-tile">
          <div className="matrix-tile-head">
            <span className="card-eyebrow">Overall Mastery</span>
            <span
              className="matrix-pct mono"
              style={{ color: 'var(--lime-text)' }}
              data-testid="matrix-master-pct"
            >
              {metrics.masterPct}%
            </span>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={metrics.masterPct}
            aria-label="Overall syllabus mastery percentage"
          >
            <div className="progress-fill" style={{ width: `${metrics.masterPct}%` }} />
          </div>
          <p className="metric-sub mono" style={{ margin: '0.45rem 0 0', fontSize: '0.74rem' }}>
            {metrics.completedMilestones}/{metrics.totalMilestones} milestones ·{' '}
            {metrics.completedChapters}/{metrics.totalChapters} chapters
          </p>
        </article>

        <article className="card matrix-tile">
          <div className="matrix-tile-head">
            <span className="card-eyebrow">Theory &amp; Concepts</span>
            <span
              className="matrix-pct mono"
              style={{ color: 'var(--cobalt)' }}
              data-testid="matrix-theory-pct"
            >
              {metrics.theoryPct}%
            </span>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={metrics.theoryPct}
            aria-label="Theory completion percentage"
          >
            <div
              className="progress-fill progress-fill--cobalt"
              style={{ width: `${metrics.theoryPct}%` }}
            />
          </div>
          <p className="metric-sub mono" style={{ margin: '0.45rem 0 0', fontSize: '0.74rem' }}>
            {metrics.completedTheoryUnits}/{metrics.totalTheoryUnits} theory units
          </p>
        </article>

        <article className="card matrix-tile">
          <div className="matrix-tile-head">
            <span className="card-eyebrow">Question Practice</span>
            <span
              className="matrix-pct mono"
              style={{ color: 'var(--emerald)' }}
              data-testid="matrix-practice-pct"
            >
              {metrics.practicePct}%
            </span>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={metrics.practicePct}
            aria-label="Practice completion percentage"
          >
            <div
              className="progress-fill progress-fill--complete"
              style={{ width: `${metrics.practicePct}%` }}
            />
          </div>
          <p className="metric-sub mono" style={{ margin: '0.45rem 0 0', fontSize: '0.74rem' }}>
            {metrics.completedPracticeUnits}/{metrics.totalPracticeUnits} practice units
          </p>
        </article>
      </section>

      {/* 3. Filter Pills, Search & Action Buttons */}
      <section className="card">
        <div className="syllabus-toolbar-top">
          <div className="syllabus-search-wrap">
            <Search size={14} className="syllabus-search-icon" aria-hidden="true" />
            <input
              type="search"
              className="input syllabus-search-input"
              placeholder="Search subjects, chapters, or subtopics..."
              aria-label="Search syllabus chapters"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="syllabus-toolbar-actions">
            <button type="button" className="btn btn-sm" onClick={() => setIsPasteModalOpen(true)}>
              <FileText size={13} />
              Paste Syllabus
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={handleOpenShareCard}
              disabled={subjects.length === 0}
            >
              <Share2 size={13} />
              Share Card
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleOpenAddChapter}>
              <Plus size={13} />
              Add Chapter
            </button>
          </div>
        </div>

        {/* Subject Pills */}
        {subjects.length > 0 && (
          <div className="chip-row" style={{ marginTop: '0.75rem' }} role="tablist" aria-label="Filter syllabus by subject">
            <button
              type="button"
              role="tab"
              aria-selected={activeSubjectId === 'all'}
              className={`chip ${activeSubjectId === 'all' ? 'is-selected' : ''}`}
              onClick={() => setActiveSubjectId('all')}
            >
              All ({metrics.masterPct}%)
            </button>
            {subjects.map((sub) => {
              const stat = metrics.subjectStats[sub.id];
              return (
                <button
                  key={sub.id}
                  type="button"
                  role="tab"
                  aria-selected={activeSubjectId === sub.id}
                  className={`chip ${activeSubjectId === sub.id ? 'is-selected' : ''}`}
                  onClick={() => setActiveSubjectId(sub.id)}
                >
                  {sub.name} ({stat ? stat.completionPct : 0}%)
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Subjects Accordion & Chapter Cards */}
      {subjects.length === 0 ? (
        <section className="card empty-state">
          <BookOpen size={24} style={{ marginBottom: '0.4rem', color: 'var(--lime-text)' }} />
          <p style={{ margin: 0, fontWeight: 700, fontSize: '0.96rem' }}>
            Your syllabus tracker is ready
          </p>
          <p className="metric-sub" style={{ margin: '0.2rem 0 0.9rem', fontSize: '0.82rem' }}>
            Add chapters individually, paste an entire syllabus, or initialize starter units for your{' '}
            {profile.subjects.length} subjects.
          </p>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            {profile.subjects.length > 0 && (
              <button type="button" className="btn btn-accent btn-sm" onClick={handleSeedFromProfileSubjects}>
                <Layers size={13} />
                Load My {profile.subjects.length} Subjects
              </button>
            )}
            <button type="button" className="btn btn-primary btn-sm" onClick={handleOpenAddChapter}>
              <Plus size={13} />
              Add First Chapter
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setIsPasteModalOpen(true)}>
              <FileText size={13} />
              Paste Plain Text
            </button>
          </div>
        </section>
      ) : filteredSubjects.length === 0 ? (
        <section className="card empty-state">
          <p style={{ margin: 0, fontWeight: 700 }}>No matching chapters found</p>
          <p className="metric-sub" style={{ margin: '0.25rem 0 0.7rem', fontSize: '0.82rem' }}>
            Try another search keyword or switch to All subjects.
          </p>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setSearchQuery('');
              setActiveSubjectId('all');
            }}
          >
            Reset Filters
          </button>
        </section>
      ) : (
        <div className="view-stack" data-testid="syllabus-subjects-accordion">
          {filteredSubjects.map((sub, idx) => {
            const stat = metrics.subjectStats[sub.id];
            const pct = stat ? stat.completionPct : 0;
            const expanded = isSubjectExpanded(sub.id, idx);

            return (
              <section key={sub.id} className="card subject-accordion-card">
                <button
                  type="button"
                  className="subject-accordion-trigger"
                  aria-expanded={expanded}
                  onClick={() =>
                    setExpandedSubjects((prev) => ({
                      ...prev,
                      [sub.id]: !expanded,
                    }))
                  }
                >
                  <div className="subject-accordion-left">
                    {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span className="subject-accordion-name">{sub.name}</span>
                    <span className="pill-tag mono">
                      {stat?.masteredChapters ?? 0}/{sub.chapters.length} conquered
                    </span>
                  </div>

                  <span
                    className={`pill-tag mono ${
                      pct === 100
                        ? 'pill-tag--emerald'
                        : pct >= 50
                          ? 'pill-tag--lime'
                          : 'pill-tag--cobalt'
                    }`}
                  >
                    {pct}%
                  </span>
                </button>

                {expanded && (
                  <div className="subject-chapters-stack">
                    {sub.chapters.length === 0 ? (
                      <div className="empty-inline-row">
                        <span className="metric-sub" style={{ fontSize: '0.82rem' }}>
                          No chapters in {sub.name} yet.
                        </span>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            setModalSubjectId(sub.id);
                            setNewChapterTitle('');
                            setNewSubtopicsCsv('');
                            setChapterFormError(undefined);
                            setIsAddChapterOpen(true);
                          }}
                        >
                          <Plus size={12} />
                          Add Chapter
                        </button>
                      </div>
                    ) : (
                      sub.chapters.map((ch) => {
                        const hasTopics = ch.topics.length > 0;
                        const tDoneCount = hasTopics
                          ? ch.topics.filter((t) => t.theoryDone).length
                          : ch.theoryDone
                            ? 1
                            : 0;
                        const pDoneCount = hasTopics
                          ? ch.topics.filter((t) => t.practiceDone).length
                          : ch.practiceDone
                            ? 1
                            : 0;
                        const isMastered = ch.theoryDone && ch.practiceDone;

                        return (
                          <article
                            key={ch.id}
                            className={`unit-card ${isMastered ? 'is-mastered' : ''}`}
                          >
                            <div className="unit-card-top">
                              <div className="unit-title-col">
                                <div className="unit-title-line">
                                  <h3 className="unit-title">{ch.title}</h3>
                                  {isMastered && (
                                    <span className="pill-tag pill-tag--emerald mono">
                                      ✓ 100%
                                    </span>
                                  )}
                                </div>
                                {hasTopics && (
                                  <div className="unit-subbadges mono">
                                    <span>
                                      Theory {tDoneCount}/{ch.topics.length}
                                    </span>
                                    <span>·</span>
                                    <span>
                                      Practice {pDoneCount}/{ch.topics.length}
                                    </span>
                                  </div>
                                )}
                              </div>

                              <div className="unit-actions-col">
                                {!hasTopics && (
                                  <>
                                    <button
                                      type="button"
                                      className={`milestone-btn milestone-btn--theory ${
                                        ch.theoryDone ? 'is-done' : ''
                                      }`}
                                      aria-pressed={ch.theoryDone}
                                      onClick={() =>
                                        handleToggleChapterMilestone(sub.id, ch.id, 'theory')
                                      }
                                    >
                                      {ch.theoryDone ? <Check size={12} /> : <Circle size={12} />}
                                      Theory
                                    </button>
                                    <button
                                      type="button"
                                      className={`milestone-btn milestone-btn--practice ${
                                        ch.practiceDone ? 'is-done' : ''
                                      }`}
                                      aria-pressed={ch.practiceDone}
                                      onClick={() =>
                                        handleToggleChapterMilestone(sub.id, ch.id, 'practice')
                                      }
                                    >
                                      {ch.practiceDone ? <Check size={12} /> : <Circle size={12} />}
                                      Practice
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  className="btn btn-sm"
                                  onClick={() => {
                                    setAddingTopicForChapter(
                                      addingTopicForChapter === ch.id ? null : ch.id,
                                    );
                                    setInlineTopicDraft('');
                                  }}
                                  title="Add subtopic"
                                >
                                  <Plus size={12} />
                                  Topic
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-icon btn-sm"
                                  aria-label={`Delete chapter ${ch.title}`}
                                  onClick={() => handleDeleteChapter(sub.id, ch.id)}
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </div>

                            {/* Inline add subtopic */}
                            {addingTopicForChapter === ch.id && (
                              <div className="inline-subtopic-form">
                                <input
                                  type="text"
                                  className="input"
                                  placeholder="Subtopic name (e.g. Double Angle Identities)..."
                                  value={inlineTopicDraft}
                                  onChange={(e) => setInlineTopicDraft(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleAddInlineTopic(sub.id, ch.id);
                                    }
                                  }}
                                />
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => handleAddInlineTopic(sub.id, ch.id)}
                                >
                                  Add
                                </button>
                              </div>
                            )}

                            {/* Subtopics */}
                            {hasTopics && (
                              <div className="subtopics-list">
                                {ch.topics.map((topic) => (
                                  <div
                                    key={topic.id}
                                    className={`subtopic-row ${
                                      topic.theoryDone && topic.practiceDone ? 'is-done' : ''
                                    }`}
                                  >
                                    <span className="subtopic-name">{topic.title}</span>
                                    <div className="subtopic-btns">
                                      <button
                                        type="button"
                                        className={`milestone-btn milestone-btn--sm milestone-btn--theory ${
                                          topic.theoryDone ? 'is-done' : ''
                                        }`}
                                        aria-pressed={topic.theoryDone}
                                        onClick={() =>
                                          handleToggleTopicMilestone(
                                            sub.id,
                                            ch.id,
                                            topic.id,
                                            'theory',
                                          )
                                        }
                                      >
                                        {topic.theoryDone ? (
                                          <Check size={11} />
                                        ) : (
                                          <Circle size={11} />
                                        )}
                                        Theory
                                      </button>
                                      <button
                                        type="button"
                                        className={`milestone-btn milestone-btn--sm milestone-btn--practice ${
                                          topic.practiceDone ? 'is-done' : ''
                                        }`}
                                        aria-pressed={topic.practiceDone}
                                        onClick={() =>
                                          handleToggleTopicMilestone(
                                            sub.id,
                                            ch.id,
                                            topic.id,
                                            'practice',
                                          )
                                        }
                                      >
                                        {topic.practiceDone ? (
                                          <Check size={11} />
                                        ) : (
                                          <Circle size={11} />
                                        )}
                                        Practice
                                      </button>
                                      <button
                                        type="button"
                                        className="btn btn-icon btn-sm"
                                        aria-label={`Delete subtopic ${topic.title}`}
                                        onClick={() =>
                                          handleDeleteTopic(sub.id, ch.id, topic.id)
                                        }
                                      >
                                        <X size={11} />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </article>
                        );
                      })
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Modal 1: Add Chapter */}
      {isAddChapterOpen && (
        <div
          className="install-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-chapter-title"
        >
          <div className="install-modal">
            <div className="card-header" style={{ marginBottom: '0.8rem' }}>
              <div>
                <p className="card-eyebrow">Syllabus Builder</p>
                <h2 id="add-chapter-title" className="card-title">
                  Add Chapter / Unit
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-icon btn-sm"
                onClick={() => setIsAddChapterOpen(false)}
                aria-label="Close modal"
              >
                <X size={14} />
              </button>
            </div>

            <form className="form-stack" onSubmit={handleSaveChapter}>
              <div className="field">
                <label htmlFor="modal-chapter-subject" className="field-label">
                  Subject
                </label>
                <select
                  id="modal-chapter-subject"
                  className="select"
                  value={modalSubjectId}
                  onChange={(e) => setModalSubjectId(e.target.value)}
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                  <option value="__new__">+ New Subject...</option>
                </select>
              </div>

              {modalSubjectId === '__new__' && (
                <div className="field">
                  <label htmlFor="modal-new-subject-name" className="field-label">
                    New Subject Name
                  </label>
                  <input
                    id="modal-new-subject-name"
                    type="text"
                    className="input"
                    placeholder="e.g. Organic Chemistry"
                    value={newSubjectName}
                    onChange={(e) => {
                      setNewSubjectName(e.target.value);
                      setChapterFormError(undefined);
                    }}
                  />
                </div>
              )}

              <div className="field">
                <label htmlFor="modal-chapter-name" className="field-label">
                  Chapter / Unit Title
                </label>
                <input
                  id="modal-chapter-name"
                  type="text"
                  className="input"
                  placeholder="e.g. Rotational Dynamics"
                  value={newChapterTitle}
                  onChange={(e) => {
                    setNewChapterTitle(e.target.value);
                    setChapterFormError(undefined);
                  }}
                />
              </div>

              <div className="field">
                <label htmlFor="modal-subtopics-csv" className="field-label">
                  Subtopics (Optional, comma-separated)
                </label>
                <input
                  id="modal-subtopics-csv"
                  type="text"
                  className="input"
                  placeholder="e.g. Moment of Inertia, Torque, Angular Momentum"
                  value={newSubtopicsCsv}
                  onChange={(e) => setNewSubtopicsCsv(e.target.value)}
                />
              </div>

              {chapterFormError && (
                <p className="field-error" role="alert">
                  {chapterFormError}
                </p>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.45rem' }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setIsAddChapterOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Save Chapter
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Paste Plain-Text Syllabus Importer */}
      {isPasteModalOpen && (
        <div
          className="install-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="paste-syllabus-title"
        >
          <div className="install-modal" style={{ maxWidth: 520 }}>
            <div className="card-header" style={{ marginBottom: '0.8rem' }}>
              <div>
                <p className="card-eyebrow">Quick Importer</p>
                <h2 id="paste-syllabus-title" className="card-title">
                  Paste Plain-Text Syllabus
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-icon btn-sm"
                onClick={() => setIsPasteModalOpen(false)}
                aria-label="Close importer"
              >
                <X size={14} />
              </button>
            </div>

            <form className="form-stack" onSubmit={handleImportPlainSyllabus}>
              <div className="field">
                <label htmlFor="paste-syllabus-textarea" className="field-label">
                  Format: Subject name, numbered chapters, optional `- subtopic`
                </label>
                <textarea
                  id="paste-syllabus-textarea"
                  rows={7}
                  className="input mono"
                  style={{ fontSize: '0.8rem', lineHeight: 1.5 }}
                  placeholder={`# Physics\n1. Electrostatics\n- Coulomb Law\n- Gauss Law\n2. Current Electricity\n# Maths\n1. Matrices & Determinants`}
                  value={pasteText}
                  onChange={(e) => {
                    setPasteText(e.target.value);
                    setPasteError(undefined);
                  }}
                />
              </div>

              <div className="pill-tag mono" style={{ justifyContent: 'space-between' }}>
                <span>
                  Detected: {pastePreviewStats.subjectCount} subjects ·{' '}
                  {pastePreviewStats.chapterCount} chapters ·{' '}
                  {pastePreviewStats.subtopicCount} subtopics
                </span>
              </div>

              <div className="segmented" role="group" aria-label="Import strategy">
                <button
                  type="button"
                  className={`segmented-btn ${pasteMode === 'merge' ? 'is-active' : ''}`}
                  onClick={() => setPasteMode('merge')}
                >
                  Merge with Current
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${pasteMode === 'replace' ? 'is-active' : ''}`}
                  onClick={() => setPasteMode('replace')}
                >
                  Replace Syllabus
                </button>
              </div>

              {pasteError && (
                <p className="field-error" role="alert">
                  {pasteError}
                </p>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.45rem' }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setIsPasteModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Import Syllabus
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Offline Share Progress Card */}
      {isShareOpen && (
        <div
          className="install-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-card-title"
        >
          <div className="install-modal" style={{ maxWidth: 460 }}>
            <div className="card-header" style={{ marginBottom: '0.8rem' }}>
              <div>
                <p className="card-eyebrow">Offline PNG Card</p>
                <h2 id="share-card-title" className="card-title">
                  Syllabus Progress Snapshot
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-icon btn-sm"
                onClick={() => setIsShareOpen(false)}
                aria-label="Close share card"
              >
                <X size={14} />
              </button>
            </div>

            {isGeneratingCard ? (
              <p className="metric-sub" style={{ textAlign: 'center', padding: '2rem 0' }}>
                Generating snapshot...
              </p>
            ) : shareCardUrl ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <img
                  src={shareCardUrl}
                  alt="Study Maxer Syllabus Progress Card"
                  style={{
                    width: '100%',
                    maxHeight: 380,
                    objectFit: 'contain',
                    borderRadius: '12px',
                    border: '1px solid var(--border)',
                  }}
                />
                <a
                  href={shareCardUrl}
                  download="studymaxer-progress.png"
                  className="btn btn-primary btn-sm"
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  <Download size={13} />
                  Download Snapshot PNG
                </a>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Modal 4: Silent Early Completion Celebration (ZERO SOUND!) */}
      {isVictoryOpen && (
        <div
          className="install-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="victory-modal-heading"
        >
          <div className="install-modal victory-modal-card">
            <canvas
              ref={confettiCanvasRef}
              className="victory-confetti-layer"
              aria-hidden="true"
            />
            <div className="victory-inner">
              <div className="victory-badge-icon">
                <Award size={28} />
              </div>
              <span className="pill-tag pill-tag--lime mono">
                <Sparkles size={11} />
                100% SYLLABUS CONQUERED
              </span>
              <h2 id="victory-modal-heading" className="card-title" style={{ fontSize: '1.3rem', marginTop: '0.5rem' }}>
                100% Mastery Achieved!
              </h2>
              {countdown.hasTarget && !countdown.concluded && (
                <div className="victory-saved-box mono">
                  <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
                    TIME SAVED BEFORE TARGET DEADLINE
                  </span>
                  <strong>{timeSavedText}</strong>
                </div>
              )}
              <p className="metric-sub" style={{ fontSize: '0.82rem', margin: '0.35rem 0 0.9rem' }}>
                Every theory unit and practice set across your syllabus is marked complete.
              </p>
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-accent btn-sm"
                  onClick={() => {
                    setIsVictoryOpen(false);
                    void handleOpenShareCard();
                  }}
                >
                  <Share2 size={13} />
                  Share Victory Card
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setIsVictoryOpen(false)}
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
