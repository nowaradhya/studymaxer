import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Dices,
  RotateCcw,
  RotateCw,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CARTOON_AVATARS,
  getDeterministicCartoonAvatar,
  getRandomCartoonAvatar,
} from '../utils/cartoonAvatars';
import { ModalPortal } from './ModalPortal';

interface AvatarCropModalProps {
  isOpen: boolean;
  currentAvatarUrl?: string;
  studentName?: string;
  onClose: () => void;
  onSaveAvatar: (avatarDataUrl: string | undefined) => void;
}

const CROP_VIEWPORT_SIZE = 240;
const EXPORT_SIZE = 256;

export function AvatarCropModal({
  isOpen,
  currentAvatarUrl,
  studentName = 'Student',
  onClose,
  onSaveAvatar,
}: AvatarCropModalProps) {
  const [imageSrc, setImageSrc] = useState<string | null>(currentAvatarUrl ?? null);
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(
    null,
  );
  const [zoom, setZoom] = useState(1);
  const [baseRotation, setBaseRotation] = useState(0); // multiples of 90
  const [fineRotation, setFineRotation] = useState(0); // -45..45
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | undefined>();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; originX: number; originY: number } | null>(
    null,
  );

  // Sync state when modal opens
  useEffect(() => {
    if (!isOpen) return;
    setImageSrc(currentAvatarUrl || getDeterministicCartoonAvatar(studentName));
    setZoom(1);
    setBaseRotation(0);
    setFineRotation(0);
    setOffset({ x: 0, y: 0 });
    setErrorMsg(undefined);
  }, [isOpen, currentAvatarUrl, studentName]);

  // Load Image object whenever imageSrc changes
  useEffect(() => {
    if (!isOpen) return;
    if (!imageSrc) {
      loadedImageRef.current = null;
      setNaturalSize(null);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      loadedImageRef.current = img;
      setNaturalSize({
        width: img.naturalWidth || img.width || 256,
        height: img.naturalHeight || img.height || 256,
      });
    };
    img.onerror = () => {
      if (cancelled) return;
      loadedImageRef.current = null;
      setNaturalSize(null);
      setErrorMsg('Could not load that image. Please choose a JPG, PNG, or WebP photo.');
    };
    img.src = imageSrc;

    return () => {
      cancelled = true;
    };
  }, [imageSrc, isOpen]);

  const totalRotationDeg = baseRotation + fineRotation;

  const drawAvatarToCanvas = useCallback(
    (canvas: HTMLCanvasElement, targetSize: number) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.width = targetSize;
      canvas.height = targetSize;

      ctx.clearRect(0, 0, targetSize, targetSize);
      ctx.fillStyle = '#0d1016';
      ctx.fillRect(0, 0, targetSize, targetSize);

      const img = loadedImageRef.current;
      if (!img || !naturalSize) return;

      const scaleFactor = targetSize / CROP_VIEWPORT_SIZE;
      const baseScale = Math.max(
        targetSize / naturalSize.width,
        targetSize / naturalSize.height,
      );
      const effectiveScale = baseScale * zoom;

      ctx.save();
      ctx.translate(
        targetSize / 2 + offset.x * scaleFactor,
        targetSize / 2 + offset.y * scaleFactor,
      );
      ctx.rotate((totalRotationDeg * Math.PI) / 180);
      ctx.scale(effectiveScale, effectiveScale);
      ctx.drawImage(
        img,
        -naturalSize.width / 2,
        -naturalSize.height / 2,
        naturalSize.width,
        naturalSize.height,
      );
      ctx.restore();
    },
    [naturalSize, offset.x, offset.y, totalRotationDeg, zoom],
  );

  // Redraw interactive preview whenever controls update
  useEffect(() => {
    if (!isOpen || !previewCanvasRef.current) return;
    drawAvatarToCanvas(previewCanvasRef.current, CROP_VIEWPORT_SIZE);
  }, [isOpen, drawAvatarToCanvas]);

  if (!isOpen) return null;

  const handleFileSelected = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select an image file (PNG, JPG, WebP).');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setErrorMsg('Please choose an image smaller than 15 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageSrc(reader.result);
        setZoom(1);
        setBaseRotation(0);
        setFineRotation(0);
        setOffset({ x: 0, y: 0 });
        setErrorMsg(undefined);
      }
    };
    reader.onerror = () => {
      setErrorMsg('Failed to read image file.');
    };
    reader.readAsDataURL(file);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!imageSrc) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    const maxPan = 180 * zoom;
    setOffset({
      x: Math.max(-maxPan, Math.min(maxPan, dragStartRef.current.originX + dx)),
      y: Math.max(-maxPan, Math.min(maxPan, dragStartRef.current.originY + dy)),
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleResetAdjustments = () => {
    setZoom(1);
    setBaseRotation(0);
    setFineRotation(0);
    setOffset({ x: 0, y: 0 });
  };

  const handleSave = () => {
    if (!imageSrc || !loadedImageRef.current) {
      onSaveAvatar(undefined);
      onClose();
      return;
    }
    const isUnmodifiedSvg =
      imageSrc.startsWith('data:image/svg+xml') &&
      zoom === 1 &&
      totalRotationDeg === 0 &&
      offset.x === 0 &&
      offset.y === 0;
    if (isUnmodifiedSvg) {
      onSaveAvatar(imageSrc);
      onClose();
      return;
    }
    const exportCanvas = document.createElement('canvas');
    drawAvatarToCanvas(exportCanvas, EXPORT_SIZE);
    const dataUrl = exportCanvas.toDataURL('image/jpeg', 0.88);
    onSaveAvatar(dataUrl);
    onClose();
  };

  const handleSelectCartoon = (dataUrl: string) => {
    setImageSrc(dataUrl);
    setZoom(1);
    setBaseRotation(0);
    setFineRotation(0);
    setOffset({ x: 0, y: 0 });
    setErrorMsg(undefined);
  };

  const handleRandomCartoon = () => {
    const pick = getRandomCartoonAvatar(imageSrc ?? undefined);
    handleSelectCartoon(pick.dataUrl);
  };

  const handleRemoveDp = () => {
    setImageSrc(null);
    onSaveAvatar(undefined);
    onClose();
  };

  const initials = (studentName || 'S').trim().slice(0, 1).toUpperCase();

  return (
    <ModalPortal onClose={onClose}>
      <div
        className="install-modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dp-editor-title"
      >
      <div className="install-modal dp-modal">
        <div className="card-header" style={{ marginBottom: '0.85rem' }}>
          <div>
            <p className="card-eyebrow">Profile Photo (Offline)</p>
            <h2 id="dp-editor-title" className="card-title">
              Edit Display Picture
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-icon btn-sm"
            onClick={onClose}
            aria-label="Close DP editor"
          >
            <X size={14} />
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          aria-label="Upload profile photo"
          onChange={(e) => handleFileSelected(e.target.files?.[0])}
        />

        {/* Circular Crop Stage */}
        <div className="dp-stage-wrap">
          <div
            className={`dp-crop-stage ${isDragging ? 'is-dragging' : ''}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            role="application"
            aria-label="Drag image to crop your display picture"
          >
            {imageSrc ? (
              <canvas
                ref={previewCanvasRef}
                width={CROP_VIEWPORT_SIZE}
                height={CROP_VIEWPORT_SIZE}
                className="dp-crop-canvas"
              />
            ) : (
              <div className="dp-empty-stage">
                <span className="dp-empty-initials">{initials}</span>
                <span className="dp-empty-hint">No photo selected</span>
              </div>
            )}
            <div className="dp-crop-ring" aria-hidden="true" />
          </div>
          {imageSrc && (
            <p className="metric-sub" style={{ margin: '0.4rem 0 0', fontSize: '0.73rem' }}>
              Drag photo inside circle to crop
            </p>
          )}
        </div>

        {errorMsg && (
          <p className="field-error" role="alert" style={{ textAlign: 'center', marginBottom: '0.6rem' }}>
            {errorMsg}
          </p>
        )}

        {/* Controls */}
        <div className="dp-controls-stack">
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ flex: 1 }}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={13} />
              Upload Photo
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={handleRandomCartoon}
              title="Pick a random cartoon avatar"
            >
              <Dices size={13} />
              Random
            </button>
            {imageSrc && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={handleResetAdjustments}
                title="Reset crop, zoom, and rotation"
              >
                Reset
              </button>
            )}
          </div>

          <div className="dp-cartoon-strip" role="group" aria-label="Cartoon avatars">
            {CARTOON_AVATARS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`dp-cartoon-chip ${imageSrc === preset.dataUrl ? 'is-selected' : ''}`}
                onClick={() => handleSelectCartoon(preset.dataUrl)}
                aria-label={`Select ${preset.name}`}
                title={preset.name}
              >
                <img src={preset.dataUrl} alt={preset.name} width={30} height={30} />
              </button>
            ))}
          </div>

          {imageSrc && (
            <>
              <div className="dp-slider-row">
                <span className="dp-control-label mono">
                  Zoom ({zoom.toFixed(1)}×)
                </span>
                <div className="dp-slider-controls">
                  <button
                    type="button"
                    className="btn btn-icon btn-sm"
                    onClick={() => setZoom((z) => Math.max(1, Number((z - 0.15).toFixed(2))))}
                    aria-label="Zoom out"
                  >
                    <ZoomOut size={13} />
                  </button>
                  <input
                    type="range"
                    min="1"
                    max="3"
                    step="0.05"
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    aria-label="Zoom level"
                    className="dp-range"
                  />
                  <button
                    type="button"
                    className="btn btn-icon btn-sm"
                    onClick={() => setZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2))))}
                    aria-label="Zoom in"
                  >
                    <ZoomIn size={13} />
                  </button>
                </div>
              </div>

              <div className="dp-slider-row">
                <span className="dp-control-label mono">
                  Rotate ({totalRotationDeg}°)
                </span>
                <div className="dp-slider-controls">
                  <button
                    type="button"
                    className="btn btn-icon btn-sm"
                    onClick={() => setBaseRotation((r) => (r - 90 + 360) % 360)}
                    aria-label="Rotate 90 degrees left"
                    title="Rotate left 90°"
                  >
                    <RotateCcw size={13} />
                  </button>
                  <input
                    type="range"
                    min="-45"
                    max="45"
                    step="1"
                    value={fineRotation}
                    onChange={(e) => setFineRotation(Number(e.target.value))}
                    aria-label="Fine rotation angle"
                    className="dp-range"
                  />
                  <button
                    type="button"
                    className="btn btn-icon btn-sm"
                    onClick={() => setBaseRotation((r) => (r + 90) % 360)}
                    aria-label="Rotate 90 degrees right"
                    title="Rotate right 90°"
                  >
                    <RotateCw size={13} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="dp-footer-actions">
          {currentAvatarUrl && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={handleRemoveDp}
            >
              <Trash2 size={13} />
              Remove DP
            </button>
          )}
          <div style={{ display: 'flex', gap: '0.45rem', marginLeft: 'auto' }}>
            <button type="button" className="btn btn-sm" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-accent btn-sm"
              onClick={handleSave}
              disabled={!imageSrc}
            >
              <Camera size={13} />
              Save DP
            </button>
          </div>
        </div>
      </div>
    </div>
    </ModalPortal>
  );
}
