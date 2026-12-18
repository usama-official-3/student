import { Skeleton } from './Skeleton';

export function PageSkeleton({ tiles = 4 }: { tiles?: number }) {
  return (
    <div className="section-stack" aria-busy="true" aria-label="Loading">
      <div className="page-header">
        <div style={{ display: 'grid', gap: '0.5rem', width: 'min(420px, 100%)' }}>
          <Skeleton height={36} width="60%" />
          <Skeleton height={16} width="90%" />
        </div>
        <Skeleton height={40} width={120} />
      </div>
      <div className="stat-row">
        {Array.from({ length: tiles }, (_, i) => (
          <div key={i} className="stat-tile">
            <Skeleton height={14} width="40%" />
            <Skeleton height={32} width="50%" />
            <Skeleton height={12} width="70%" />
          </div>
        ))}
      </div>
      <div className="panel">
        <Skeleton height={18} width="30%" />
        <div style={{ marginTop: '1rem', display: 'grid', gap: '0.75rem' }}>
          <Skeleton height={48} />
          <Skeleton height={48} />
          <Skeleton height={48} />
        </div>
      </div>
    </div>
  );
}

export function FormSkeleton() {
  return (
    <div className="panel narrow auth-panel" aria-busy="true" aria-label="Loading">
      <Skeleton height={32} width="40%" />
      <div className="form" style={{ marginTop: '1rem' }}>
        <Skeleton height={44} />
        <Skeleton height={44} />
        <Skeleton height={44} />
        <Skeleton height={48} />
      </div>
    </div>
  );
}
