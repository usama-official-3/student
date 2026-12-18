import { useLayoutEffect, useRef, type ComponentType } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckSquare,
  Circle,
  Cloud,
  Diamond,
  Heart,
  Hexagon,
  Square,
  Star,
  Triangle,
  XSquare,
} from 'lucide-react';
import { cn } from '../lib/cn';
import type { GeoKind } from './types';

type Item = {
  kind: GeoKind;
  label: string;
  Icon: ComponentType<{ size?: number; strokeWidth?: number }>;
};

const SHAPE_ITEMS: Item[] = [
  { kind: 'rect', label: 'Rectangle', Icon: Square },
  { kind: 'ellipse', label: 'Circle', Icon: Circle },
  { kind: 'triangle', label: 'Triangle', Icon: Triangle },
  { kind: 'diamond', label: 'Diamond', Icon: Diamond },
  { kind: 'hexagon', label: 'Hexagon', Icon: Hexagon },
  { kind: 'oval', label: 'Oval', Icon: Circle },
  { kind: 'parallelogram', label: 'Parallelogram', Icon: Square },
  { kind: 'star', label: 'Star', Icon: Star },
  { kind: 'cloud', label: 'Cloud', Icon: Cloud },
  { kind: 'heart', label: 'Heart', Icon: Heart },
  { kind: 'xbox', label: 'X box', Icon: XSquare },
  { kind: 'check', label: 'Check box', Icon: CheckSquare },
  { kind: 'arrowLeft', label: 'Arrow left', Icon: ArrowLeft },
  { kind: 'arrowUp', label: 'Arrow up', Icon: ArrowUp },
  { kind: 'arrowDown', label: 'Arrow down', Icon: ArrowDown },
  { kind: 'arrowRight', label: 'Arrow right', Icon: ArrowRight },
];

const GAP = 10;
const FALLBACK_MENU_HEIGHT = 280;

export type ShapeMenuPlacement = 'up' | 'down';

/** Pick up/down from trigger rect vs viewport space. */
export function resolveShapeMenuPlacement(
  anchor: DOMRect,
  menuHeight = FALLBACK_MENU_HEIGHT,
): ShapeMenuPlacement {
  const need = menuHeight + GAP;
  const spaceAbove = anchor.top;
  const spaceBelow = window.innerHeight - anchor.bottom;
  return spaceAbove < need && spaceBelow > spaceAbove ? 'down' : 'up';
}

type Props = {
  open: boolean;
  active: GeoKind;
  placement: ShapeMenuPlacement;
  onSelect: (kind: GeoKind) => void;
  onClose: () => void;
  onPlacementChange: (placement: ShapeMenuPlacement) => void;
};

export function ShapeMenu({
  open,
  active,
  placement,
  onSelect,
  onClose,
  onPlacementChange,
}: Props) {
  const menuRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open) return;

    const update = () => {
      const menu = menuRef.current;
      const anchor = menu?.parentElement;
      if (!menu || !anchor) return;
      const height = menu.offsetHeight || FALLBACK_MENU_HEIGHT;
      const rect = anchor.getBoundingClientRect();
      onPlacementChange(resolveShapeMenuPlacement(rect, height));

      // Fixed placement on small screens so the menu is never clipped by the
      // horizontally-scrolling tool dock (overflow-x creates a clip box).
      const mobile = window.matchMedia('(max-width: 1023px)').matches;
      if (mobile) {
        const gap = 12;
        menu.style.position = 'fixed';
        menu.style.left = '50%';
        menu.style.right = 'auto';
        menu.style.transform = 'translateX(-50%)';
        menu.style.width = `${Math.min(260, window.innerWidth - 24)}px`;
        menu.style.zIndex = '220';
        // Tools float at the bottom — open the shapes grid above the trigger.
        menu.style.bottom = `${Math.max(gap, window.innerHeight - rect.top + gap)}px`;
        menu.style.top = 'auto';
        onPlacementChange('up');
      } else {
        menu.style.position = '';
        menu.style.left = '';
        menu.style.right = '';
        menu.style.top = '';
        menu.style.bottom = '';
        menu.style.transform = '';
        menu.style.width = '';
        menu.style.zIndex = '';
      }
    };

    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, onPlacementChange]);

  if (!open) return null;

  return (
    <>
      <button type="button" className="sos-shape-backdrop" aria-label="Close shapes" onClick={onClose} />
      <div
        ref={menuRef}
        className={cn('sos-shape-menu', placement === 'down' ? 'down' : 'up')}
        role="menu"
        aria-label="Shapes"
      >
        <p className="sos-shape-menu-title">Shapes</p>
        <div className="sos-shape-grid">
          {SHAPE_ITEMS.map(({ kind, label, Icon }) => (
            <button
              key={kind}
              type="button"
              role="menuitem"
              className={cn('sos-shape-item', active === kind && 'active')}
              title={label}
              aria-label={label}
              onClick={() => {
                onSelect(kind);
                onClose();
              }}
            >
              <Icon size={20} strokeWidth={1.8} aria-hidden />
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
