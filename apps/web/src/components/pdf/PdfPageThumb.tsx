import { memo, useEffect, useState } from 'react';
import { renderPdfPageThumb } from '../../pdf/thumbnails';
import type { ImagePdfOptions } from '../../pdf/pdfTools';

export const PdfPageThumb = memo(function PdfPageThumb({
  file,
  pageIndex,
  width = 160,
  rotate = 0,
  label,
  className,
}: {
  file: File;
  pageIndex: number;
  width?: number;
  rotate?: number;
  label?: string;
  className?: string;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setFailed(false);
    void renderPdfPageThumb(file, pageIndex, width, rotate)
      .then((url) => {
        if (alive) setSrc(url);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [file, pageIndex, width, rotate]);

  return (
    <figure className={className ? `pdf-thumb ${className}` : 'pdf-thumb'}>
      <div className="pdf-thumb-frame">
        {src ? (
          <img src={src} alt={label ?? `Page ${pageIndex + 1}`} draggable={false} decoding="async" />
        ) : failed ? (
          <span className="pdf-thumb-fallback">Preview unavailable</span>
        ) : (
          <span className="pdf-thumb-fallback">Loading…</span>
        )}
      </div>
      {label != null ? <figcaption>{label}</figcaption> : null}
    </figure>
  );
});

export const ImageThumb = memo(function ImageThumb({
  file,
  label,
  className,
  layout,
}: {
  file: File;
  label?: string;
  className?: string;
  /** Live page preview for JPG→PDF options */
  layout?: ImagePdfOptions;
}) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <figure className={className ? `pdf-thumb ${className}` : 'pdf-thumb'}>
      {layout ? (
        <div className="pdf-image-sheet-host">
          <div
            className={[
              'pdf-image-sheet',
              `is-${layout.orientation}`,
              `size-${layout.pageSize}`,
              `margin-${layout.margin}`,
            ].join(' ')}
          >
            {src ? (
              <img src={src} alt={label ?? file.name} draggable={false} decoding="async" />
            ) : null}
          </div>
        </div>
      ) : (
        <div className="pdf-thumb-frame">
          {src ? (
            <img src={src} alt={label ?? file.name} draggable={false} decoding="async" />
          ) : null}
        </div>
      )}
      {label != null ? <figcaption>{label}</figcaption> : null}
    </figure>
  );
});
