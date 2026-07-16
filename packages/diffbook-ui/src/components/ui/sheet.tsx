import * as React from 'react';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';

import { cn } from '../../lib/utils.js';

export interface SheetProps {
  open?: boolean;
  side?: 'left' | 'right';
  className?: string;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}

function Sheet({ open = false, side = 'left', className, onOpenChange, children }: SheetProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange} modal>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/50 duration-200 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <DialogPrimitive.Popup
          aria-modal="true"
          className={cn(
            'fixed top-0 z-50 h-full w-72 border-r bg-background p-4 shadow-lg outline-none duration-200',
            'data-open:animate-in data-closed:animate-out',
            side === 'left'
              ? 'left-0 data-open:slide-in-from-left data-closed:slide-out-to-left'
              : 'right-0 border-l border-r-0 data-open:slide-in-from-right data-closed:slide-out-to-right',
            className,
          )}
        >
          {children}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export { Sheet };
