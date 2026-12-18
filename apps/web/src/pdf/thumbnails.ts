import * as pdfjs from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;

const cache = new Map<string, string>();

function cacheKey(file: File, pageIndex: number, width: number, rotate: number) {
  return `${file.name}:${file.size}:${file.lastModified}:p${pageIndex}:w${width}:r${rotate}`;
}

export async function renderPdfPageThumb(
  file: File,
  pageIndex: number,
  targetWidth = 180,
  extraRotate = 0,
): Promise<string> {
  const key = cacheKey(file, pageIndex, targetWidth, extraRotate);
  const hit = cache.get(key);
  if (hit) return hit;

  const buffer = await file.arrayBuffer();
  const data = new Uint8Array(buffer.slice(0));
  const task = pdfjs.getDocument({ data });
  const pdf = await task.promise;
  try {
    const page = await pdf.getPage(pageIndex + 1);
    const base = page.getViewport({ scale: 1, rotation: extraRotate });
    const scale = targetWidth / Math.max(base.width, 1);
    const viewport = page.getViewport({ scale, rotation: extraRotate });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.ceil(viewport.width));
    canvas.height = Math.max(1, Math.ceil(viewport.height));
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    const url = canvas.toDataURL('image/jpeg', 0.82);
    cache.set(key, url);
    return url;
  } finally {
    pdf.cleanup();
  }
}

export async function renderPdfPageThumbs(
  file: File,
  pageCount: number,
  targetWidth = 160,
  extraRotate = 0,
  maxPages = 40,
): Promise<string[]> {
  const limit = Math.min(pageCount, maxPages);
  const out: string[] = [];
  for (let i = 0; i < limit; i += 1) {
    out.push(await renderPdfPageThumb(file, i, targetWidth, extraRotate));
  }
  return out;
}

export function clearThumbCache() {
  cache.clear();
}

export async function renderPdfPagesAsImages(
  file: File,
  quality: number,
  scale: number,
  maxPages = 40,
): Promise<{ width: number; height: number; jpeg: Uint8Array }[]> {
  const pages = await renderPdfPagesToBlobs(file, {
    format: 'jpeg',
    quality,
    scale,
    maxPages,
  });
  return pages.map((p) => ({
    width: p.width,
    height: p.height,
    jpeg: p.bytes,
  }));
}

export type RenderPageImageOpts = {
  format?: 'jpeg' | 'png';
  quality?: number;
  scale?: number;
  maxPages?: number;
};

export async function renderPdfPagesToBlobs(
  file: File,
  opts: RenderPageImageOpts = {},
): Promise<{ width: number; height: number; bytes: Uint8Array; mime: string; ext: string }[]> {
  const format = opts.format ?? 'jpeg';
  const quality = opts.quality ?? 0.85;
  const scale = opts.scale ?? 1.5;
  const maxPages = opts.maxPages ?? 40;

  const buffer = await file.arrayBuffer();
  const data = new Uint8Array(buffer.slice(0));
  const pdf = await pdfjs.getDocument({ data }).promise;
  const count = Math.min(pdf.numPages, maxPages);
  const pages: { width: number; height: number; bytes: Uint8Array; mime: string; ext: string }[] =
    [];
  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  const ext = format === 'png' ? 'png' : 'jpg';
  try {
    for (let i = 1; i <= count; i += 1) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.ceil(viewport.width));
      canvas.height = Math.max(1, Math.ceil(viewport.height));
      const ctx = canvas.getContext('2d', { alpha: format === 'png' });
      if (!ctx) throw new Error('Canvas unavailable');
      if (format === 'jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('encode failed'))),
          mime,
          format === 'jpeg' ? quality : undefined,
        );
      });
      pages.push({
        width: canvas.width,
        height: canvas.height,
        bytes: new Uint8Array(await blob.arrayBuffer()),
        mime,
        ext,
      });
    }
  } finally {
    pdf.cleanup();
  }
  return pages;
}

type ExtractedImage = {
  name: string;
  bytes: Uint8Array;
  width: number;
  height: number;
};

/** Pull embedded raster images from a PDF (figures/diagrams), free on-device. */
export async function extractEmbeddedImagesFromPdf(
  file: File,
  maxPages = 40,
  maxImages = 60,
): Promise<ExtractedImage[]> {
  const buffer = await file.arrayBuffer();
  const data = new Uint8Array(buffer.slice(0));
  const pdf = await pdfjs.getDocument({ data }).promise;
  const pageLimit = Math.min(pdf.numPages, maxPages);
  const out: ExtractedImage[] = [];
  const seen = new Set<string>();

  try {
    for (let p = 1; p <= pageLimit && out.length < maxImages; p += 1) {
      const page = await pdf.getPage(p);
      const ops = await page.getOperatorList();
      const paintOps = new Set(
        [
          pdfjs.OPS.paintImageXObject,
          pdfjs.OPS.paintInlineImageXObject,
          pdfjs.OPS.paintImageXObjectRepeat,
        ].filter((n) => typeof n === 'number'),
      );

      for (let i = 0; i < ops.fnArray.length && out.length < maxImages; i += 1) {
        if (!paintOps.has(ops.fnArray[i]!)) continue;
        const args = ops.argsArray[i];
        const name = typeof args?.[0] === 'string' ? args[0] : null;
        if (!name) continue;

        type PdfImageObj = {
          width: number;
          height: number;
          data?: Uint8ClampedArray | Uint8Array;
          kind?: number;
        };
        type ObjStore = {
          has?: (n: string) => boolean;
          get: (n: string, cb: (v: PdfImageObj | null) => void) => void;
        };

        const img = await new Promise<PdfImageObj | null>((resolve) => {
          try {
            const objs = page.objs as ObjStore;
            if (typeof objs.has === 'function') {
              if (!objs.has(name)) {
                const common = (pdf as { commonObjs?: ObjStore }).commonObjs;
                if (common?.has?.(name)) {
                  common.get(name, resolve);
                  return;
                }
                resolve(null);
                return;
              }
            }
            objs.get(name, (v) => resolve(v));
          } catch {
            resolve(null);
          }
        });
        if (!img || !img.width || !img.height) continue;

        const key = `${name}:${img.width}x${img.height}:${img.data?.length ?? 0}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const encoded = await imageObjToJpeg(img);
        if (!encoded) continue;
        out.push({
          name: `page${String(p).padStart(2, '0')}-img${String(out.length + 1).padStart(2, '0')}.jpg`,
          bytes: encoded,
          width: img.width,
          height: img.height,
        });
      }
    }
  } finally {
    pdf.cleanup();
  }
  return out;
}

async function imageObjToJpeg(img: {
  width: number;
  height: number;
  data?: Uint8ClampedArray | Uint8Array;
  kind?: number;
}): Promise<Uint8Array | null> {
  if (!img.data || img.width < 8 || img.height < 8) return null;
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const data = img.data;
  const rgba = new Uint8ClampedArray(img.width * img.height * 4);
  const comps = Math.floor(data.length / (img.width * img.height));

  if (comps >= 4) {
    rgba.set(data.subarray(0, rgba.length));
  } else if (comps === 3) {
    for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
      rgba[i] = data[j]!;
      rgba[i + 1] = data[j + 1]!;
      rgba[i + 2] = data[j + 2]!;
      rgba[i + 3] = 255;
    }
  } else if (comps === 1) {
    for (let i = 0, j = 0; i < rgba.length; i += 4, j += 1) {
      const v = data[j]!;
      rgba[i] = v;
      rgba[i + 1] = v;
      rgba[i + 2] = v;
      rgba[i + 3] = 255;
    }
  } else {
    return null;
  }

  ctx.putImageData(new ImageData(rgba, img.width, img.height), 0, 0);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.9),
  );
  if (!blob) return null;
  return new Uint8Array(await blob.arrayBuffer());
}
