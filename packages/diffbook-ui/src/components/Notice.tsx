import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Info, CheckCircle2, TriangleAlert, CircleX, type LucideIcon } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from './ui/alert.js';
import { cn } from '../lib/utils.js';

export interface NoticeProps {
  variant?: 'info' | 'success' | 'warning' | 'error' | 'none';
  title?: string;
  children?: React.ReactNode;
}

const noticeVariants = cva('', {
  variants: {
    variant: {
      info: 'border-blue-500/50 text-blue-700 dark:text-blue-300 [&>svg]:text-blue-500',
      success: 'border-green-500/50 text-green-700 dark:text-green-300 [&>svg]:text-green-500',
      warning: 'border-amber-500/50 text-amber-700 dark:text-amber-300 [&>svg]:text-amber-500',
      error: 'border-destructive/50 text-destructive dark:border-destructive [&>svg]:text-destructive',
      none: 'border-border text-foreground',
    },
  },
  defaultVariants: { variant: 'info' },
});

const noticeIcons: Record<NonNullable<NoticeProps['variant']>, LucideIcon | null> = {
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  error: CircleX,
  none: null,
};

type NoticeVariant = NonNullable<VariantProps<typeof noticeVariants>['variant']>;

function Notice({ variant = 'info', title, children }: NoticeProps) {
  const resolved: NoticeVariant = variant;
  const IconComp = noticeIcons[resolved];

  return (
    <Alert
      variant={resolved === 'error' ? 'destructive' : 'default'}
      className={cn(noticeVariants({ variant: resolved }))}
    >
      {IconComp ? <IconComp className="h-4 w-4" aria-hidden="true" /> : null}
      {title ? <AlertTitle>{title}</AlertTitle> : null}
      {children ? <AlertDescription>{children}</AlertDescription> : null}
    </Alert>
  );
}

export { Notice };
export default Notice;
