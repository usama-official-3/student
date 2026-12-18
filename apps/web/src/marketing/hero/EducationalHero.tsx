import {
  lazy,
  Suspense,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { HeroWebGlErrorBoundary } from './HeroWebGlErrorBoundary';
import { preferHeroFallback } from './preferHeroFallback';

const KnowledgeNetworkCanvas = lazy(() => import('./KnowledgeNetworkCanvas'));

function HeroFallbackVisual() {
  return (
    <div className="landing-edu-fallback" aria-hidden="true">
      <div className="landing-orb landing-orb-fallback" />
      <div className="landing-edu-network">
        <span className="landing-edu-node n1" />
        <span className="landing-edu-node n2" />
        <span className="landing-edu-node n3" />
        <span className="landing-edu-node n4" />
        <span className="landing-edu-node n5" />
        <span className="landing-edu-node n6" />
        <span className="landing-edu-link l1" />
        <span className="landing-edu-link l2" />
        <span className="landing-edu-link l3" />
        <span className="landing-edu-link l4" />
        <span className="landing-edu-link l5" />
      </div>
    </div>
  );
}

/**
 * Selective Three.js educational hero — homepage only.
 * Lazy-loads R3F; CSS network fallback for reduced-motion, low-end, or WebGL failure.
 */
export function EducationalHero() {
  const [use3d, setUse3d] = useState(false);
  const [failed, setFailed] = useState(false);
  const [frameloop, setFrameloop] = useState<'always' | 'never'>('never');
  const [compact, setCompact] = useState(true);
  const [host, setHost] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    const allow = !preferHeroFallback();
    setUse3d(allow);
    setCompact(window.matchMedia('(max-width: 900px)').matches);
  }, []);

  useEffect(() => {
    if (!use3d || failed) return;

    const syncFrame = () => {
      const visibleTab = !document.hidden;
      const inView =
        !host ||
        (() => {
          const rect = host.getBoundingClientRect();
          return rect.bottom > 0 && rect.top < window.innerHeight;
        })();
      setFrameloop(visibleTab && inView ? 'always' : 'never');
    };

    syncFrame();
    document.addEventListener('visibilitychange', syncFrame);
    window.addEventListener('scroll', syncFrame, { passive: true });
    window.addEventListener('resize', syncFrame);

    let io: IntersectionObserver | undefined;
    if (host && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          setFrameloop(!document.hidden && entry.isIntersecting ? 'always' : 'never');
        },
        { threshold: 0.08 },
      );
      io.observe(host);
    }

    return () => {
      document.removeEventListener('visibilitychange', syncFrame);
      window.removeEventListener('scroll', syncFrame);
      window.removeEventListener('resize', syncFrame);
      io?.disconnect();
    };
  }, [use3d, failed, host]);

  const showFallback = !use3d || failed;
  let canvas: ReactNode = null;
  if (use3d && !failed) {
    canvas = (
      <HeroWebGlErrorBoundary onError={() => setFailed(true)}>
        <Suspense fallback={null}>
          <KnowledgeNetworkCanvas frameloop={frameloop} compact={compact} />
        </Suspense>
      </HeroWebGlErrorBoundary>
    );
  }

  return (
    <div
      ref={setHost}
      className={showFallback ? 'landing-edu-hero is-fallback' : 'landing-edu-hero is-webgl'}
      aria-hidden="true"
    >
      {(showFallback || use3d) && <HeroFallbackVisual />}
      {canvas}
    </div>
  );
}
