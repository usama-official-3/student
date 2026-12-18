import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowDownUp,
  BetweenHorizonalStart,
  Check,
  Combine,
  FileImage,
  FileOutput,
  Files,
  Highlighter,
  ImageDown,
  Images,
  LayoutList,
  Minimize2,
  RotateCcw,
  RotateCw,
  Upload,
} from 'lucide-react';
import { AppPage, AppPageHero } from '../components/AppPage';
import { PdfAddFab } from '../components/pdf/PdfAddFab';
import { ImageThumb, PdfPageThumb } from '../components/pdf/PdfPageThumb';
import { SortableBoard, isInternalReorderDrag } from '../components/pdf/SortableBoard';
import { Alert, Button } from '../components/ui';
import { setPageMeta } from '../lib/meta';
import { PDF_MAX_BYTES, PDF_TOOLS, type PdfToolId } from '../pdf/constants';
import {
  PdfToolError,
  annotatePdf,
  compressPdf,
  downloadBytes,
  downloadZip,
  extractPdfImages,
  formatBytes,
  getPdfPageCount,
  imagesToPdfWithOptions,
  mergePdfs,
  organizePdf,
  pdfToImageFiles,
  rotatePdf,
  splitPdf,
  type AnnotateOptions,
  type CompressLevel,
  type ImagePdfOptions,
  type PageRange,
  type PdfExportFormat,
  type PdfExportQuality,
} from '../pdf/pdfTools';
import { clearThumbCache } from '../pdf/thumbnails';

const ICONS: Record<PdfToolId, typeof Combine> = {
  merge: Combine,
  split: Files,
  organize: ArrowDownUp,
  rotate: RotateCw,
  images: FileImage,
  pdfjpg: ImageDown,
  annotate: Highlighter,
  extract: Images,
  compress: Minimize2,
};

type ListedFile = {
  id: string;
  file: File;
  pages?: number;
};

function isPdfToolId(value: string | null): value is PdfToolId {
  return PDF_TOOLS.some((t) => t.id === value);
}

function newId(file: File) {
  return `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`;
}

/** 1-based inclusive page numbers in a range, in order. */
function pagesInRange(from: number, to: number): number[] {
  const start = Math.min(from, to);
  const end = Math.max(from, to);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return [];
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

type SplitMode = 'range' | 'pages';
type ExtractMode = 'all' | 'select';

export function PdfToolsPage() {
  const [params, setParams] = useSearchParams();
  const toolParam = params.get('tool');
  const activeTool = isPdfToolId(toolParam) ? toolParam : null;
  const tool = useMemo(
    () => PDF_TOOLS.find((t) => t.id === activeTool) ?? null,
    [activeTool],
  );

  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<ListedFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const [rotateSteps, setRotateSteps] = useState(0); // *90 deg visual + apply
  const [pageOrder, setPageOrder] = useState<number[]>([]);
  const [ranges, setRanges] = useState<PageRange[]>([{ from: 1, to: 1 }]);
  /** Free-typing buffer so clearing a number field does not snap back mid-edit. */
  const [rangeDraft, setRangeDraft] = useState<{
    index: number;
    field: 'from' | 'to';
    value: string;
  } | null>(null);
  const [splitMode, setSplitMode] = useState<SplitMode>('range');
  const [extractMode, setExtractMode] = useState<ExtractMode>('all');
  const [selectedPages, setSelectedPages] = useState<number[]>([]); // 0-based
  const [compressLevel, setCompressLevel] = useState<CompressLevel>('recommended');
  const [imageOpts, setImageOpts] = useState<ImagePdfOptions>({
    orientation: 'portrait',
    pageSize: 'a4',
    margin: 'none',
  });
  const [exportFormat, setExportFormat] = useState<PdfExportFormat>('jpeg');
  const [exportQuality, setExportQuality] = useState<PdfExportQuality>('high');
  const [annotateText, setAnnotateText] = useState('STUDENTOS');
  const [annotatePosition, setAnnotatePosition] =
    useState<AnnotateOptions['position']>('bottom');
  const [annotatePageNumbers, setAnnotatePageNumbers] = useState(true);

  const primary = files[0] ?? null;
  const pageCount = primary?.pages ?? 0;
  const rotateDeg = ((rotateSteps % 4) + 4) % 4 * 90;

  useEffect(() => {
    setPageMeta({
      title: 'PDF Tools — STUDENTOS',
      description: 'Free browser PDF tools with live preview for students.',
    });
  }, []);

  useEffect(() => {
    clearThumbCache();
    setFiles([]);
    setError(null);
    setMessage(null);
    setHint(null);
    setPageOrder([]);
    setRanges([{ from: 1, to: 1 }]);
    setRangeDraft(null);
    setSplitMode('range');
    setExtractMode('all');
    setSelectedPages([]);
    setRotateSteps(0);
    setBusy(false);
  }, [activeTool]);

  function openTool(id: PdfToolId) {
    setParams({ tool: id });
  }

  function closeTool() {
    setParams({});
  }

  async function ingest(list: FileList | File[], append = false) {
    if (!tool) return;
    setError(null);
    setMessage(null);
    setHint(null);
    const incoming = Array.from(list);
    if (incoming.length === 0) return;

    const next: ListedFile[] = append && tool.multiple ? [...files] : tool.multiple ? [...files] : [];
    if (!tool.multiple) next.length = 0;

    for (const file of incoming) {
      if (file.size > PDF_MAX_BYTES) {
        setError(`"${file.name}" exceeds ${formatBytes(PDF_MAX_BYTES)}.`);
        continue;
      }
      if (tool.accept.includes('pdf') && !/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') {
        setError(`"${file.name}" is not a PDF.`);
        continue;
      }
      if (tool.id === 'images' && !file.type.startsWith('image/')) {
        setError(`"${file.name}" is not an image.`);
        continue;
      }
      const item: ListedFile = { id: newId(file), file };
      if (tool.accept.includes('application/pdf') || tool.accept.includes('pdf')) {
        try {
          item.pages = await getPdfPageCount(file);
        } catch {
          setError(`Could not read "${file.name}". It may be encrypted or damaged.`);
          continue;
        }
      }
      next.push(item);
    }

    const finalized = tool.multiple ? next : next.slice(-1);
    setFiles(finalized);
    const first = finalized[0];
    if (first?.pages) {
      const idxs = Array.from({ length: first.pages }, (_, i) => i);
      setPageOrder(idxs);
      setRanges([{ from: 1, to: first.pages }]);
      setRangeDraft(null);
      setSelectedPages(idxs);
      setExtractMode('all');
    }
    setRotateSteps(0);
  }

  function removeFile(id: string) {
    setFiles((prev) => {
      const next = prev.filter((f) => f.id !== id);
      if (next[0]?.pages) {
        const idxs = Array.from({ length: next[0].pages }, (_, i) => i);
        setPageOrder(idxs);
        setRanges([{ from: 1, to: next[0].pages }]);
        setSelectedPages(idxs);
      } else {
        setPageOrder([]);
        setSelectedPages([]);
      }
      return next;
    });
  }

  function reorderFiles(from: number, to: number) {
    setFiles((prev) => {
      if (from === to || from < 0 || to < 0 || from >= prev.length || to >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(from, 1);
      if (!item) return prev;
      copy.splice(to, 0, item);
      return copy;
    });
  }

  function reorderPages(from: number, to: number) {
    setPageOrder((prev) => {
      if (from === to || from < 0 || to < 0 || from >= prev.length || to >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(from, 1);
      if (item == null) return prev;
      copy.splice(to, 0, item);
      return copy;
    });
  }

  function removePageAt(index: number) {
    setPageOrder((prev) => prev.filter((_, i) => i !== index));
  }

  function removeFileAt(index: number) {
    const id = files[index]?.id;
    if (id) removeFile(id);
  }

  function clampPage(n: number) {
    if (!Number.isFinite(n)) return 1;
    const rounded = Math.round(n);
    if (pageCount > 0) return Math.min(Math.max(1, rounded), pageCount);
    return Math.max(1, rounded);
  }

  function updateRange(i: number, patch: Partial<PageRange>) {
    setRanges((prev) =>
      prev.map((r, idx) => {
        if (idx !== i) return r;
        let from = patch.from != null ? clampPage(patch.from) : r.from;
        let to = patch.to != null ? clampPage(patch.to) : r.to;
        // Editing From downward must keep To (e.g. From 3→2 with To 3 → 2–3).
        // Editing To upward must keep From. Only stretch the other end when inverted.
        if (patch.from != null && to < from) to = from;
        if (patch.to != null && from > to) from = to;
        return { from, to };
      }),
    );
  }

  function rangeInputValue(index: number, field: 'from' | 'to', committed: number) {
    if (rangeDraft?.index === index && rangeDraft.field === field) return rangeDraft.value;
    return String(committed);
  }

  function onRangeInputChange(index: number, field: 'from' | 'to', raw: string) {
    const value = raw.replace(/[^\d]/g, '').slice(0, 4);
    setRangeDraft({ index, field, value });
    if (value === '') return;
    const n = Number(value);
    if (!Number.isFinite(n) || n < 1) return;
    // Apply as soon as the typed number is a valid page (don't wait for blur).
    if (pageCount > 0 && n > pageCount) return;
    updateRange(index, field === 'from' ? { from: n } : { to: n });
  }

  function onRangeInputBlur(index: number, field: 'from' | 'to') {
    const draft =
      rangeDraft?.index === index && rangeDraft.field === field ? rangeDraft.value : null;
    setRangeDraft(null);
    const fallback = ranges[index]?.[field] ?? 1;
    if (draft == null || draft === '') {
      updateRange(index, field === 'from' ? { from: fallback } : { to: fallback });
      return;
    }
    const n = clampPage(Number(draft));
    updateRange(index, field === 'from' ? { from: n } : { to: n });
  }

  function toggleSplitPage(pageIndex: number) {
    setExtractMode('select');
    setSelectedPages((prev) => {
      if (prev.includes(pageIndex)) return prev.filter((p) => p !== pageIndex);
      return [...prev, pageIndex].sort((a, b) => a - b);
    });
  }

  function setExtractAll() {
    setExtractMode('all');
    if (pageCount > 0) {
      setSelectedPages(Array.from({ length: pageCount }, (_, i) => i));
    }
  }

  function setExtractSelect() {
    setExtractMode('select');
    // Clear so the board visibly switches modes; user then taps pages to pick.
    setSelectedPages([]);
  }

  function splitRangesForRun(): PageRange[] {
    if (splitMode === 'range') return ranges;
    const pages =
      extractMode === 'all'
        ? Array.from({ length: pageCount }, (_, i) => i)
        : selectedPages;
    return pages.map((p) => ({ from: p + 1, to: p + 1 }));
  }

  async function runTool() {
    if (!tool || files.length === 0) {
      setError('Add a file first.');
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      if (tool.id === 'merge') {
        const bytes = await mergePdfs(files.map((f) => f.file));
        downloadBytes(bytes, 'merged.pdf');
        setMessage(`Merged ${files.length} files (${formatBytes(bytes.byteLength)}).`);
      } else if (tool.id === 'split') {
        const effective = splitRangesForRun();
        if (effective.length === 0) {
          setError('Select at least one page or range.');
          return;
        }
        const parts = await splitPdf(files[0]!.file, effective);
        if (parts.length === 1) downloadBytes(parts[0]!.bytes, parts[0]!.name);
        else await downloadZip(parts, `${files[0]!.file.name.replace(/\.pdf$/i, '')}-split.zip`);
        setMessage(`Created ${parts.length} file${parts.length === 1 ? '' : 's'}.`);
      } else if (tool.id === 'rotate') {
        if (rotateDeg !== 90 && rotateDeg !== 180 && rotateDeg !== 270) {
          setError('Rotate right or left first, then download.');
          return;
        }
        const bytes = await rotatePdf(files[0]!.file, rotateDeg);
        downloadBytes(bytes, files[0]!.file.name.replace(/\.pdf$/i, '') + `-rotated.pdf`);
        setMessage(`Rotated ${rotateDeg}°.`);
      } else if (tool.id === 'organize') {
        const bytes = await organizePdf(files[0]!.file, pageOrder);
        downloadBytes(bytes, files[0]!.file.name.replace(/\.pdf$/i, '') + `-organized.pdf`);
        setMessage(`Saved ${pageOrder.length} page${pageOrder.length === 1 ? '' : 's'}.`);
      } else if (tool.id === 'images') {
        const bytes = await imagesToPdfWithOptions(
          files.map((f) => f.file),
          imageOpts,
        );
        downloadBytes(bytes, 'images.pdf');
        setMessage(`Created PDF from ${files.length} image${files.length === 1 ? '' : 's'}.`);
      } else if (tool.id === 'compress') {
        const { bytes, before, after } = await compressPdf(files[0]!.file, compressLevel);
        downloadBytes(bytes, files[0]!.file.name.replace(/\.pdf$/i, '') + `-compressed.pdf`);
        const saved = before - after;
        setMessage(
          saved > 0
            ? `Compressed ${formatBytes(before)} → ${formatBytes(after)} (saved ${formatBytes(saved)}).`
            : `Output ${formatBytes(after)}. File may already be optimized.`,
        );
      } else if (tool.id === 'pdfjpg') {
        const parts = await pdfToImageFiles(files[0]!.file, exportFormat, exportQuality);
        const base = files[0]!.file.name.replace(/\.pdf$/i, '') || 'pages';
        if (parts.length === 1) {
          downloadBytes(
            parts[0]!.bytes,
            parts[0]!.name,
            exportFormat === 'png' ? 'image/png' : 'image/jpeg',
          );
        } else {
          await downloadZip(parts, `${base}-images.zip`);
        }
        setMessage(
          `Exported ${parts.length} ${exportFormat === 'png' ? 'PNG' : 'JPG'}${parts.length === 1 ? '' : 's'}.`,
        );
      } else if (tool.id === 'annotate') {
        const bytes = await annotatePdf(files[0]!.file, {
          text: annotateText,
          position: annotatePosition,
          pageNumbers: annotatePageNumbers,
        });
        downloadBytes(bytes, files[0]!.file.name.replace(/\.pdf$/i, '') + `-annotated.pdf`);
        setMessage('Annotated PDF ready.');
      } else if (tool.id === 'extract') {
        const parts = await extractPdfImages(files[0]!.file);
        const base = files[0]!.file.name.replace(/\.pdf$/i, '') || 'images';
        if (parts.length === 1) downloadBytes(parts[0]!.bytes, parts[0]!.name, 'image/jpeg');
        else await downloadZip(parts, `${base}-extracted.zip`);
        setMessage(`Extracted ${parts.length} image${parts.length === 1 ? '' : 's'}.`);
      }
    } catch (err) {
      setError(
        err instanceof PdfToolError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Something went wrong.',
      );
    } finally {
      setBusy(false);
    }
  }

  const actionLabel =
    tool?.id === 'compress'
      ? 'Compress PDF'
      : tool?.id === 'images'
        ? 'Convert to PDF'
        : tool?.id === 'pdfjpg'
          ? exportFormat === 'png'
            ? 'Convert to PNG'
            : 'Convert to JPG'
          : tool?.id === 'annotate'
            ? 'Annotate PDF'
            : tool?.id === 'extract'
              ? 'Extract images'
              : tool?.id === 'organize'
                ? 'Organize'
                : tool?.id === 'rotate'
                  ? 'Rotate PDF'
                  : tool?.id === 'split'
                    ? 'Split PDF'
                    : tool?.id === 'merge'
                      ? 'Merge PDF'
                      : 'Process';

  return (
    <AppPage className="pdf-tools-page">
      <AppPageHero
        pill={
          <>
            <FileOutput size={14} aria-hidden />
            Free forever
          </>
        }
        title="PDF"
        accent="tools"
        description="Live preview in your browser — free for every student. Max 25 MB per file."
        actions={
          tool ? (
            <Button type="button" variant="ghost" size="sm" onClick={closeTool}>
              <ArrowLeft size={16} aria-hidden />
              All tools
            </Button>
          ) : (
            <Link className="btn btn-ghost btn-sm" to="/app/notes">
              Notes
            </Link>
          )
        }
      />

      {!tool ? (
        <div className="pdf-tool-grid" role="list">
          {PDF_TOOLS.map((item) => {
            const Icon = ICONS[item.id];
            return (
              <button
                key={item.id}
                type="button"
                className="pdf-tool-tile"
                role="listitem"
                onClick={() => openTool(item.id)}
              >
                <span className={`pdf-tool-icon tone-${item.id}`} aria-hidden>
                  <Icon size={22} strokeWidth={1.9} />
                </span>
                <span className="pdf-tool-copy">
                  <strong>{item.title}</strong>
                  <span>{item.description}</span>
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="pdf-workspace">
          <section
            className={dragOver ? 'pdf-stage over' : 'pdf-stage'}
            onDragEnter={(e) => {
              if (isInternalReorderDrag(e)) return;
              e.preventDefault();
              setDragOver(true);
            }}
            onDragOver={(e) => {
              if (isInternalReorderDrag(e)) return;
              e.preventDefault();
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              if (isInternalReorderDrag(e)) return;
              e.preventDefault();
              setDragOver(false);
              void ingest(e.dataTransfer.files, true);
            }}
          >
            {files.length === 0 ? (
              <button
                type="button"
                className="pdf-empty-drop"
                onClick={() => inputRef.current?.click()}
              >
                <Upload size={28} aria-hidden />
                <strong>Drop files here</strong>
                <span>or click to browse · max {formatBytes(PDF_MAX_BYTES)}</span>
              </button>
            ) : (
              <>
                {tool.id === 'merge' ? (
                  <SortableBoard
                    itemCount={files.length}
                    getKey={(i) => files[i]!.id}
                    onReorder={reorderFiles}
                    onRemove={removeFileAt}
                    emptyHint="Drag cards to change merge order"
                    renderItem={(index) => {
                      const item = files[index]!;
                      return item.pages != null && item.pages > 0 ? (
                        <PdfPageThumb file={item.file} pageIndex={0} width={150} label={item.file.name} />
                      ) : (
                        <div className="pdf-thumb">
                          <div className="pdf-thumb-frame">
                            <span className="pdf-thumb-fallback">PDF</span>
                          </div>
                          <figcaption>{item.file.name}</figcaption>
                        </div>
                      );
                    }}
                  />
                ) : null}

                {tool.id === 'images' ? (
                  <SortableBoard
                    itemCount={files.length}
                    getKey={(i) => files[i]!.id}
                    onReorder={reorderFiles}
                    onRemove={removeFileAt}
                    emptyHint="Drag images to change page order"
                    renderItem={(index) => (
                      <ImageThumb
                        file={files[index]!.file}
                        label={files[index]!.file.name}
                        layout={imageOpts}
                      />
                    )}
                  />
                ) : null}

                {tool.id === 'organize' && primary ? (
                  <SortableBoard
                    itemCount={pageOrder.length}
                    getKey={(i) => `${pageOrder[i]}-${i}`}
                    onReorder={reorderPages}
                    onRemove={removePageAt}
                    emptyHint="Drag pages to reorder"
                    renderItem={(index) => (
                      <PdfPageThumb
                        file={primary.file}
                        pageIndex={pageOrder[index]!}
                        width={150}
                        label={`${index + 1}`}
                      />
                    )}
                  />
                ) : null}

                {tool.id === 'split' && primary && pageCount > 0 ? (
                  <div className="pdf-preview-board">
                    {splitMode === 'range' ? (
                      <div className="pdf-range-preview">
                        {ranges.map((range, ri) => {
                          const pages = pagesInRange(range.from, range.to);
                          const showAll = pages.length <= 8;
                          const visible = showAll
                            ? pages
                            : [pages[0]!, pages[1]!, pages[pages.length - 2]!, pages[pages.length - 1]!];
                          return (
                            <div key={ri} className="pdf-range-box">
                              <header>
                                Range {ri + 1}
                                <span>
                                  {range.from === range.to
                                    ? `Page ${range.from}`
                                    : `Pages ${range.from}–${range.to}`}
                                </span>
                              </header>
                              <div className="pdf-range-thumbs">
                                {visible.map((pageNum, vi) => {
                                  const showEllipsis =
                                    !showAll && vi === 2 && pages.length > 4;
                                  return (
                                    <div key={`${ri}-${pageNum}`} className="pdf-range-thumb-wrap">
                                      {showEllipsis ? <span className="pdf-ellipsis">…</span> : null}
                                      <PdfPageThumb
                                        file={primary.file}
                                        pageIndex={pageNum - 1}
                                        width={140}
                                        label={`${pageNum}`}
                                      />
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div
                        className={[
                          'pdf-page-pick-grid',
                          selectedPages.length > 0 ? 'has-selection' : '',
                          extractMode === 'all' || selectedPages.length === pageCount
                            ? 'all-selected'
                            : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        role="list"
                      >
                        {Array.from({ length: pageCount }, (_, pageIndex) => {
                          const selected = selectedPages.includes(pageIndex);
                          return (
                            <button
                              key={pageIndex}
                              type="button"
                              role="listitem"
                              className={
                                selected ? 'pdf-page-pick selected' : 'pdf-page-pick'
                              }
                              onClick={() => toggleSplitPage(pageIndex)}
                              aria-pressed={selected}
                            >
                              <span className="pdf-page-check" aria-hidden>
                                {selected ? <Check size={14} strokeWidth={3} /> : null}
                              </span>
                              <PdfPageThumb
                                file={primary.file}
                                pageIndex={pageIndex}
                                width={150}
                                label={`${pageIndex + 1}`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : null}

                {(tool.id === 'rotate' ||
                  tool.id === 'compress' ||
                  tool.id === 'annotate' ||
                  tool.id === 'extract') &&
                primary ? (
                  <div className="pdf-preview-board">
                    <div className="pdf-preview-card featured">
                      <PdfPageThumb
                        file={primary.file}
                        pageIndex={0}
                        width={220}
                        rotate={tool.id === 'rotate' ? rotateDeg : 0}
                        label={primary.file.name}
                      />
                      {pageCount > 1 ? (
                        <p className="pdf-more-pages">
                          +{pageCount - 1} more page{pageCount === 2 ? '' : 's'}
                        </p>
                      ) : null}
                      {tool.id === 'annotate' ? (
                        <p className="pdf-more-pages">
                          Label & page numbers apply when you download.
                        </p>
                      ) : null}
                      {tool.id === 'extract' ? (
                        <p className="pdf-more-pages">
                          Finds embedded figures (not whole-page screenshots).
                        </p>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {tool.id === 'pdfjpg' && primary && pageCount > 0 ? (
                  <div className="pdf-preview-board">
                    {Array.from({ length: Math.min(pageCount, 12) }, (_, pageIndex) => (
                      <div key={pageIndex} className="pdf-preview-card">
                        <PdfPageThumb
                          file={primary.file}
                          pageIndex={pageIndex}
                          width={150}
                          label={`${pageIndex + 1}`}
                        />
                      </div>
                    ))}
                    {pageCount > 12 ? (
                      <p className="pdf-drag-hint">Showing first 12 of {pageCount} pages</p>
                    ) : (
                      <p className="pdf-drag-hint">
                        Each page becomes one {exportFormat === 'png' ? 'PNG' : 'JPG'}
                      </p>
                    )}
                  </div>
                ) : null}

                {(tool.multiple || files.length === 0) && (
                  <PdfAddFab
                    fileCount={files.length}
                    onPickComputer={() => inputRef.current?.click()}
                    onPickGoogleDrive={() => {
                      setError(null);
                      setHint(
                        'Google Drive opened in a new tab. Download the file to this device, then tap + → Computer to add it.',
                      );
                      window.open(
                        'https://drive.google.com/drive/my-drive',
                        '_blank',
                        'noopener,noreferrer',
                      );
                    }}
                  />
                )}
              </>
            )}

            <input
              ref={inputRef}
              type="file"
              className="sr-only"
              accept={tool.accept}
              multiple={tool.multiple}
              onChange={(e) => {
                if (e.target.files) void ingest(e.target.files, true);
                e.target.value = '';
              }}
            />
          </section>

          <aside className="pdf-side">
            <div className="pdf-side-head">
              <h2>{tool.title.replace(' PDF', '').replace('JPG to PDF', 'Image to PDF')}</h2>
              <p>{tool.description}</p>
              {tool.id === 'merge' || tool.id === 'images' || tool.id === 'organize' ? (
                <p className="pdf-side-tip">
                  {tool.id === 'images'
                    ? 'Drag images to change page order. Page options update the live preview.'
                    : 'To change the order of your PDFs, drag and drop the files as you want.'}
                </p>
              ) : null}
              {files.length > 0 ? (
                <div className="pdf-file-chip">
                  <span className="pdf-file-chip-count">
                    {files.length} file{files.length === 1 ? '' : 's'}
                  </span>
                  <button
                    type="button"
                    className="pdf-file-chip-reset"
                    onClick={() => {
                      setFiles([]);
                      setPageOrder([]);
                      setSelectedPages([]);
                      setRanges([{ from: 1, to: 1 }]);
                      setMessage(null);
                      setError(null);
                    }}
                  >
                    Reset
                  </button>
                </div>
              ) : null}
            </div>

            {error ? (
              <div className="pdf-status">
                <Alert tone="danger" title="Could not process">
                  {error}
                </Alert>
              </div>
            ) : null}
            {hint ? (
              <div className="pdf-status">
                <Alert tone="neutral" title="Add from cloud" role="status">
                  {hint}
                </Alert>
              </div>
            ) : null}
            {message ? (
              <div className="pdf-status">
                <Alert tone="success" title="Done" role="status">
                  {message}
                </Alert>
              </div>
            ) : null}

            {tool.id === 'rotate' ? (
              <div className="pdf-side-block">
                <div className="pdf-side-files-head">
                  <span>Rotation</span>
                  <button type="button" className="pdf-text-btn" onClick={() => setRotateSteps(0)}>
                    Reset
                  </button>
                </div>
                <div className="pdf-rotate-btns">
                  <button type="button" className="pdf-choice" onClick={() => setRotateSteps((s) => s + 1)}>
                    <RotateCw size={18} />
                    Right
                  </button>
                  <button type="button" className="pdf-choice" onClick={() => setRotateSteps((s) => s - 1)}>
                    <RotateCcw size={18} />
                    Left
                  </button>
                </div>
                <p className="pdf-hint">Preview updates live. Current: {rotateDeg}°.</p>
              </div>
            ) : null}

            {tool.id === 'split' && pageCount > 0 ? (
              <div className="pdf-side-block">
                <div className="pdf-split-modes" role="tablist" aria-label="Split mode">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={splitMode === 'range'}
                    className={splitMode === 'range' ? 'pdf-split-mode active' : 'pdf-split-mode'}
                    onClick={() => setSplitMode('range')}
                  >
                    <BetweenHorizonalStart size={18} aria-hidden />
                    <span>Range</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={splitMode === 'pages'}
                    className={splitMode === 'pages' ? 'pdf-split-mode active' : 'pdf-split-mode'}
                    onClick={() => {
                      setSplitMode('pages');
                      if (extractMode === 'all' && selectedPages.length === 0) setExtractAll();
                    }}
                  >
                    <LayoutList size={18} aria-hidden />
                    <span>Pages</span>
                  </button>
                </div>

                {splitMode === 'range' ? (
                  <>
                    <div className="pdf-side-files-head">
                      <span>Ranges</span>
                      <button
                        type="button"
                        className="pdf-text-btn"
                        onClick={() => setRanges((r) => [...r, { from: 1, to: pageCount }])}
                      >
                        + Add range
                      </button>
                    </div>
                    {ranges.map((range, i) => (
                      <div key={i} className="pdf-range-edit">
                        <strong>Range {i + 1}</strong>
                        <div className="pdf-range-inputs">
                          <label>
                            From
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              autoComplete="off"
                              aria-label={`Range ${i + 1} from page`}
                              value={rangeInputValue(i, 'from', range.from)}
                              onChange={(e) => onRangeInputChange(i, 'from', e.target.value)}
                              onFocus={(e) => e.currentTarget.select()}
                              onBlur={() => onRangeInputBlur(i, 'from')}
                            />
                          </label>
                          <label>
                            To
                            <input
                              type="text"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              autoComplete="off"
                              aria-label={`Range ${i + 1} to page`}
                              value={rangeInputValue(i, 'to', range.to)}
                              onChange={(e) => onRangeInputChange(i, 'to', e.target.value)}
                              onFocus={(e) => e.currentTarget.select()}
                              onBlur={() => onRangeInputBlur(i, 'to')}
                            />
                          </label>
                          {ranges.length > 1 ? (
                            <button
                              type="button"
                              className="pdf-text-btn"
                              onClick={() => setRanges((r) => r.filter((_, idx) => idx !== i))}
                            >
                              Remove
                            </button>
                          ) : null}
                        </div>
                      </div>
                    ))}
                    <p className="pdf-side-tip">
                      Each range becomes one PDF. From/To are page numbers (1 = first page).
                    </p>
                  </>
                ) : (
                  <>
                    <div className="pdf-extract-modes" role="group" aria-label="Extract mode">
                      <button
                        type="button"
                        className={extractMode === 'all' ? 'pdf-choice active' : 'pdf-choice'}
                        onClick={setExtractAll}
                      >
                        Extract all pages
                      </button>
                      <button
                        type="button"
                        className={extractMode === 'select' ? 'pdf-choice active' : 'pdf-choice'}
                        onClick={setExtractSelect}
                      >
                        Select pages
                      </button>
                    </div>
                    <p className="pdf-side-tip">
                      {extractMode === 'all'
                        ? `All ${pageCount} pages will be extracted into separate PDF files.`
                        : selectedPages.length === 0
                          ? 'Tap pages in the preview to select them.'
                          : `Selected pages will be converted into separate PDF files. ${selectedPages.length} PDF${selectedPages.length === 1 ? '' : 's'} will be created.`}
                    </p>
                  </>
                )}
              </div>
            ) : null}

            {tool.id === 'pdfjpg' && pageCount > 0 ? (
              <div className="pdf-side-block">
                <h3>Export options</h3>
                <div className="pdf-option-group">
                  <span className="pdf-option-label">Format</span>
                  <div className="pdf-choice-row" role="group" aria-label="Image format">
                    {(
                      [
                        { id: 'jpeg' as const, label: 'JPG' },
                        { id: 'png' as const, label: 'PNG' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={exportFormat === opt.id ? 'pdf-choice active' : 'pdf-choice'}
                        onClick={() => setExportFormat(opt.id)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="pdf-option-group">
                  <span className="pdf-option-label">Quality</span>
                  <div className="pdf-choice-row" role="group" aria-label="Export quality">
                    {(
                      [
                        { id: 'good' as const, label: 'Good' },
                        { id: 'high' as const, label: 'High' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={exportQuality === opt.id ? 'pdf-choice active' : 'pdf-choice'}
                        onClick={() => setExportQuality(opt.id)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="pdf-hint">
                  {pageCount} page{pageCount === 1 ? '' : 's'} →{' '}
                  {pageCount === 1 ? 'one image' : 'ZIP of images'}. Max 40 pages.
                </p>
              </div>
            ) : null}

            {tool.id === 'annotate' && pageCount > 0 ? (
              <div className="pdf-side-block">
                <h3>Annotation</h3>
                <label className="pdf-select-label">
                  Text label
                  <input
                    type="text"
                    className="pdf-text-input"
                    value={annotateText}
                    maxLength={80}
                    placeholder="e.g. Homework 3"
                    onChange={(e) => setAnnotateText(e.target.value)}
                  />
                </label>
                <div className="pdf-option-group">
                  <span className="pdf-option-label">Position</span>
                  <div className="pdf-choice-row cols-3" role="group" aria-label="Text position">
                    {(
                      [
                        { id: 'top' as const, label: 'Top' },
                        { id: 'center' as const, label: 'Center' },
                        { id: 'bottom' as const, label: 'Bottom' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={
                          annotatePosition === opt.id ? 'pdf-choice active' : 'pdf-choice'
                        }
                        onClick={() => setAnnotatePosition(opt.id)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="pdf-check-row">
                  <input
                    type="checkbox"
                    checked={annotatePageNumbers}
                    onChange={(e) => setAnnotatePageNumbers(e.target.checked)}
                  />
                  Add page numbers
                </label>
                <p className="pdf-hint">Free on-device stamp — not a full Word-style editor.</p>
              </div>
            ) : null}

            {tool.id === 'extract' && pageCount > 0 ? (
              <div className="pdf-side-block">
                <h3>Extract</h3>
                <p className="pdf-hint" style={{ margin: 0 }}>
                  Pulls embedded figures from the PDF. If none are found, use PDF to JPG to export
                  whole pages instead.
                </p>
              </div>
            ) : null}

            {tool.id === 'compress' ? (
              <div className="pdf-side-block">
                <h3>Compression level</h3>
                {(
                  [
                    { id: 'extreme' as const, title: 'Extreme', body: 'Smaller file, lower quality' },
                    { id: 'recommended' as const, title: 'Recommended', body: 'Good balance' },
                    { id: 'less' as const, title: 'Less', body: 'Keep quality, light rebuild' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={compressLevel === opt.id ? 'pdf-level active' : 'pdf-level'}
                    onClick={() => setCompressLevel(opt.id)}
                  >
                    <strong>{opt.title}</strong>
                    <span>{opt.body}</span>
                  </button>
                ))}
              </div>
            ) : null}

            {tool.id === 'images' ? (
              <div className="pdf-side-block">
                <h3>Page options</h3>
                <div className="pdf-choice-row" role="group" aria-label="Orientation">
                  {(['portrait', 'landscape'] as const).map((o) => (
                    <button
                      key={o}
                      type="button"
                      className={imageOpts.orientation === o ? 'pdf-choice active' : 'pdf-choice'}
                      onClick={() => setImageOpts((s) => ({ ...s, orientation: o }))}
                    >
                      {o === 'portrait' ? 'Portrait' : 'Landscape'}
                    </button>
                  ))}
                </div>
                <div className="pdf-option-group">
                  <span className="pdf-option-label">Page size</span>
                  <div className="pdf-choice-row cols-3" role="group" aria-label="Page size">
                    {(
                      [
                        { id: 'fit' as const, label: 'Fit' },
                        { id: 'a4' as const, label: 'A4' },
                        { id: 'letter' as const, label: 'Letter' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={imageOpts.pageSize === opt.id ? 'pdf-choice active' : 'pdf-choice'}
                        onClick={() => setImageOpts((s) => ({ ...s, pageSize: opt.id }))}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="pdf-choice-row cols-3" role="group" aria-label="Margin">
                  {(['none', 'small', 'big'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={imageOpts.margin === m ? 'pdf-choice active' : 'pdf-choice'}
                      onClick={() => setImageOpts((s) => ({ ...s, margin: m }))}
                    >
                      {m === 'none' ? 'No margin' : m === 'small' ? 'Small' : 'Big'}
                    </button>
                  ))}
                </div>
                <p className="pdf-hint">
                  Preview updates live. Convert applies orientation, size, and margin to the PDF.
                </p>
              </div>
            ) : null}

            <div className="pdf-side-actions">
              <Button
                type="button"
                onClick={() => void runTool()}
                disabled={
                  busy ||
                  files.length === 0 ||
                  (tool.id === 'split' &&
                    splitMode === 'pages' &&
                    selectedPages.length === 0)
                }
              >
                {busy ? 'Working…' : actionLabel}
              </Button>
              {files.length === 0 ? (
                <Button type="button" variant="secondary" onClick={() => inputRef.current?.click()}>
                  Choose files
                </Button>
              ) : null}
            </div>
          </aside>
        </div>
      )}

      <p className="pdf-footnote muted">
        Previews and processing stay on your device. Stronger compress redraws pages as images (free, may
        reduce sharpness).
      </p>
    </AppPage>
  );
}
