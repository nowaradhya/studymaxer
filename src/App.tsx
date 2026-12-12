import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  History,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  RotateCcw,
  Sparkles,
  Trash2,
  Undo2,
  User,
  WifiOff,
  X,
} from 'lucide-react';
import { DashboardOverview } from './components/DashboardOverview';
import { ProfileOnboarding } from './components/ProfileOnboarding';
import { StudyEntryForm } from './components/StudyEntryForm';
import { StudyHistory } from './components/StudyHistory';
import { SubjectChart } from './components/SubjectChart';
import { usePwaInstall } from './hooks/usePwaInstall';
import type {
  AppMode,
  ConfidenceLevel,
  PersistedState,
  StudentProfile,
  StudyFilters,
  StudyLog,
} from './types/study';
import { getLocalISODate } from './utils/dateUtils';
import {
  createInitialState,
  createSampleLogs,
  DEFAULT_WEEKLY_GOAL_HOURS,
  loadPlannerState,
  savePlannerState,
} from './utils/storage';
import {
  computeSubjectStats,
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

function getModeFromLocation(): AppMode {
  if (typeof window === 'undefined') return 'main';
  return window.location.pathname.startsWith('/sample') ? 'sample' : 'main';
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function App() {
  const [todayISO] = useState<string>(() => getLocalISODate());
  const [mode, setMode] = useState<AppMode>(() => getModeFromLocation());
  const [plannerState, setPlannerState] = useState<PersistedState>(() =>
    loadPlannerState(getModeFromLocation(), getLocalISODate()),
  );
  const [filters, setFilters] = useState<StudyFilters>({
    subject: 'ALL',
    fromDate: '',
    toDate: '',
    query: '',
  });
  const [prefillSubject, setPrefillSubject] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const toastTimerRef = useRef<number | null>(null);

  const {
    canOneClickInstall,
    isInstalled,
    showManualHint,
    triggerInstall,
    dismissManualHint,
  } = usePwaInstall();

  useEffect(() => {
    savePlannerState(mode, plannerState);
  }, [mode, plannerState]);

  useEffect(() => {
    const onPopState = () => {
      const nextMode = getModeFromLocation();
      setMode(nextMode);
      setPlannerState(loadPlannerState(nextMode, todayISO));
      setFilters({ subject: 'ALL', fromDate: '', toDate: '', query: '' });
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

  const handleSwitchMode = useCallback(
    (targetMode: AppMode) => {
      const targetPath = targetMode === 'sample' ? '/sample' : '/';
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      setMode(targetMode);
      setPlannerState(loadPlannerState(targetMode, todayISO));
      setFilters({ subject: 'ALL', fromDate: '', toDate: '', query: '' });
    },
    [todayISO],
  );

  const handleLogin = useCallback(
    (profile: StudentProfile) => {
      setPlannerState((prev) => ({
        ...prev,
        hasInitialized: true,
        profile,
      }));
      showToast(`Welcome, ${profile.name} (${profile.className})!`);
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
    setFilters({ subject: 'ALL', fromDate: '', toDate: '', query: '' });
    showToast('Sample demo reset — sign in with Name & Class to start fresh');
  }, [showToast]);

  const handleInstallClick = useCallback(async () => {
    const outcome = await triggerInstall();
    if (outcome === 'accepted') {
      showToast('Study Maxer installed on your device!');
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
      Array.from(new Set(subjectStats.map((s) => s.subject))).sort((a, b) =>
        a.localeCompare(b),
      ),
    [subjectStats],
  );

  const weakestSubject = useMemo(() => getWeakestSubject(subjectStats), [subjectStats]);

  const weeklyProgress = useMemo(
    () => computeWeeklyProgress(plannerState.logs, plannerState.weeklyGoalHours, todayISO),
    [plannerState.logs, plannerState.weeklyGoalHours, todayISO],
  );

  const smartAlerts = useMemo(
    () => generateSmartAlerts(plannerState.logs, plannerState.weeklyGoalHours, todayISO),
    [plannerState.logs, plannerState.weeklyGoalHours, todayISO],
  );

  const hasSampleData = useMemo(
    () => plannerState.logs.some((l) => l.isSample),
    [plannerState.logs],
  );

  const handleAddSession = useCallback(
    (entry: {
      date: string;
      subject: string;
      minutes: number;
      confidence: ConfidenceLevel;
    }) => {
      const newLog: StudyLog = {
        id: generateId(),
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
      showToast(`Weekly goal updated to ${newGoalHours} hours`);
    },
    [showToast],
  );

  const handleClearAll = useCallback(() => {
    setPlannerState((prev) => ({
      ...prev,
      hasInitialized: true,
      logs: [],
    }));
    setFilters({ subject: 'ALL', fromDate: '', toDate: '', query: '' });
    showToast('Cleared all study sessions');
  }, [showToast]);

  const handleLoadSampleSessions = useCallback(() => {
    const freshToday = getLocalISODate();
    setPlannerState((prev) => ({
      ...prev,
      hasInitialized: true,
      weeklyGoalHours: DEFAULT_WEEKLY_GOAL_HOURS,
      logs: createSampleLogs(freshToday),
    }));
    setFilters({ subject: 'ALL', fromDate: '', toDate: '', query: '' });
    showToast('Loaded fictional sample sessions');
  }, [showToast]);

  const handleQuickLogSubject = useCallback((subject: string) => {
    setPrefillSubject(subject);
    const el = document.getElementById('log-session');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const installModal = showManualHint && (
    <div
      className="install-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-modal-title"
    >
      <div className="install-modal">
        <div className="card-header">
          <div>
            <p className="card-eyebrow">Offline App Setup</p>
            <h2 id="install-modal-title" className="card-title">
              Install Study Maxer
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={dismissManualHint}
            aria-label="Close install guide"
          >
            <X size={14} />
          </button>
        </div>
        <p style={{ margin: '0 0 0.75rem', fontSize: '0.88rem' }}>
          Study Maxer works 100% offline once installed on your device:
        </p>
        <ul style={{ margin: '0 0 1rem', paddingLeft: '1.2rem', fontSize: '0.85rem' }}>
          <li>
            <strong>Android (Chrome / Edge):</strong> Tap browser menu <strong>⋮</strong> →{' '}
            <strong>Install app</strong> / <strong>Add to Home screen</strong>.
          </li>
          <li>
            <strong>iPhone / iPad (Safari):</strong> Tap <strong>Share</strong> →{' '}
            <strong>Add to Home Screen</strong>.
          </li>
          <li>
            <strong>Desktop (Chrome / Edge):</strong> Click the <strong>Install</strong> icon in the
            right side of the address bar.
          </li>
        </ul>
        <button
          type="button"
          className="btn btn-primary"
          style={{ width: '100%' }}
          onClick={dismissManualHint}
        >
          Got it
        </button>
      </div>
    </div>
  );

  if (!plannerState.profile) {
    return (
      <>
        <ProfileOnboarding
          mode={mode}
          onLogin={handleLogin}
          onSwitchMode={handleSwitchMode}
          canOneClickInstall={canOneClickInstall}
          isInstalled={isInstalled}
          onInstallClick={handleInstallClick}
        />
        {installModal}
      </>
    );
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <img src="/logo.svg" alt="Study Maxer logo" width={38} height={38} />
            <div>
              <h1 className="brand-title">Study Maxer</h1>
              <div className="brand-sub">
                <span>Smart Study Planner</span>
                {mode === 'sample' && (
                  <span className="pill-tag pill-tag--lime mono">/sample Demo</span>
                )}
                {!isOnline && (
                  <span className="pill-tag pill-tag--amber mono">
                    <WifiOff size={11} />
                    Offline
                  </span>
                )}
              </div>
            </div>
          </div>

          <nav className="topbar-nav" aria-label="Primary navigation">
            <a href="#dashboard" className="btn btn-ghost btn-sm">
              <LayoutDashboard size={14} />
              Overview
            </a>
            <a href="#log-session" className="btn btn-ghost btn-sm">
              <PlusCircle size={14} />
              Log Session
            </a>
            <a href="#history" className="btn btn-ghost btn-sm">
              <History size={14} />
              History
            </a>
          </nav>

          <div className="topbar-actions">
            <span className="pill-tag mono" title="Signed in locally on this device">
              <User size={12} />
              {plannerState.profile.name} · {plannerState.profile.className}
            </span>

            {!isInstalled ? (
              <button
                type="button"
                className="btn btn-accent btn-sm"
                onClick={handleInstallClick}
                title={
                  canOneClickInstall
                    ? 'Install Study Maxer onto your device in 1 click'
                    : 'Install Study Maxer for offline use'
                }
              >
                <Download size={13} />
                Install App
              </button>
            ) : (
              <span className="pill-tag pill-tag--emerald mono">
                <CheckCircle2 size={11} />
                Installed
              </span>
            )}

            {mode === 'sample' ? (
              <>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={handleResetSampleFlow}
                  title="Restart sample flow from Name & Class login"
                >
                  <RotateCcw size={13} />
                  Reset Sample
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => handleSwitchMode('main')}
                >
                  Main App
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => handleSwitchMode('sample')}
                title="Open /sample demo walkthrough"
              >
                <Sparkles size={13} />
                Sample Mode
              </button>
            )}

            {plannerState.logs.length > 0 && (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={handleClearAll}
                title="Remove all stored study sessions"
              >
                <Trash2 size={13} />
                Clear
              </button>
            )}

            <button
              type="button"
              className="btn btn-sm"
              onClick={handleLogout}
              title="Switch student name or class"
              aria-label="Switch profile"
            >
              <LogOut size={13} />
            </button>
          </div>
        </div>
      </header>

      <main className="app-shell">
        {mode === 'sample' && hasSampleData && (
          <div className="demo-banner" role="status">
            <div className="demo-banner-text">
              <Sparkles size={16} />
              <span>
                <strong>Sample Mode (/sample):</strong> Exploring with fictional demo sessions.
                Switch to Main App (/) anytime for your own blank planner.
              </span>
            </div>
            <div className="demo-banner-actions">
              <button type="button" className="btn btn-sm" onClick={handleLoadSampleSessions}>
                Reload Sample Data
              </button>
              <button type="button" className="btn btn-sm" onClick={handleClearAll}>
                Clear Sessions
              </button>
            </div>
          </div>
        )}

        <DashboardOverview
          weeklyProgress={weeklyProgress}
          weakestSubject={weakestSubject}
          alerts={smartAlerts}
          onUpdateGoal={handleUpdateGoal}
          onQuickLogSubject={handleQuickLogSubject}
        />

        <div className="workspace-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            <StudyEntryForm
              prefillSubject={prefillSubject}
              onPrefillConsumed={() => setPrefillSubject(null)}
              onAddSession={handleAddSession}
            />
            <SubjectChart subjectStats={subjectStats} />
          </div>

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
      </main>

      {/* Mobile-first sticky bottom navigation */}
      <nav className="mobile-nav" aria-label="Mobile quick navigation">
        <a href="#dashboard" className="mobile-nav-link">
          <LayoutDashboard size={14} />
          Overview
        </a>
        <a href="#log-session" className="mobile-nav-link is-active">
          <PlusCircle size={14} />
          Log
        </a>
        <a href="#history" className="mobile-nav-link">
          <History size={14} />
          History
        </a>
      </nav>

      {installModal}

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
    </>
  );
}

export default App;
