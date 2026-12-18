import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import * as THREE from 'three';
import { useDocumentVisibility } from './useDocumentVisibility';

const PARTICLE_COUNT = 36;
/** Ambient field — low FPS is fine; pause during pinned scroll story. */
const FRAME_MS = 48;

function readPrimaryColor(): THREE.Color {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim();
  try {
    return new THREE.Color(raw || '#0d9488');
  } catch {
    return new THREE.Color('#0d9488');
  }
}

/**
 * Lightweight Three.js particle field for MarketingShell only.
 * Viewport-sized + throttled; yields while `.mkt-story-active` (pinned story).
 */
export function MarketingWebGLField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  const visible = useDocumentVisibility();

  useEffect(() => {
    if (reduce) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      powerPreference: 'low-power',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1));
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
    camera.position.z = 14;

    const positions = new Float32Array(PARTICLE_COUNT * 3);
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 22;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 14;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      color: readPrimaryColor(),
      size: 0.09,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      sizeAttenuation: true,
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    const syncThemeColor = () => {
      material.color.copy(readPrimaryColor());
      const isLight = document.documentElement.classList.contains('light');
      material.opacity = isLight ? 0.38 : 0.5;
    };
    syncThemeColor();

    const themeObserver = new MutationObserver(syncThemeColor);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style', 'data-palette'],
    });

    const resize = () => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    let scrollY = window.scrollY;
    const onScroll = () => {
      scrollY = window.scrollY;
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    let raf = 0;
    let running = true;
    let lastDraw = 0;
    const tick = (time: number) => {
      if (!running) return;
      raf = window.requestAnimationFrame(tick);
      if (document.visibilityState === 'hidden') return;
      // Yield GPU while the pinned scroll story owns the frame budget
      if (document.documentElement.classList.contains('mkt-story-active')) return;
      if (time - lastDraw < FRAME_MS) return;
      lastDraw = time;

      const t = time * 0.00012;
      points.rotation.y = t * 0.3 + scrollY * 0.00006;
      points.rotation.x = Math.sin(t * 0.35) * 0.06 + scrollY * 0.00002;
      points.position.y = Math.sin(t) * 0.12 - scrollY * 0.0007;
      renderer.render(scene, camera);
    };
    raf = window.requestAnimationFrame(tick);

    return () => {
      running = false;
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll);
      themeObserver.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [reduce]);

  if (reduce) return null;

  return (
    <canvas
      ref={canvasRef}
      className={visible ? 'marketing-webgl-field' : 'marketing-webgl-field is-paused'}
      aria-hidden="true"
    />
  );
}
