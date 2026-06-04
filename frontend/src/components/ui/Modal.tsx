// Modal dialog with escape-to-close.
import { type ReactNode, useEffect } from 'react';
import { cn } from '@/utils';
import { Button } from './Button';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}: ModalProps) {
  // Close on Escape
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    if (open) document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  // Render
  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-neutral-950/70 backdrop-blur-sm"
        aria-label="Close modal"
        onClick={onClose}
      />
      <div className={cn('relative w-full surface-card shadow-panel-dark', sizes[size])}>
        <div className="h-1 w-full rounded-t-lg bg-safety-stripes" aria-hidden />
        <div className="border-b border-subtle px-5 py-4">
          <h2 className="font-display text-lg font-bold uppercase text-stone-900 dark:text-white">{title}</h2>
          {description && <p className="mt-1 text-sm text-muted">{description}</p>}
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer !== undefined ? (
          footer
        ) : (
          <div className="flex justify-end border-t border-subtle px-5 py-4">
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
