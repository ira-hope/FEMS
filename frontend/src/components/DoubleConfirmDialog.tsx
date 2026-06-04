// Two-step confirmation modal for high-risk deletes.
import { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

interface DoubleConfirmDialogProps {
  open: boolean;
  title?: string;
  message: string;
  finalMessage: string;
  confirmLabel?: string;
  finalConfirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DoubleConfirmDialog({
  open,
  title = 'Confirm delete',
  message,
  finalMessage,
  confirmLabel = 'Yes, continue',
  finalConfirmLabel = 'Delete permanently',
  cancelLabel = 'Cancel',
  loading,
  onConfirm,
  onCancel,
}: DoubleConfirmDialogProps) {
  const [step, setStep] = useState<1 | 2>(1);

  // Reset step when dialog opens
  useEffect(() => {
    if (open) {
      setStep(1);
    }
  }, [open]);

  // Handlers
  const handleCancel = () => {
    setStep(1);
    onCancel();
  };

  const handlePrimary = () => {
    if (step === 1) {
      setStep(2);
      return;
    }
    onConfirm();
  };

  // Render
  return (
    <Modal
      open={open}
      onClose={handleCancel}
      title={step === 1 ? title : 'Final confirmation'}
      size="sm"
      footer={
        <div className="flex justify-end gap-2 border-t border-subtle px-5 py-4">
          <Button variant="secondary" onClick={handleCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant="danger" onClick={handlePrimary} loading={loading}>
            {step === 1 ? confirmLabel : finalConfirmLabel}
          </Button>
        </div>
      }
    >
      <p className="text-sm text-muted">{step === 1 ? message : finalMessage}</p>
    </Modal>
  );
}
