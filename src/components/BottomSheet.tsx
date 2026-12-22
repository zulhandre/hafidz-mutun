import React, { useEffect, useId } from 'react';
import { X } from 'lucide-react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  maxHeightClass?: string;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxHeightClass = 'max-h-[84dvh]',
}) => {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
    >
      <div
        aria-hidden="true"
        className="animate-backdrop fixed inset-0 bg-[#18191F]/45 dark:bg-black/65"
        onClick={onClose}
      />
      <div
        className={`animate-sheet-up relative z-10 flex w-full max-w-[440px] flex-col rounded-t-[32px] bg-[var(--bg-surface)] shadow-[var(--shadow-float)] ${maxHeightClass}`}
      >
        <div className="flex justify-center pt-3 pb-1">
          <div className="h-1.5 w-11 rounded-full bg-[var(--border-soft)]" />
        </div>

        {(title || subtitle) && (
          <div className="flex items-start justify-between gap-3 px-6 pt-2 pb-3 border-b border-[var(--border-soft)]">
            <div className="min-w-0">
              {title && (
                <h2
                  id={titleId}
                  className="text-[17px] font-bold tracking-[-0.01em] text-[var(--ink-primary)] truncate"
                >
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)] truncate">
                  {subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--ink-secondary)] transition active:scale-95 hover:text-[var(--ink-primary)]"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="overflow-y-auto px-6 pt-4 pb-safe">{children}</div>
      </div>
    </div>
  );
};
