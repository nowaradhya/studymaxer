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
}

function drawPureClockCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  clockText: string,
  isDark: boolean,
  isPaused: boolean,
): void {
  ctx.fillStyle = isDark ? '#09090b' : '#ffffff';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = isPaused ? '#f59e0b' : '#c8ff29';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, width - 8, height - 8);

  ctx.fillStyle = isDark ? '#f4f4f5' : '#09090b';
  ctx.font = '800 54px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(clockText, width / 2, height / 2);
}

/**
 * Coordinates OS-level Picture-in-Picture outside the main browser/app window:
 * 1) Desktop Chromium: Document Picture-in-Picture (clickable pure clock -> Pause/Stop + redirect)
 * 2) Android Chrome / iOS Safari: Canvas captureStream -> muted Video PiP + MediaSession controls
 * 3) Graceful fallback to the in-app minimalist FloatingStudyTimer when OS PiP is unavailable.
 */
export function useExternalFloatingPip({
  status,
  clockText,
  onTogglePause,
  onStopAndRedirect,
}: UseExternalFloatingPipOptions) {
  const [externalKind, setExternalKind] = useState<ExternalPipKind>('none');
  const docPipWindowRef = useRef<Window | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const menuOpenRef = useRef<boolean>(false);
  const ignoreVideoSyncRef = useRef<boolean>(false);

  const togglePauseRef = useRef(onTogglePause);
  const stopRedirectRef = useRef(onStopAndRedirect);
  const statusRef = useRef(status);
  const clockRef = useRef(clockText);

  useEffect(() => {
    togglePauseRef.current = onTogglePause;
  }, [onTogglePause]);

  useEffect(() => {
    stopRedirectRef.current = onStopAndRedirect;
  }, [onStopAndRedirect]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    clockRef.current = clockText;
  }, [clockText]);

  const cleanupVideoPip = useCallback(() => {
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
    cleanupVideoPip();
    setExternalKind('none');
  }, [cleanupVideoPip]);

  // Keep open Document PiP DOM synced cleanly with clockText + pause/resume state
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

    if (externalKind === 'video' && canvasRef.current) {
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
      if (typeof navigator !== 'undefined' && 'mediaSession' in navigator && 'MediaMetadata' in window) {
        try {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: clockText,
            artist: 'Study Maxer',
          });
          navigator.mediaSession.playbackState = status === 'running' ? 'playing' : 'paused';
        } catch {
          // Ignore
        }
      }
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
    }
  }, [externalKind, clockText, status]);

  useEffect(() => {
    return () => {
      closeExternalFloating();
    };
  }, [closeExternalFloating]);

  const openExternalFloating = useCallback(async (): Promise<ExternalPipKind> => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return 'none';
    }

    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    const docPip = (window as unknown as { documentPictureInPicture?: DocumentPictureInPictureApi })
      .documentPictureInPicture;

    // Tier 1: Desktop Document Picture-in-Picture (floats cleanly outside browser over OS apps)
    if (docPip && typeof docPip.requestWindow === 'function') {
      try {
        closeExternalFloating();
        const pipWin = await docPip.requestWindow({ width: 210, height: 96 });
        docPipWindowRef.current = pipWin;
        menuOpenRef.current = false;

        const doc = pipWin.document;
        const style = doc.createElement('style');
        style.textContent = `
          * { box-sizing: border-box; margin: 0; padding: 0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
          html, body {
            width: 100%; height: 100%;
            background: ${isDark ? '#09090b' : '#ffffff'};
            color: ${isDark ? '#f4f4f5' : '#09090b'};
            display: flex; align-items: center; justify-content: center;
            overflow: hidden; user-select: none;
          }
          #sm-pip-shell {
            width: 100%; height: 100%;
            display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
            border: 2px solid #c8ff29; border-radius: 10px;
            padding: 8px;
          }
          #sm-pip-shell.is-paused { border-color: #f59e0b; }
          #sm-pip-clock {
            background: transparent; border: none; color: inherit; cursor: pointer;
            font-size: 28px; font-weight: 800; letter-spacing: -0.02em; font-variant-numeric: tabular-nums;
            line-height: 1; padding: 4px 10px;
          }
          #sm-pip-actions {
            display: none; align-items: center; gap: 6px;
          }
          #sm-pip-shell.is-menu-open #sm-pip-actions {
            display: flex;
          }
          .pip-btn {
            border: 1.5px solid ${isDark ? '#3f3f46' : '#09090b'};
            border-radius: 999px;
            padding: 4px 11px;
            font-size: 11px; font-weight: 700; cursor: pointer;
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
            setExternalKind('none');
          }
        });

        setExternalKind('document');
        return 'document';
      } catch {
        // Fall through cleanly to Video PiP / in-app floating pill
      }
    }

    // Tier 2: Android Chrome / iOS Safari native Video Picture-in-Picture from pure-time Canvas
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 140;
      if (typeof canvas.captureStream !== 'function') {
        return 'none';
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return 'none';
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

      await video.play();

      const onVideoPause = () => {
        if (ignoreVideoSyncRef.current) return;
        if (statusRef.current === 'running') {
          togglePauseRef.current();
        }
      };
      const onVideoPlay = () => {
        if (ignoreVideoSyncRef.current) return;
        if (statusRef.current === 'paused') {
          togglePauseRef.current();
        }
      };

      video.addEventListener('pause', onVideoPause);
      video.addEventListener('play', onVideoPlay);
      video.addEventListener('leavepictureinpicture', () => {
        cleanupVideoPip();
        setExternalKind('none');
      });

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
        } catch {
          // Ignore unsupported handlers
        }
      }

      if (typeof video.requestPictureInPicture === 'function' && document.pictureInPictureEnabled) {
        await video.requestPictureInPicture();
        setExternalKind('video');
        return 'video';
      }

      if (
        typeof video.webkitSupportsPresentationMode === 'function' &&
        video.webkitSupportsPresentationMode('picture-in-picture') &&
        typeof video.webkitSetPresentationMode === 'function'
      ) {
        video.addEventListener('webkitpresentationmodechanged', () => {
          if (video.webkitPresentationMode !== 'picture-in-picture') {
            cleanupVideoPip();
            setExternalKind('none');
          }
        });
        video.webkitSetPresentationMode('picture-in-picture');
        setExternalKind('video');
        return 'video';
      }

      cleanupVideoPip();
      return 'none';
    } catch {
      cleanupVideoPip();
      return 'none';
    }
  }, [cleanupVideoPip, closeExternalFloating]);

  return {
    externalKind,
    isExternalPipActive: externalKind !== 'none',
    openExternalFloating,
    closeExternalFloating,
  };
}
