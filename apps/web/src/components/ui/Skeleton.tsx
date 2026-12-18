import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

type Props = HTMLAttributes<HTMLDivElement> & {
  width?: string | number;
  height?: string | number;
};

export function Skeleton({ className, width, height = '1rem', style, ...rest }: Props) {
  return (
    <div
      className={cn('skeleton', className)}
      style={{ width, height, minHeight: height, ...style }}
      aria-hidden="true"
      {...rest}
    />
  );
}
