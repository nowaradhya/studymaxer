import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface ModalPortalProps {
  children: ReactNode;
}

/**
 * Portals modals directly to `document.body` so ancestor transforms/animations
 * never trap `position: fixed` or shift dialogs away from the active viewport center.
 */
export function ModalPortal({ children }: ModalPortalProps) {
  if (typeof document === 'undefined') {
    return <>{children}</>;
  }
  return createPortal(children, document.body);
}
