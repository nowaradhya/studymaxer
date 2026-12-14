import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface ModalPortalProps {
  children: ReactNode;
  onClose?: () => void;
}

/**
 * Portals modals directly to `document.body` so ancestor transforms/animations
 * never trap `position: fixed` or shift dialogs away from the active viewport center.
 * Supports Escape-key dismissal when `onClose` is provided.
 */
export function ModalPortal({ children, onClose }: ModalPortalProps) {
  useEffect(() => {
    if (!onClose) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (typeof document === 'undefined') {
    return <>{children}</>;
  }
  return createPortal(children, document.body);
}
