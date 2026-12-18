import type { GeoKind, Point } from './types';

function bounds(x: number, y: number, w: number, h: number) {
  const left = Math.min(x, x + w);
  const top = Math.min(y, y + h);
  return { left, top, width: Math.abs(w), height: Math.abs(h) };
}

export function pointsAttr(pts: Point[]) {
  return pts.map((p) => `${p.x},${p.y}`).join(' ');
}

export function arrowHeadPoints(x1: number, y1: number, x2: number, y2: number, size = 12) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  return [
    { x: x2, y: y2 },
    {
      x: x2 - size * Math.cos(angle - Math.PI / 6),
      y: y2 - size * Math.sin(angle - Math.PI / 6),
    },
    {
      x: x2 - size * Math.cos(angle + Math.PI / 6),
      y: y2 - size * Math.sin(angle + Math.PI / 6),
    },
  ];
}

function polygonRegular(cx: number, cy: number, rx: number, ry: number, sides: number, rot = -Math.PI / 2) {
  const pts: Point[] = [];
  for (let i = 0; i < sides; i++) {
    const a = rot + (i * 2 * Math.PI) / sides;
    pts.push({ x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) });
  }
  return pts;
}

function starPoints(cx: number, cy: number, rx: number, ry: number, spikes = 5) {
  const pts: Point[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / spikes;
    const r = i % 2 === 0 ? 1 : 0.45;
    pts.push({ x: cx + rx * r * Math.cos(a), y: cy + ry * r * Math.sin(a) });
  }
  return pts;
}

function heartPath(left: number, top: number, width: number, height: number) {
  const x = left;
  const y = top;
  const w = width;
  const h = height;
  return [
    `M ${x + w / 2} ${y + h * 0.35}`,
    `C ${x + w / 2} ${y + h * 0.1}, ${x} ${y + h * 0.1}, ${x} ${y + h * 0.35}`,
    `C ${x} ${y + h * 0.6}, ${x + w / 2} ${y + h * 0.85}, ${x + w / 2} ${y + h}`,
    `C ${x + w / 2} ${y + h * 0.85}, ${x + w} ${y + h * 0.6}, ${x + w} ${y + h * 0.35}`,
    `C ${x + w} ${y + h * 0.1}, ${x + w / 2} ${y + h * 0.1}, ${x + w / 2} ${y + h * 0.35}`,
    'Z',
  ].join(' ');
}

function cloudPath(left: number, top: number, width: number, height: number) {
  const x = left;
  const y = top;
  const w = width;
  const h = height;
  return [
    `M ${x + w * 0.25} ${y + h * 0.55}`,
    `C ${x + w * 0.1} ${y + h * 0.55}, ${x + w * 0.05} ${y + h * 0.35}, ${x + w * 0.22} ${y + h * 0.3}`,
    `C ${x + w * 0.25} ${y + h * 0.12}, ${x + w * 0.45} ${y + h * 0.1}, ${x + w * 0.52} ${y + h * 0.25}`,
    `C ${x + w * 0.62} ${y + h * 0.08}, ${x + w * 0.85} ${y + h * 0.15}, ${x + w * 0.82} ${y + h * 0.35}`,
    `C ${x + w * 0.98} ${y + h * 0.38}, ${x + w * 0.95} ${y + h * 0.62}, ${x + w * 0.78} ${y + h * 0.6}`,
    `C ${x + w * 0.75} ${y + h * 0.78}, ${x + w * 0.5} ${y + h * 0.8}, ${x + w * 0.4} ${y + h * 0.65}`,
    `C ${x + w * 0.28} ${y + h * 0.78}, ${x + w * 0.12} ${y + h * 0.7}, ${x + w * 0.25} ${y + h * 0.55}`,
    'Z',
  ].join(' ');
}

export type GeoRender =
  | { mode: 'rect'; x: number; y: number; w: number; h: number; rx?: number }
  | { mode: 'ellipse'; cx: number; cy: number; rx: number; ry: number }
  | { mode: 'polygon'; points: Point[] }
  | { mode: 'path'; d: string }
  | { mode: 'group'; parts: GeoRender[] };

export function geoRender(kind: GeoKind, x: number, y: number, w: number, h: number): GeoRender {
  const { left, top, width, height } = bounds(x, y, w, h);
  const cx = left + width / 2;
  const cy = top + height / 2;
  const rx = width / 2;
  const ry = height / 2;

  switch (kind) {
    case 'rect':
    case 'xbox':
    case 'check':
      return { mode: 'rect', x: left, y: top, w: width, h: height, rx: 4 };
    case 'ellipse':
    case 'oval':
      return {
        mode: 'ellipse',
        cx,
        cy,
        rx: kind === 'oval' ? rx : Math.min(rx, ry),
        ry: kind === 'oval' ? ry : Math.min(rx, ry),
      };
    case 'triangle':
      return {
        mode: 'polygon',
        points: [
          { x: cx, y: top },
          { x: left + width, y: top + height },
          { x: left, y: top + height },
        ],
      };
    case 'diamond':
      return {
        mode: 'polygon',
        points: [
          { x: cx, y: top },
          { x: left + width, y: cy },
          { x: cx, y: top + height },
          { x: left, y: cy },
        ],
      };
    case 'hexagon':
      return { mode: 'polygon', points: polygonRegular(cx, cy, rx, ry, 6, 0) };
    case 'parallelogram':
      return {
        mode: 'polygon',
        points: [
          { x: left + width * 0.22, y: top },
          { x: left + width, y: top },
          { x: left + width * 0.78, y: top + height },
          { x: left, y: top + height },
        ],
      };
    case 'star':
      return { mode: 'polygon', points: starPoints(cx, cy, rx, ry, 5) };
    case 'heart':
      return { mode: 'path', d: heartPath(left, top, width, height) };
    case 'cloud':
      return { mode: 'path', d: cloudPath(left, top, width, height) };
    case 'arrowRight':
      return {
        mode: 'polygon',
        points: [
          { x: left, y: top + height * 0.28 },
          { x: left + width * 0.55, y: top + height * 0.28 },
          { x: left + width * 0.55, y: top },
          { x: left + width, y: cy },
          { x: left + width * 0.55, y: top + height },
          { x: left + width * 0.55, y: top + height * 0.72 },
          { x: left, y: top + height * 0.72 },
        ],
      };
    case 'arrowLeft':
      return {
        mode: 'polygon',
        points: [
          { x: left + width, y: top + height * 0.28 },
          { x: left + width * 0.45, y: top + height * 0.28 },
          { x: left + width * 0.45, y: top },
          { x: left, y: cy },
          { x: left + width * 0.45, y: top + height },
          { x: left + width * 0.45, y: top + height * 0.72 },
          { x: left + width, y: top + height * 0.72 },
        ],
      };
    case 'arrowUp':
      return {
        mode: 'polygon',
        points: [
          { x: left + width * 0.28, y: top + height },
          { x: left + width * 0.28, y: top + height * 0.45 },
          { x: left, y: top + height * 0.45 },
          { x: cx, y: top },
          { x: left + width, y: top + height * 0.45 },
          { x: left + width * 0.72, y: top + height * 0.45 },
          { x: left + width * 0.72, y: top + height },
        ],
      };
    case 'arrowDown':
      return {
        mode: 'polygon',
        points: [
          { x: left + width * 0.28, y: top },
          { x: left + width * 0.28, y: top + height * 0.55 },
          { x: left, y: top + height * 0.55 },
          { x: cx, y: top + height },
          { x: left + width, y: top + height * 0.55 },
          { x: left + width * 0.72, y: top + height * 0.55 },
          { x: left + width * 0.72, y: top },
        ],
      };
    default:
      return { mode: 'rect', x: left, y: top, w: width, h: height };
  }
}

export function renderGeoExtras(
  kind: GeoKind,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): GeoRender[] {
  const { left, top, width, height } = bounds(x, y, w, h);
  if (kind === 'xbox') {
    return [
      {
        mode: 'path',
        d: `M ${left + width * 0.25} ${top + height * 0.25} L ${left + width * 0.75} ${top + height * 0.75} M ${left + width * 0.75} ${top + height * 0.25} L ${left + width * 0.25} ${top + height * 0.75}`,
      },
    ];
  }
  if (kind === 'check') {
    return [
      {
        mode: 'path',
        d: `M ${left + width * 0.22} ${top + height * 0.52} L ${left + width * 0.42} ${top + height * 0.72} L ${left + width * 0.78} ${top + height * 0.28}`,
      },
    ];
  }
  void color;
  return [];
}
