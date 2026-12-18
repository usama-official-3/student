import type { ReactNode } from 'react';

type Props = {
  title?: string;
  description: string;
  action?: ReactNode;
};

export function ErrorState({
  title = 'Something went wrong',
  description,
  action,
}: Props) {
  return (
    <div className="error-state" role="alert">
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </div>
  );
}
