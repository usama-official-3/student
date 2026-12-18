import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  type Group,
  type Points,
} from 'three';

function readThemeColors() {
  const styles = getComputedStyle(document.documentElement);
  const primary = styles.getPropertyValue('--primary').trim() || '#0d9488';
  const mid = styles.getPropertyValue('--primary-mid').trim() || '#0ea5e9';
  const soft = styles.getPropertyValue('--primary-end').trim() || '#2563eb';
  return { primary, mid, soft };
}

function useThemePalette() {
  const [palette, setPalette] = useState(readThemeColors);
  useEffect(() => {
    const sync = () => setPalette(readThemeColors());
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style', 'data-palette'],
    });
    return () => observer.disconnect();
  }, []);
  return palette;
}

type Props = {
  frameloop: 'always' | 'never';
  compact: boolean;
};

function buildNodePositions(count: number, radius: number): Float32Array {
  const positions = new Float32Array(count * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i += 1) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = golden * i;
    positions[i * 3] = Math.cos(theta) * r * radius;
    positions[i * 3 + 1] = y * radius * 0.85;
    positions[i * 3 + 2] = Math.sin(theta) * r * radius;
  }
  return positions;
}

function NetworkGraph({ compact }: { compact: boolean }) {
  const root = useRef<Group>(null);
  const dust = useRef<Points>(null);
  const palette = useThemePalette();
  const teal = palette.primary;
  const cyan = palette.mid;
  const mint = palette.soft;
  const nodeCount = compact ? 9 : 12;
  const particleCount = compact ? 48 : 90;

  const { nodePos, edgePositions, particlePositions } = useMemo(() => {
    const nodePos = buildNodePositions(nodeCount, 1.55);
    const edges: number[] = [];
    for (let i = 0; i < nodeCount; i += 1) {
      for (let j = i + 1; j < nodeCount; j += 1) {
        const dx = nodePos[i * 3]! - nodePos[j * 3]!;
        const dy = nodePos[i * 3 + 1]! - nodePos[j * 3 + 1]!;
        const dz = nodePos[i * 3 + 2]! - nodePos[j * 3 + 2]!;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < 1.55) {
          edges.push(
            nodePos[i * 3]!,
            nodePos[i * 3 + 1]!,
            nodePos[i * 3 + 2]!,
            nodePos[j * 3]!,
            nodePos[j * 3 + 1]!,
            nodePos[j * 3 + 2]!,
          );
        }
      }
    }
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const r = 1.9 + Math.random() * 0.55;
      particlePositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      particlePositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.7;
      particlePositions[i * 3 + 2] = r * Math.cos(phi);
    }
    return { nodePos, edgePositions: new Float32Array(edges), particlePositions };
  }, [nodeCount, particleCount]);

  const edgeGeo = useMemo(() => {
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(edgePositions, 3));
    return geo;
  }, [edgePositions]);

  const particleGeo = useMemo(() => {
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(particlePositions, 3));
    return geo;
  }, [particlePositions]);

  useFrame((_, delta) => {
    if (!root.current) return;
    root.current.rotation.y += delta * 0.14;
    root.current.rotation.x = Math.sin(performance.now() * 0.00015) * 0.08;
    if (dust.current) dust.current.rotation.y -= delta * 0.05;
  });

  const nodes = useMemo(() => {
    const list: { key: string; position: [number, number, number]; scale: number }[] = [];
    for (let i = 0; i < nodeCount; i += 1) {
      list.push({
        key: `n-${i}`,
        position: [nodePos[i * 3]!, nodePos[i * 3 + 1]!, nodePos[i * 3 + 2]!],
        scale: i % 3 === 0 ? 0.085 : 0.055,
      });
    }
    return list;
  }, [nodeCount, nodePos]);

  return (
    <group ref={root}>
      <mesh rotation={[Math.PI / 2.4, 0.2, 0.15]}>
        <torusGeometry args={[1.75, 0.012, 8, compact ? 48 : 72]} />
        <meshBasicMaterial color={cyan} transparent opacity={0.35} />
      </mesh>
      <mesh rotation={[0.4, 0.9, 0.2]}>
        <torusGeometry args={[1.35, 0.01, 8, compact ? 40 : 64]} />
        <meshBasicMaterial color={teal} transparent opacity={0.28} />
      </mesh>
      <mesh rotation={[-0.6, 0.3, 1.1]}>
        <torusGeometry args={[2.05, 0.008, 6, compact ? 36 : 56]} />
        <meshBasicMaterial color={mint} transparent opacity={0.18} />
      </mesh>

      <lineSegments geometry={edgeGeo}>
        <lineBasicMaterial color={mint} transparent opacity={0.42} />
      </lineSegments>

      {nodes.map((node) => (
        <mesh key={node.key} position={node.position} scale={node.scale}>
          <sphereGeometry args={[1, 12, 12]} />
          <meshStandardMaterial
            color={node.scale > 0.07 ? cyan : teal}
            emissive={node.scale > 0.07 ? cyan : teal}
            emissiveIntensity={0.55}
            roughness={0.35}
            metalness={0.15}
          />
        </mesh>
      ))}

      <points ref={dust} geometry={particleGeo}>
        <pointsMaterial
          color={cyan}
          size={compact ? 0.028 : 0.035}
          sizeAttenuation
          transparent
          opacity={0.55}
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </points>
    </group>
  );
}

function SceneLights() {
  const palette = useThemePalette();
  const accent = useMemo(() => new Color(palette.mid), [palette.mid]);
  return (
    <>
      <ambientLight intensity={0.35} />
      <pointLight position={[2.4, 1.6, 2]} intensity={1.1} color={accent} distance={8} />
      <pointLight position={[-2.2, -1.2, 1.5]} intensity={0.55} color={palette.primary} distance={7} />
    </>
  );
}

/**
 * Lazy-loaded WebGL canvas for the homepage educational knowledge network.
 * Keep this module free of static imports from non-homepage routes.
 */
export default function KnowledgeNetworkCanvas({ frameloop, compact }: Props) {
  return (
    <Canvas
      className="landing-edu-canvas"
      frameloop={frameloop}
      dpr={compact ? [1, 1.25] : [1, 1.5]}
      gl={{
        antialias: !compact,
        alpha: true,
        powerPreference: 'low-power',
        failIfMajorPerformanceCaveat: true,
      }}
      camera={{ position: [0, 0.15, 4.35], fov: 40, near: 0.1, far: 40 }}
      style={{ width: '100%', height: '100%', touchAction: 'none' }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
      }}
      aria-hidden
    >
      <SceneLights />
      <NetworkGraph compact={compact} />
    </Canvas>
  );
}
