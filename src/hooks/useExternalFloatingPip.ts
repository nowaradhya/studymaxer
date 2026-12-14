import { useCallback, useEffect, useRef, useState } from 'react';
import type { StudyRoomStatus } from './useStudyRoomTimer';

interface DocumentPictureInPictureApi {
  requestWindow: (options?: { width?: number; height?: number }) => Promise<Window>;
  window?: Window | null;
}

interface WebKitVideoElement extends HTMLVideoElement {
  webkitSupportsPresentationMode?: (mode: string) => boolean;
  webkitSetPresentationMode?: (mode: string) => void;
  webkitPresentationMode?: string;
}

export type ExternalPipKind = 'none' | 'document' | 'video';

interface UseExternalFloatingPipOptions {
  status: StudyRoomStatus;
  clockText: string;
  onTogglePause: () => void;
  onStopAndRedirect: () => void;
  onAutoFloatDisplay?: () => void;
}

function drawPureClockCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  clockText: string,
  isDark: boolean,
  isPaused: boolean,
): void {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = isDark ? '#09090b' : '#ffffff';
  ctx.fillRect(0, 0, width, height);

  const pad = 6;
  const radius = (height - pad * 2) / 2;
  ctx.strokeStyle = isPaused ? '#f59e0b' : '#c8ff29';
  ctx.lineWidth = 4;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(pad, pad, width - pad * 2, height - pad * 2, radius);
  } else {
    ctx.rect(pad, pad, width - pad * 2, height - pad * 2);
  }
  ctx.stroke();

  ctx.fillStyle = isDark ? '#f4f4f5' : '#09090b';
  const fontSize = clockText.length > 5 ? 46 : 54;
  ctx.font = `800 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(clockText, width / 2, height / 2);
}

/**
 * Coordinates OS-level Picture-in-Picture outside the main browser/app window:
 * 1) Arms a silent live pure-clock Canvas stream + MediaSession (`enterpictureinpicture` auto-PiP
 *    plus Play/Pause/Stop media controls across Desktop Chrome/Edge and Android/iOS).
 * 2) On explicit "Float Timer" OR browser auto-PiP/visibility leave when supported: opens
 *    Desktop Document PiP (clickable MM:SS -> Pause/Stop) or native Video PiP.
 * 3) Falls back cleanly to the minimalist in-app FloatingStudyTimer when OS PiP is restricted.
 */
export function useExternalFloatingPip({
  status,
  clockText,
  onTogglePause,
  onStopAndRedirect,
  onAutoFloatDisplay,
}: UseExternalFloatingPipOptions) {
  const [externalKind, setExternalKind] = useState<ExternalPipKind>('none');
  const externalKindRef = useRef<ExternalPipKind>('none');
  const openingRef = useRef<boolean>(false);

  const docPipWindowRef = useRef<Window | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const menuOpenRef = useRef<boolean>(false);
  const ignoreVideoSyncRef = useRef<boolean>(false);

  const togglePauseRef = useRef(onTogglePause);
  const stopRedirectRef = useRef(onStopAndRedirect);
  const autoFloatDisplayRef = useRef(onAutoFloatDisplay);
  const statusRef = useRef(status);
  const clockRef = useRef(clockText);

  useEffect(() => {
    externalKindRef.current = externalKind;
  }, [externalKind]);

  useEffect(() => {
    togglePauseRef.current = onTogglePause;
  }, [onTogglePause]);

  useEffect(() => {
    stopRedirectRef.current = onStopAndRedirect;
  }, [onStopAndRedirect]);

  useEffect(() => {
    autoFloatDisplayRef.current = onAutoFloatDisplay;
  }, [onAutoFloatDisplay]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    clockRef.current = clockText;
  }, [clockText]);

  const cleanupVideoStream = useCallback(() => {
    if (typeof document !== 'undefined') {
      try {
        if (document.pictureInPictureElement) {
          void document.exitPictureInPicture().catch(() => {});
        }
      } catch {
        // Ignore
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      const vid = videoRef.current as WebKitVideoElement;
      try {
        if (
          typeof vid.webkitSetPresentationMode === 'function' &&
          vid.webkitPresentationMode === 'picture-in-picture'
        ) {
          vid.webkitSetPresentationMode('inline');
        }
      } catch {
        // Ignore
      }
      vid.pause();
      vid.srcObject = null;
      vid.remove();
      videoRef.current = null;
    }
    canvasRef.current = null;
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.setActionHandler('play', null);
        navigator.mediaSession.setActionHandler('pause', null);
        navigator.mediaSession.setActionHandler('stop', null);
        navigator.mediaSession.setActionHandler(
          'enterpictureinpicture' as MediaSessionAction,
          null,
        );
      } catch {
        // Ignore
      }
    }
  }, []);

  const closeExternalFloating = useCallback(() => {
    menuOpenRef.current = false;
    if (docPipWindowRef.current && !docPipWindowRef.current.closed) {
      try {
        docPipWindowRef.current.close();
      } catch {
        // Ignore
      }
    }
    docPipWindowRef.current = null;
    cleanupVideoStream();
    externalKindRef.current = 'none';
    setExternalKind('none');
  }, [cleanupVideoStream]);

  const exitActivePipWindowOnly = useCallback(() => {
    menuOpenRef.current = false;
    if (docPipWindowRef.current && !docPipWindowRef.current.closed) {
      try {
        docPipWindowRef.current.close();
      } catch {
        // Ignore
      }
    }
    docPipWindowRef.current = null;
    if (typeof document !== 'undefined' && document.pictureInPictureElement) {
      try {
        void document.exitPictureInPicture().catch(() => {});
      } catch {
        // Ignore
      }
    }
    if (videoRef.current) {
      const vid = videoRef.current as WebKitVideoElement;
      try {
        if (
          typeof vid.webkitSetPresentationMode === 'function' &&
          vid.webkitPresentationMode === 'picture-in-picture'
        ) {
          vid.webkitSetPresentationMode('inline');
        }
      } catch {
        // Ignore
      }
    }
    externalKindRef.current = 'none';
    setExternalKind('none');
  }, []);

  const syncMediaSessionMetadata = useCallback(() => {
    if (
      typeof navigator !== 'undefined' &&
      'mediaSession' in navigator &&
      typeof MediaMetadata !== 'undefined'
    ) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: clockRef.current,
          artist: 'Study Maxer',
        });
        navigator.mediaSession.playbackState =
          statusRef.current === 'running' ? 'playing' : 'paused';
      } catch {
        // Ignore
      }
    }
  }, []);

  // Keep open Document PiP & armed Canvas Video + MediaSession synced with clockText and state
  useEffect(() => {
    const pipWin = docPipWindowRef.current;
    if (externalKind === 'document' && pipWin && !pipWin.closed) {
      const clockEl = pipWin.document.getElementById('sm-pip-clock');
      const pauseEl = pipWin.document.getElementById('sm-pip-pause');
      const shellEl = pipWin.document.getElementById('sm-pip-shell');
      if (clockEl) {
        clockEl.textContent = clockText;
      }
      if (pauseEl) {
        pauseEl.textContent = status === 'running' ? 'Pause' : 'Resume';
      }
      if (shellEl) {
        shellEl.classList.toggle('is-paused', status === 'paused');
      }
    }

    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      const isDark =
        typeof document !== 'undefined' &&
        document.documentElement.getAttribute('data-theme') !== 'light';
      if (ctx) {
        drawPureClockCanvas(
          ctx,
          canvasRef.current.width,
          canvasRef.current.height,
          clockText,
          isDark,
          status === 'paused',
        );
      }
      syncMediaSessionMetadata();
      if (videoRef.current) {
        ignoreVideoSyncRef.current = true;
        if (status === 'running' && videoRef.current.paused) {
          void videoRef.current.play().catch(() => {});
        } else if (status === 'paused' && !videoRef.current.paused) {
          videoRef.current.pause();
        }
        window.setTimeout(() => {
          ignoreVideoSyncRef.current = false;
        }, 60);
      }
    } else if (status !== 'idle') {
      syncMediaSessionMetadata();
    }
  }, [externalKind, clockText, status, syncMediaSessionMetadata]);

  const openDocumentPipWindow = useCallback(async (): Promise<boolean> => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return false;
    const docPip = (window as unknown as { documentPictureInPicture?: DocumentPictureInPictureApi })
      .documentPictureInPicture;
    if (!docPip || typeof docPip.requestWindow !== 'function') return false;

    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    const isLongClock = clockRef.current.length > 5;

    try {
      const pipWin = await docPip.requestWindow({
        width: isLongClock ? 156 : 128,
        height: 58,
      });
      docPipWindowRef.current = pipWin;
      menuOpenRef.current = false;

      const doc = pipWin.document;
      const style = doc.createElement('style');
      style.textContent = `
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
        html, body {
          width: 100%; height: 100%;
          background: ${isDark ? '#09090b' : '#f4f4f0'};
          color: ${isDark ? '#f4f4f5' : '#09090b'};
          display: flex; align-items: center; justify-content: center;
          padding: 4px; overflow: hidden; user-select: none;
        }
        #sm-pip-shell {
          width: fit-content; max-width: 100%; min-width: 0;
          max-height: 100%;
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          gap: 6px;
          background: ${isDark ? '#111114' : '#ffffff'};
          border: 1.5px solid #c8ff29;
          border-radius: 999px;
          padding: 6px 14px;
          transition: border-radius 0.16s ease, padding 0.16s ease;
        }
        #sm-pip-shell.is-menu-open {
          border-radius: 18px;
          padding: 8px 12px;
        }
        #sm-pip-shell.is-paused { border-color: #f59e0b; }
        #sm-pip-clock {
          background: transparent; border: none; color: inherit; cursor: pointer;
          font-size: clamp(16px, 26vmin, 26px); font-weight: 800; letter-spacing: -0.02em;
          font-variant-numeric: tabular-nums; line-height: 1; white-space: nowrap;
        }
        #sm-pip-actions {
          display: none; align-items: center; justify-content: center;
          gap: 6px; flex-wrap: nowrap; max-width: 100%;
        }
        #sm-pip-shell.is-menu-open #sm-pip-actions {
          display: flex;
        }
        .pip-btn {
          border: 1.5px solid ${isDark ? '#3f3f46' : '#09090b'};
          border-radius: 999px;
          padding: 4px 10px;
          font-size: clamp(10px, 11vh, 12px); font-weight: 700; cursor: pointer;
          white-space: nowrap; flex-shrink: 0;
        }
        #sm-pip-pause {
          background: ${isDark ? '#18181b' : '#f4f4f5'};
          color: ${isDark ? '#f4f4f5' : '#09090b'};
        }
        #sm-pip-stop {
          background: #c8ff29;
          color: #09090b;
          border-color: #09090b;
        }
      `;
      doc.head.appendChild(style);

      const shell = doc.createElement('div');
      shell.id = 'sm-pip-shell';
      if (statusRef.current === 'paused') {
        shell.classList.add('is-paused');
      }

      const clockBtn = doc.createElement('button');
      clockBtn.type = 'button';
      clockBtn.id = 'sm-pip-clock';
      clockBtn.textContent = clockRef.current;

      const actions = doc.createElement('div');
      actions.id = 'sm-pip-actions';

      const pauseBtn = doc.createElement('button');
      pauseBtn.type = 'button';
      pauseBtn.id = 'sm-pip-pause';
      pauseBtn.className = 'pip-btn';
      pauseBtn.textContent = statusRef.current === 'running' ? 'Pause' : 'Resume';

      const stopBtn = doc.createElement('button');
      stopBtn.type = 'button';
      stopBtn.id = 'sm-pip-stop';
      stopBtn.className = 'pip-btn';
      stopBtn.textContent = 'Stop';

      actions.appendChild(pauseBtn);
      actions.appendChild(stopBtn);
      shell.appendChild(clockBtn);
      shell.appendChild(actions);
      doc.body.appendChild(shell);

      clockBtn.addEventListener('click', () => {
        menuOpenRef.current = !menuOpenRef.current;
        shell.classList.toggle('is-menu-open', menuOpenRef.current);
        try {
          if (menuOpenRef.current && (pipWin.innerWidth < 176 || pipWin.innerHeight < 92)) {
            pipWin.resizeTo(Math.max(180, pipWin.outerWidth), Math.max(106, pipWin.outerHeight));
          } else if (!menuOpenRef.current && pipWin.outerHeight <= 120) {
            pipWin.resizeTo(clockRef.current.length > 5 ? 168 : 138, 76);
          }
        } catch {
          // Responsive clamp handles non-resizable OS windows
        }
      });

      pauseBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        togglePauseRef.current();
      });

      stopBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        try {
          window.focus();
        } catch {
          // Ignore
        }
        docPipWindowRef.current = null;
        externalKindRef.current = 'none';
        setExternalKind('none');
        try {
          pipWin.close();
        } catch {
          // Ignore
        }
        stopRedirectRef.current();
      });

      pipWin.addEventListener('pagehide', () => {
        if (docPipWindowRef.current === pipWin) {
          docPipWindowRef.current = null;
          externalKindRef.current = 'none';
          setExternalKind('none');
        }
      });

      externalKindRef.current = 'document';
      setExternalKind('document');
      return true;
    } catch {
      return false;
    }
  }, []);

  const ensureArmedCanvasVideo = useCallback(async (): Promise<HTMLVideoElement | null> => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return null;

    if (videoRef.current && streamRef.current) {
      try {
        if (statusRef.current === 'running' && videoRef.current.paused) {
          await videoRef.current.play();
        }
      } catch {
        // Ignore
      }
      syncMediaSessionMetadata();
      return videoRef.current;
    }

    try {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 140;
      if (typeof canvas.captureStream !== 'function') return null;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
      drawPureClockCanvas(
        ctx,
        canvas.width,
        canvas.height,
        clockRef.current,
        isDark,
        statusRef.current === 'paused',
      );

      const stream = canvas.captureStream(2);
      const video = document.createElement('video') as WebKitVideoElement;
      video.muted = true;
      video.playsInline = true;
      video.setAttribute('playsinline', 'true');
      video.srcObject = stream;
      video.style.position = 'fixed';
      video.style.width = '2px';
      video.style.height = '2px';
      video.style.left = '-9999px';
      video.style.top = '0';
      video.style.opacity = '0.01';
      video.style.pointerEvents = 'none';
      document.body.appendChild(video);

      canvasRef.current = canvas;
      videoRef.current = video;
      streamRef.current = stream;

      video.addEventListener('pause', () => {
        if (ignoreVideoSyncRef.current) return;
        if (statusRef.current === 'running') {
          togglePauseRef.current();
        }
      });
      video.addEventListener('play', () => {
        if (ignoreVideoSyncRef.current) return;
        if (statusRef.current === 'paused') {
          togglePauseRef.current();
        }
      });
      video.addEventListener('leavepictureinpicture', () => {
        if (externalKindRef.current === 'video') {
          externalKindRef.current = 'none';
          setExternalKind('none');
        }
      });
      video.addEventListener('webkitpresentationmodechanged', () => {
        if (
          video.webkitPresentationMode !== 'picture-in-picture' &&
          externalKindRef.current === 'video'
        ) {
          externalKindRef.current = 'none';
          setExternalKind('none');
        }
      });

      await video.play();
      syncMediaSessionMetadata();

      if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
        try {
          navigator.mediaSession.setActionHandler('play', () => {
            if (statusRef.current === 'paused') togglePauseRef.current();
          });
          navigator.mediaSession.setActionHandler('pause', () => {
            if (statusRef.current === 'running') togglePauseRef.current();
          });
          navigator.mediaSession.setActionHandler('stop', () => {
            try {
              window.focus();
            } catch {
              // Ignore
            }
            closeExternalFloating();
            stopRedirectRef.current();
          });
          // Enables Chrome Desktop & Android Automatic Picture-in-Picture on tab/app leave
          navigator.mediaSession.setActionHandler(
            'enterpictureinpicture' as MediaSessionAction,
            () => {
              if (statusRef.current !== 'running' || externalKindRef.current !== 'none') return;
              autoFloatDisplayRef.current?.();
              void (async () => {
                if (openingRef.current) return;
                openingRef.current = true;
                try {
                  const docOk = await openDocumentPipWindow();
                  if (docOk) return;
                  if (
                    typeof video.requestPictureInPicture === 'function' &&
                    document.pictureInPictureEnabled
                  ) {
                    await video.requestPictureInPicture();
                    externalKindRef.current = 'video';
                    setExternalKind('video');
                  }
                } catch {
                  // Gracefully ignored if browser revokes activation
                } finally {
                  openingRef.current = false;
                }
              })();
            },
          );
        } catch {
          // Browser does not support enterpictureinpicture or mediaSession handler
        }
      }

      return video;
    } catch {
      cleanupVideoStream();
      return null;
    }
  }, [cleanupVideoStream, closeExternalFloating, openDocumentPipWindow, syncMediaSessionMetadata]);

  /**
   * Pre-arms silent live Canvas video + MediaSession inside the Start Study user gesture
   * so Chrome Desktop/Android Auto-PiP (`enterpictureinpicture`) can trigger when leaving.
   */
  const armAutoPip = useCallback(() => {
    void ensureArmedCanvasVideo();
  }, [ensureArmedCanvasVideo]);

  const openExternalFloating = useCallback(async (): Promise<ExternalPipKind> => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return 'none';
    if (openingRef.current) return externalKindRef.current;
    if (externalKindRef.current !== 'none') return externalKindRef.current;

    openingRef.current = true;
    try {
      const openedDoc = await openDocumentPipWindow();
      if (openedDoc) return 'document';

      const video = (await ensureArmedCanvasVideo()) as WebKitVideoElement | null;
      if (!video) return 'none';

      if (typeof video.requestPictureInPicture === 'function' && document.pictureInPictureEnabled) {
        await video.requestPictureInPicture();
        externalKindRef.current = 'video';
        setExternalKind('video');
        return 'video';
      }

      if (
        typeof video.webkitSupportsPresentationMode === 'function' &&
        video.webkitSupportsPresentationMode('picture-in-picture') &&
        typeof video.webkitSetPresentationMode === 'function'
      ) {
        video.webkitSetPresentationMode('picture-in-picture');
        externalKindRef.current = 'video';
        setExternalKind('video');
        return 'video';
      }

      return 'none';
    } catch {
      return 'none';
    } finally {
      openingRef.current = false;
    }
  }, [ensureArmedCanvasVideo, openDocumentPipWindow]);

  // Automatic transition to Floating Mode & external PiP attempt when leaving app tab or window
  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;

    let blurTimer: number | null = null;

    const triggerLeaveFloat = () => {
      if (statusRef.current !== 'running') return;
      autoFloatDisplayRef.current?.();
      if (externalKindRef.current === 'none') {
        void openExternalFloating();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        triggerLeaveFloat();
      }
    };

    const handleWindowBlur = () => {
      if (statusRef.current !== 'running') return;
      if (blurTimer !== null) window.clearTimeout(blurTimer);
      blurTimer = window.setTimeout(() => {
        blurTimer = null;
        if (
          statusRef.current === 'running' &&
          externalKindRef.current === 'none' &&
          typeof document.hasFocus === 'function' &&
          !document.hasFocus()
        ) {
          triggerLeaveFloat();
        }
      }, 60);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', triggerLeaveFloat);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      if (blurTimer !== null) window.clearTimeout(blurTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', triggerLeaveFloat);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [openExternalFloating]);

  useEffect(() => {
    return () => {
      closeExternalFloating();
    };
  }, [closeExternalFloating]);

  return {
    externalKind,
    isExternalPipActive: externalKind !== 'none',
    armAutoPip,
    openExternalFloating,
    exitActivePipWindowOnly,
    closeExternalFloating,
  };
}
