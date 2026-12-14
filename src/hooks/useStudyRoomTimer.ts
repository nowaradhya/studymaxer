import { useCallback, useEffect, useState } from 'react';

export const STUDY_ROOM_STORAGE_KEY = 'studymaxer_study_room_v1';

export type StudyRoomStatus = 'idle' | 'running' | 'paused';

interface PersistedStudyRoom {
  status: StudyRoomStatus;
  accumulatedMs: number;
  startedAtMs: number | null;
  selectedSubject: string;
}

const DEFAULT_PERSISTED: PersistedStudyRoom = {
  status: 'idle',
  accumulatedMs: 0,
  startedAtMs: null,
  selectedSubject: '',
};

function readPersistedRoom(): PersistedStudyRoom {
  if (typeof window === 'undefined') return DEFAULT_PERSISTED;
  try {
    const raw = window.sessionStorage.getItem(STUDY_ROOM_STORAGE_KEY);
    if (!raw) return DEFAULT_PERSISTED;
    const parsed = JSON.parse(raw) as Partial<PersistedStudyRoom>;
    const status: StudyRoomStatus =
      parsed.status === 'running' || parsed.status === 'paused' ? parsed.status : 'idle';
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
    return { status, accumulatedMs, startedAtMs, selectedSubject };
  } catch {
    return DEFAULT_PERSISTED;
  }
}

function writePersistedRoom(state: PersistedStudyRoom): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(STUDY_ROOM_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage restriction errors gracefully
  }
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

  const start = useCallback(() => {
    const now = Date.now();
    setNowMs(now);
    setRoom((prev) => {
      if (prev.status === 'running') return prev;
      return {
        ...prev,
        status: 'running',
        startedAtMs: now,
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

  const toggle = useCallback(() => {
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

  const setSelectedSubject = useCallback((subject: string) => {
    setRoom((prev) => ({
      ...prev,
      selectedSubject: subject,
    }));
  }, []);

  return {
    status: room.status,
    elapsedMs,
    isRunning: room.status === 'running',
    isPaused: room.status === 'paused',
    hasSession: room.status !== 'idle' || elapsedMs >= 1000,
    selectedSubject: room.selectedSubject,
    setSelectedSubject,
    start,
    pause,
    toggle,
    reset,
  };
}
