import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Square } from 'lucide-react';
import type { StudyRoomStatus } from '../hooks/useStudyRoomTimer';
import { formatStopwatchParts } from '../hooks/useStudyRoomTimer';
import { ModalPortal } from './ModalPortal';

interface FloatingStudyTimerProps {
  status: StudyRoomStatus;
  elapsedMs: number;
  onTogglePause: () => void;
  onStopAndRedirect: () => void;
}

/**
 * Ultra-minimalist cross-device floating timer:
 * - Displays ONLY the current elapsed clock at rest.
 * - Clicking/tapping toggles Pause/Resume and Stop (which redirects to subject selection).
 * - Supports pointer/touch dragging across desktop and mobile viewports.
 */
export function FloatingStudyTimer({
  status,
  elapsedMs,
  onTogglePause,
  onStopAndRedirect,
}: FloatingStudyTimerProps) {
  const pillRef = useRef<HTMLDivElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, originX: 0, originY: 0 });

  const clock = formatStopwatchParts(elapsedMs);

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
      if (Math.abs(dx) >= 6 || Math.abs(dy) >= 6) {
        dragRef.current.moved = true;
      }
      const pill = pillRef.current;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const w = pill?.offsetWidth ?? 160;
      const h = pill?.offsetHeight ?? 52;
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

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-floating-action]')) return;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const handleClockClick = () => {
    if (dragRef.current.moved) {
      dragRef.current.moved = false;
      return;
    }
    setMenuOpen((prev) => !prev);
  };

  return (
    <ModalPortal>
      <aside
        ref={pillRef}
        className={`floating-study-pill floating-study-pill--pure ${status === 'running' ? 'is-running' : ''}`}
        style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }}
        aria-label="Floating study timer"
        data-testid="floating-study-timer"
        onPointerDown={handlePointerDown}
      >
        <button
          type="button"
          className="floating-pure-clock mono"
          onClick={handleClockClick}
          aria-expanded={menuOpen}
          data-testid="floating-timer-clock"
        >
          {clock.full}
        </button>

        {menuOpen && (
          <div className="floating-pure-actions" data-testid="floating-timer-actions">
            <button
              type="button"
              data-floating-action="true"
              className="btn btn-sm"
              onClick={() => onTogglePause()}
              data-testid="floating-pause-btn"
            >
              {status === 'running' ? <Pause size={12} /> : <Play size={12} />}
              {status === 'running' ? 'Pause' : 'Resume'}
            </button>
            <button
              type="button"
              data-floating-action="true"
              className="btn btn-lime btn-sm"
              onClick={() => {
                setMenuOpen(false);
                onStopAndRedirect();
              }}
              data-testid="floating-stop-btn"
            >
              <Square size={11} />
              Stop
            </button>
          </div>
        )}
      </aside>
    </ModalPortal>
  );
}
