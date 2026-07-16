import * as React from 'react';
import { Info, CheckCircle2, TriangleAlert, CircleX, type LucideIcon } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from './ui/alert.js';

export interface NoticeProps {
  variant?: 'info' | 'success' | 'warning' | 'error' | 'none';
  title?: string;
  children?: React.ReactNode;
}

type AlertVariant = 'info' | 'success' | 'warning' | 'destructive' | 'default';

// Map the notice's semantic variants onto the reui Alert's built-in variants
// (error → destructive, none → default). The border/tint/icon color all come from
// the Alert variant, so Notice just picks the variant and the leading icon.
const alertVariantFor: Record<NonNullable<NoticeProps['variant']>, AlertVariant> = {
  info: 'info',
  success: 'success',
  warning: 'warning',
  error: 'destructive',
  none: 'default',
};

const noticeIcons: Record<NonNullable<NoticeProps['variant']>, LucideIcon | null> = {
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  error: CircleX,
  none: null,
};

function Notice({ variant = 'info', title, children }: NoticeProps) {
  const IconComp = noticeIcons[variant];
  // `not-prose`: the notice renders inside the doc article's `prose`, which would
  // otherwise inject 1.25em top/bottom margins onto the MDX <p> in the body.
  // `my-4`: not-prose also strips the block spacing prose would give it, so add
  // our own vertical margin to separate stacked notices and surrounding content.
  return (
    <Alert variant={alertVariantFor[variant]} className="not-prose my-4">
      {IconComp ? <IconComp aria-hidden="true" /> : null}
      {title ? <AlertTitle>{title}</AlertTitle> : null}
      {children ? <AlertDescription>{children}</AlertDescription> : null}
    </Alert>
  );
}

export { Notice };
export default Notice;
