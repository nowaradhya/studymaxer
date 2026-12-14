import { useCallback, useEffect, useRef, useState } from 'react';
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
 * Ultra-minimalist cross-device floating capsule timer:
 * - Shows ONLY the compact elapsed time (`MM:SS` under 1h, expanding cleanly to `H:MM:SS` at >= 1h).
 * - Rounded capsule outline hugs the clock tightly with zero wasted horizontal space.
 * - Clicking/tapping opens non-clipping Pause/Resume and Stop controls, auto-clamped inside viewport bounds.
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

  const clampOffsetToViewport = useCallback((candidateX: number, candidateY: number) => {
    if (typeof window === 'undefined') return { x: candidateX, y: candidateY };
    const pill = pillRef.current;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = pill?.offsetWidth ?? 140;
    const h = pill?.offsetHeight ?? 48;
    const isDesktop = vw >= 900;
    const bottomReserve = isDesktop ? 24 : 84;
    const minX = -(vw - w - 16);
    const maxX = 4;
    const minY = -(vh - h - bottomReserve - 12);
    const maxY = 12;
    return {
      x: Math.max(Math.min(minX, 0), Math.min(maxX, candidateX)),
      y: Math.max(Math.min(minY, 0), Math.min(maxY, candidateY)),
    };
  }, []);

  // Re-clamp smoothly whenever menu opens/closes, hour digit rolls in, or viewport resizes
  useEffect(() => {
    setOffset((prev) => clampOffsetToViewport(prev.x, prev.y));
  }, [menuOpen, clock.compact.length, clampOffsetToViewport]);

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
      setOffset(
        clampOffsetToViewport(dragRef.current.originX + dx, dragRef.current.originY + dy),
      );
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
  }, [clampOffsetToViewport]);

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
        className={`floating-study-pill floating-study-pill--pure ${status === 'running' ? 'is-running' : ''} ${menuOpen ? 'is-menu-open' : ''}`}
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
          {clock.compact}
        </button>

        {menuOpen && (
          <div className="floating-pure-actions" data-testid="floating-timer-actions">
            <button
              type="button"
              data-floating-action="true"
              className="btn btn-sm floating-action-btn"
              onClick={() => onTogglePause()}
              data-testid="floating-pause-btn"
            >
              {status === 'running' ? <Pause size={12} /> : <Play size={12} />}
              {status === 'running' ? 'Pause' : 'Resume'}
            </button>
            <button
              type="button"
              data-floating-action="true"
              className="btn btn-lime btn-sm floating-action-btn"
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
