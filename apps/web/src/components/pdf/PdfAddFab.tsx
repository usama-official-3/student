import { useEffect, useId, useRef, useState } from 'react';
import { Monitor, Plus, X } from 'lucide-react';

type Props = {
  fileCount: number;
  onPickComputer: () => void;
  onPickGoogleDrive?: () => void;
};

/** Google Drive mark — three triangles. */
function GoogleDriveIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
      <path fill="currentColor" d="M12 2.5 7.5 10.5h9z" opacity="0.72" />
      <path fill="currentColor" d="M2.5 18.5 7.5 10.5 12 18.5z" opacity="0.95" />
      <path fill="currentColor" d="M12 18.5 16.5 10.5 21.5 18.5z" opacity="0.8" />
    </svg>
  );
}

/**
 * iLovePDF-style add FAB: + expands to Computer / Google Drive.
 */
export function PdfAddFab({ fileCount, onPickComputer, onPickGoogleDrive }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const labelId = useId();

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function pickComputer() {
    setOpen(false);
    onPickComputer();
  }

  function pickDrive() {
    setOpen(false);
    onPickGoogleDrive?.();
  }

  return (
    <div
      ref={rootRef}
      className={open ? 'pdf-fab-menu is-open' : 'pdf-fab-menu'}
      role="group"
      aria-label="Add files"
    >
      <div className="pdf-fab-stack">
        <button
          type="button"
          className="pdf-fab-add"
          aria-expanded={open}
          aria-controls={labelId}
          aria-label={open ? 'Close add menu' : 'Add more files'}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={22} strokeWidth={2.4} /> : <Plus size={22} strokeWidth={2.4} />}
          {fileCount > 0 ? <span className="pdf-fab-badge">{fileCount}</span> : null}
        </button>
        {!open ? (
          <span className="pdf-fab-tip" aria-hidden>
            Add more files
          </span>
        ) : null}

        <div id={labelId} className="pdf-fab-actions" hidden={!open}>
          <button
            type="button"
            className="pdf-fab-action"
            onClick={pickComputer}
            aria-label="Computer"
            title="Computer"
          >
            <span className="pdf-fab-action-tip">Computer</span>
            <span className="pdf-fab-action-btn" aria-hidden>
              <Monitor size={18} strokeWidth={2.2} />
            </span>
          </button>
          <button
            type="button"
            className="pdf-fab-action"
            onClick={pickDrive}
            aria-label="Google Drive"
            title="Google Drive"
          >
            <span className="pdf-fab-action-tip">Google Drive</span>
            <span className="pdf-fab-action-btn" aria-hidden>
              <GoogleDriveIcon />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
