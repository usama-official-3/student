import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

type Tone = 'teal' | 'sky' | 'violet' | 'amber' | 'rose';

export function AppPage({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn('app-page', className)}>{children}</div>;
}

export function AppPageHero({
  pill,
  title,
  accent,
  description,
  actions,
}: {
  pill?: ReactNode;
  title: string;
  accent?: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="app-page-hero">
      <div className="app-page-hero-copy">
        {pill ? <span className="app-page-pill">{pill}</span> : null}
        <h1 className="app-page-title">
          {title}
          {accent ? (
            <>
              {' '}
              <span>{accent}</span>
            </>
          ) : null}
        </h1>
        {description ? <p className="muted app-page-sub">{description}</p> : null}
      </div>
      {actions ? <div className="app-page-hero-actions">{actions}</div> : null}
    </header>
  );
}

export function AppPageStage({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={cn('app-page-stage', className)}>{children}</section>;
}

export function AppPageCard({
  title,
  children,
  className,
}: {
  title?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('app-page-card', className)}>
      {title ? <h2 className="app-page-card-title">{title}</h2> : null}
      {children}
    </div>
  );
}

export function AppPageAside({
  tone = 'teal',
  eyebrow,
  title,
  body,
  icon,
  children,
}: {
  tone?: Tone;
  eyebrow?: string;
  title?: string;
  body?: string;
  icon?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <aside className={cn('app-page-aside', `tone-${tone}`)}>
      {children ? (
        children
      ) : (
        <>
          {eyebrow ? <p className="app-page-aside-eyebrow">{eyebrow}</p> : null}
          {title ? <h3 className="app-page-aside-title">{title}</h3> : null}
          {body ? <p className="app-page-aside-body">{body}</p> : null}
          {icon ? <div className="app-page-aside-icon">{icon}</div> : null}
        </>
      )}
    </aside>
  );
}
