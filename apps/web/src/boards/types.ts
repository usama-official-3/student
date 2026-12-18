export type BoardTool =
  | 'select'
  | 'pan'
  | 'pen'
  | 'eraser'
  | 'arrow'
  | 'line'
  | 'text'
  | 'note'
  | 'geo'
  | 'image';

/** Boxed geometry kinds available from the shapes dropup. */
export type GeoKind =
  | 'rect'
  | 'ellipse'
  | 'triangle'
  | 'diamond'
  | 'hexagon'
  | 'oval'
  | 'parallelogram'
  | 'star'
  | 'cloud'
  | 'heart'
  | 'xbox'
  | 'check'
  | 'arrowLeft'
  | 'arrowUp'
  | 'arrowDown'
  | 'arrowRight';

export type Point = { x: number; y: number };

/** Rich-text style flags for board text shapes. */
export type TextFormat = {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  /** Yellow marker-style background behind the text. */
  highlight?: boolean;
  /** Render each line as a bulleted list item. */
  bulletList?: boolean;
  /** Optional URL; text becomes a link when set. */
  link?: string;
};

export const emptyTextFormat = (): TextFormat => ({
  bold: false,
  italic: false,
  underline: false,
  highlight: false,
  bulletList: false,
  link: undefined,
});

export type StrokeDash = 'solid' | 'dashed' | 'dotted';
export type FillStyle = 'none' | 'semi' | 'solid' | 'hatch';
export type TextAlign = 'left' | 'center' | 'right';

export type BoardShape =
  | {
      id: string;
      type: 'path';
      color: string;
      size: number;
      points: Point[];
      opacity?: number;
      dash?: StrokeDash;
    }
  | {
      id: string;
      type: 'geo';
      kind: GeoKind;
      color: string;
      x: number;
      y: number;
      w: number;
      h: number;
      strokeWidth?: number;
      opacity?: number;
      dash?: StrokeDash;
      /** Interior fill: outline only, light tint, solid, or hatch. */
      fill?: FillStyle;
    }
  | {
      id: string;
      type: 'line' | 'arrow';
      color: string;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      size: number;
      opacity?: number;
      dash?: StrokeDash;
    }
  | {
      id: string;
      type: 'text';
      color: string;
      x: number;
      y: number;
      text: string;
      fontSize: number;
      format?: TextFormat;
      align?: TextAlign;
      opacity?: number;
    }
  | {
      id: string;
      type: 'note';
      color: string;
      x: number;
      y: number;
      w: number;
      h: number;
      text: string;
    }
  | {
      id: string;
      type: 'image';
      x: number;
      y: number;
      w: number;
      h: number;
      src: string;
      name?: string;
    };

export type BoardCamera = { x: number; y: number; zoom: number };

export type BoardDocument = {
  version: 1;
  camera: BoardCamera;
  shapes: BoardShape[];
};

export const BOARD_COLORS = [
  '#0f172a',
  '#ef4444',
  '#f97316',
  '#eab308',
  '#22c55e',
  '#06b6d4',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
] as const;

export function emptyBoardDocument(): BoardDocument {
  return {
    version: 1,
    camera: { x: 0, y: 0, zoom: 1 },
    shapes: [],
  };
}

/** Migrate older saved boards that used rect/ellipse/triangle/diamond types. */
function migrateShape(raw: unknown): BoardShape | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Record<string, unknown>;
  if (typeof s.id !== 'string' || typeof s.type !== 'string') return null;

  if (s.type === 'rect' || s.type === 'ellipse' || s.type === 'triangle' || s.type === 'diamond') {
    return {
      id: s.id,
      type: 'geo',
      kind: s.type as GeoKind,
      color: String(s.color ?? '#0f172a'),
      x: Number(s.x),
      y: Number(s.y),
      w: Number(s.w),
      h: Number(s.h),
    };
  }

  return raw as BoardShape;
}

export function parseBoardDocument(value: unknown): BoardDocument {
  if (
    value &&
    typeof value === 'object' &&
    'version' in value &&
    (value as BoardDocument).version === 1 &&
    Array.isArray((value as BoardDocument).shapes)
  ) {
    const doc = value as BoardDocument;
    return {
      version: 1,
      camera: doc.camera ?? { x: 0, y: 0, zoom: 1 },
      shapes: (doc.shapes as unknown[])
        .map(migrateShape)
        .filter((s): s is BoardShape => Boolean(s)),
    };
  }
  return emptyBoardDocument();
}

export function newShapeId(): string {
  return `s_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
}

export function appendImageShape(
  doc: BoardDocument,
  input: { src: string; name?: string; x?: number; y?: number },
): BoardDocument {
  const shape: BoardShape = {
    id: newShapeId(),
    type: 'image',
    x: input.x ?? 120 - doc.camera.x / doc.camera.zoom,
    y: input.y ?? 100 - doc.camera.y / doc.camera.zoom,
    w: 320,
    h: 220,
    src: input.src,
    name: input.name,
  };
  return { ...doc, shapes: [...doc.shapes, shape] };
}
