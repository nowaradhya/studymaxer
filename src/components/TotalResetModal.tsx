import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, RotateCcw, Trash2, X } from 'lucide-react';
import { ModalPortal } from './ModalPortal';

interface TotalResetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmTotalReset: () => void;
}

export function TotalResetModal({
  isOpen,
  onClose,
  onConfirmTotalReset,
}: TotalResetModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [acknowledged, setAcknowledged] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setAcknowledged(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleFinalErase = () => {
    if (!acknowledged) return;
    onConfirmTotalReset();
    onClose();
  };

  return (
    <ModalPortal onClose={onClose}>
      <div
        className="install-modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="total-reset-title"
      >
        <div className="install-modal" style={{ maxWidth: 440 }}>
          <div className="card-header" style={{ marginBottom: '0.75rem' }}>
            <div>
              <p className="card-eyebrow" style={{ color: 'var(--coral-ink)' }}>
                Total Reset · Step {step} of 2
              </p>
              <h2 id="total-reset-title" className="card-title">
                {step === 1 ? 'Reset All App Data?' : 'Final Confirmation'}
              </h2>
            </div>
            <button
              type="button"
              className="btn btn-icon btn-sm"
              onClick={onClose}
              aria-label="Close reset dialog"
            >
              <X size={14} />
            </button>
          </div>

          {step === 1 ? (
            <div className="form-stack">
              <div className="reset-warn-box">
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  This will permanently clear your profile &amp; DP, study logs, Target
                  subjects, Syllabus chapters, exam deadline, and saved preferences.
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-sm" onClick={onClose}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    setAcknowledged(false);
                    setStep(2);
                  }}
                >
                  Continue
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>
          ) : (
            <div className="form-stack">
              <div className="reset-warn-box reset-warn-box--critical">
                <Trash2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Cannot be undone.</strong> All local data on this device will be
                  erased and you will restart from fresh setup.
                </div>
              </div>

              <label className="reset-confirm-check">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(e) => setAcknowledged(e.target.checked)}
                />
                <span>I confirm I want to permanently erase all data.</span>
              </label>

              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'space-between' }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setAcknowledged(false);
                    setStep(1);
                  }}
                >
                  <RotateCcw size={13} />
                  Back
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={!acknowledged}
                  onClick={handleFinalErase}
                >
                  <Trash2 size={13} />
                  Erase Everything
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalPortal>
  );
}
