import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'md' | 'sm' | 'icon';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  children?: ReactNode;
};

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  children,
  ...rest
}: Props) {
  return (
    <button
      type={type}
      className={cn('btn', `btn-${variant}`, size !== 'md' && `btn-${size}`, className)}
      {...rest}
    >
      {children}
    </button>
  );
}
