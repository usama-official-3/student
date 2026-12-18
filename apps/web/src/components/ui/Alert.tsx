import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/cn';

type Tone = 'neutral' | 'success' | 'warning' | 'danger';

type Props = HTMLAttributes<HTMLDivElement> & {
  tone?: Tone;
  title?: string;
  children: ReactNode;
};

export function Alert({ className, tone = 'neutral', title, children, role = 'alert', ...rest }: Props) {
  return (
    <div
      className={cn('alert', tone !== 'neutral' && `alert-${tone}`, className)}
      role={role}
      {...rest}
    >
      {title ? <p className="alert-title">{title}</p> : null}
      <div className="alert-body">{children}</div>
    </div>
  );
}
