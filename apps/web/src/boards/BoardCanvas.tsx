import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Eraser,
  Hand,
  ImagePlus,
  Minus,
  MousePointer2,
  Pencil,
  Redo2,
  Shapes,
  StickyNote,
  Trash2,
  Type,
  Undo2,
  Maximize2,
  Minimize2,
  Scan,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { cn } from '../lib/cn';
import { documentContentBounds } from './exportBoard';
import {
  resolveShapeMenuPlacement,
  ShapeMenu,
  type ShapeMenuPlacement,
} from './ShapeMenu';
import {
  arrowHeadPoints,
  geoRender,
  pointsAttr,
  renderGeoExtras,
  type GeoRender,
} from './shapeGeometry';
import {
  BOX_TARGETS,
  dashAttr,
  ShapeStylePanel,
  type StylePatch,
} from './ShapeStylePanel';
import { TextFormatBar } from './TextFormatBar';
import {
  BOARD_COLORS,
  emptyTextFormat,
  newShapeId,
  type BoardDocument,
  type BoardShape,
  type BoardTool,
  type GeoKind,
  type Point,
  type TextFormat,
} from './types';

type Props = {
  document: BoardDocument;
  onChange: (next: BoardDocument) => void;
  onRequestImage?: () => void;
  onSelectionChange?: (shapeId: string | null) => void;
  className?: string;
};

const HISTORY_LIMIT = 60;
const BOX_TOOLS: BoardTool[] = ['geo'];
const MIN_ZOOM = 0.1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.12;

function clampZoom(z: number) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
}

type BoxHandle = 'nw' | 'ne' | 'sw' | 'se';
type LineHandle = 'start' | 'end';
type ResizeHandle = BoxHandle | LineHandle;

const MIN_BOX = 24;
/** Default size when the user clicks (instead of dragging) with a shape tool. */
const DEFAULT_GEO_SIZE = 120;
const MIN_FONT = 10;
const MAX_FONT = 120;

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function normalizeBox(x: number, y: number, w: number, h: number) {
  return {
    x: w < 0 ? x + w : x,
    y: h < 0 ? y + h : y,
    w: Math.abs(w),
    h: Math.abs(h),
  };
}

let textMeasureCtx: CanvasRenderingContext2D | null | undefined;

function measureTextLineWidth(text: string, fontSize: number): number {
  if (typeof document === 'undefined') {
    return Math.max(1, text.length) * fontSize * 0.58;
  }
  if (textMeasureCtx === undefined) {
    textMeasureCtx = document.createElement('canvas').getContext('2d');
  }
  if (!textMeasureCtx) {
    return Math.max(1, text.length) * fontSize * 0.58;
  }
  const family =
    getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim() ||
    'system-ui, sans-serif';
  textMeasureCtx.font = `650 ${fontSize}px ${family}`;
  return textMeasureCtx.measureText(text.length ? text : 'Text').width;
}

function textFormatOf(shape: Extract<BoardShape, { type: 'text' }>): TextFormat {
  return { ...emptyTextFormat(), ...shape.format };
}

function formatTextLines(text: string, bulletList?: boolean): string {
  if (!bulletList) return text;
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  return lines.map((line) => (line.startsWith('• ') ? line : `• ${line}`)).join('\n');
}

const TEXT_PLACEHOLDER = 'Type here…';
const TEXT_PAD_X = 6;
const TEXT_PAD_Y = 4;

/** Bounds for hard-wrapped text (Enter = new line). No soft-wrap guessing. */
function textBounds(shape: Extract<BoardShape, { type: 'text' }>) {
  const fmt = textFormatOf(shape);
  const raw = shape.text.length ? shape.text : TEXT_PLACEHOLDER;
  const sample = formatTextLines(raw, fmt.bulletList);
  const lines = sample.replace(/\r\n/g, '\n').split('\n');
  const lineHeight = shape.fontSize * 1.25;
  const boldBoost = fmt.bold ? 1.06 : 1;
  const contentW =
    Math.max(
      ...lines.map((line) => measureTextLineWidth(line.length ? line : ' ', shape.fontSize)),
      shape.fontSize * 0.5,
    ) * boldBoost;
  return {
    x: shape.x,
    y: shape.y,
    w: contentW + TEXT_PAD_X * 2,
    h: Math.max(1, lines.length) * lineHeight + TEXT_PAD_Y * 2,
  };
}

function shapeBounds(shape: BoardShape): { x: number; y: number; w: number; h: number } | null {
  if (shape.type === 'geo' || shape.type === 'note' || shape.type === 'image') {
    return normalizeBox(shape.x, shape.y, shape.w, shape.h);
  }
  if (shape.type === 'text') return textBounds(shape);
  if (shape.type === 'line' || shape.type === 'arrow') {
    return {
      x: Math.min(shape.x1, shape.x2),
      y: Math.min(shape.y1, shape.y2),
      w: Math.max(1, Math.abs(shape.x2 - shape.x1)),
      h: Math.max(1, Math.abs(shape.y2 - shape.y1)),
    };
  }
  if (shape.type === 'path' && shape.points.length) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of shape.points) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
    return { x: minX, y: minY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) };
  }
  return null;
}

function applyBoxResize(
  start: { x: number; y: number; w: number; h: number },
  handle: BoxHandle,
  world: Point,
  origin: Point,
) {
  const dx = world.x - origin.x;
  const dy = world.y - origin.y;
  let { x, y, w, h } = start;
  if (handle === 'nw') {
    x += dx;
    y += dy;
    w -= dx;
    h -= dy;
  } else if (handle === 'ne') {
    y += dy;
    w += dx;
    h -= dy;
  } else if (handle === 'sw') {
    x += dx;
    w -= dx;
    h += dy;
  } else {
    w += dx;
    h += dy;
  }
  const box = normalizeBox(x, y, w, h);
  return {
    x: box.x,
    y: box.y,
    w: Math.max(MIN_BOX, box.w),
    h: Math.max(MIN_BOX, box.h),
  };
}

function hitShape(shape: BoardShape, p: Point): boolean {
  if (shape.type === 'path') {
    return shape.points.some((pt) => distance(pt, p) <= Math.max(10, shape.size * 2));
  }
  if (shape.type === 'line' || shape.type === 'arrow') {
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const x = shape.x1 + (shape.x2 - shape.x1) * t;
      const y = shape.y1 + (shape.y2 - shape.y1) * t;
      if (distance({ x, y }, p) <= Math.max(10, shape.size * 2.5)) return true;
    }
    return false;
  }
  if (shape.type === 'text') {
    const b = textBounds(shape);
    return p.x >= b.x - 4 && p.x <= b.x + b.w && p.y >= b.y - 4 && p.y <= b.y + b.h;
  }
  if (!('w' in shape)) return false;
  const left = Math.min(shape.x, shape.x + shape.w);
  const top = Math.min(shape.y, shape.y + shape.h);
  const right = Math.max(shape.x, shape.x + shape.w);
  const bottom = Math.max(shape.y, shape.y + shape.h);
  return p.x >= left && p.x <= right && p.y >= top && p.y <= bottom;
}

function geoFillProps(
  color: string,
  fill: 'none' | 'semi' | 'solid' | 'hatch' | undefined,
  hatchId?: string,
) {
  const mode = fill ?? 'none';
  if (mode === 'none') return { fill: 'transparent' as const, fillOpacity: 1 };
  if (mode === 'semi') return { fill: color, fillOpacity: 0.18 };
  if (mode === 'solid') return { fill: color, fillOpacity: 0.88 };
  return { fill: hatchId ? `url(#${hatchId})` : color, fillOpacity: 1 };
}

function GeoSvg({
  render,
  color,
  selected,
  strokeWidth = 2.5,
  strokeDasharray,
  opacity = 1,
  fillStyle = 'none',
  hatchId,
  fillEnabled = true,
}: {
  render: GeoRender;
  color: string;
  selected?: boolean;
  strokeWidth?: number;
  strokeDasharray?: string;
  opacity?: number;
  fillStyle?: 'none' | 'semi' | 'solid' | 'hatch';
  hatchId?: string;
  /** Extras (X marks, etc.) stay unfilled. */
  fillEnabled?: boolean;
}) {
  const cls = selected ? 'selected' : undefined;
  const fill = fillEnabled
    ? geoFillProps(color, fillStyle, hatchId)
    : { fill: 'transparent' as const, fillOpacity: 1 };
  const common = {
    ...fill,
    stroke: color,
    strokeWidth,
    strokeDasharray,
    opacity,
    className: cls,
  };
  if (render.mode === 'rect') {
    return (
      <rect
        x={render.x}
        y={render.y}
        width={render.w}
        height={render.h}
        rx={render.rx ?? 0}
        {...common}
      />
    );
  }
  if (render.mode === 'ellipse') {
    return (
      <ellipse cx={render.cx} cy={render.cy} rx={render.rx} ry={render.ry} {...common} />
    );
  }
  if (render.mode === 'polygon') {
    return <polygon points={pointsAttr(render.points)} {...common} />;
  }
  if (render.mode === 'path') {
    return (
      <path
        d={render.d}
        {...common}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  }
  return (
    <g className={cls} opacity={opacity}>
      {render.parts.map((part, i) => (
        <GeoSvg
          key={i}
          render={part}
          color={color}
          strokeWidth={strokeWidth}
          strokeDasharray={strokeDasharray}
          fillStyle={fillStyle}
          hatchId={hatchId}
          fillEnabled={fillEnabled}
        />
      ))}
    </g>
  );
}

function SelectionChrome({
  shape,
  zoom,
  domSize,
}: {
  shape: BoardShape;
  zoom: number;
  /** Live measured size from the text DOM (keeps box in sync with Enter / wrap). */
  domSize?: { w: number; h: number } | null;
}) {
  const handleSize = Math.max(8, 10 / zoom);

  if (shape.type === 'line' || shape.type === 'arrow') {
    return (
      <div className="sos-board-selection line" aria-hidden>
        <span
          className="sos-board-handle"
          data-resize-handle="start"
          style={{
            left: shape.x1,
            top: shape.y1,
            width: handleSize,
            height: handleSize,
            marginLeft: -handleSize / 2,
            marginTop: -handleSize / 2,
          }}
        />
        <span
          className="sos-board-handle"
          data-resize-handle="end"
          style={{
            left: shape.x2,
            top: shape.y2,
            width: handleSize,
            height: handleSize,
            marginLeft: -handleSize / 2,
            marginTop: -handleSize / 2,
          }}
        />
      </div>
    );
  }

  const estimated = shapeBounds(shape);
  if (!estimated) return null;
  const bounds =
    shape.type === 'text' && domSize && domSize.w > 0 && domSize.h > 0
      ? { x: shape.x, y: shape.y, w: domSize.w, h: domSize.h }
      : estimated;

  const corners: { id: BoxHandle; left: number; top: number; cursor: string }[] = [
    { id: 'nw', left: bounds.x, top: bounds.y, cursor: 'nwse-resize' },
    { id: 'ne', left: bounds.x + bounds.w, top: bounds.y, cursor: 'nesw-resize' },
    { id: 'sw', left: bounds.x, top: bounds.y + bounds.h, cursor: 'nesw-resize' },
    { id: 'se', left: bounds.x + bounds.w, top: bounds.y + bounds.h, cursor: 'nwse-resize' },
  ];

  return (
    <div
      className="sos-board-selection"
      aria-hidden
      style={{
        left: bounds.x,
        top: bounds.y,
        width: bounds.w,
        height: bounds.h,
      }}
    >
      {corners.map((c) => (
        <span
          key={c.id}
          className="sos-board-handle"
          data-resize-handle={c.id}
          style={{
            left: c.left - bounds.x,
            top: c.top - bounds.y,
            width: handleSize,
            height: handleSize,
            marginLeft: -handleSize / 2,
            marginTop: -handleSize / 2,
            cursor: c.cursor,
          }}
        />
      ))}
    </div>
  );
}

export function BoardCanvas({
  document,
  onChange,
  onRequestImage,
  onSelectionChange,
  className,
}: Props) {
  const boardRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const textInputRef = useRef<HTMLTextAreaElement>(null);
  const textHostRefs = useRef(new Map<string, HTMLDivElement>());
  const [textLayoutKey, setTextLayoutKey] = useState(0);
  const [formatBarPos, setFormatBarPos] = useState<{ left: number; top: number } | null>(null);
  const pastRef = useRef<BoardDocument[]>([]);
  const futureRef = useRef<BoardDocument[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [tool, setTool] = useState<BoardTool>('pen');
  const [geoKind, setGeoKind] = useState<GeoKind>('rect');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const shapeWrapRef = useRef<HTMLDivElement>(null);
  const [shapesOpen, setShapesOpen] = useState(false);
  const [shapesPlacement, setShapesPlacement] = useState<ShapeMenuPlacement>('up');
  const [color, setColor] = useState<string>(BOARD_COLORS[5]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  /** True only when the user highlights characters inside the text editor. */
  const [textCharsSelected, setTextCharsSelected] = useState(false);
  const [draftPath, setDraftPath] = useState<Point[] | null>(null);
  const [draftBox, setDraftBox] = useState<{ x: number; y: number; w: number; h: number } | null>(
    null,
  );
  /** Sync ref so pointerup always sees the latest box (state can lag the event). */
  const draftBoxRef = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
  const [draftLine, setDraftLine] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);
  const dragRef = useRef<{
    mode: 'draw' | 'pan' | 'move' | 'box' | 'line' | 'resize';
    startScreen: Point;
    startWorld: Point;
    originCamera?: { x: number; y: number };
    shapeId?: string;
    shapeSnapshot?: BoardShape;
    handle?: ResizeHandle;
    boxSnapshot?: { x: number; y: number; w: number; h: number };
    /** Click (not drag) on text/note should open the editor. */
    pendingTextEdit?: boolean;
    moved?: boolean;
  } | null>(null);

  const camera = document.camera;
  const shapes = document.shapes;

  const syncHistoryFlags = useCallback(() => {
    setCanUndo(pastRef.current.length > 0);
    setCanRedo(futureRef.current.length > 0);
  }, []);

  const screenToWorld = useCallback(
    (clientX: number, clientY: number): Point => {
      const el = viewportRef.current;
      if (!el) return { x: 0, y: 0 };
      const rect = el.getBoundingClientRect();
      return {
        x: (clientX - rect.left - camera.x) / camera.zoom,
        y: (clientY - rect.top - camera.y) / camera.zoom,
      };
    },
    [camera.x, camera.y, camera.zoom],
  );

  const setCamera = useCallback(
    (next: BoardDocument['camera']) => {
      onChange({ ...document, camera: next });
    },
    [document, onChange],
  );

  const commit = useCallback(
    (next: BoardDocument) => {
      pastRef.current = [...pastRef.current.slice(-(HISTORY_LIMIT - 1)), structuredClone(document)];
      futureRef.current = [];
      syncHistoryFlags();
      onChange(next);
    },
    [document, onChange, syncHistoryFlags],
  );

  const undo = useCallback(() => {
    const prev = pastRef.current.pop();
    if (!prev) return;
    futureRef.current.push(structuredClone(document));
    syncHistoryFlags();
    setSelectedId(null);
    setEditingTextId(null);
    onChange(prev);
  }, [document, onChange, syncHistoryFlags]);

  const redo = useCallback(() => {
    const next = futureRef.current.pop();
    if (!next) return;
    pastRef.current.push(structuredClone(document));
    syncHistoryFlags();
    setSelectedId(null);
    setEditingTextId(null);
    onChange(next);
  }, [document, onChange, syncHistoryFlags]);

  const deleteSelected = useCallback(() => {
    if (!selectedId) return;
    commit({
      ...document,
      shapes: document.shapes.filter((s) => s.id !== selectedId),
    });
    setSelectedId(null);
    setEditingTextId(null);
  }, [commit, document, selectedId]);

  const setZoom = useCallback(
    (next: number, pivot?: Point) => {
      const zoom = clampZoom(next);
      if (!pivot) {
        setCamera({ ...camera, zoom });
        return;
      }
      // Keep the world point under `pivot` (viewport coords) fixed while zooming.
      const nextX = pivot.x - ((pivot.x - camera.x) * zoom) / camera.zoom;
      const nextY = pivot.y - ((pivot.y - camera.y) * zoom) / camera.zoom;
      setCamera({ x: nextX, y: nextY, zoom });
    },
    [camera, setCamera],
  );

  const fitToContent = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    const vw = el.clientWidth;
    const vh = el.clientHeight;
    if (vw < 8 || vh < 8) return;

    if (!shapes.length) {
      setCamera({ x: vw / 2 - 200, y: vh / 2 - 150, zoom: 1 });
      return;
    }

    const bounds = documentContentBounds(document);
    const mobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches;
    const pad = mobile ? 24 : 56;
    const zoom = clampZoom(Math.min((vw - pad * 2) / bounds.w, (vh - pad * 2) / bounds.h));
    const x = (vw - bounds.w * zoom) / 2 - bounds.x * zoom;
    const y = (vh - bounds.h * zoom) / 2 - bounds.y * zoom;
    setCamera({ x, y, zoom });
  }, [document, setCamera, shapes.length]);

  /** Auto-fit once per board contents so mobile doesn't open on empty white space. */
  const autoFitKeyRef = useRef('');
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || !shapes.length) return;
    const key = shapes
      .map((s) => s.id)
      .sort()
      .join('|');

    const attempt = () => {
      if (el.clientWidth < 48 || el.clientHeight < 48) return;
      if (autoFitKeyRef.current === key) return;

      const mobile =
        typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches;
      const bounds = documentContentBounds(document);
      const { x: cx, y: cy, zoom } = camera;
      const left = bounds.x * zoom + cx;
      const top = bounds.y * zoom + cy;
      const right = left + bounds.w * zoom;
      const bottom = top + bounds.h * zoom;
      const vw = el.clientWidth;
      const vh = el.clientHeight;
      const visibleW = Math.min(right, vw) - Math.max(left, 0);
      const visibleH = Math.min(bottom, vh) - Math.max(top, 0);
      const offscreen =
        visibleW < Math.min(80, bounds.w * zoom * 0.25) ||
        visibleH < Math.min(80, bounds.h * zoom * 0.25);

      // Mobile: always frame work on first open. Desktop: only if mostly off-screen.
      if (mobile || offscreen) {
        autoFitKeyRef.current = key;
        fitToContent();
      } else {
        autoFitKeyRef.current = key;
      }
    };

    const raf = requestAnimationFrame(() => requestAnimationFrame(attempt));
    const ro = new ResizeObserver(() => {
      if (autoFitKeyRef.current !== key) attempt();
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [camera, document, fitToContent, shapes]);

  /** When selecting on mobile, pan so the shape isn't off-screen. */
  useEffect(() => {
    if (!selectedId) return;
    const mobile =
      typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches;
    if (!mobile) return;
    const el = viewportRef.current;
    const shape = shapes.find((s) => s.id === selectedId);
    if (!el || !shape) return;
    const b = shapeBounds(shape);
    if (!b) return;

    const { x: cx, y: cy, zoom } = camera;
    const pad = 48;
    const left = b.x * zoom + cx;
    const top = b.y * zoom + cy;
    const right = left + b.w * zoom;
    const bottom = top + b.h * zoom;
    const vw = el.clientWidth;
    const vh = el.clientHeight;

    let dx = 0;
    let dy = 0;
    if (left < pad) dx = pad - left;
    else if (right > vw - pad) dx = vw - pad - right;
    if (top < pad) dy = pad - top;
    else if (bottom > vh - pad) dy = vh - pad - bottom;

    if (dx !== 0 || dy !== 0) {
      setCamera({ x: cx + dx, y: cy + dy, zoom });
    }
    // Only when the selection changes — don't fight manual pan/zoom.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional
  }, [selectedId]);

  useEffect(() => {
    onSelectionChange?.(selectedId);
  }, [selectedId, onSelectionChange]);

  const bumpTextLayout = useCallback(() => {
    setTextLayoutKey((n) => n + 1);
  }, []);

  const fitTextEditor = useCallback(() => {
    const el = textInputRef.current;
    if (!el) return;
    el.style.height = '0px';
    el.style.width = '0px';
    el.style.height = `${Math.max(el.scrollHeight, 1)}px`;
    el.style.width = `${Math.max(el.scrollWidth, 1)}px`;
    bumpTextLayout();
  }, [bumpTextLayout]);

  const syncTextCharSelection = useCallback(() => {
    const el = textInputRef.current;
    if (!el || editingTextId == null) {
      setTextCharsSelected(false);
      return;
    }
    setTextCharsSelected(el.selectionStart !== el.selectionEnd);
  }, [editingTextId]);

  useEffect(() => {
    if (!editingTextId) {
      setTextCharsSelected(false);
      return;
    }
    const t = window.setTimeout(() => {
      textInputRef.current?.focus();
      fitTextEditor();
      syncTextCharSelection();
    }, 30);
    return () => window.clearTimeout(t);
  }, [editingTextId, fitTextEditor, syncTextCharSelection]);

  const editingTextValue = useMemo(() => {
    if (!editingTextId) return '';
    const s = shapes.find((x) => x.id === editingTextId);
    return s && (s.type === 'text' || s.type === 'note') ? s.text : '';
  }, [editingTextId, shapes]);

  useEffect(() => {
    if (!editingTextId) return;
    fitTextEditor();
  }, [editingTextId, editingTextValue, fitTextEditor]);

  function onPointerDown(e: ReactPointerEvent) {
    // Left = tools; middle mouse always pans the infinite workspace.
    if (e.button !== 0 && e.button !== 1) return;
    const target = e.target as HTMLElement;
    if (target.closest('textarea, input, .sos-board-text-editor, .sos-board-toolbar')) return;

    const el = viewportRef.current;
    if (!el) return;
    el.setPointerCapture(e.pointerId);
    const world = screenToWorld(e.clientX, e.clientY);
    const screen = { x: e.clientX, y: e.clientY };

    if (e.button === 1 || tool === 'pan') {
      e.preventDefault();
      dragRef.current = {
        mode: 'pan',
        startScreen: screen,
        startWorld: world,
        originCamera: { x: camera.x, y: camera.y },
      };
      return;
    }

    if (tool === 'select') {
      const handleEl = target.closest('[data-resize-handle]') as HTMLElement | null;
      if (handleEl && selectedId) {
        const handle = handleEl.dataset.resizeHandle as ResizeHandle;
        const snap = shapes.find((s) => s.id === selectedId);
        if (snap) {
          const bounds = shapeBounds(snap);
          dragRef.current = {
            mode: 'resize',
            startScreen: screen,
            startWorld: world,
            shapeId: selectedId,
            shapeSnapshot: structuredClone(snap),
            handle,
            boxSnapshot: bounds ?? undefined,
          };
        }
        return;
      }

      const hit = [...shapes].reverse().find((s) => hitShape(s, world));
      setSelectedId(hit?.id ?? null);
      // Leave edit mode when clicking elsewhere; clicking text again re-opens on pointer up.
      if (!hit || (hit.type !== 'text' && hit.type !== 'note')) {
        setEditingTextId(null);
      } else if (hit.type === 'text' && !hit.text.trim()) {
        // Empty text: open editor immediately so typing works after click-outside.
        setEditingTextId(hit.id);
      } else {
        setEditingTextId(null);
      }
      if (hit && 'color' in hit) setColor(hit.color);
      if (hit) {
        dragRef.current = {
          mode: 'move',
          startScreen: screen,
          startWorld: world,
          shapeId: hit.id,
          shapeSnapshot: structuredClone(hit),
          pendingTextEdit: hit.type === 'text' || hit.type === 'note',
          moved: false,
        };
      }
      return;
    }

    if (tool === 'eraser') {
      const next = shapes.filter((s) => !hitShape(s, world));
      if (next.length !== shapes.length) {
        commit({ ...document, shapes: next });
        setSelectedId(null);
      }
      dragRef.current = { mode: 'draw', startScreen: screen, startWorld: world };
      return;
    }

    if (tool === 'pen') {
      setDraftPath([world]);
      dragRef.current = { mode: 'draw', startScreen: screen, startWorld: world };
      return;
    }

    if (tool === 'geo') {
      const box = { x: world.x, y: world.y, w: 0, h: 0 };
      draftBoxRef.current = box;
      setDraftBox(box);
      dragRef.current = { mode: 'box', startScreen: screen, startWorld: world };
      return;
    }

    if (tool === 'arrow' || tool === 'line') {
      setDraftLine({ x1: world.x, y1: world.y, x2: world.x, y2: world.y });
      dragRef.current = { mode: 'line', startScreen: screen, startWorld: world };
      return;
    }

    if (tool === 'text') {
      const shape: BoardShape = {
        id: newShapeId(),
        type: 'text',
        color,
        x: world.x,
        y: world.y,
        text: '',
        fontSize: 22,
        format: emptyTextFormat(),
      };
      commit({ ...document, shapes: [...shapes, shape] });
      setSelectedId(shape.id);
      setEditingTextId(shape.id);
      setTool('select');
      return;
    }

    if (tool === 'note') {
      const shape: BoardShape = {
        id: newShapeId(),
        type: 'note',
        color: '#fde68a',
        x: world.x,
        y: world.y,
        w: 180,
        h: 140,
        text: '',
      };
      commit({ ...document, shapes: [...shapes, shape] });
      setSelectedId(shape.id);
      setEditingTextId(shape.id);
      setTool('select');
      return;
    }

    if (tool === 'image') onRequestImage?.();
  }

  function onPointerMove(e: ReactPointerEvent) {
    const drag = dragRef.current;
    if (!drag) return;
    const world = screenToWorld(e.clientX, e.clientY);
    const screen = { x: e.clientX, y: e.clientY };

    if (drag.mode === 'pan' && drag.originCamera) {
      setCamera({
        ...camera,
        x: drag.originCamera.x + (screen.x - drag.startScreen.x),
        y: drag.originCamera.y + (screen.y - drag.startScreen.y),
      });
      return;
    }

    if (tool === 'eraser' && drag.mode === 'draw') {
      const next = shapes.filter((s) => !hitShape(s, world));
      if (next.length !== shapes.length) onChange({ ...document, shapes: next });
      return;
    }

    if (tool === 'pen' && drag.mode === 'draw') {
      setDraftPath((prev) => {
        if (!prev) return [world];
        const last = prev[prev.length - 1];
        if (last && distance(last, world) < 1.5) return prev;
        return [...prev, world];
      });
      return;
    }

    if (drag.mode === 'box' && drag.startWorld) {
      const box = {
        x: drag.startWorld.x,
        y: drag.startWorld.y,
        w: world.x - drag.startWorld.x,
        h: world.y - drag.startWorld.y,
      };
      draftBoxRef.current = box;
      setDraftBox(box);
      return;
    }

    if (drag.mode === 'line' && drag.startWorld) {
      setDraftLine({
        x1: drag.startWorld.x,
        y1: drag.startWorld.y,
        x2: world.x,
        y2: world.y,
      });
      return;
    }

    if (drag.mode === 'move' && drag.shapeId && drag.shapeSnapshot) {
      const dx = world.x - drag.startWorld.x;
      const dy = world.y - drag.startWorld.y;
      if (!drag.moved && Math.hypot(dx, dy) > 3 / Math.max(camera.zoom, 0.01)) {
        drag.moved = true;
        drag.pendingTextEdit = false;
      }
      // Pure click on text — wait for pointer up to open editor (don't nudge the shape).
      if (drag.pendingTextEdit && !drag.moved) return;

      const snap = drag.shapeSnapshot;
      onChange({
        ...document,
        shapes: shapes.map((s) => {
          if (s.id !== drag.shapeId) return s;
          if (snap.type === 'path' && s.type === 'path') {
            return {
              ...s,
              points: snap.points.map((pt) => ({ x: pt.x + dx, y: pt.y + dy })),
            };
          }
          if (
            (snap.type === 'line' || snap.type === 'arrow') &&
            (s.type === 'line' || s.type === 'arrow')
          ) {
            return {
              ...s,
              x1: snap.x1 + dx,
              y1: snap.y1 + dy,
              x2: snap.x2 + dx,
              y2: snap.y2 + dy,
            };
          }
          if ('x' in snap && 'x' in s) {
            return { ...s, x: snap.x + dx, y: snap.y + dy };
          }
          return s;
        }),
      });
      return;
    }

    if (drag.mode === 'resize' && drag.shapeId && drag.shapeSnapshot && drag.handle) {
      const snap = drag.shapeSnapshot;
      const handle = drag.handle;
      onChange({
        ...document,
        shapes: shapes.map((s) => {
          if (s.id !== drag.shapeId) return s;

          if (
            (snap.type === 'line' || snap.type === 'arrow') &&
            (s.type === 'line' || s.type === 'arrow')
          ) {
            if (handle === 'start') {
              return { ...s, x1: world.x, y1: world.y };
            }
            if (handle === 'end') {
              return { ...s, x2: world.x, y2: world.y };
            }
            return s;
          }

          if (
            (snap.type === 'geo' || snap.type === 'note' || snap.type === 'image') &&
            (s.type === 'geo' || s.type === 'note' || s.type === 'image') &&
            drag.boxSnapshot &&
            (handle === 'nw' || handle === 'ne' || handle === 'sw' || handle === 'se')
          ) {
            const box = applyBoxResize(drag.boxSnapshot, handle, world, drag.startWorld);
            return { ...s, x: box.x, y: box.y, w: box.w, h: box.h };
          }

          if (
            snap.type === 'text' &&
            s.type === 'text' &&
            drag.boxSnapshot &&
            (handle === 'nw' || handle === 'ne' || handle === 'sw' || handle === 'se')
          ) {
            const box = applyBoxResize(drag.boxSnapshot, handle, world, drag.startWorld);
            const scale = box.h / Math.max(1, drag.boxSnapshot.h);
            const fontSize = Math.min(
              MAX_FONT,
              Math.max(MIN_FONT, Math.round(snap.fontSize * scale)),
            );
            return { ...s, x: box.x, y: box.y, fontSize };
          }

          if (
            snap.type === 'path' &&
            s.type === 'path' &&
            drag.boxSnapshot &&
            (handle === 'nw' || handle === 'ne' || handle === 'sw' || handle === 'se')
          ) {
            const box = applyBoxResize(drag.boxSnapshot, handle, world, drag.startWorld);
            const ox = drag.boxSnapshot.x;
            const oy = drag.boxSnapshot.y;
            const sx = box.w / Math.max(1, drag.boxSnapshot.w);
            const sy = box.h / Math.max(1, drag.boxSnapshot.h);
            return {
              ...s,
              points: snap.points.map((pt) => ({
                x: box.x + (pt.x - ox) * sx,
                y: box.y + (pt.y - oy) * sy,
              })),
            };
          }

          return s;
        }),
      });
    }
  }

  function onPointerUp() {
    const drag = dragRef.current;
    const wasTransform =
      (drag?.mode === 'move' && drag.moved) || drag?.mode === 'resize';
    const openTextEdit =
      drag?.mode === 'move' && drag.pendingTextEdit && !drag.moved && drag.shapeId;
    dragRef.current = null;

    if (openTextEdit && drag?.shapeId) {
      setSelectedId(drag.shapeId);
      setEditingTextId(drag.shapeId);
      setTool('select');
    }

    if (tool === 'pen' && draftPath && draftPath.length > 1) {
      commit({
        ...document,
        shapes: [
          ...shapes,
          { id: newShapeId(), type: 'path', color, size: 3, points: draftPath },
        ],
      });
    }
    setDraftPath(null);

    if (tool === 'geo' && (draftBoxRef.current || draftBox)) {
      const draft = draftBoxRef.current ?? draftBox;
      if (draft) {
        const dragged =
          Math.abs(draft.w) > 4 && Math.abs(draft.h) > 4;
        // Click places a default-sized shape; drag uses the drawn box.
        const box = dragged
          ? normalizeBox(draft.x, draft.y, draft.w, draft.h)
          : {
              x: draft.x - DEFAULT_GEO_SIZE / 2,
              y: draft.y - DEFAULT_GEO_SIZE / 2,
              w: DEFAULT_GEO_SIZE,
              h: DEFAULT_GEO_SIZE,
            };
        const shape: BoardShape = {
          id: newShapeId(),
          type: 'geo',
          kind: geoKind,
          color,
          x: box.x,
          y: box.y,
          w: box.w,
          h: box.h,
        };
        commit({ ...document, shapes: [...shapes, shape] });
        setSelectedId(shape.id);
        setTool('select');
      }
    }
    draftBoxRef.current = null;
    setDraftBox(null);

    if ((tool === 'arrow' || tool === 'line') && draftLine) {
      if (distance({ x: draftLine.x1, y: draftLine.y1 }, { x: draftLine.x2, y: draftLine.y2 }) > 6) {
        const shape: BoardShape = {
          id: newShapeId(),
          type: tool,
          color,
          x1: draftLine.x1,
          y1: draftLine.y1,
          x2: draftLine.x2,
          y2: draftLine.y2,
          size: 2.5,
        };
        commit({ ...document, shapes: [...shapes, shape] });
        setSelectedId(shape.id);
        setTool('select');
      }
    }
    setDraftLine(null);

    if (wasTransform && drag?.shapeSnapshot) {
      pastRef.current = [
        ...pastRef.current.slice(-(HISTORY_LIMIT - 1)),
        {
          ...document,
          shapes: document.shapes.map((s) =>
            s.id === drag.shapeId ? structuredClone(drag.shapeSnapshot!) : s,
          ),
        },
      ];
      futureRef.current = [];
      syncHistoryFlags();
    }
  }

  function applyColor(nextColor: string) {
    setColor(nextColor);
    const id = selectedId ?? editingTextId;
    if (!id) return;
    const target = shapes.find((s) => s.id === id);
    if (!target || !('color' in target) || target.color === nextColor) return;
    commit({
      ...document,
      shapes: shapes.map((s) => (s.id === id && 'color' in s ? { ...s, color: nextColor } : s)),
    });
  }

  function applyTextFormat(next: TextFormat) {
    const id = selectedId ?? editingTextId;
    if (!id) return;
    const target = shapes.find((s) => s.id === id);
    if (!target || target.type !== 'text') return;
    commit({
      ...document,
      shapes: shapes.map((s) => (s.id === id && s.type === 'text' ? { ...s, format: next } : s)),
    });
    requestAnimationFrame(() => {
      fitTextEditor();
      bumpTextLayout();
    });
  }

  function updateSelectedText(text: string) {
    const id = editingTextId ?? selectedId;
    if (!id) return;
    onChange({
      ...document,
      shapes: shapes.map((s) =>
        s.id === id && (s.type === 'text' || s.type === 'note') ? { ...s, text } : s,
      ),
    });
  }

  function finishTextEdit() {
    if (!editingTextId) return;
    // Keep empty text/notes so color/resize still work; user can Delete to remove.
    setEditingTextId(null);
    setTextCharsSelected(false);
    setFormatBarPos(null);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      const editing = tag === 'INPUT' || tag === 'TEXTAREA';
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (editing) return;
        e.preventDefault();
        undo();
        return;
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))
      ) {
        if (editing) return;
        e.preventDefault();
        redo();
        return;
      }
      if (e.key === 'Delete' || (e.key === 'Backspace' && !editing)) {
        if (editing) return;
        e.preventDefault();
        deleteSelected();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deleteSelected, redo, undo]);

  const selected = useMemo(
    () => shapes.find((s) => s.id === selectedId) ?? null,
    [shapes, selectedId],
  );

  const selectedTextDomSize = useMemo(() => {
    if (!selected || selected.type !== 'text') return null;
    const host = textHostRefs.current.get(selected.id);
    if (!host) return null;
    const w = host.offsetWidth;
    const h = host.offsetHeight;
    if (w < 1 || h < 1) return null;
    return { w, h };
    // Re-measure when text edits / layout bumps.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- textLayoutKey intentionally triggers remeasure
  }, [selected, editingTextValue, textLayoutKey]);

  /**
   * Format bubble only when characters are highlighted (like tldraw).
   * Hidden during normal typing, resize handles, or color changes.
   */
  const showTextFormatBar = Boolean(
    editingTextId &&
      textCharsSelected &&
      selected?.type === 'text' &&
      selected.id === editingTextId &&
      tool === 'select',
  );

  useLayoutEffect(() => {
    if (!showTextFormatBar || !selected || selected.type !== 'text') {
      setFormatBarPos(null);
      return;
    }

    const place = () => {
      const host = textHostRefs.current.get(selected.id);
      const board = boardRef.current;
      if (!host || !board) {
        setFormatBarPos(null);
        return;
      }
      const hr = host.getBoundingClientRect();
      const br = board.getBoundingClientRect();
      const barH = 40;
      const gap = 8;
      let top = hr.top - br.top - barH - gap;
      if (top < 4) top = hr.bottom - br.top + gap;
      const left = Math.max(4, Math.min(hr.left - br.left, br.width - 220));
      setFormatBarPos({ left, top });
    };

    place();
    // Reposition after the textarea mounts for edit mode.
    const raf = requestAnimationFrame(place);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [showTextFormatBar, selected, camera.x, camera.y, camera.zoom, editingTextValue, textLayoutKey]);

  // Hard-hide the bar as soon as editing ends (don't wait for layout).
  useEffect(() => {
    if (!showTextFormatBar) setFormatBarPos(null);
  }, [showTextFormatBar]);

  // Canvas pans via CSS transform only — never let the viewport element scroll.
  // Native scroll (e.g. scrollIntoView) moves absolute UI chrome over the app search bar.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const lock = () => {
      if (el.scrollTop || el.scrollLeft) {
        el.scrollTop = 0;
        el.scrollLeft = 0;
      }
    };
    lock();
    el.addEventListener('scroll', lock, { passive: true });
    return () => el.removeEventListener('scroll', lock);
  }, []);

  // Wheel: pan the infinite workspace; Ctrl/Meta + wheel (or trackpad pinch) zooms toward cursor.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      // Style / shape menus handle their own scroll — don't pan the board under them.
      if ((e.target as HTMLElement | null)?.closest?.('.sos-style-panel, .sos-shape-menu')) {
        return;
      }
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) {
        const pivot = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        const factor = Math.exp(-e.deltaY * 0.0025);
        setZoom(camera.zoom * factor, pivot);
        return;
      }
      setCamera({
        ...camera,
        x: camera.x - e.deltaX,
        y: camera.y - e.deltaY,
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [camera, setCamera, setZoom]);

  useEffect(() => {
    const syncFs = () => {
      const shell = boardRef.current?.closest('.board-editor') ?? boardRef.current;
      setIsFullscreen(window.document.fullscreenElement === shell);
    };
    syncFs();
    window.document.addEventListener('fullscreenchange', syncFs);
    return () => window.document.removeEventListener('fullscreenchange', syncFs);
  }, []);

  async function toggleFullscreen() {
    const shell = boardRef.current?.closest('.board-editor') ?? boardRef.current;
    if (!shell) return;
    try {
      if (window.document.fullscreenElement) await window.document.exitFullscreen();
      else await shell.requestFullscreen();
    } catch {
      /* fullscreen may be blocked by the browser */
    }
  }

  const mainTools: { id: BoardTool; label: string; icon: typeof Pencil }[] = [
    { id: 'select', label: 'Select', icon: MousePointer2 },
    { id: 'pan', label: 'Pan', icon: Hand },
    { id: 'pen', label: 'Draw', icon: Pencil },
    { id: 'eraser', label: 'Eraser', icon: Eraser },
    { id: 'arrow', label: 'Connector arrow', icon: ArrowUpRight },
    { id: 'line', label: 'Line', icon: Minus },
    { id: 'text', label: 'Text', icon: Type },
    { id: 'note', label: 'Note', icon: StickyNote },
    { id: 'image', label: 'Image', icon: ImagePlus },
  ];

  function renderGeoNode(
    key: string,
    kind: GeoKind,
    x: number,
    y: number,
    w: number,
    h: number,
    stroke: string,
    selected?: boolean,
    dash?: string,
    strokeWidth = 2.5,
    opacity = 1,
    fillStyle: 'none' | 'semi' | 'solid' | 'hatch' = 'none',
  ): ReactNode {
    const main = geoRender(kind, x, y, w, h);
    const extras = renderGeoExtras(kind, x, y, w, h, stroke);
    const hatchId = `sos-hatch-${key}`;
    return (
      <g key={key} opacity={opacity}>
        {fillStyle === 'hatch' ? (
          <defs>
            <pattern
              id={hatchId}
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="8"
                stroke={stroke}
                strokeWidth="2"
                opacity="0.55"
              />
            </pattern>
          </defs>
        ) : null}
        <GeoSvg
          render={main}
          color={stroke}
          selected={selected}
          strokeDasharray={dash}
          strokeWidth={strokeWidth}
          fillStyle={fillStyle}
          hatchId={hatchId}
        />
        {extras.map((part, i) => (
          <GeoSvg
            key={`${key}-x-${i}`}
            render={part}
            color={stroke}
            strokeDasharray={dash}
            strokeWidth={strokeWidth}
            fillEnabled={false}
          />
        ))}
      </g>
    );
  }

  function mapStyleOntoShapes(list: BoardShape[], id: string, patch: StylePatch): BoardShape[] {
    return list.map((s) => {
      if (s.id !== id) return s;

      if (patch.boxSize != null && (s.type === 'geo' || s.type === 'note' || s.type === 'image')) {
        const box = normalizeBox(s.x, s.y, s.w, s.h);
        const cx = box.x + box.w / 2;
        const cy = box.y + box.h / 2;
        const longest = Math.max(box.w, box.h, 1);
        const scale = BOX_TARGETS[patch.boxSize] / longest;
        const w = Math.max(MIN_BOX, box.w * scale);
        const h = Math.max(MIN_BOX, box.h * scale);
        return { ...s, x: cx - w / 2, y: cy - h / 2, w, h };
      }

      if (s.type === 'geo') {
        return {
          ...s,
          ...(patch.color != null ? { color: patch.color } : null),
          ...(patch.strokeWidth != null ? { strokeWidth: patch.strokeWidth } : null),
          ...(patch.opacity != null ? { opacity: patch.opacity } : null),
          ...(patch.dash != null ? { dash: patch.dash } : null),
          ...(patch.fill != null ? { fill: patch.fill } : null),
        };
      }
      if (s.type === 'path' || s.type === 'line' || s.type === 'arrow') {
        return {
          ...s,
          ...(patch.color != null ? { color: patch.color } : null),
          ...(patch.size != null ? { size: patch.size } : null),
          ...(patch.opacity != null ? { opacity: patch.opacity } : null),
          ...(patch.dash != null ? { dash: patch.dash } : null),
        };
      }
      if (s.type === 'text') {
        return {
          ...s,
          ...(patch.color != null ? { color: patch.color } : null),
          ...(patch.fontSize != null ? { fontSize: patch.fontSize } : null),
          ...(patch.align != null ? { align: patch.align } : null),
          ...(patch.opacity != null ? { opacity: patch.opacity } : null),
        };
      }
      if (s.type === 'note' && patch.color != null) {
        return { ...s, color: patch.color };
      }
      return s;
    });
  }

  function applyStylePatch(patch: StylePatch) {
    if (!selectedId) return;
    const nextDoc = { ...document, shapes: mapStyleOntoShapes(shapes, selectedId, patch) };
    // Sliders update live without flooding undo; discrete actions commit.
    const live =
      patch.strokeWidth != null ||
      patch.opacity != null ||
      (patch.size != null && patch.dash == null && patch.color == null);
    if (live) onChange(nextDoc);
    else commit(nextDoc);
    if (patch.color) setColor(patch.color);
  }

  function applyLayer(dir: 'front' | 'back' | 'forward' | 'backward') {
    if (!selectedId) return;
    const idx = shapes.findIndex((s) => s.id === selectedId);
    if (idx < 0) return;
    const next = [...shapes];
    const removed = next.splice(idx, 1);
    const item = removed[0];
    if (!item) return;
    if (dir === 'front') next.push(item);
    else if (dir === 'back') next.unshift(item);
    else if (dir === 'forward') {
      if (idx >= next.length) next.push(item);
      else next.splice(idx + 1, 0, item);
    } else {
      next.splice(Math.max(idx - 1, 0), 0, item);
    }
    commit({ ...document, shapes: next });
  }

  function renderVectorShape(shape: BoardShape): ReactNode {
    if (shape.type === 'path') {
      const d = shape.points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');
      return (
        <path
          d={d}
          fill="none"
          stroke={shape.color}
          strokeWidth={shape.size}
          strokeDasharray={dashAttr(shape.dash)}
          opacity={shape.opacity ?? 1}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={selectedId === shape.id ? 'selected' : undefined}
        />
      );
    }
    if (shape.type === 'line' || shape.type === 'arrow') {
      const head =
        shape.type === 'arrow' ? arrowHeadPoints(shape.x1, shape.y1, shape.x2, shape.y2) : null;
      return (
        <g className={selectedId === shape.id ? 'selected' : undefined} opacity={shape.opacity ?? 1}>
          <line
            x1={shape.x1}
            y1={shape.y1}
            x2={shape.x2}
            y2={shape.y2}
            stroke={shape.color}
            strokeWidth={shape.size}
            strokeDasharray={dashAttr(shape.dash)}
            strokeLinecap="round"
          />
          {head ? <polygon points={pointsAttr(head)} fill={shape.color} stroke="none" /> : null}
        </g>
      );
    }
    if (shape.type === 'geo') {
      return renderGeoNode(
        shape.id,
        shape.kind,
        shape.x,
        shape.y,
        shape.w,
        shape.h,
        shape.color,
        selectedId === shape.id,
        dashAttr(shape.dash),
        shape.strokeWidth ?? 2.5,
        shape.opacity ?? 1,
        shape.fill ?? 'none',
      );
    }
    return null;
  }

  return (
    <div ref={boardRef} className={cn('sos-board', className)}>
      <div
        className="sos-board-toolbar"
        role="toolbar"
        aria-label="Board tools"
        onMouseDown={(e) => {
          // Keep text focus when clicking colors/tools so empty text is not abandoned mid-edit.
          const el = e.target as HTMLElement;
          if (el.closest('button, .sos-board-swatch')) e.preventDefault();
        }}
      >
        <div className="sos-board-toolbar-scroll">
        <div className="sos-board-toolbar-row sos-board-toolbar-draw">
          <button
            type="button"
            className="sos-board-tool"
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            disabled={!canUndo}
            onClick={undo}
          >
            <Undo2 size={18} aria-hidden />
          </button>
          <button
            type="button"
            className="sos-board-tool"
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
            disabled={!canRedo}
            onClick={redo}
          >
            <Redo2 size={18} aria-hidden />
          </button>
          <button
            type="button"
            className="sos-board-tool"
            title="Delete selected"
            aria-label="Delete selected"
            disabled={!selectedId}
            onClick={deleteSelected}
          >
            <Trash2 size={18} aria-hidden />
          </button>
          <span className="sos-board-sep" aria-hidden />

          {mainTools.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={cn('sos-board-tool', tool === id && 'active')}
              title={label}
              aria-label={label}
              aria-pressed={tool === id}
              onClick={() => {
                if (id === 'image') {
                  onRequestImage?.();
                  return;
                }
                setShapesOpen(false);
                setTool(id);
              }}
            >
              <Icon size={18} aria-hidden />
            </button>
          ))}

          <div className="sos-shape-wrap" ref={shapeWrapRef}>
            <button
              type="button"
              className={cn('sos-board-tool sos-shape-trigger', tool === 'geo' && 'active')}
              title="Shapes"
              aria-label="Shapes menu"
              aria-expanded={shapesOpen}
              onClick={() => {
                const next = !shapesOpen;
                if (next) {
                  // Mobile: tools float at the bottom — open shapes menu upward.
                  if (window.matchMedia('(max-width: 1023px)').matches) {
                    setShapesPlacement('up');
                  } else if (shapeWrapRef.current) {
                    setShapesPlacement(
                      resolveShapeMenuPlacement(shapeWrapRef.current.getBoundingClientRect()),
                    );
                  }
                }
                setShapesOpen(next);
                setTool('geo');
              }}
            >
              <Shapes size={18} aria-hidden />
              {shapesOpen && shapesPlacement === 'down' ? (
                <ChevronDown size={12} aria-hidden />
              ) : (
                <ChevronUp size={12} aria-hidden />
              )}
            </button>
            <ShapeMenu
              open={shapesOpen}
              active={geoKind}
              placement={shapesPlacement}
              onClose={() => setShapesOpen(false)}
              onPlacementChange={setShapesPlacement}
              onSelect={(kind) => {
                setGeoKind(kind);
                setTool('geo');
              }}
            />
          </div>
        </div>

        <div className="sos-board-toolbar-row sos-board-toolbar-view">
          <div className="sos-board-toolbar-colors" role="group" aria-label="Colors">
            {BOARD_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={cn('sos-board-swatch', color === c && 'active')}
                style={{ background: c }}
                aria-label={`Color ${c}`}
                title={selectedId ? 'Recolor selected' : 'Drawing color'}
                onClick={() => applyColor(c)}
              />
            ))}
          </div>
          <span className="sos-board-sep sos-board-sep-colors" aria-hidden />
          <button
            type="button"
            className="sos-board-tool"
            aria-label="Zoom out"
            title="Zoom out"
            onClick={() => setZoom(camera.zoom - ZOOM_STEP)}
          >
            <ZoomOut size={18} aria-hidden />
          </button>
          <span className="sos-board-zoom">{Math.round(camera.zoom * 100)}%</span>
          <button
            type="button"
            className="sos-board-tool"
            aria-label="Zoom in"
            title="Zoom in"
            onClick={() => setZoom(camera.zoom + ZOOM_STEP)}
          >
            <ZoomIn size={18} aria-hidden />
          </button>
          <button
            type="button"
            className="sos-board-tool"
            aria-label="Fit all content"
            title="Fit all work in view"
            onClick={fitToContent}
          >
            <Scan size={18} aria-hidden />
          </button>
          <button
            type="button"
            className={cn('sos-board-tool sos-board-tool-fs', isFullscreen && 'active')}
            aria-label={isFullscreen ? 'Exit full screen' : 'Full screen board'}
            title={isFullscreen ? 'Exit full screen' : 'Full screen'}
            aria-pressed={isFullscreen}
            onClick={() => void toggleFullscreen()}
          >
            {isFullscreen ? <Minimize2 size={18} aria-hidden /> : <Maximize2 size={18} aria-hidden />}
          </button>
        </div>
        </div>
      </div>

      <div className="sos-board-workspace">
      <div
        ref={viewportRef}
        className={cn(
          'sos-board-viewport',
          tool === 'pan' && 'panning',
          (tool === 'pen' || tool === 'arrow' || tool === 'line' || BOX_TOOLS.includes(tool)) &&
            'drawing',
        )}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div
          className="sos-board-world"
          style={{
            transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.zoom})`,
          }}
        >
          {shapes.map((shape, index) => {
            const z = index + 1;
            if (
              shape.type === 'path' ||
              shape.type === 'line' ||
              shape.type === 'arrow' ||
              shape.type === 'geo'
            ) {
              return (
                <svg
                  key={shape.id}
                  className="sos-board-shape-layer"
                  style={{ zIndex: z }}
                  aria-hidden
                >
                  {renderVectorShape(shape)}
                </svg>
              );
            }
            if (shape.type === 'text') {
              const editing = editingTextId === shape.id;
              const fmt = textFormatOf(shape);
              const displayText = shape.text.length
                ? formatTextLines(shape.text, fmt.bulletList)
                : TEXT_PLACEHOLDER;
              return (
                <div
                  key={shape.id}
                  ref={(node) => {
                    if (node) textHostRefs.current.set(shape.id, node);
                    else textHostRefs.current.delete(shape.id);
                  }}
                  className={cn(
                    'sos-board-text',
                    selectedId === shape.id && 'selected',
                    editing && 'editing',
                    fmt.bold && 'is-bold',
                    fmt.italic && 'is-italic',
                    fmt.underline && 'is-underline',
                    fmt.highlight && 'is-highlight',
                    fmt.bulletList && 'is-list',
                    fmt.link && 'is-link',
                  )}
                  style={{
                    left: shape.x,
                    top: shape.y,
                    color: shape.color,
                    fontSize: shape.fontSize,
                    textAlign: shape.align ?? 'left',
                    opacity: shape.opacity ?? 1,
                    zIndex: z,
                  }}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    if (tool !== 'select' && tool !== 'text') return;
                    setSelectedId(shape.id);
                    setEditingTextId(shape.id);
                    setTool('select');
                  }}
                  onDoubleClick={(ev) => {
                    ev.stopPropagation();
                    setSelectedId(shape.id);
                    setEditingTextId(shape.id);
                    setTool('select');
                  }}
                >
                  {editing ? (
                    <textarea
                      ref={textInputRef}
                      className="sos-board-text-editor"
                      value={shape.text}
                      placeholder={TEXT_PLACEHOLDER}
                      rows={Math.max(1, shape.text.replace(/\r\n/g, '\n').split('\n').length)}
                      onChange={(e) => {
                        updateSelectedText(e.target.value);
                        requestAnimationFrame(() => {
                          fitTextEditor();
                          syncTextCharSelection();
                        });
                      }}
                      onSelect={syncTextCharSelection}
                      onKeyUp={syncTextCharSelection}
                      onMouseUp={syncTextCharSelection}
                      onPointerDown={(e) => e.stopPropagation()}
                      onBlur={finishTextEdit}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          e.preventDefault();
                          finishTextEdit();
                        }
                        if (e.key === 'Enter') {
                          requestAnimationFrame(fitTextEditor);
                        }
                      }}
                    />
                  ) : fmt.link && shape.text.length ? (
                    <a
                      className={cn(!shape.text.length && 'sos-board-text-empty')}
                      href={fmt.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`${fmt.link} (Ctrl+click to open)`}
                      onClick={(e) => {
                        if (!(e.metaKey || e.ctrlKey)) {
                          e.preventDefault();
                          return;
                        }
                        e.stopPropagation();
                      }}
                    >
                      {displayText}
                    </a>
                  ) : (
                    <span className={cn(!shape.text.length && 'sos-board-text-empty')}>
                      {displayText}
                    </span>
                  )}
                </div>
              );
            }
            if (shape.type === 'note') {
              const editing = editingTextId === shape.id;
              return (
                <div
                  key={shape.id}
                  className={cn('sos-board-note', selectedId === shape.id && 'selected')}
                  style={{
                    left: shape.x,
                    top: shape.y,
                    width: shape.w,
                    height: shape.h,
                    background: shape.color,
                    zIndex: z,
                  }}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    if (tool !== 'select' && tool !== 'note') return;
                    setSelectedId(shape.id);
                    setEditingTextId(shape.id);
                    setTool('select');
                  }}
                  onDoubleClick={(ev) => {
                    ev.stopPropagation();
                    setSelectedId(shape.id);
                    setEditingTextId(shape.id);
                    setTool('select');
                  }}
                >
                  {editing ? (
                    <textarea
                      ref={textInputRef}
                      value={shape.text}
                      placeholder="Sticky note…"
                      onChange={(e) => updateSelectedText(e.target.value)}
                      onPointerDown={(e) => e.stopPropagation()}
                      onBlur={finishTextEdit}
                    />
                  ) : (
                    <p>{shape.text || 'Sticky note'}</p>
                  )}
                </div>
              );
            }
            if (shape.type === 'image') {
              return (
                <img
                  key={shape.id}
                  src={shape.src}
                  alt={shape.name ?? 'Board image'}
                  className={cn('sos-board-image', selectedId === shape.id && 'selected')}
                  style={{
                    left: shape.x,
                    top: shape.y,
                    width: shape.w,
                    height: shape.h,
                    zIndex: z,
                  }}
                  draggable={false}
                />
              );
            }
            return null;
          })}

          <svg className="sos-board-shape-layer sos-board-draft-layer" aria-hidden>
            {draftPath && draftPath.length > 1 ? (
              <path
                d={draftPath.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ')}
                fill="none"
                stroke={color}
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.85}
              />
            ) : null}
            {draftBox
              ? renderGeoNode(
                  'draft',
                  geoKind,
                  draftBox.x,
                  draftBox.y,
                  draftBox.w,
                  draftBox.h,
                  color,
                  false,
                  '6 4',
                )
              : null}
            {draftLine ? (
              <g>
                <line
                  x1={draftLine.x1}
                  y1={draftLine.y1}
                  x2={draftLine.x2}
                  y2={draftLine.y2}
                  stroke={color}
                  strokeWidth={2.5}
                  strokeDasharray="6 4"
                  strokeLinecap="round"
                />
                {tool === 'arrow' ? (
                  <polygon
                    points={pointsAttr(
                      arrowHeadPoints(draftLine.x1, draftLine.y1, draftLine.x2, draftLine.y2),
                    )}
                    fill={color}
                  />
                ) : null}
              </g>
            ) : null}
          </svg>

          {selected && tool === 'select' ? (
            <div className="sos-board-selection-layer">
              <SelectionChrome
                shape={selected}
                zoom={camera.zoom}
                domSize={selectedTextDomSize}
              />
            </div>
          ) : null}
        </div>

        <div className="sos-board-ui-layer">
          <div className="sos-board-brand" aria-hidden>
            STUDENTOS Boards
          </div>

          {selected &&
          tool === 'select' &&
          !showTextFormatBar &&
          !editingTextId &&
          (selected.type === 'geo' ||
            selected.type === 'line' ||
            selected.type === 'arrow' ||
            selected.type === 'path' ||
            selected.type === 'note' ||
            selected.type === 'image' ||
            selected.type === 'text') ? (
            <div className="sos-style-panel-host">
              <ShapeStylePanel
                shape={selected}
                layerIndex={Math.max(0, shapes.findIndex((s) => s.id === selected.id))}
                layerCount={shapes.length}
                onChange={applyStylePatch}
                onLayer={applyLayer}
              />
            </div>
          ) : null}
        </div>
      </div>
      </div>

      {showTextFormatBar && selected?.type === 'text' && formatBarPos ? (
        <TextFormatBar
          format={textFormatOf(selected)}
          className="sos-text-format-bar-float"
          style={{ left: formatBarPos.left, top: formatBarPos.top }}
          onChange={applyTextFormat}
        />
      ) : null}

      <p className="sos-board-hint muted">
        {selected
          ? 'Edit with the style panel · resize handles · Delete to remove · Download → PDF (selection)'
          : 'Unlimited board · Hand / scroll to pan · Ctrl+scroll to zoom · Fit to frame all work'}
      </p>
    </div>
  );
}
