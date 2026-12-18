import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/cn';

type Tone = 'neutral' | 'success' | 'warning' | 'danger';

type Props = HTMLAttributes<HTMLSpanElement> & {
  tone?: Tone;
  children: ReactNode;
};

export function Badge({ className, tone = 'neutral', children, ...rest }: Props) {
  return (
    <span
      className={cn('badge', tone !== 'neutral' && `badge-${tone}`, className)}
      {...rest}
    >
      {children}
    </span>
  );
}
