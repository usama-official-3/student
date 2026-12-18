import { jsPDF } from 'jspdf';
import { arrowHeadPoints, geoRender, renderGeoExtras, type GeoRender } from './shapeGeometry';
import {
  parseBoardDocument,
  type BoardDocument,
  type BoardShape,
  type FillStyle,
  type StrokeDash,
} from './types';

/** Editable board package students can re-open in STUDENTOS. */
export type SosBoardFile = {
  format: 'studentos.board';
  formatVersion: 1;
  exportedAt: string;
  title: string;
  watermark: 'STUDENTOS';
  document: BoardDocument;
};

const PAD = 48;
const MAX_EXPORT_EDGE = 2400;

function dashCanvas(dash?: StrokeDash): number[] {
  if (!dash || dash === 'solid') return [];
  if (dash === 'dashed') return [8, 6];
  return [2, 6];
}

function shapeBounds(shape: BoardShape): { x1: number; y1: number; x2: number; y2: number } {
  if (shape.type === 'path') {
    const xs = shape.points.map((p) => p.x);
    const ys = shape.points.map((p) => p.y);
    const pad = (shape.size ?? 3) + 4;
    return {
      x1: Math.min(...xs) - pad,
      y1: Math.min(...ys) - pad,
      x2: Math.max(...xs) + pad,
      y2: Math.max(...ys) + pad,
    };
  }
  if (shape.type === 'line' || shape.type === 'arrow') {
    const pad = (shape.size ?? 2.5) + 10;
    return {
      x1: Math.min(shape.x1, shape.x2) - pad,
      y1: Math.min(shape.y1, shape.y2) - pad,
      x2: Math.max(shape.x1, shape.x2) + pad,
      y2: Math.max(shape.y1, shape.y2) + pad,
    };
  }
  if (shape.type === 'text') {
    const lines = (shape.text || ' ').split('\n');
    const fs = shape.fontSize || 22;
    const w = Math.max(...lines.map((l) => l.length), 4) * fs * 0.58;
    const h = Math.max(lines.length, 1) * fs * 1.3;
    return { x1: shape.x, y1: shape.y, x2: shape.x + w, y2: shape.y + h };
  }
  if (shape.type === 'note' || shape.type === 'image' || shape.type === 'geo') {
    const x1 = Math.min(shape.x, shape.x + shape.w);
    const y1 = Math.min(shape.y, shape.y + shape.h);
    const x2 = Math.max(shape.x, shape.x + shape.w);
    const y2 = Math.max(shape.y, shape.y + shape.h);
    return { x1, y1, x2, y2 };
  }
  return { x1: 0, y1: 0, x2: 800, y2: 600 };
}

export function documentContentBounds(doc: BoardDocument) {
  if (!doc.shapes.length) {
    return { x: 0, y: 0, w: 960, h: 640 };
  }
  let x1 = Infinity;
  let y1 = Infinity;
  let x2 = -Infinity;
  let y2 = -Infinity;
  for (const s of doc.shapes) {
    const b = shapeBounds(s);
    x1 = Math.min(x1, b.x1);
    y1 = Math.min(y1, b.y1);
    x2 = Math.max(x2, b.x2);
    y2 = Math.max(y2, b.y2);
  }
  return {
    x: x1 - PAD,
    y: y1 - PAD,
    w: Math.max(320, x2 - x1 + PAD * 2),
    h: Math.max(240, y2 - y1 + PAD * 2),
  };
}

function hatchPattern(ctx: CanvasRenderingContext2D, color: string): CanvasPattern | string {
  const tile = document.createElement('canvas');
  tile.width = 8;
  tile.height = 8;
  const t = tile.getContext('2d');
  if (!t) return color;
  t.strokeStyle = color;
  t.globalAlpha = 0.55;
  t.lineWidth = 1.2;
  t.beginPath();
  t.moveTo(0, 8);
  t.lineTo(8, 0);
  t.stroke();
  return ctx.createPattern(tile, 'repeat') ?? color;
}

function paintGeo(
  ctx: CanvasRenderingContext2D,
  render: GeoRender,
  color: string,
  strokeWidth: number,
  dash: number[],
  fill: FillStyle | undefined,
) {
  if (render.mode === 'group') {
    for (const part of render.parts) {
      paintGeo(ctx, part, color, strokeWidth, dash, fill);
    }
    return;
  }

  const begin = () => {
    if (render.mode === 'rect') {
      const r = render.rx ?? 0;
      ctx.beginPath();
      if (r > 0 && 'roundRect' in ctx && typeof ctx.roundRect === 'function') {
        ctx.roundRect(render.x, render.y, render.w, render.h, r);
      } else {
        ctx.rect(render.x, render.y, render.w, render.h);
      }
      return null;
    }
    if (render.mode === 'ellipse') {
      ctx.beginPath();
      ctx.ellipse(render.cx, render.cy, render.rx, render.ry, 0, 0, Math.PI * 2);
      return null;
    }
    if (render.mode === 'polygon') {
      ctx.beginPath();
      render.points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      return null;
    }
    return new Path2D(render.d);
  };

  const path2d = begin();
  const mode = fill ?? 'none';
  if (mode !== 'none') {
    ctx.save();
    if (mode === 'semi') ctx.globalAlpha *= 0.18;
    else if (mode === 'solid') ctx.globalAlpha *= 0.88;
    ctx.fillStyle = mode === 'hatch' ? hatchPattern(ctx, color) : color;
    if (path2d) ctx.fill(path2d);
    else ctx.fill();
    ctx.restore();
  }

  ctx.strokeStyle = color;
  ctx.lineWidth = strokeWidth;
  ctx.setLineDash(dash);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (path2d) ctx.stroke(path2d);
  else ctx.stroke();
}

async function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function paintShape(ctx: CanvasRenderingContext2D, shape: BoardShape) {
  if (shape.type === 'path') {
    if (shape.points.length < 2) return;
    ctx.save();
    ctx.globalAlpha = shape.opacity ?? 1;
    ctx.strokeStyle = shape.color;
    ctx.lineWidth = shape.size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash(dashCanvas(shape.dash));
    ctx.beginPath();
    shape.points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (shape.type === 'line' || shape.type === 'arrow') {
    ctx.save();
    ctx.globalAlpha = shape.opacity ?? 1;
    ctx.strokeStyle = shape.color;
    ctx.fillStyle = shape.color;
    ctx.lineWidth = shape.size;
    ctx.lineCap = 'round';
    ctx.setLineDash(dashCanvas(shape.dash));
    ctx.beginPath();
    ctx.moveTo(shape.x1, shape.y1);
    ctx.lineTo(shape.x2, shape.y2);
    ctx.stroke();
    if (shape.type === 'arrow') {
      const head = arrowHeadPoints(shape.x1, shape.y1, shape.x2, shape.y2, Math.max(10, shape.size * 4));
      ctx.setLineDash([]);
      ctx.beginPath();
      head.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (shape.type === 'geo') {
    ctx.save();
    ctx.globalAlpha = shape.opacity ?? 1;
    const render = geoRender(shape.kind, shape.x, shape.y, shape.w, shape.h);
    paintGeo(
      ctx,
      render,
      shape.color,
      shape.strokeWidth ?? 2.5,
      dashCanvas(shape.dash),
      shape.fill,
    );
    for (const extra of renderGeoExtras(shape.kind, shape.x, shape.y, shape.w, shape.h, shape.color)) {
      paintGeo(ctx, extra, shape.color, shape.strokeWidth ?? 2.5, dashCanvas(shape.dash), 'none');
    }
    ctx.restore();
    return;
  }

  if (shape.type === 'text') {
    ctx.save();
    ctx.globalAlpha = shape.opacity ?? 1;
    const fmt = shape.format ?? {};
    const fs = shape.fontSize || 22;
    const weight = fmt.bold ? '700' : '650';
    const style = fmt.italic ? 'italic' : 'normal';
    ctx.font = `${style} ${weight} ${fs}px system-ui, Segoe UI, sans-serif`;
    ctx.fillStyle = shape.color;
    ctx.textAlign = shape.align ?? 'left';
    ctx.textBaseline = 'top';
    const lines = (shape.text || '').split('\n');
    lines.forEach((line, i) => {
      const label = fmt.bulletList ? `• ${line}` : line;
      const y = shape.y + i * fs * 1.25;
      if (fmt.highlight) {
        const w = ctx.measureText(label).width;
        ctx.save();
        ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
        const x =
          (shape.align ?? 'left') === 'center'
            ? shape.x - w / 2
            : (shape.align ?? 'left') === 'right'
              ? shape.x - w
              : shape.x;
        ctx.fillRect(x - 2, y - 1, w + 4, fs * 1.15);
        ctx.restore();
      }
      ctx.fillText(label, shape.x, y);
      if (fmt.underline) {
        const w = ctx.measureText(label).width;
        const x =
          (shape.align ?? 'left') === 'center'
            ? shape.x - w / 2
            : (shape.align ?? 'left') === 'right'
              ? shape.x - w
              : shape.x;
        ctx.beginPath();
        ctx.strokeStyle = shape.color;
        ctx.lineWidth = Math.max(1, fs / 16);
        ctx.moveTo(x, y + fs);
        ctx.lineTo(x + w, y + fs);
        ctx.stroke();
      }
    });
    ctx.restore();
    return;
  }

  if (shape.type === 'note') {
    ctx.save();
    ctx.fillStyle = shape.color;
    ctx.fillRect(shape.x, shape.y, shape.w, shape.h);
    ctx.fillStyle = '#0f172a';
    ctx.font = '500 14px system-ui, Segoe UI, sans-serif';
    ctx.textBaseline = 'top';
    const lines = (shape.text || 'Sticky note').split('\n');
    lines.forEach((line, i) => {
      ctx.fillText(line, shape.x + 10, shape.y + 10 + i * 18, shape.w - 20);
    });
    ctx.restore();
    return;
  }

  if (shape.type === 'image') {
    const img = await loadImage(shape.src);
    ctx.save();
    if (img) {
      ctx.drawImage(img, shape.x, shape.y, shape.w, shape.h);
    } else {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(shape.x, shape.y, shape.w, shape.h);
      ctx.fillStyle = '#64748b';
      ctx.font = '12px system-ui';
      ctx.fillText(shape.name ?? 'Image', shape.x + 8, shape.y + 20);
    }
    ctx.restore();
  }
}

function drawWatermark(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Small corner mark only — no large center watermark.
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#64748b';
  ctx.font = '600 11px system-ui, Segoe UI, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText('STUDENTOS Boards', w - 12, h - 10);
  ctx.restore();
}

/** Rasterize the board content (fitted, with STUDENTOS watermark). */
export async function renderBoardCanvas(
  doc: BoardDocument,
  opts?: { watermark?: boolean },
): Promise<HTMLCanvasElement> {
  const bounds = documentContentBounds(doc);
  const scale = Math.min(1, MAX_EXPORT_EDGE / Math.max(bounds.w, bounds.h));
  const w = Math.ceil(bounds.w * scale);
  const h = Math.ceil(bounds.h * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not create canvas');

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, h);
  ctx.scale(scale, scale);
  ctx.translate(-bounds.x, -bounds.y);

  for (const shape of doc.shapes) {
    await paintShape(ctx, shape);
  }

  // Watermark in screen space
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (opts?.watermark !== false) {
    drawWatermark(ctx, w, h);
  }
  return canvas;
}

function safeFilename(title: string, ext: string) {
  const base = title.trim().replace(/[^\w\-]+/g, '_').replace(/_+/g, '_').slice(0, 60) || 'board';
  return `${base}.${ext}`;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function buildSosBoardFile(title: string, document: BoardDocument): SosBoardFile {
  return {
    format: 'studentos.board',
    formatVersion: 1,
    exportedAt: new Date().toISOString(),
    title: title.trim() || 'Untitled board',
    watermark: 'STUDENTOS',
    document: parseBoardDocument(document),
  };
}

export function downloadEditableBoard(title: string, document: BoardDocument) {
  const payload = buildSosBoardFile(title, document);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  triggerDownload(blob, safeFilename(payload.title, 'sosboard'));
}

export function parseSosBoardFile(raw: unknown): { title: string; document: BoardDocument } {
  if (!raw || typeof raw !== 'object') throw new Error('Invalid board file');
  const data = raw as Partial<SosBoardFile> & { documentJson?: unknown };
  if (data.format === 'studentos.board' && data.document) {
    return {
      title: String(data.title || 'Imported board'),
      document: parseBoardDocument(data.document),
    };
  }
  // Plain BoardDocument or API-shaped JSON
  if ('version' in data && 'shapes' in data) {
    return { title: 'Imported board', document: parseBoardDocument(data) };
  }
  if (data.documentJson) {
    return {
      title: String(data.title || 'Imported board'),
      document: parseBoardDocument(data.documentJson),
    };
  }
  throw new Error('Not a STUDENTOS board file');
}

export type BoardPdfOptions = {
  /** When set, only these shapes are rendered (selection export). */
  shapeIds?: string[];
};

function filterDocument(document: BoardDocument, shapeIds?: string[]): BoardDocument {
  if (!shapeIds?.length) return document;
  const want = new Set(shapeIds);
  const shapes = document.shapes.filter((s) => want.has(s.id));
  if (!shapes.length) throw new Error('Nothing selected to export');
  return { ...document, shapes };
}

/**
 * PDF page sized to the work (or selection) so content fills the page with
 * a tight fit — not a fixed A4 with huge empty margins.
 */
export async function downloadBoardPdf(
  title: string,
  document: BoardDocument,
  opts?: BoardPdfOptions,
) {
  const filtered = filterDocument(document, opts?.shapeIds);
  // No canvas watermark — one small mark is drawn once on the PDF page footer.
  const canvas = await renderBoardCanvas(filtered, { watermark: false });
  const img = canvas.toDataURL('image/jpeg', 0.92);

  const margin = 28;
  const headerH = 26;
  const footerH = 20;
  const maxEdge = 842; // ~A4 long edge in pt
  const aspect = canvas.width / Math.max(canvas.height, 1);

  let drawW: number;
  let drawH: number;
  if (aspect >= 1) {
    drawW = maxEdge - margin * 2;
    drawH = drawW / aspect;
  } else {
    drawH = maxEdge - margin * 2 - headerH - footerH;
    drawW = drawH * aspect;
  }

  const pageW = drawW + margin * 2;
  const pageH = drawH + margin * 2 + headerH + footerH;
  const pdf = new jsPDF({
    orientation: pageW >= pageH ? 'landscape' : 'portrait',
    unit: 'pt',
    format: [pageW, pageH],
  });

  const label = title.trim() || 'Board';
  const suffix = opts?.shapeIds?.length ? ' (selection)' : '';

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.setTextColor(15, 23, 42);
  pdf.text(`${label}${suffix}`, margin, margin + 12);

  pdf.addImage(img, 'JPEG', margin, margin + headerH, drawW, drawH);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8);
  pdf.setTextColor(148, 163, 184);
  pdf.text('STUDENTOS Boards', pageW - margin, pageH - 10, { align: 'right' });

  pdf.save(safeFilename(opts?.shapeIds?.length ? `${label}-selection` : label, 'pdf'));
}
