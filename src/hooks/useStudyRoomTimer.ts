import { useCallback, useEffect, useState } from 'react';

export const STUDY_ROOM_STORAGE_KEY = 'studymaxer_study_room_v1';

export type StudyRoomStatus = 'idle' | 'running' | 'paused';
export type StudyDisplayMode = 'fullscreen' | 'floating' | 'background';

interface PersistedStudyRoom {
  status: StudyRoomStatus;
  displayMode: StudyDisplayMode;
  accumulatedMs: number;
  startedAtMs: number | null;
  selectedSubject: string;
}

const DEFAULT_PERSISTED: PersistedStudyRoom = {
  status: 'idle',
  displayMode: 'background',
  accumulatedMs: 0,
  startedAtMs: null,
  selectedSubject: '',
};

function readPersistedRoom(): PersistedStudyRoom {
  if (typeof window === 'undefined') return DEFAULT_PERSISTED;
  try {
    // Prefer localStorage so active timers survive browser/app close; migrate legacy sessionStorage if present
    let raw = window.localStorage.getItem(STUDY_ROOM_STORAGE_KEY);
    if (!raw) {
      raw = window.sessionStorage.getItem(STUDY_ROOM_STORAGE_KEY);
      if (raw) {
        window.localStorage.setItem(STUDY_ROOM_STORAGE_KEY, raw);
        window.sessionStorage.removeItem(STUDY_ROOM_STORAGE_KEY);
      }
    }
    if (!raw) return DEFAULT_PERSISTED;
    const parsed = JSON.parse(raw) as Partial<PersistedStudyRoom>;
    const status: StudyRoomStatus =
      parsed.status === 'running' || parsed.status === 'paused' ? parsed.status : 'idle';
    const displayMode: StudyDisplayMode =
      parsed.displayMode === 'fullscreen' ||
      parsed.displayMode === 'floating' ||
      parsed.displayMode === 'background'
        ? parsed.displayMode
        : status === 'running'
          ? 'fullscreen'
          : 'background';
    const accumulatedMs =
      typeof parsed.accumulatedMs === 'number' &&
      Number.isFinite(parsed.accumulatedMs) &&
      parsed.accumulatedMs >= 0
        ? parsed.accumulatedMs
        : 0;
    const startedAtMs =
      status === 'running' &&
      typeof parsed.startedAtMs === 'number' &&
      Number.isFinite(parsed.startedAtMs)
        ? parsed.startedAtMs
        : null;
    const selectedSubject =
      typeof parsed.selectedSubject === 'string' ? parsed.selectedSubject : '';

    if (status === 'running' && startedAtMs === null) {
      return { ...DEFAULT_PERSISTED, selectedSubject };
    }
    return { status, displayMode, accumulatedMs, startedAtMs, selectedSubject };
  } catch {
    return DEFAULT_PERSISTED;
  }
}

function writePersistedRoom(state: PersistedStudyRoom): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STUDY_ROOM_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage restriction errors gracefully
  }
}

export function formatSecondsHMS(totalSecondsInput: number): string {
  const totalSeconds = Math.max(0, Math.floor(totalSecondsInput));
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatStopwatchParts(elapsedMs: number): {
  hours: string;
  minutes: string;
  seconds: string;
  full: string;
  compact: string;
  totalSeconds: number;
} {
  const safeMs = Math.max(0, elapsedMs);
  const totalSeconds = Math.floor(safeMs / 1000);
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const hours = String(hrs).padStart(2, '0');
  const minutes = String(mins).padStart(2, '0');
  const seconds = String(secs).padStart(2, '0');
  const full = `${hours}:${minutes}:${seconds}`;
  const compact = hrs > 0 ? `${hrs}:${minutes}:${seconds}` : `${minutes}:${seconds}`;
  return { hours, minutes, seconds, full, compact, totalSeconds };
}

export interface DailyBalanceClock {
  dailyGoalSeconds: number;
  usedTodaySeconds: number;
  remainingSeconds: number;
  overtimeSeconds: number;
  isOvertime: boolean;
  formattedClock: string;
  label: string;
}

/**
 * Computes real-time remaining daily study quota vs live overtime (`+HH:MM:SS`) once exceeded.
 */
export function computeDailyBalanceClock(
  dailyGoalHours: number,
  todayLoggedMinutes: number,
  elapsedMs: number,
): DailyBalanceClock {
  const safeDailyHours = dailyGoalHours > 0 ? dailyGoalHours : 3;
  const dailyGoalSeconds = Math.round(safeDailyHours * 3600);
  const todayLoggedSeconds = Math.max(0, Math.round(todayLoggedMinutes * 60));
  const elapsedSeconds = Math.floor(Math.max(0, elapsedMs) / 1000);
  const usedTodaySeconds = todayLoggedSeconds + elapsedSeconds;
  const delta = dailyGoalSeconds - usedTodaySeconds;

  if (delta > 0) {
    return {
      dailyGoalSeconds,
      usedTodaySeconds,
      remainingSeconds: delta,
      overtimeSeconds: 0,
      isOvertime: false,
      formattedClock: formatSecondsHMS(delta),
      label: 'Daily left',
    };
  }

  const overtimeSeconds = Math.abs(delta);
  return {
    dailyGoalSeconds,
    usedTodaySeconds,
    remainingSeconds: 0,
    overtimeSeconds,
    isOvertime: true,
    formattedClock: `+${formatSecondsHMS(overtimeSeconds)}`,
    label: overtimeSeconds > 0 ? 'Daily extra' : 'Daily goal hit',
  };
}

export function useStudyRoomTimer() {
  const [room, setRoom] = useState<PersistedStudyRoom>(() => readPersistedRoom());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    writePersistedRoom(room);
  }, [room]);

  useEffect(() => {
    if (room.status !== 'running') return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 250);
    return () => window.clearInterval(id);
  }, [room.status]);

  const elapsedMs =
    room.accumulatedMs +
    (room.status === 'running' && room.startedAtMs !== null
      ? Math.max(0, nowMs - room.startedAtMs)
      : 0);

  const start = useCallback((preserveDisplay: boolean = false) => {
    const now = Date.now();
    setNowMs(now);
    setRoom((prev) => {
      if (prev.status === 'running') {
        return preserveDisplay ? prev : { ...prev, displayMode: 'fullscreen' };
      }
      return {
        ...prev,
        status: 'running',
        startedAtMs: now,
        displayMode: preserveDisplay ? prev.displayMode : 'fullscreen',
      };
    });
  }, []);

  const pause = useCallback(() => {
    const now = Date.now();
    setNowMs(now);
    setRoom((prev) => {
      if (prev.status !== 'running') return prev;
      const delta = prev.startedAtMs !== null ? Math.max(0, now - prev.startedAtMs) : 0;
      return {
        ...prev,
        status: 'paused',
        accumulatedMs: prev.accumulatedMs + delta,
        startedAtMs: null,
      };
    });
  }, []);

  const toggle = useCallback((preserveDisplay: boolean = false) => {
    const now = Date.now();
    setNowMs(now);
    setRoom((prev) => {
      if (prev.status === 'running') {
        const delta = prev.startedAtMs !== null ? Math.max(0, now - prev.startedAtMs) : 0;
        return {
          ...prev,
          status: 'paused',
          accumulatedMs: prev.accumulatedMs + delta,
          startedAtMs: null,
        };
      }
      return {
        ...prev,
        status: 'running',
        startedAtMs: now,
        displayMode: preserveDisplay ? prev.displayMode : 'fullscreen',
      };
    });
  }, []);

  const reset = useCallback(() => {
    setNowMs(Date.now());
    setRoom((prev) => ({
      ...DEFAULT_PERSISTED,
      selectedSubject: prev.selectedSubject,
    }));
  }, []);

  const setDisplayMode = useCallback((displayMode: StudyDisplayMode) => {
    setRoom((prev) => ({
      ...prev,
      displayMode,
    }));
  }, []);

  const setSelectedSubject = useCallback((subject: string) => {
    setRoom((prev) => ({
      ...prev,
      selectedSubject: subject,
    }));
  }, []);

  return {
    status: room.status,
    displayMode: room.displayMode,
    elapsedMs,
    isRunning: room.status === 'running',
    isPaused: room.status === 'paused',
    hasSession: room.status !== 'idle' || elapsedMs >= 1000,
    selectedSubject: room.selectedSubject,
    setSelectedSubject,
    setDisplayMode,
    start,
    pause,
    toggle,
    reset,
  };
}
