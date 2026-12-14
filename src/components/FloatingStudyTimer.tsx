import { useEffect, useRef, useState } from 'react';
import { GripHorizontal, Maximize2, Pause, Play, Square } from 'lucide-react';
import type { StudyRoomStatus } from '../hooks/useStudyRoomTimer';
import {
  computeDailyBalanceClock,
  formatStopwatchParts,
} from '../hooks/useStudyRoomTimer';
import { ModalPortal } from './ModalPortal';

interface FloatingStudyTimerProps {
  status: StudyRoomStatus;
  elapsedMs: number;
  selectedSubject: string;
  dailyGoalHours: number;
  todayLoggedMinutes: number;
  onTogglePause: () => void;
  onExpandFullscreen: () => void;
  onStopAndLog: () => void;
}

export function FloatingStudyTimer({
  status,
  elapsedMs,
  selectedSubject,
  dailyGoalHours,
  todayLoggedMinutes,
  onTogglePause,
  onExpandFullscreen,
  onStopAndLog,
}: FloatingStudyTimerProps) {
  const pillRef = useRef<HTMLDivElement | null>(null);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ active: false, startX: 0, startY: 0, originX: 0, originY: 0 });

  const clock = formatStopwatchParts(elapsedMs);
  const daily = computeDailyBalanceClock(dailyGoalHours, todayLoggedMinutes, elapsedMs);

  // Reset drag offset if screen resizes significantly (e.g. phone rotation) so widget never hides off-screen
  useEffect(() => {
    const handleResize = () => setOffset({ x: 0, y: 0 });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      const pill = pillRef.current;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const w = pill?.offsetWidth ?? 240;
      const h = pill?.offsetHeight ?? 84;
      const minX = -(vw - w - 16);
      const maxX = 8;
      const minY = -(vh - h - 96);
      const maxY = 16;
      setOffset({
        x: Math.max(minX, Math.min(maxX, dragRef.current.originX + dx)),
        y: Math.max(minY, Math.min(maxY, dragRef.current.originY + dy)),
      });
    };

    const handlePointerUp = () => {
      dragRef.current.active = false;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, []);

  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button')) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  return (
    <ModalPortal>
      <aside
        ref={pillRef}
        className={`floating-study-pill ${status === 'running' ? 'is-running' : ''}`}
        style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }}
        aria-label="Floating study timer"
        data-testid="floating-study-timer"
        onPointerDown={startDrag}
      >
        <div className="floating-pill-top">
          <span className="floating-pill-drag" aria-hidden="true">
            <GripHorizontal size={13} />
          </span>
          <span className="floating-pill-subject">
            <span
              className={`study-status-dot ${status === 'running' ? 'is-live' : ''}`}
              aria-hidden="true"
            />
            {selectedSubject || 'Focus'}
          </span>
          <span
            className={`floating-pill-daily mono ${daily.isOvertime ? 'is-overtime' : ''}`}
            data-testid="floating-daily-balance"
          >
            {daily.formattedClock}
          </span>
        </div>

        <div className="floating-pill-bottom">
          <span className="floating-pill-clock mono" data-testid="floating-timer-clock">
            {clock.full}
          </span>

          <div className="floating-pill-actions">
            <button
              type="button"
              className="btn btn-icon btn-sm"
              onClick={onTogglePause}
              aria-label={status === 'running' ? 'Pause timer' : 'Resume timer'}
              title={status === 'running' ? 'Pause' : 'Resume'}
            >
              {status === 'running' ? <Pause size={13} /> : <Play size={13} />}
            </button>
            <button
              type="button"
              className="btn btn-icon btn-sm"
              onClick={onExpandFullscreen}
              aria-label="Expand full screen"
              title="Full screen"
              data-testid="floating-expand-btn"
            >
              <Maximize2 size={13} />
            </button>
            <button
              type="button"
              className="btn btn-lime btn-icon btn-sm"
              onClick={onStopAndLog}
              aria-label="Stop and log session"
              title="Stop & Log"
              data-testid="floating-stop-btn"
            >
              <Square size={12} />
            </button>
          </div>
        </div>
      </aside>
    </ModalPortal>
  );
}
