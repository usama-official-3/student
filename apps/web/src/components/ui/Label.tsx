import type { LabelHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/cn';

type Props = LabelHTMLAttributes<HTMLLabelElement> & {
  children: ReactNode;
};

export function Label({ className, children, ...rest }: Props) {
  return (
    <label className={cn('label', className)} {...rest}>
      {children}
    </label>
  );
}
