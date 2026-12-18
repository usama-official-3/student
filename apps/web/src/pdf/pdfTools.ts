import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { PDF_MAX_BYTES, PDF_MAX_IMAGE_FILES, PDF_MAX_MERGE_FILES } from './constants';

export class PdfToolError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PdfToolError';
  }
}

function assertSize(file: File) {
  if (file.size > PDF_MAX_BYTES) {
    throw new PdfToolError(
      `"${file.name}" is too large (${formatBytes(file.size)}). Max ${formatBytes(PDF_MAX_BYTES)} per file.`,
    );
  }
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function readFile(file: File): Promise<ArrayBuffer> {
  assertSize(file);
  return file.arrayBuffer();
}

export async function getPdfPageCount(file: File): Promise<number> {
  const bytes = await readFile(file);
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: false });
  return doc.getPageCount();
}

export async function mergePdfs(files: File[]): Promise<Uint8Array> {
  if (files.length < 2) throw new PdfToolError('Add at least 2 PDF files to merge.');
  if (files.length > PDF_MAX_MERGE_FILES) {
    throw new PdfToolError(`You can merge up to ${PDF_MAX_MERGE_FILES} files at once.`);
  }

  const out = await PDFDocument.create();
  for (const file of files) {
    if (file.type && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      throw new PdfToolError(`"${file.name}" is not a PDF.`);
    }
    const src = await PDFDocument.load(await readFile(file));
    const pages = await out.copyPages(src, src.getPageIndices());
    for (const page of pages) out.addPage(page);
  }
  return out.save({ useObjectStreams: true });
}

export type PageRange = { from: number; to: number }; // 1-based inclusive

export async function splitPdf(
  file: File,
  ranges?: PageRange[],
): Promise<{ name: string; bytes: Uint8Array }[]> {
  const src = await PDFDocument.load(await readFile(file));
  const count = src.getPageCount();
  if (count < 1) throw new PdfToolError('This PDF has no pages.');
  if (count > 80) {
    throw new PdfToolError('Split supports up to 80 pages in the free browser tools. Split a smaller file.');
  }

  const base = file.name.replace(/\.pdf$/i, '') || 'page';
  const effective: PageRange[] =
    ranges && ranges.length > 0
      ? ranges
      : Array.from({ length: count }, (_, i) => ({ from: i + 1, to: i + 1 }));

  const results: { name: string; bytes: Uint8Array }[] = [];
  for (let r = 0; r < effective.length; r += 1) {
    const range = effective[r]!;
    if (range.from < 1 || range.to > count || range.from > range.to) {
      throw new PdfToolError(`Invalid range ${range.from}–${range.to}.`);
    }
    const indices = Array.from({ length: range.to - range.from + 1 }, (_, i) => range.from - 1 + i);
    const doc = await PDFDocument.create();
    const pages = await doc.copyPages(src, indices);
    for (const page of pages) doc.addPage(page);
    const label =
      range.from === range.to
        ? `${base}-p${String(range.from).padStart(2, '0')}.pdf`
        : `${base}-p${range.from}-${range.to}.pdf`;
    results.push({
      name: label,
      bytes: await doc.save({ useObjectStreams: true }),
    });
  }
  return results;
}

export async function rotatePdf(
  file: File,
  angle: 90 | 180 | 270,
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(await readFile(file));
  for (const page of doc.getPages()) {
    const current = page.getRotation().angle;
    page.setRotation(degrees((current + angle) % 360));
  }
  return doc.save({ useObjectStreams: true });
}

export async function organizePdf(
  file: File,
  pageOrder: number[],
): Promise<Uint8Array> {
  const src = await PDFDocument.load(await readFile(file));
  const count = src.getPageCount();
  if (pageOrder.length === 0) throw new PdfToolError('Keep at least one page.');
  for (const idx of pageOrder) {
    if (idx < 0 || idx >= count) throw new PdfToolError('Invalid page selection.');
  }
  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, pageOrder);
  for (const page of pages) out.addPage(page);
  return out.save({ useObjectStreams: true });
}

async function embedImage(doc: PDFDocument, file: File) {
  const bytes = new Uint8Array(await readFile(file));
  const name = file.name.toLowerCase();
  const type = file.type;
  if (type === 'image/png' || name.endsWith('.png')) {
    return { image: await doc.embedPng(bytes), kind: 'png' as const };
  }
  if (
    type === 'image/jpeg' ||
    type === 'image/jpg' ||
    name.endsWith('.jpg') ||
    name.endsWith('.jpeg')
  ) {
    return { image: await doc.embedJpg(bytes), kind: 'jpg' as const };
  }
  // webp / others → draw to canvas → jpeg
  const bitmap = await createImageBitmap(
    new Blob([toArrayBuffer(bytes)], { type: type || 'image/*' }),
  );
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new PdfToolError('Could not process image.');
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const jpegBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/jpeg', 0.88);
  });
  const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
  return { image: await doc.embedJpg(jpegBytes), kind: 'jpg' as const };
}

export async function imagesToPdf(files: File[]): Promise<Uint8Array> {
  if (files.length === 0) throw new PdfToolError('Add at least one image.');
  if (files.length > PDF_MAX_IMAGE_FILES) {
    throw new PdfToolError(`You can add up to ${PDF_MAX_IMAGE_FILES} images.`);
  }
  const doc = await PDFDocument.create();
  for (const file of files) {
    const { image } = await embedImage(doc, file);
    const page = doc.addPage([image.width, image.height]);
    page.drawImage(image, {
      x: 0,
      y: 0,
      width: image.width,
      height: image.height,
    });
  }
  return doc.save({ useObjectStreams: true });
}

export type CompressLevel = 'less' | 'recommended' | 'extreme';

/** Free compress: light rebuild, or rasterize pages for stronger reduction. */
export async function compressPdf(
  file: File,
  level: CompressLevel = 'recommended',
): Promise<{ bytes: Uint8Array; before: number; after: number }> {
  const input = await readFile(file);
  const before = input.byteLength;

  if (level === 'less') {
    const src = await PDFDocument.load(input);
    const out = await PDFDocument.create();
    const pages = await out.copyPages(src, src.getPageIndices());
    for (const page of pages) out.addPage(page);
    out.setProducer('STUDENTOS');
    out.setCreator('STUDENTOS PDF Tools');
    const bytes = await out.save({ useObjectStreams: true, addDefaultPage: false });
    return { bytes, before, after: bytes.byteLength };
  }

  const { renderPdfPagesAsImages } = await import('./thumbnails.js');
  const quality = level === 'extreme' ? 0.45 : 0.72;
  const scale = level === 'extreme' ? 1.1 : 1.45;
  const rasters = await renderPdfPagesAsImages(file, quality, scale, 40);
  if (rasters.length === 0) throw new PdfToolError('No pages to compress.');

  const out = await PDFDocument.create();
  for (const page of rasters) {
    const image = await out.embedJpg(page.jpeg);
    const pdfPage = out.addPage([page.width, page.height]);
    pdfPage.drawImage(image, { x: 0, y: 0, width: page.width, height: page.height });
  }
  out.setProducer('STUDENTOS');
  out.setCreator('STUDENTOS PDF Tools');
  const bytes = await out.save({ useObjectStreams: true, addDefaultPage: false });
  return { bytes, before, after: bytes.byteLength };
}

export type ImagePdfOptions = {
  orientation: 'portrait' | 'landscape';
  pageSize: 'fit' | 'a4' | 'letter';
  margin: 'none' | 'small' | 'big';
};

const PAGE_SIZES = {
  a4: { w: 595.28, h: 841.89 },
  letter: { w: 612, h: 792 },
} as const;

export async function imagesToPdfWithOptions(
  files: File[],
  options: ImagePdfOptions,
): Promise<Uint8Array> {
  if (files.length === 0) throw new PdfToolError('Add at least one image.');
  if (files.length > PDF_MAX_IMAGE_FILES) {
    throw new PdfToolError(`You can add up to ${PDF_MAX_IMAGE_FILES} images.`);
  }

  const margin =
    options.margin === 'none' ? 0 : options.margin === 'small' ? 24 : 48;
  const doc = await PDFDocument.create();

  for (const file of files) {
    const { image } = await embedImage(doc, file);
    const { pageW, pageH } = resolveImagePageSize(image.width, image.height, options, margin);
    const page = doc.addPage([pageW, pageH]);
    const maxW = Math.max(1, pageW - margin * 2);
    const maxH = Math.max(1, pageH - margin * 2);
    const fitScale = Math.min(maxW / image.width, maxH / image.height);
    const drawW = image.width * fitScale;
    const drawH = image.height * fitScale;
    page.drawImage(image, {
      x: (pageW - drawW) / 2,
      y: (pageH - drawH) / 2,
      width: drawW,
      height: drawH,
    });
  }
  doc.setProducer('STUDENTOS');
  doc.setCreator('STUDENTOS PDF Tools');
  return doc.save({ useObjectStreams: true, addDefaultPage: false });
}

/** Resolve PDF page dimensions from image + page options (points). */
export function resolveImagePageSize(
  imageW: number,
  imageH: number,
  options: ImagePdfOptions,
  margin = 0,
): { pageW: number; pageH: number } {
  if (options.pageSize === 'fit') {
    let w = Math.max(1, imageW);
    let h = Math.max(1, imageH);
    const imageIsLandscape = w >= h;
    // Orientation forces the page box shape; image is letterboxed inside.
    if (options.orientation === 'landscape' && !imageIsLandscape) {
      const t = w;
      w = h;
      h = t;
    } else if (options.orientation === 'portrait' && imageIsLandscape) {
      const t = w;
      w = h;
      h = t;
    }
    return { pageW: w + margin * 2, pageH: h + margin * 2 };
  }
  const size = PAGE_SIZES[options.pageSize];
  const portrait = options.orientation === 'portrait';
  return {
    pageW: (portrait ? size.w : size.h) as number,
    pageH: (portrait ? size.h : size.w) as number,
  };
}

export type PdfExportFormat = 'jpeg' | 'png';
export type PdfExportQuality = 'good' | 'high';

/** Export each PDF page as JPG/PNG — free, on-device. */
export async function pdfToImageFiles(
  file: File,
  format: PdfExportFormat = 'jpeg',
  quality: PdfExportQuality = 'high',
): Promise<{ name: string; bytes: Uint8Array }[]> {
  const { renderPdfPagesToBlobs } = await import('./thumbnails.js');
  const scale = quality === 'high' ? 2 : 1.35;
  const q = quality === 'high' ? 0.92 : 0.78;
  const pages = await renderPdfPagesToBlobs(file, {
    format,
    quality: q,
    scale,
    maxPages: 40,
  });
  if (pages.length === 0) throw new PdfToolError('This PDF has no pages.');
  const base = file.name.replace(/\.pdf$/i, '') || 'page';
  return pages.map((p, i) => ({
    name: `${base}-p${String(i + 1).padStart(2, '0')}.${p.ext}`,
    bytes: p.bytes,
  }));
}

export type AnnotateOptions = {
  text: string;
  position: 'top' | 'center' | 'bottom';
  pageNumbers: boolean;
};

/** Light annotate: stamp text + optional page numbers (free, pdf-lib). */
export async function annotatePdf(file: File, options: AnnotateOptions): Promise<Uint8Array> {
  const text = options.text.trim();
  if (!text && !options.pageNumbers) {
    throw new PdfToolError('Add a text label and/or turn on page numbers.');
  }
  const src = await PDFDocument.load(await readFile(file));
  const font = await src.embedFont(StandardFonts.Helvetica);
  const pages = src.getPages();
  if (pages.length > 80) {
    throw new PdfToolError('Annotate supports up to 80 pages in the free tools.');
  }

  for (let i = 0; i < pages.length; i += 1) {
    const page = pages[i]!;
    const { width, height } = page.getSize();
    const fontSize = Math.max(10, Math.min(18, width * 0.028));

    if (text) {
      const textWidth = font.widthOfTextAtSize(text, fontSize);
      const x = Math.max(24, (width - textWidth) / 2);
      let y = 28;
      if (options.position === 'top') y = height - fontSize - 28;
      if (options.position === 'center') y = height / 2 - fontSize / 2;
      // Soft backdrop so text stays readable on busy pages
      page.drawRectangle({
        x: x - 8,
        y: y - 6,
        width: textWidth + 16,
        height: fontSize + 12,
        color: rgb(1, 1, 1),
        opacity: 0.72,
      });
      try {
        page.drawText(text, {
          x,
          y,
          size: fontSize,
          font,
          color: rgb(0.12, 0.16, 0.22),
        });
      } catch {
        throw new PdfToolError(
          'Text label has characters this free tool cannot draw. Use basic letters and numbers.',
        );
      }
    }

    if (options.pageNumbers) {
      const label = `${i + 1} / ${pages.length}`;
      const size = 10;
      const tw = font.widthOfTextAtSize(label, size);
      page.drawText(label, {
        x: width - tw - 24,
        y: 18,
        size,
        font,
        color: rgb(0.35, 0.4, 0.48),
      });
    }
  }

  src.setProducer('STUDENTOS');
  src.setCreator('STUDENTOS PDF Tools');
  return src.save({ useObjectStreams: true, addDefaultPage: false });
}

/** Extract embedded images from a PDF into JPG files. */
export async function extractPdfImages(
  file: File,
): Promise<{ name: string; bytes: Uint8Array }[]> {
  const { extractEmbeddedImagesFromPdf } = await import('./thumbnails.js');
  const images = await extractEmbeddedImagesFromPdf(file, 40, 60);
  if (images.length === 0) {
    throw new PdfToolError(
      'No embedded images found. Try PDF to JPG to export whole pages as pictures.',
    );
  }
  return images.map((img) => ({ name: img.name, bytes: img.bytes }));
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

export function downloadBytes(bytes: Uint8Array, filename: string, mime = 'application/pdf') {
  const blob = new Blob([toArrayBuffer(bytes)], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function downloadZip(
  files: { name: string; bytes: Uint8Array }[],
  zipName: string,
) {
  // Minimal ZIP (store only) — no extra dependency.
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  const enc = new TextEncoder();
  for (const file of files) {
    const nameBytes = enc.encode(file.name);
    const local = new Uint8Array(30 + nameBytes.length + file.bytes.length);
    const view = new DataView(local.buffer);
    view.setUint32(0, 0x04034b50, true);
    view.setUint16(4, 20, true);
    view.setUint16(6, 0, true);
    view.setUint16(8, 0, true);
    view.setUint16(10, 0, true);
    view.setUint16(12, 0, true);
    view.setUint32(14, crc32(file.bytes), true);
    view.setUint32(18, file.bytes.length, true);
    view.setUint32(22, file.bytes.length, true);
    view.setUint16(26, nameBytes.length, true);
    view.setUint16(28, 0, true);
    local.set(nameBytes, 30);
    local.set(file.bytes, 30 + nameBytes.length);
    chunks.push(local);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc32(file.bytes), true);
    cv.setUint32(20, file.bytes.length, true);
    cv.setUint32(24, file.bytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);
    central.push(centralHeader);
    offset += local.length;
  }

  const centralSize = central.reduce((n, c) => n + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const total = offset + centralSize + end.length;
  const zip = new Uint8Array(total);
  let o = 0;
  for (const c of chunks) {
    zip.set(c, o);
    o += c.length;
  }
  for (const c of central) {
    zip.set(c, o);
    o += c.length;
  }
  zip.set(end, o);
  downloadBytes(zip, zipName, 'application/zip');
}

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i += 1) {
    crc ^= data[i]!;
    for (let j = 0; j < 8; j += 1) {
      const mask = -(crc & 1);
      crc = (crc >>> 1) ^ (0xedb88320 & mask);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}
