import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  BringToFront,
  ChevronsDown,
  ChevronsUp,
  Heart,
  Image as ImageIcon,
  Minus,
  SendToBack,
  StickyNote,
  Type,
} from 'lucide-react';
import { cn } from '../lib/cn';
import type { BoardShape, FillStyle, StrokeDash, TextAlign } from './types';

export type StylePatch = Partial<{
  color: string;
  strokeWidth: number;
  size: number;
  fontSize: number;
  opacity: number;
  dash: StrokeDash;
  fill: FillStyle;
  align: TextAlign;
  boxSize: 'S' | 'M' | 'L' | 'XL';
}>;

export type LayerDir = 'front' | 'back' | 'forward' | 'backward';

type Props = {
  shape: BoardShape;
  /** Index in the shapes stack (0 = back). */
  layerIndex: number;
  layerCount: number;
  className?: string;
  style?: CSSProperties;
  onChange: (patch: StylePatch) => void;
  onLayer: (dir: LayerDir) => void;
};

/** Richer palette for the style panel (4×3 like the reference). */
export const STYLE_COLORS = [
  '#0f172a',
  '#64748b',
  '#94a3b8',
  '#e2e8f0',
  '#7c3aed',
  '#2563eb',
  '#0ea5e9',
  '#14b8a6',
  '#22c55e',
  '#f59e0b',
  '#f97316',
  '#ef4444',
] as const;

const BOX_TARGETS = { S: 72, M: 120, L: 180, XL: 260 } as const;

const DASH_OPTIONS: { id: StrokeDash; label: string; pattern: string; width: number }[] = [
  { id: 'solid', label: 'Solid', pattern: '', width: 3.5 },
  { id: 'dashed', label: 'Dashed', pattern: '7 5', width: 2.4 },
  { id: 'dotted', label: 'Dotted', pattern: '1.8 5', width: 2.4 },
];

const FILL_OPTIONS: { id: FillStyle; label: string }[] = [
  { id: 'none', label: 'Fill — None' },
  { id: 'semi', label: 'Fill — Semi' },
  { id: 'solid', label: 'Fill — Solid' },
  { id: 'hatch', label: 'Fill — Pattern' },
];

const FONT_PRESETS = [16, 22, 32, 48] as const;

function strokeOf(shape: BoardShape): number {
  if (shape.type === 'geo') return shape.strokeWidth ?? 2.5;
  if (shape.type === 'path' || shape.type === 'line' || shape.type === 'arrow') return shape.size;
  return 2.5;
}

function dashAttr(dash?: StrokeDash): string | undefined {
  if (!dash || dash === 'solid') return undefined;
  if (dash === 'dashed') return '8 6';
  return '2 6';
}

function closestBoxSize(w: number, h: number): keyof typeof BOX_TARGETS {
  const longest = Math.max(w, h);
  let best: keyof typeof BOX_TARGETS = 'M';
  let bestDist = Infinity;
  for (const key of Object.keys(BOX_TARGETS) as (keyof typeof BOX_TARGETS)[]) {
    const d = Math.abs(BOX_TARGETS[key] - longest);
    if (d < bestDist) {
      bestDist = d;
      best = key;
    }
  }
  return best;
}

export { dashAttr, BOX_TARGETS };

export function ShapeStylePanel({
  shape,
  layerIndex,
  layerCount,
  className,
  style,
  onChange,
  onLayer,
}: Props) {
  /** Last layer action — stays highlighted so the click reads as selected. */
  const [selectedLayer, setSelectedLayer] = useState<LayerDir | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedLayer(null);
  }, [shape.id]);

  // Keep board/page from scrolling while the user scrolls inside this panel.
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.stopPropagation();
      const { scrollTop, scrollHeight, clientHeight } = el;
      const atTop = scrollTop <= 0 && e.deltaY < 0;
      const atBottom = scrollTop + clientHeight >= scrollHeight - 1 && e.deltaY > 0;
      if (atTop || atBottom) e.preventDefault();
    };

    const onTouchMove = (e: TouchEvent) => {
      e.stopPropagation();
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('touchmove', onTouchMove, { passive: true });
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('touchmove', onTouchMove);
    };
  }, []);

  const isFront = layerCount > 0 && layerIndex === layerCount - 1;
  const isBack = layerCount > 0 && layerIndex === 0;
  const isText = shape.type === 'text';
  const isNote = shape.type === 'note';
  const isImage = shape.type === 'image';
  const isGeo = shape.type === 'geo';
  const hasStroke =
    shape.type === 'geo' || shape.type === 'path' || shape.type === 'line' || shape.type === 'arrow';
  const hasBox = shape.type === 'geo' || shape.type === 'note' || shape.type === 'image';
  const color = 'color' in shape ? shape.color : undefined;
  const opacity = 'opacity' in shape ? (shape.opacity ?? 1) : 1;
  const dash = 'dash' in shape ? (shape.dash ?? 'solid') : 'solid';
  const fill = shape.type === 'geo' ? (shape.fill ?? 'none') : 'none';
  const stroke = strokeOf(shape);
  const activeBox =
    hasBox && 'w' in shape
      ? closestBoxSize(Math.abs(shape.w), Math.abs(shape.h))
      : null;

  function runLayer(dir: LayerDir) {
    setSelectedLayer(dir);
    onLayer(dir);
  }

  const kindLabel =
    shape.type === 'geo'
      ? 'Shape'
      : shape.type === 'text'
        ? 'Text'
        : shape.type === 'note'
          ? 'Note'
          : shape.type === 'image'
            ? 'Image'
            : shape.type === 'arrow'
              ? 'Arrow'
              : shape.type === 'line'
                ? 'Line'
                : 'Drawing';

  const KindIcon =
    shape.type === 'text'
      ? Type
      : shape.type === 'note'
        ? StickyNote
        : shape.type === 'image'
          ? ImageIcon
          : shape.type === 'geo'
            ? Heart
            : Minus;

  return (
    <div
      className={cn('sos-style-panel', className)}
      style={style}
      role="dialog"
      aria-label="Style"
      onMouseDown={(e) => {
        // Don't block range sliders — preventDefault breaks dragging.
        const t = e.target as HTMLElement;
        if (t.closest('input, textarea, select')) return;
        e.preventDefault();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
    >
      <div ref={panelRef} className="sos-style-panel-body">
      {!isImage ? (
        <div className="sos-style-swatches">
          {STYLE_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className={cn('sos-style-swatch', color === c && 'active')}
              style={{ background: c }}
              aria-label={`Color ${c}`}
              onClick={() => onChange({ color: c })}
            />
          ))}
        </div>
      ) : null}

      {hasStroke ? (
        <label className="sos-style-slider">
          <span className="sos-style-slider-label">Stroke</span>
          <input
            type="range"
            min={1}
            max={12}
            step={0.5}
            value={stroke}
            aria-label="Stroke width"
            onPointerDown={(e) => e.stopPropagation()}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (shape.type === 'geo') onChange({ strokeWidth: v });
              else onChange({ size: v });
            }}
          />
        </label>
      ) : null}

      {!isImage && !isNote ? (
        <label className="sos-style-slider">
          <span className="sos-style-slider-label">Opacity</span>
          <input
            type="range"
            min={0.2}
            max={1}
            step={0.05}
            value={opacity}
            aria-label="Opacity"
            onPointerDown={(e) => e.stopPropagation()}
            onChange={(e) => onChange({ opacity: Number(e.target.value) })}
          />
        </label>
      ) : null}

      <div className="sos-style-grid4" role="group" aria-label="Layer order">
        <button
          type="button"
          className={cn(
            'sos-style-cell sos-style-layer',
            (selectedLayer === 'front' || (selectedLayer == null && isFront)) && 'active',
          )}
          title="Bring to front"
          aria-pressed={selectedLayer === 'front' || isFront}
          disabled={isFront}
          onClick={() => runLayer('front')}
        >
          <ChevronsUp size={16} aria-hidden />
        </button>
        <button
          type="button"
          className={cn(
            'sos-style-cell sos-style-layer',
            selectedLayer === 'forward' && 'active',
          )}
          title="Bring forward"
          aria-pressed={selectedLayer === 'forward'}
          disabled={isFront}
          onClick={() => runLayer('forward')}
        >
          <BringToFront size={15} aria-hidden />
        </button>
        <button
          type="button"
          className={cn(
            'sos-style-cell sos-style-layer',
            selectedLayer === 'backward' && 'active',
          )}
          title="Send backward"
          aria-pressed={selectedLayer === 'backward'}
          disabled={isBack}
          onClick={() => runLayer('backward')}
        >
          <SendToBack size={15} aria-hidden />
        </button>
        <button
          type="button"
          className={cn(
            'sos-style-cell sos-style-layer',
            (selectedLayer === 'back' || (selectedLayer == null && isBack)) && 'active',
          )}
          title="Send to back"
          aria-pressed={selectedLayer === 'back' || isBack}
          disabled={isBack}
          onClick={() => runLayer('back')}
        >
          <ChevronsDown size={16} aria-hidden />
        </button>
      </div>

      {isGeo ? (
        <div className="sos-style-grid4">
          {FILL_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={cn('sos-style-cell sos-style-fill', fill === opt.id && 'active')}
              title={opt.label}
              aria-label={opt.label}
              data-tip={opt.label}
              onClick={() => onChange({ fill: opt.id })}
            >
              {opt.id === 'none' ? (
                <span className="sos-fill-preview none" aria-hidden />
              ) : opt.id === 'semi' ? (
                <span className="sos-fill-preview semi" aria-hidden />
              ) : opt.id === 'solid' ? (
                <span className="sos-fill-preview solid" aria-hidden />
              ) : (
                <span className="sos-fill-preview hatch" aria-hidden />
              )}
            </button>
          ))}
        </div>
      ) : null}

      {hasStroke ? (
        <div className="sos-style-grid4">
          {DASH_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={cn('sos-style-cell', dash === opt.id && 'active')}
              title={opt.label}
              aria-label={opt.label}
              onClick={() => onChange({ dash: opt.id })}
            >
              <svg width="26" height="12" viewBox="0 0 26 12" aria-hidden>
                <line
                  x1="2"
                  y1="6"
                  x2="24"
                  y2="6"
                  stroke="currentColor"
                  strokeWidth={opt.width}
                  strokeDasharray={opt.pattern || undefined}
                  strokeLinecap="round"
                />
              </svg>
            </button>
          ))}
          <button
            type="button"
            className={cn('sos-style-cell', stroke <= 1.5 && dash === 'solid' && 'active')}
            title="Thin stroke"
            aria-label="Thin stroke"
            onClick={() =>
              onChange(
                shape.type === 'geo'
                  ? { dash: 'solid', strokeWidth: 1.25 }
                  : { dash: 'solid', size: 1.25 },
              )
            }
          >
            <svg width="26" height="12" viewBox="0 0 26 12" aria-hidden>
              <line x1="2" y1="6" x2="24" y2="6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      ) : null}

      {hasBox ? (
        <div className="sos-style-grid4">
          {(['S', 'M', 'L', 'XL'] as const).map((id) => (
            <button
              key={id}
              type="button"
              className={cn('sos-style-cell sos-style-size', activeBox === id && 'active')}
              title={`Size ${id}`}
              onClick={() => onChange({ boxSize: id })}
            >
              {id}
            </button>
          ))}
        </div>
      ) : null}

      {isText ? (
        <>
          <div className="sos-style-grid4">
            {FONT_PRESETS.map((fs) => (
              <button
                key={fs}
                type="button"
                className={cn('sos-style-cell', shape.fontSize === fs && 'active')}
                title={`${fs}px`}
                onClick={() => onChange({ fontSize: fs })}
              >
                <span className="sos-style-aa" style={{ fontSize: 9 + (fs - 16) * 0.18 }}>
                  Aa
                </span>
              </button>
            ))}
          </div>
          <div className="sos-style-grid4">
            {(
              [
                { id: 'left' as const, Icon: AlignLeft },
                { id: 'center' as const, Icon: AlignCenter },
                { id: 'right' as const, Icon: AlignRight },
              ] as const
            ).map(({ id, Icon }) => (
              <button
                key={id}
                type="button"
                className={cn('sos-style-cell', (shape.align ?? 'left') === id && 'active')}
                title={`Align ${id}`}
                onClick={() => onChange({ align: id })}
              >
                <Icon size={15} aria-hidden />
              </button>
            ))}
            <span className="sos-style-cell sos-style-cell-static" aria-hidden>
              <Minus size={12} />
            </span>
          </div>
        </>
      ) : null}

      <div className="sos-style-footer">
        <span>{kindLabel}</span>
        <KindIcon size={15} aria-hidden />
      </div>
      </div>
    </div>
  );
}
