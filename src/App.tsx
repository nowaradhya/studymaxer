import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpenCheck,
  BookPlus,
  Camera,
  CheckCircle2,
  Download,
  Headphones,
  History,
  Home,
  LayoutDashboard,
  LogOut,
  Moon,
  Pencil,
  PlusCircle,
  RotateCcw,
  Sparkles,
  Sun,
  Target,
  Trash2,
  Undo2,
  WifiOff,
  X,
} from 'lucide-react';
import { AvatarCropModal } from './components/AvatarCropModal';
import { DashboardOverview } from './components/DashboardOverview';
import { LandingPage } from './components/LandingPage';
import { ModalPortal } from './components/ModalPortal';
import { ProfileOnboarding } from './components/ProfileOnboarding';
import { ProfileSettingsModal } from './components/ProfileSettingsModal';
import { StudyEntryForm } from './components/StudyEntryForm';
import { FloatingStudyTimer } from './components/FloatingStudyTimer';
import { StudyFinishModal } from './components/StudyFinishModal';
import { StudyFullscreenOverlay } from './components/StudyFullscreenOverlay';
import { StudyHistory } from './components/StudyHistory';
import { StudyRoomView } from './components/StudyRoomView';
import { SubjectChart } from './components/SubjectChart';
import { SubjectPickerModal } from './components/SubjectPickerModal';
import { SyllabusMatrixView } from './components/SyllabusMatrixView';
import { SyllabusTracker } from './components/SyllabusTracker';
import { TotalResetModal } from './components/TotalResetModal';
import { Weekly3DTracker } from './components/Weekly3DTracker';
import { useExternalFloatingPip } from './hooks/useExternalFloatingPip';
import { usePwaInstall } from './hooks/usePwaInstall';
import { formatStopwatchParts, useStudyRoomTimer } from './hooks/useStudyRoomTimer';
import { useTheme } from './hooks/useTheme';
import type {
  AppMode,
  AppRoute,
  AppView,
  ConfidenceLevel,
  PersistedState,
  PersistedUiState,
  StreamOption,
  StudentProfile,
  StudyFilters,
  StudyLog,
  SyllabusItem,
  SyllabusStatus,
  SyllabusSubject,
  TargetGoal,
} from './types/study';
import { getBuildMetadata } from './utils/buildInfo';
import { getDeterministicCartoonAvatar } from './utils/cartoonAvatars';
import { formatReadableDate, getLocalISODate } from './utils/dateUtils';
import {
  buildEmptySyllabusSubjectsFromList,
  createInitialState,
  createSampleLogs,
  createSampleSyllabusItems,
  createSampleSyllabusSubjects,
  createSampleTargetGoal,
  DEFAULT_DAILY_GOAL_HOURS,
  DEFAULT_WEEKLY_GOAL_HOURS,
  hasPersistedMainProfile,
  loadPlannerState,
  MAIN_STORAGE_KEY,
  SAMPLE_STORAGE_KEY,
  savePlannerState,
} from './utils/storage';
import { calculateSyllabusMatrixMetrics } from './utils/syllabusEngine';
import { deriveWeeklyGoalFromDaily } from './utils/validation';
import {
  computeBurnRate,
  computeStudyStreaks,
  computeSubjectStats,
  computeSyllabusSummary,
  computeTodayLoggedMinutes,
  computeWeeklyProgress,
  filterLogs,
  formatDuration,
  generateSmartAlerts,
  getWeakestSubject,
  sortLogsNewestFirst,
} from './utils/studyAnalytics';

interface ToastState {
  id: number;
  message: string;
  undoLog?: {
    log: StudyLog;
  };
}

function getRouteFromLocation(): AppRoute {
  if (typeof window === 'undefined') return 'landing';
  const path = window.location.pathname;
  if (path.startsWith('/demo')) return 'demo';
  if (path.startsWith('/sample')) return 'sample';
  if (path.startsWith('/app')) return 'app';
  return 'landing';
}

function getInitialRoute(): AppRoute {
  const fromPath = getRouteFromLocation();
  if (fromPath === 'landing' && hasPersistedMainProfile()) {
    window.history.replaceState({}, '', '/app');
    return 'app';
  }
  return fromPath;
}

function routeToMode(route: AppRoute): AppMode {
  return route === 'sample' || route === 'demo' ? 'sample' : 'main';
}

function routeToPath(route: AppRoute): string {
  if (route === 'demo') return '/demo';
  if (route === 'sample') return '/sample';
  if (route === 'app') return '/app';
  return '/';
}

function generateId(prefix = 'item'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const EMPTY_FILTERS: StudyFilters = {
  subject: 'ALL',
  fromDate: '',
  toDate: '',
  query: '',
};

export function App() {
  const [todayISO] = useState<string>(() => getLocalISODate());
  const [route, setRoute] = useState<AppRoute>(() => getInitialRoute());
  const mode = routeToMode(route);
  const [plannerState, setPlannerState] = useState<PersistedState>(() =>
    loadPlannerState(routeToMode(route), getLocalISODate()),
  );
  const activeView: AppView = plannerState.uiState?.activeView ?? 'overview';
  const filters: StudyFilters = plannerState.uiState?.historyFilters ?? EMPTY_FILTERS;
  const [prefillSubject, setPrefillSubject] = useState<string | null>(null);
  const [isSubjectModalOpen, setIsSubjectModalOpen] = useState(false);
  const [isDpModalOpen, setIsDpModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isSyllabusGuideOpen, setIsSyllabusGuideOpen] = useState(false);
  const [isTotalResetModalOpen, setIsTotalResetModalOpen] = useState(false);
  const [isFinishModalOpen, setIsFinishModalOpen] = useState(false);
  const [lastSavedStudyBanner, setLastSavedStudyBanner] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const toastTimerRef = useRef<number | null>(null);
  const buildInfo = useMemo(() => getBuildMetadata(), []);
  const { theme, toggleTheme } = useTheme();
  const studyRoom = useStudyRoomTimer();
  const studyRoomClock = formatStopwatchParts(studyRoom.elapsedMs).compact;

  const {
    canOneClickInstall,
    isInstalled,
    showManualHint,
    triggerInstall,
    dismissManualHint,
  } = usePwaInstall();

  useEffect(() => {
    if (route === 'landing') return;
    savePlannerState(mode, plannerState);
  }, [route, mode, plannerState]);

  useEffect(() => {
    const onPopState = () => {
      const nextRoute = getRouteFromLocation();
      setRoute(nextRoute);
      if (nextRoute !== 'landing') {
        setPlannerState(loadPlannerState(routeToMode(nextRoute), todayISO));
      }
    };
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('popstate', onPopState);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [todayISO]);

  const showToast = useCallback((message: string, undoLog?: StudyLog) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    const nextToast: ToastState = {
      id: Date.now(),
      message,
      undoLog: undoLog ? { log: undoLog } : undefined,
    };
    setToast(nextToast);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 6000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const updateUiState = useCallback((patch: Partial<PersistedUiState>) => {
    setPlannerState((prev) => ({
      ...prev,
      uiState: {
        ...(prev.uiState ?? {}),
        ...patch,
      },
    }));
  }, []);

  const setFilters = useCallback(
    (nextFilters: StudyFilters) => {
      updateUiState({ historyFilters: nextFilters });
    },
    [updateUiState],
  );

  const handleNavigateRoute = useCallback(
    (targetRoute: AppRoute) => {
      const targetPath = routeToPath(targetRoute);
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      setRoute(targetRoute);
      if (targetRoute !== 'landing') {
        setPlannerState(loadPlannerState(routeToMode(targetRoute), todayISO));
      }
      window.scrollTo?.({ top: 0, behavior: 'smooth' });
    },
    [todayISO],
  );

  const handleSelectView = useCallback(
    (view: AppView) => {
      updateUiState({ activeView: view });
      window.scrollTo?.({ top: 0, behavior: 'smooth' });
    },
    [updateUiState],
  );

  const handleStopAndRedirectToStudy = useCallback(() => {
    if (studyRoom.status === 'running') {
      studyRoom.pause();
    }
    studyRoom.setDisplayMode('background');
    updateUiState({ activeView: 'study' });
    setIsFinishModalOpen(true);
    try {
      window.focus();
    } catch {
      // Ignore focus blocks
    }
  }, [studyRoom, updateUiState]);

  const externalPip = useExternalFloatingPip({
    status: studyRoom.status,
    clockText: studyRoomClock,
    onTogglePause: () => studyRoom.toggle(true),
    onStopAndRedirect: handleStopAndRedirectToStudy,
    onAutoFloatDisplay: () => {
      if (studyRoom.status === 'running') {
        studyRoom.setDisplayMode('floating');
      }
    },
  });

  const handleFloatTimer = useCallback(() => {
    studyRoom.setDisplayMode('floating');
    void externalPip.openExternalFloating();
  }, [studyRoom, externalPip]);

  // Global desktop Spacebar shortcut for Study Room & Fullscreen Focus Mode
  useEffect(() => {
    const isSignedIn = route !== 'landing' && plannerState.profile !== null;
    const anyModalOpen =
      isFinishModalOpen ||
      isSubjectModalOpen ||
      isDpModalOpen ||
      isProfileModalOpen ||
      isSyllabusGuideOpen ||
      isTotalResetModalOpen ||
      showManualHint;

    const studyActive =
      activeView === 'study' || (studyRoom.hasSession && studyRoom.displayMode === 'fullscreen');

    if (!isSignedIn || !studyActive || anyModalOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' && event.key !== ' ') return;
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      setLastSavedStudyBanner(null);
      if (studyRoom.status !== 'running') {
        externalPip.armAutoPip();
      }
      studyRoom.toggle(studyRoom.displayMode === 'fullscreen');
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    route,
    plannerState.profile,
    activeView,
    studyRoom,
    externalPip,
    isFinishModalOpen,
    isSubjectModalOpen,
    isDpModalOpen,
    isProfileModalOpen,
    isSyllabusGuideOpen,
    isTotalResetModalOpen,
    showManualHint,
  ]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title =
      studyRoom.hasSession && route !== 'landing'
        ? `${studyRoomClock} · Study Maxer`
        : 'Study Maxer — Smart Study Planner';
  }, [studyRoom.hasSession, studyRoomClock, route]);

  const handleLogin = useCallback(
    (profile: StudentProfile, options?: { syncWeeklyFromDaily?: boolean }) => {
      const hasExistingChapters = plannerState.syllabusSubjects.some(
        (s) => s.chapters.length > 0,
      );
      const nextDaily = profile.dailyGoalHours ?? DEFAULT_DAILY_GOAL_HOURS;
      setPlannerState((prev) => ({
        ...prev,
        hasInitialized: true,
        profile: {
          ...profile,
          dailyGoalHours: nextDaily,
        },
        weeklyGoalHours: options?.syncWeeklyFromDaily
          ? deriveWeeklyGoalFromDaily(nextDaily)
          : prev.weeklyGoalHours,
        syllabusSubjects:
          prev.syllabusSubjects.length > 0
            ? prev.syllabusSubjects
            : buildEmptySyllabusSubjectsFromList(profile.subjects),
        uiState: {
          ...(prev.uiState ?? {}),
          activeView: prev.uiState?.activeView ?? 'overview',
        },
      }));
      if (!hasExistingChapters) {
        setIsSyllabusGuideOpen(true);
      }
      showToast(`Welcome, ${profile.name}`);
    },
    [plannerState.syllabusSubjects, showToast],
  );

  const handleSaveProfileSettings = useCallback(
    (
      updated: { name: string; className: string; dailyGoalHours: number },
      syncWeeklyGoal: boolean,
    ) => {
      const nextWeekly = deriveWeeklyGoalFromDaily(updated.dailyGoalHours);
      setPlannerState((prev) =>
        prev.profile
          ? {
              ...prev,
              profile: {
                ...prev.profile,
                name: updated.name,
                className: updated.className,
                dailyGoalHours: updated.dailyGoalHours,
              },
              weeklyGoalHours: syncWeeklyGoal ? nextWeekly : prev.weeklyGoalHours,
            }
          : prev,
      );
      showToast(
        syncWeeklyGoal
          ? `Profile updated · ${updated.dailyGoalHours}h/day (${nextWeekly}h/week)`
          : `Profile updated · ${updated.dailyGoalHours}h/day`,
      );
    },
    [showToast],
  );

  const handleLogout = useCallback(() => {
    setPlannerState((prev) => ({
      ...prev,
      profile: null,
    }));
  }, []);

  const handleResetSampleFlow = useCallback(() => {
    const freshToday = getLocalISODate();
    const nextState = createInitialState('sample', freshToday);
    setPlannerState(nextState);
    showToast('Demo reset');
  }, [showToast]);

  const handleInstallClick = useCallback(async () => {
    const outcome = await triggerInstall();
    if (outcome === 'accepted') {
      showToast('Study Maxer installed!');
    }
  }, [triggerInstall, showToast]);

  const sortedLogs = useMemo(() => sortLogsNewestFirst(plannerState.logs), [plannerState.logs]);

  const filteredLogs = useMemo(
    () => filterLogs(sortedLogs, filters),
    [sortedLogs, filters],
  );

  const subjectStats = useMemo(
    () => computeSubjectStats(plannerState.logs, todayISO),
    [plannerState.logs, todayISO],
  );

  const availableSubjects = useMemo(
    () =>
      Array.from(
        new Set([
          ...(plannerState.profile?.subjects ?? []),
          ...subjectStats.map((s) => s.subject),
        ]),
      ).sort((a, b) => a.localeCompare(b)),
    [plannerState.profile?.subjects, subjectStats],
  );

  const weakestSubject = useMemo(() => getWeakestSubject(subjectStats), [subjectStats]);

  const weeklyProgress = useMemo(
    () => computeWeeklyProgress(plannerState.logs, plannerState.weeklyGoalHours, todayISO),
    [plannerState.logs, plannerState.weeklyGoalHours, todayISO],
  );

  const syllabusSummary = useMemo(
    () => computeSyllabusSummary(plannerState.syllabusItems, plannerState.logs, todayISO),
    [plannerState.syllabusItems, plannerState.logs, todayISO],
  );

  const syllabusMatrixMetrics = useMemo(
    () => calculateSyllabusMatrixMetrics(plannerState.syllabusSubjects),
    [plannerState.syllabusSubjects],
  );

  const burnRate = useMemo(
    () => computeBurnRate(plannerState.logs, plannerState.targetGoal, todayISO),
    [plannerState.logs, plannerState.targetGoal, todayISO],
  );

  const streaks = useMemo(
    () => computeStudyStreaks(plannerState.logs, todayISO),
    [plannerState.logs, todayISO],
  );

  const todayLoggedMinutes = useMemo(
    () => computeTodayLoggedMinutes(plannerState.logs, todayISO),
    [plannerState.logs, todayISO],
  );

  const smartAlerts = useMemo(
    () =>
      generateSmartAlerts(
        plannerState.logs,
        plannerState.weeklyGoalHours,
        todayISO,
        plannerState.targetGoal,
        plannerState.syllabusItems,
        {
          profileSubjects: plannerState.profile?.subjects,
          dailyGoalHours: plannerState.profile?.dailyGoalHours ?? DEFAULT_DAILY_GOAL_HOURS,
          className: plannerState.profile?.className,
          syllabusSubjects: plannerState.syllabusSubjects,
        },
      ),
    [
      plannerState.logs,
      plannerState.weeklyGoalHours,
      todayISO,
      plannerState.targetGoal,
      plannerState.syllabusItems,
      plannerState.profile,
      plannerState.syllabusSubjects,
    ],
  );

  const hasSampleData = useMemo(
    () =>
      plannerState.logs.some((l) => l.isSample) ||
      plannerState.syllabusItems.some((s) => s.isSample),
    [plannerState.logs, plannerState.syllabusItems],
  );

  const handleAddSession = useCallback(
    (entry: {
      date: string;
      subject: string;
      minutes: number;
      confidence: ConfidenceLevel;
    }) => {
      const newLog: StudyLog = {
        id: generateId('session'),
        date: entry.date,
        subject: entry.subject,
        minutes: entry.minutes,
        confidence: entry.confidence,
        createdAt: Date.now(),
        isSample: false,
      };
      setPlannerState((prev) => ({
        ...prev,
        logs: [newLog, ...prev.logs],
      }));
      showToast(`Added ${entry.subject} (${formatDuration(entry.minutes)})`);
    },
    [showToast],
  );

  const handleUpdateSession = useCallback(
    (
      id: string,
      updated: {
        date: string;
        subject: string;
        minutes: number;
        confidence: ConfidenceLevel;
      },
    ) => {
      setPlannerState((prev) => ({
        ...prev,
        logs: prev.logs.map((log) =>
          log.id === id
            ? {
                ...log,
                date: updated.date,
                subject: updated.subject,
                minutes: updated.minutes,
                confidence: updated.confidence,
                isSample: false,
              }
            : log,
        ),
      }));
      showToast(`Updated ${updated.subject} (${formatDuration(updated.minutes)})`);
    },
    [showToast],
  );

  const handleDeleteSession = useCallback(
    (id: string) => {
      const target = plannerState.logs.find((l) => l.id === id);
      if (!target) return;
      setPlannerState((prev) => ({
        ...prev,
        logs: prev.logs.filter((l) => l.id !== id),
      }));
      showToast(
        `Deleted ${target.subject} (${formatDuration(target.minutes)})`,
        target,
      );
    },
    [plannerState.logs, showToast],
  );

  const handleUndoDelete = useCallback(() => {
    if (!toast?.undoLog) return;
    const restored = toast.undoLog.log;
    setPlannerState((prev) => ({
      ...prev,
      logs: prev.logs.some((l) => l.id === restored.id)
        ? prev.logs
        : [restored, ...prev.logs],
    }));
    setToast(null);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, [toast]);

  const handleUpdateGoal = useCallback(
    (newGoalHours: number) => {
      setPlannerState((prev) => ({
        ...prev,
        weeklyGoalHours: newGoalHours,
      }));
      showToast(`Weekly goal: ${newGoalHours}h`);
    },
    [showToast],
  );

  const handleUpdateTargetGoal = useCallback(
    (goal: TargetGoal | null) => {
      setPlannerState((prev) => ({
        ...prev,
        targetGoal: goal,
      }));
      showToast(
        goal
          ? `Milestone: ${goal.targetTotalHours}h by ${goal.targetDate}`
          : 'Milestone cleared',
      );
    },
    [showToast],
  );

  const handleAddTopic = useCallback(
    (item: {
      subject: string;
      topic: string;
      status: SyllabusStatus;
      targetDate?: string;
    }) => {
      const now = Date.now();
      const newTopic: SyllabusItem = {
        id: generateId('topic'),
        subject: item.subject,
        topic: item.topic,
        status: item.status,
        targetDate: item.targetDate,
        createdAt: now,
        updatedAt: now,
        isSample: false,
      };
      setPlannerState((prev) => ({
        ...prev,
        syllabusItems: [newTopic, ...prev.syllabusItems],
      }));
      showToast(`Added "${item.topic}"`);
    },
    [showToast],
  );

  const handleUpdateTopic = useCallback(
    (
      id: string,
      updated: {
        subject: string;
        topic: string;
        status: SyllabusStatus;
        targetDate?: string;
      },
    ) => {
      setPlannerState((prev) => ({
        ...prev,
        syllabusItems: prev.syllabusItems.map((item) =>
          item.id === id
            ? {
                ...item,
                subject: updated.subject,
                topic: updated.topic,
                status: updated.status,
                targetDate: updated.targetDate,
                updatedAt: Date.now(),
                isSample: false,
              }
            : item,
        ),
      }));
      showToast(`Updated "${updated.topic}"`);
    },
    [showToast],
  );

  const handleChangeTopicStatus = useCallback(
    (id: string, status: SyllabusStatus) => {
      setPlannerState((prev) => ({
        ...prev,
        syllabusItems: prev.syllabusItems.map((item) =>
          item.id === id
            ? { ...item, status, updatedAt: Date.now(), isSample: false }
            : item,
        ),
      }));
      showToast(`Status: ${status}`);
    },
    [showToast],
  );

  const handleDeleteTopic = useCallback(
    (id: string) => {
      const target = plannerState.syllabusItems.find((i) => i.id === id);
      if (!target) return;
      setPlannerState((prev) => ({
        ...prev,
        syllabusItems: prev.syllabusItems.filter((i) => i.id !== id),
      }));
      showToast(`Removed "${target.topic}"`);
    },
    [plannerState.syllabusItems, showToast],
  );

  const handleClearAll = useCallback(() => {
    setPlannerState((prev) => ({
      ...prev,
      hasInitialized: true,
      logs: [],
      syllabusItems: [],
      syllabusSubjects: [],
      targetGoal: null,
      uiState: {
        activeView: prev.uiState?.activeView ?? 'overview',
      },
    }));
    showToast('Cleared all study data');
  }, [showToast]);

  const handleTotalReset = useCallback(() => {
    externalPip.closeExternalFloating();
    studyRoom.reset();
    setIsFinishModalOpen(false);
    setLastSavedStudyBanner(null);
    try {
      window.localStorage.removeItem(MAIN_STORAGE_KEY);
      window.localStorage.removeItem(SAMPLE_STORAGE_KEY);
      window.localStorage.removeItem('studymaxer_study_room_v1');
      window.sessionStorage.removeItem('studymaxer_focus_timer_v1');
      window.sessionStorage.removeItem('studymaxer_study_room_v1');
      window.sessionStorage.removeItem('studymaxer_study_room_v1');
    } catch {
      // Ignore storage failures
    }
    const wiped: PersistedState = {
      version: 1,
      hasInitialized: true,
      profile: null,
      weeklyGoalHours: DEFAULT_WEEKLY_GOAL_HOURS,
      logs: [],
      syllabusItems: [],
      syllabusSubjects: [],
      targetGoal: null,
      uiState: {},
    };
    savePlannerState(mode, wiped);
    setPlannerState(wiped);
    setIsSubjectModalOpen(false);
    setIsDpModalOpen(false);
    setIsSyllabusGuideOpen(false);
    showToast('All app data permanently reset');
  }, [mode, showToast, studyRoom, externalPip]);

  const handleLoadSampleSessions = useCallback(() => {
    const freshToday = getLocalISODate();
    setPlannerState((prev) => ({
      ...prev,
      hasInitialized: true,
      weeklyGoalHours: DEFAULT_WEEKLY_GOAL_HOURS,
      logs: createSampleLogs(freshToday),
      syllabusItems: createSampleSyllabusItems(freshToday),
      syllabusSubjects: createSampleSyllabusSubjects(),
      targetGoal: createSampleTargetGoal(freshToday),
      uiState: {
        activeView: prev.uiState?.activeView ?? 'overview',
      },
    }));
    showToast('Sample data reloaded');
  }, [showToast]);

  const handleChangeSyllabusSubjects = useCallback(
    (nextSubjects: SyllabusSubject[], toastMsg?: string) => {
      setPlannerState((prev) => ({
        ...prev,
        syllabusSubjects: nextSubjects,
      }));
      if (toastMsg) showToast(toastMsg);
    },
    [showToast],
  );

  const handleSaveAvatar = useCallback(
    (avatarDataUrl: string | undefined) => {
      setPlannerState((prev) =>
        prev.profile
          ? {
              ...prev,
              profile: {
                ...prev.profile,
                avatarDataUrl,
              },
            }
          : prev,
      );
      showToast(avatarDataUrl ? 'Display picture updated' : 'Display picture removed');
    },
    [showToast],
  );

  const handleQuickLogSubject = useCallback(
    (subject: string) => {
      setPrefillSubject(subject);
      updateUiState({ activeView: 'log' });
      window.scrollTo?.({ top: 0, behavior: 'smooth' });
    },
    [updateUiState],
  );

  const handleUpdateProfileSubjects = useCallback(
    (result: { stream?: StreamOption; subjects: string[] }) => {
      setPlannerState((prev) =>
        prev.profile
          ? {
              ...prev,
              profile: {
                ...prev.profile,
                stream: result.stream,
                subjects: result.subjects,
              },
            }
          : prev,
      );
      setIsSubjectModalOpen(false);
      showToast(`Saved ${result.subjects.length} subjects`);
    },
    [showToast],
  );

  const installModal = showManualHint && (
    <ModalPortal onClose={dismissManualHint}>
      <div
        className="install-modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-modal-title"
      >
        <div className="install-modal">
          <div className="card-header">
            <div>
              <p className="card-eyebrow">Offline App</p>
              <h2 id="install-modal-title" className="card-title">
                Install Study Maxer
              </h2>
            </div>
            <button
              type="button"
              className="btn btn-icon btn-sm"
              onClick={dismissManualHint}
              aria-label="Close install guide"
            >
              <X size={14} />
            </button>
          </div>
          <ul style={{ margin: '0 0 1rem', paddingLeft: '1.2rem', fontSize: '0.85rem' }}>
            <li>
              <strong>Android:</strong> Browser menu <strong>⋮</strong> →{' '}
              <strong>Install app</strong>
            </li>
            <li>
              <strong>iOS Safari:</strong> Tap <strong>Share</strong> →{' '}
              <strong>Add to Home Screen</strong>
            </li>
            <li>
              <strong>Desktop:</strong> Click the <strong>Install</strong> icon in the address bar
            </li>
          </ul>
          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%' }}
            onClick={dismissManualHint}
          >
            Done
          </button>
        </div>
      </div>
    </ModalPortal>
  );

  if (route === 'landing') {
    return (
      <>
        <LandingPage
          onOpenApp={() => handleNavigateRoute('app')}
          onOpenDemo={() => handleNavigateRoute('demo')}
          canOneClickInstall={canOneClickInstall}
          isInstalled={isInstalled}
          onInstallClick={handleInstallClick}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        {installModal}
      </>
    );
  }

  if (!plannerState.profile) {
    return (
      <>
        <ProfileOnboarding
          mode={mode}
          route={route}
          onLogin={handleLogin}
          onNavigateRoute={handleNavigateRoute}
          canOneClickInstall={canOneClickInstall}
          isInstalled={isInstalled}
          onInstallClick={handleInstallClick}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        {installModal}
      </>
    );
  }

  const syllabusNeedsSetup = syllabusMatrixMetrics.totalChapters === 0;
  const isInAppFloatingVisible =
    studyRoom.hasSession &&
    studyRoom.displayMode === 'floating' &&
    !externalPip.isExternalPipActive &&
    activeView !== 'study';

  const navItems: Array<{
    id: AppView;
    label: string;
    shortLabel: string;
    badge?: string | number;
    isNew?: boolean;
    icon: typeof LayoutDashboard;
  }> = [
    {
      id: 'overview',
      label: 'Overview',
      shortLabel: 'Home',
      icon: LayoutDashboard,
    },
    {
      id: 'study',
      label: 'Study Room',
      shortLabel: 'Study',
      badge:
        studyRoom.hasSession && activeView !== 'study'
          ? isInAppFloatingVisible
            ? studyRoom.isRunning
              ? 'LIVE'
              : 'PAUSED'
            : studyRoomClock
          : undefined,
      icon: Headphones,
    },
    {
      id: 'target',
      label: 'Target',
      shortLabel: 'Target',
      badge:
        syllabusSummary.highPriorityTopics.length > 0
          ? `${syllabusSummary.highPriorityTopics.length}!`
          : syllabusSummary.totalTopics || undefined,
      icon: Target,
    },
    {
      id: 'syllabus',
      label: 'Syllabus',
      shortLabel: 'Syllabus',
      badge: syllabusNeedsSetup ? 'NEW' : `${syllabusMatrixMetrics.masterPct}%`,
      isNew: syllabusNeedsSetup,
      icon: BookOpenCheck,
    },
    {
      id: 'log',
      label: 'Log Session',
      shortLabel: 'Log',
      icon: PlusCircle,
    },
    {
      id: 'history',
      label: 'History',
      shortLabel: 'History',
      badge: plannerState.logs.length || undefined,
      icon: History,
    },
  ];

  return (
    <div className="app-frame">
      {/* Desktop App Sidebar */}
      <aside className="app-sidebar" aria-label="Study Maxer navigation">
        <div className="sidebar-brand" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
            <img src="/logo.svg" alt="Study Maxer logo" width={34} height={34} />
            <div>
              <h1 className="brand-title" style={{ fontSize: '1.05rem' }}>
                Study Maxer
              </h1>
              <div className="brand-sub">
                <span>
                  {route === 'demo' ? '/demo' : mode === 'sample' ? '/sample' : 'Planner'}
                </span>
                {!isOnline && (
                  <span className="pill-tag pill-tag--amber mono">
                    <WifiOff size={10} />
                    Offline
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-icon btn-sm"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>

        <div className="sidebar-profile">
          <div className="sidebar-profile-card">
            <button
              type="button"
              className="dp-sidebar-btn"
              onClick={() => setIsDpModalOpen(true)}
              aria-label="Edit display picture"
              title="Edit DP (crop, rotate, zoom, cartoon)"
            >
              <img
                src={
                  plannerState.profile.avatarDataUrl ||
                  getDeterministicCartoonAvatar(plannerState.profile.name)
                }
                alt={`${plannerState.profile.name} DP`}
                className="dp-avatar-img"
              />
              <span className="dp-avatar-edit-dot" aria-hidden="true">
                <Camera size={9} />
              </span>
            </button>

            <button
              type="button"
              className="sidebar-profile-meta"
              style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', color: 'inherit', cursor: 'pointer' }}
              onClick={() => setIsProfileModalOpen(true)}
              aria-label="Edit profile and daily goal"
              title="Edit profile & daily study goal"
            >
              <strong className="sidebar-profile-name">{plannerState.profile.name}</strong>
              <span className="sidebar-profile-class mono">
                {plannerState.profile.className} ·{' '}
                {plannerState.profile.dailyGoalHours ?? DEFAULT_DAILY_GOAL_HOURS}h/d
              </span>
            </button>

            <button
              type="button"
              className="sidebar-icon-btn"
              onClick={() => setIsProfileModalOpen(true)}
              title="Edit profile & daily goal"
              aria-label="Open profile settings"
            >
              <Pencil size={12} />
            </button>

            <button
              type="button"
              className="sidebar-icon-btn"
              onClick={handleLogout}
              title="Switch student name or class"
              aria-label="Switch profile"
            >
              <LogOut size={13} />
            </button>
          </div>
        </div>

        <nav className="sidebar-nav" role="tablist" aria-label="App views">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`sidebar-nav-btn ${isActive ? 'is-active' : ''}`}
                onClick={() => handleSelectView(item.id)}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Icon size={16} />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`pill-tag mono ${item.isNew ? 'pill-tag--lime' : ''}`}
                    style={{ fontSize: '0.68rem' }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="btn btn-sm"
            style={{ width: '100%' }}
            onClick={() => setIsSubjectModalOpen(true)}
          >
            <BookPlus size={13} />
            Subjects ({plannerState.profile.subjects.length})
          </button>

          {!isInstalled ? (
            <button
              type="button"
              className="btn btn-accent btn-sm"
              style={{ width: '100%' }}
              onClick={handleInstallClick}
            >
              <Download size={13} />
              Install App
            </button>
          ) : (
            <div className="pill-tag pill-tag--emerald mono" style={{ justifyContent: 'center' }}>
              <CheckCircle2 size={11} />
              Installed Offline
            </div>
          )}

          {mode === 'sample' && (
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <button
                type="button"
                className="btn btn-sm"
                style={{ flex: 1 }}
                onClick={handleResetSampleFlow}
              >
                <RotateCcw size={12} />
                Reset
              </button>
              <button
                type="button"
                className="btn btn-sm"
                style={{ flex: 1 }}
                onClick={() => handleNavigateRoute('app')}
              >
                Main App
              </button>
            </div>
          )}

          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <button
              type="button"
              className="btn btn-sm"
              style={{ flex: 1 }}
              onClick={() => handleNavigateRoute('landing')}
            >
              <Home size={12} />
              Home
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              style={{ flex: 1 }}
              onClick={() => setIsTotalResetModalOpen(true)}
            >
              <Trash2 size={12} />
              Total Reset
            </button>
          </div>

          <div className="sidebar-version mono" data-testid="app-version-meta">
            <span>{buildInfo.version}</span>
            <a
              href="https://nowaradhya.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="credit-link"
            >
              by Aradhya
            </a>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="topbar mobile-topbar">
        <div className="topbar-inner">
          <div className="brand" style={{ minWidth: 0 }}>
            <button
              type="button"
              className="dp-topbar-btn"
              onClick={() => setIsDpModalOpen(true)}
              aria-label="Edit display picture"
              title="Edit DP (crop, rotate, zoom, cartoon)"
            >
              <img
                src={
                  plannerState.profile.avatarDataUrl ||
                  getDeterministicCartoonAvatar(plannerState.profile.name)
                }
                alt={`${plannerState.profile.name} DP`}
                className="dp-avatar-img"
              />
              <span className="dp-avatar-edit-dot" aria-hidden="true">
                <Camera size={9} />
              </span>
            </button>
            <button
              type="button"
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                textAlign: 'left',
                color: 'inherit',
                minWidth: 0,
                cursor: 'pointer',
              }}
              onClick={() => setIsProfileModalOpen(true)}
              aria-label="Edit profile and daily goal"
            >
              <span className="brand-title" style={{ display: 'block', fontSize: '0.98rem' }}>
                Study Maxer
              </span>
              <div className="brand-sub" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                <span>
                  {plannerState.profile.name} ·{' '}
                  {plannerState.profile.dailyGoalHours ?? DEFAULT_DAILY_GOAL_HOURS}h/d
                </span>
              </div>
            </button>
          </div>

          <div className="topbar-actions" style={{ flexWrap: 'nowrap' }}>
            <button
              type="button"
              className="btn btn-icon btn-sm"
              onClick={() => setIsSubjectModalOpen(true)}
              aria-label="Manage subjects"
              title="Add or remove subjects"
            >
              <BookPlus size={14} />
            </button>
            <button
              type="button"
              className="btn btn-icon btn-sm"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title="Toggle Dark / Light mode"
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </button>
            {!isInstalled && (
              <button
                type="button"
                className="btn btn-accent btn-icon btn-sm"
                onClick={handleInstallClick}
                aria-label="Install app"
                title="Install Study Maxer"
              >
                <Download size={14} />
              </button>
            )}
            {mode === 'sample' && (
              <button
                type="button"
                className="btn btn-icon btn-sm"
                onClick={handleResetSampleFlow}
                aria-label="Reset sample demo"
                title="Reset demo"
              >
                <RotateCcw size={14} />
              </button>
            )}
            <button
              type="button"
              className="btn btn-icon btn-sm"
              onClick={handleLogout}
              aria-label="Switch profile"
              title="Switch profile"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Active View Canvas */}
      <main className="app-canvas">
        <div className="canvas-header">
          <div>
            <p className="card-eyebrow">
              {route === 'demo'
                ? 'Demo Mode (/demo)'
                : mode === 'sample'
                  ? 'Sample Mode (/sample)'
                  : 'Study Maxer'}
            </p>
            <h2 className="canvas-title">
              {navItems.find((n) => n.id === activeView)?.label}
            </h2>
          </div>

          {activeView !== 'log' && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => handleSelectView('log')}
            >
              <PlusCircle size={14} />
              Log
            </button>
          )}
        </div>

        {mode === 'sample' && hasSampleData && (
          <div className="demo-banner" role="status">
            <div className="demo-banner-text">
              <Sparkles size={15} />
              <span>
                <strong>{route === 'demo' ? 'Demo Mode (/demo)' : 'Sample Mode (/sample)'}:</strong>{' '}
                Fictional demo data loaded.
              </span>
            </div>
            <div className="demo-banner-actions">
              <button type="button" className="btn btn-sm" onClick={handleLoadSampleSessions}>
                Reload
              </button>
              <button type="button" className="btn btn-sm" onClick={handleClearAll}>
                Clear
              </button>
            </div>
          </div>
        )}

        {activeView === 'overview' && (
          <div className="view-stack animate-view">
            <DashboardOverview
              weeklyProgress={weeklyProgress}
              weakestSubject={weakestSubject}
              alerts={smartAlerts}
              burnRate={burnRate}
              streaks={streaks}
              syllabusReadinessPercent={
                syllabusMatrixMetrics.totalChapters > 0
                  ? syllabusMatrixMetrics.masterPct
                  : syllabusSummary.overallReadinessPercent
              }
              syllabusTotalTopics={
                syllabusMatrixMetrics.totalChapters || syllabusSummary.totalTopics
              }
              dailyGoalHours={
                plannerState.profile.dailyGoalHours ?? DEFAULT_DAILY_GOAL_HOURS
              }
              todayLoggedMinutes={todayLoggedMinutes}
              studyRoomHasSession={studyRoom.hasSession}
              studyRoomFloatingVisible={isInAppFloatingVisible}
              studyRoomClock={studyRoomClock}
              studyRoomElapsedMs={studyRoom.elapsedMs}
              onUpdateGoal={handleUpdateGoal}
              onUpdateTargetGoal={handleUpdateTargetGoal}
              onQuickLogSubject={handleQuickLogSubject}
              onOpenStudyRoom={() => handleSelectView('study')}
              onAlertAction={(alert) => {
                if (alert.actionSubject) {
                  studyRoom.setSelectedSubject(alert.actionSubject);
                }
                if (alert.actionView) {
                  handleSelectView(alert.actionView);
                }
              }}
              onOpenSyllabus={() => handleSelectView('syllabus')}
              onOpenProfileSettings={() => setIsProfileModalOpen(true)}
            />
            <div className="overview-visuals-grid">
              <Weekly3DTracker logs={plannerState.logs} todayISO={todayISO} />
              <SubjectChart
                subjectStats={subjectStats}
                scope={plannerState.uiState?.chartScope}
                onScopeChange={(nextScope) => updateUiState({ chartScope: nextScope })}
              />
            </div>
          </div>
        )}

        {activeView === 'study' && (
          <div className="animate-view">
            <StudyRoomView
              status={studyRoom.status}
              elapsedMs={studyRoom.elapsedMs}
              selectedSubject={studyRoom.selectedSubject}
              subjectPresets={plannerState.profile.subjects}
              dailyGoalHours={
                plannerState.profile.dailyGoalHours ?? DEFAULT_DAILY_GOAL_HOURS
              }
              todayLoggedMinutes={todayLoggedMinutes}
              lastSavedSummary={lastSavedStudyBanner}
              onDismissSavedSummary={() => setLastSavedStudyBanner(null)}
              onSelectSubject={studyRoom.setSelectedSubject}
              onStart={() => {
                externalPip.exitActivePipWindowOnly();
                externalPip.armAutoPip();
                studyRoom.start(false);
              }}
              onPause={studyRoom.pause}
              onEnterFullscreen={() => {
                externalPip.exitActivePipWindowOnly();
                externalPip.armAutoPip();
                studyRoom.setDisplayMode('fullscreen');
              }}
              onFloatTimer={handleFloatTimer}
              onReset={() => {
                externalPip.closeExternalFloating();
                studyRoom.reset();
              }}
              onRequestStopModal={handleStopAndRedirectToStudy}
              onOpenHistory={() => handleSelectView('history')}
            />
          </div>
        )}

        {activeView === 'log' && (
          <div className="log-view-grid animate-view">
            <StudyEntryForm
              subjectPresets={plannerState.profile.subjects}
              prefillSubject={prefillSubject}
              onPrefillConsumed={() => setPrefillSubject(null)}
              onAddSession={handleAddSession}
            />
            <div className="view-stack">
              <Weekly3DTracker logs={plannerState.logs} todayISO={todayISO} compact />
              <section className="card" aria-label="Recent logged sessions">
                <div className="card-header">
                  <div>
                    <p className="card-eyebrow">Latest</p>
                    <h3 className="card-title">Recent Sessions</h3>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => handleSelectView('history')}
                  >
                    All ({plannerState.logs.length})
                  </button>
                </div>
                {sortedLogs.length === 0 ? (
                  <p className="metric-sub" style={{ margin: 0, fontSize: '0.84rem' }}>
                    No sessions yet.
                  </p>
                ) : (
                  <div className="history-list">
                    {sortedLogs.slice(0, 4).map((log) => (
                      <div
                        key={log.id}
                        className="history-item"
                        style={{ padding: '0.58rem 0.72rem' }}
                      >
                        <div className="history-item-main">
                          <div>
                            <strong>{log.subject}</strong>
                            <div className="history-date mono">
                              {formatReadableDate(log.date, todayISO)} · {log.date}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                            <span className="pill-tag mono">{log.confidence}/5</span>
                            <span className="history-duration mono">
                              {formatDuration(log.minutes)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {activeView === 'target' && (
          <div className="animate-view">
            <SyllabusTracker
              summary={syllabusSummary}
              subjectPresets={plannerState.profile.subjects}
              viewFilter={plannerState.uiState?.targetViewFilter}
              onViewFilterChange={(nextFilter) =>
                updateUiState({ targetViewFilter: nextFilter })
              }
              onAddTopic={handleAddTopic}
              onUpdateTopic={handleUpdateTopic}
              onChangeTopicStatus={handleChangeTopicStatus}
              onDeleteTopic={handleDeleteTopic}
              onQuickReviseSubject={handleQuickLogSubject}
            />
          </div>
        )}

        {activeView === 'syllabus' && (
          <div className="animate-view">
            <SyllabusMatrixView
              subjects={plannerState.syllabusSubjects}
              profile={{
                ...plannerState.profile,
                avatarDataUrl:
                  plannerState.profile.avatarDataUrl ||
                  getDeterministicCartoonAvatar(plannerState.profile.name),
              }}
              targetGoal={plannerState.targetGoal}
              expandedSubjects={plannerState.uiState?.syllabusAccordionState}
              onExpandedSubjectsChange={(nextMap) =>
                updateUiState({ syllabusAccordionState: nextMap })
              }
              activeSubjectId={plannerState.uiState?.syllabusActiveSubjectId}
              onActiveSubjectIdChange={(nextId) =>
                updateUiState({ syllabusActiveSubjectId: nextId })
              }
              searchQuery={plannerState.uiState?.syllabusSearchQuery}
              onSearchQueryChange={(nextQuery) =>
                updateUiState({ syllabusSearchQuery: nextQuery })
              }
              onChangeSubjects={handleChangeSyllabusSubjects}
              onUpdateTargetGoal={handleUpdateTargetGoal}
            />
          </div>
        )}

        {activeView === 'history' && (
          <div className="animate-view">
            <StudyHistory
              logs={filteredLogs}
              totalCount={plannerState.logs.length}
              availableSubjects={availableSubjects}
              filters={filters}
              onFiltersChange={setFilters}
              onUpdateSession={handleUpdateSession}
              onDeleteSession={handleDeleteSession}
            />
          </div>
        )}

        {/* Mobile subtle attribution + Total Reset + version bar */}
        <footer className="mobile-footer-meta mono">
          <span>{buildInfo.version}</span>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            style={{ padding: '0.2rem 0.55rem', fontSize: '0.7rem' }}
            onClick={() => setIsTotalResetModalOpen(true)}
          >
            <Trash2 size={11} />
            Total Reset
          </button>
          <span>
            by{' '}
            <a
              href="https://nowaradhya.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="credit-link"
            >
              Aradhya
            </a>
          </span>
        </footer>
      </main>

      {/* Mobile-first 4-Tab App Bottom Navigation */}
      <nav className="mobile-nav" role="tablist" aria-label="Mobile app views">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`mobile-nav-link ${isActive ? 'is-active' : ''}`}
              onClick={() => handleSelectView(item.id)}
            >
              {item.isNew && (
                <span className="mobile-nav-new-pill mono" aria-label="New feature">
                  NEW
                </span>
              )}
              {item.id === 'study' && studyRoom.isRunning && (
                <span className="mobile-nav-live-dot" aria-label="Study timer live" />
              )}
              <Icon size={14} />
              {item.shortLabel}
            </button>
          );
        })}
      </nav>

      {installModal}

      <SubjectPickerModal
        isOpen={isSubjectModalOpen}
        classOrExam={plannerState.profile.className}
        initialStream={plannerState.profile.stream}
        initialSubjects={plannerState.profile.subjects}
        confirmLabel="Update Subjects"
        onClose={() => setIsSubjectModalOpen(false)}
        onConfirm={handleUpdateProfileSubjects}
      />

      <AvatarCropModal
        isOpen={isDpModalOpen}
        currentAvatarUrl={plannerState.profile.avatarDataUrl}
        studentName={plannerState.profile.name}
        onClose={() => setIsDpModalOpen(false)}
        onSaveAvatar={handleSaveAvatar}
      />

      <ProfileSettingsModal
        isOpen={isProfileModalOpen}
        profile={plannerState.profile}
        weeklyGoalHours={plannerState.weeklyGoalHours}
        onClose={() => setIsProfileModalOpen(false)}
        onSaveProfile={handleSaveProfileSettings}
        onOpenDpEditor={() => setIsDpModalOpen(true)}
        onOpenSubjectPicker={() => setIsSubjectModalOpen(true)}
      />

      <TotalResetModal
        isOpen={isTotalResetModalOpen}
        onClose={() => setIsTotalResetModalOpen(false)}
        onConfirmTotalReset={handleTotalReset}
      />

      {studyRoom.hasSession && studyRoom.displayMode === 'fullscreen' && (
        <StudyFullscreenOverlay
          status={studyRoom.status}
          elapsedMs={studyRoom.elapsedMs}
          selectedSubject={studyRoom.selectedSubject}
          dailyGoalHours={plannerState.profile.dailyGoalHours ?? DEFAULT_DAILY_GOAL_HOURS}
          todayLoggedMinutes={todayLoggedMinutes}
          onTogglePause={() => studyRoom.toggle(true)}
          onFloatTimer={handleFloatTimer}
          onBackToApp={() => {
            externalPip.exitActivePipWindowOnly();
            studyRoom.setDisplayMode('background');
          }}
          onStopAndLog={handleStopAndRedirectToStudy}
        />
      )}

      {isInAppFloatingVisible && (
        <FloatingStudyTimer
          status={studyRoom.status}
          elapsedMs={studyRoom.elapsedMs}
          onTogglePause={() => studyRoom.toggle(true)}
          onStopAndRedirect={() => {
            externalPip.closeExternalFloating();
            handleStopAndRedirectToStudy();
          }}
        />
      )}

      <StudyFinishModal
        isOpen={isFinishModalOpen}
        elapsedMs={studyRoom.elapsedMs}
        initialSubject={studyRoom.selectedSubject}
        subjectPresets={plannerState.profile.subjects}
        onKeepStudying={() => setIsFinishModalOpen(false)}
        onDiscard={() => {
          externalPip.closeExternalFloating();
          setIsFinishModalOpen(false);
          studyRoom.reset();
        }}
        onSaveSession={(entry) => {
          externalPip.closeExternalFloating();
          handleAddSession(entry);
          setIsFinishModalOpen(false);
          studyRoom.reset();
          setLastSavedStudyBanner(`Saved ${entry.subject} · ${entry.minutes}m`);
        }}
      />

      {/* Post-Onboarding Target & Syllabus Setup Guide Modal */}
      {isSyllabusGuideOpen && (
        <ModalPortal onClose={() => setIsSyllabusGuideOpen(false)}>
          <div
            className="install-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="syllabus-guide-title"
          >
            <div className="install-modal" style={{ maxWidth: 460 }}>
              <div className="card-header" style={{ marginBottom: '0.75rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.2rem' }}>
                    <span className="pill-tag pill-tag--lime mono">NEW</span>
                    <span className="card-eyebrow">Quick Syllabus Setup</span>
                  </div>
                  <h2 id="syllabus-guide-title" className="card-title">
                    Set Target &amp; Add Syllabus
                  </h2>
                </div>
                <button
                  type="button"
                  className="btn btn-icon btn-sm"
                  onClick={() => setIsSyllabusGuideOpen(false)}
                  aria-label="Close setup guide"
                >
                  <X size={14} />
                </button>
              </div>

              <ol className="guide-steps-list">
                <li>
                  <strong>Set your Main Exam Target:</strong> choose your exam name, deadline date, and study hours inside <strong>Syllabus</strong>.
                </li>
                <li>
                  <strong>Copy AI Syllabus Prompt:</strong> tap <strong>Copy AI Prompt</strong>, paste it in any AI (ChatGPT, Gemini, Claude) for your class, and paste the reply to unlock live <strong>Theory &amp; Practice %</strong> tracking.
                </li>
              </ol>

              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', flexWrap: 'wrap', marginTop: '0.9rem' }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setIsSyllabusGuideOpen(false)}
                >
                  Later
                </button>
                <button
                  type="button"
                  className="btn btn-launch btn-sm"
                  onClick={() => {
                    setIsSyllabusGuideOpen(false);
                    handleSelectView('syllabus');
                  }}
                >
                  <BookOpenCheck size={14} />
                  Open Syllabus Setup
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Instant feedback + Undo toast */}
      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <span>{toast.message}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            {toast.undoLog && (
              <button
                type="button"
                className="btn btn-accent btn-sm"
                onClick={handleUndoDelete}
              >
                <Undo2 size={13} />
                Undo
              </button>
            )}
            <button
              type="button"
              className="btn btn-sm"
              style={{ padding: '0.25rem' }}
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
            >
              <X size={13} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
