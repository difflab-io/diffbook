import * as React from 'react';
import { cn } from '../../lib/utils.js';

export interface SheetProps {
  open?: boolean;
  side?: 'left' | 'right';
  className?: string;
  onClose?: () => void;
  children?: React.ReactNode;
}

function Sheet({ open = false, side = 'left', className, onClose, children }: SheetProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        className="absolute inset-0 h-full w-full bg-black/50"
        aria-label="Close"
        onClick={() => onClose?.()}
      />
      <div
        className={cn(
          'absolute top-0 h-full w-72 border-r bg-background p-4 shadow-lg',
          side === 'left' ? 'left-0' : 'right-0 border-l border-r-0',
          className,
        )}
        role="dialog"
        tabIndex={-1}
        aria-modal="true"
      >
        {children}
      </div>
    </div>
  );
}

export { Sheet };
