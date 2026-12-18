import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronDown, Download, FileUp, Maximize2, Save, Trash2 } from 'lucide-react';
import { BoardCanvas } from '../boards/BoardCanvas';
import { downloadBoardPdf, downloadEditableBoard } from '../boards/exportBoard';
import {
  appendImageShape,
  emptyBoardDocument,
  parseBoardDocument,
  type BoardDocument,
} from '../boards/types';
import { useAuth } from '../auth/AuthContext';
import { Alert, Button, Input, Skeleton } from '../components/ui';
import {
  deleteBoard,
  getBoard,
  listBoardAssets,
  updateBoard,
  uploadBoardAsset,
  type Board,
  type BoardAsset,
} from '../lib/boards';
import { setPageMeta } from '../lib/meta';

export function BoardEditorPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { accessToken } = useAuth();
  const [board, setBoard] = useState<Board | null>(null);
  const [doc, setDoc] = useState<BoardDocument>(emptyBoardDocument());
  const [assets, setAssets] = useState<BoardAsset[]>([]);
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [loading, setLoading] = useState(true);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [exporting, setExporting] = useState<'pdf' | 'sosboard' | null>(null);
  const [selectedShapeId, setSelectedShapeId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const downloadWrapRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const docRef = useRef(doc);
  const titleRef = useRef(title);

  useEffect(() => {
    setPageMeta({ title: 'Board — STUDENTOS', description: 'STUDENTOS visual study board.' });
  }, []);

  // Mark the shell so CSS can force a full-height board canvas.
  useEffect(() => {
    document.documentElement.classList.add('sos-board-page');
    document.body.classList.add('sos-board-page');
    return () => {
      document.documentElement.classList.remove('sos-board-page');
      document.body.classList.remove('sos-board-page');
    };
  }, []);

  useEffect(() => {
    docRef.current = doc;
  }, [doc]);

  useEffect(() => {
    titleRef.current = title;
  }, [title]);

  const reload = useCallback(async () => {
    if (!accessToken || !id) return;
    setLoading(true);
    setError(null);
    try {
      const [b, a] = await Promise.all([
        getBoard(accessToken, id),
        listBoardAssets(accessToken, id),
      ]);
      setBoard(b.board);
      setTitle(b.board.title);
      setDoc(parseBoardDocument(b.board.documentJson));
      setAssets(a.assets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load board');
    } finally {
      setLoading(false);
    }
  }, [accessToken, id]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const persist = useCallback(
    async (nextTitle?: string, nextDoc?: BoardDocument) => {
      if (!accessToken || !id) return;
      setSaveState('saving');
      try {
        await updateBoard(accessToken, id, {
          title: nextTitle ?? titleRef.current,
          documentJson: nextDoc ?? docRef.current,
        });
        setSaveState('saved');
        window.setTimeout(() => setSaveState('idle'), 1600);
      } catch (err) {
        setSaveState('error');
        setError(err instanceof Error ? err.message : 'Save failed');
      }
    },
    [accessToken, id],
  );

  const scheduleSave = useCallback(
    (nextDoc: BoardDocument) => {
      setDoc(nextDoc);
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        void persist(undefined, nextDoc);
      }, 700);
    },
    [persist],
  );

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!downloadOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (!downloadWrapRef.current?.contains(e.target as Node)) setDownloadOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDownloadOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [downloadOpen]);

  async function exportPdf(mode: 'all' | 'selection' = 'all') {
    setExporting('pdf');
    setError(null);
    setDownloadOpen(false);
    try {
      await persist();
      const shapeIds =
        mode === 'selection' && selectedShapeId ? [selectedShapeId] : undefined;
      await downloadBoardPdf(titleRef.current, docRef.current, { shapeIds });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF export failed');
    } finally {
      setExporting(null);
    }
  }

  function exportEditable() {
    setExporting('sosboard');
    setError(null);
    setDownloadOpen(false);
    try {
      downloadEditableBoard(titleRef.current, docRef.current);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Download failed');
    } finally {
      setExporting(null);
    }
  }

  async function enterFullscreen() {
    const el = editorRef.current;
    if (!el) return;
    try {
      if (!window.document.fullscreenElement) await el.requestFullscreen();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Full screen unavailable');
    }
  }

  async function onPickFile(file: File | null) {
    if (!file || !accessToken || !id) return;
    setError(null);
    try {
      const uploaded = await uploadBoardAsset(accessToken, file, id);
      setAssets((prev) => [uploaded, ...prev.filter((a) => a.id !== uploaded.id)]);

      if (file.type.startsWith('image/')) {
        const next = appendImageShape(docRef.current, {
          src: uploaded.url,
          name: uploaded.originalName,
        });
        scheduleSave(next);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    }
  }

  if (loading) return <Skeleton height={420} />;

  if (!board) {
    return (
      <Alert tone="danger" title="Board not found">
        {error ?? 'This board does not exist.'}{' '}
        <Link to="/app/boards">Back to boards</Link>
      </Alert>
    );
  }

  return (
    <div className="board-editor" ref={editorRef}>
      <header className="board-editor-bar">
        <div className="board-editor-bar-left">
          <Link className="btn btn-ghost btn-sm" to="/app/boards">
            <ArrowLeft size={16} aria-hidden />
            <span className="board-btn-label">Boards</span>
          </Link>
          <Input
            className="board-editor-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => void persist(title)}
            aria-label="Board title"
          />
        </div>
        <div className="board-editor-bar-right">
          <span className="board-editor-save muted" data-state={saveState}>
            {saveState === 'saving'
              ? 'Saving…'
              : saveState === 'saved'
                ? 'Saved'
                : saveState === 'error'
                  ? 'Save failed'
                  : 'Autosave on'}
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,application/pdf"
            hidden
            onChange={(e) => {
              void onPickFile(e.target.files?.[0] ?? null);
              e.target.value = '';
            }}
          />
          <Button
            type="button"
            size="sm"
            variant="secondary"
            title="Upload image or PDF"
            onClick={() => fileInputRef.current?.click()}
          >
            <FileUp size={16} aria-hidden />
            <span className="board-btn-label">Image / PDF</span>
          </Button>
          <div className="board-download-wrap" ref={downloadWrapRef}>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              aria-expanded={downloadOpen}
              aria-haspopup="menu"
              disabled={exporting != null}
              title="Download"
              onClick={() => setDownloadOpen((o) => !o)}
            >
              <Download size={16} aria-hidden />
              <span className="board-btn-label">
                {exporting === 'pdf' ? 'Exporting…' : 'Download'}
              </span>
              <ChevronDown className="board-download-chevron" size={14} aria-hidden />
            </Button>
            {downloadOpen ? (
              <>
                <button
                  type="button"
                  className="board-download-backdrop"
                  aria-label="Close download menu"
                  onClick={() => setDownloadOpen(false)}
                />
                <div className="board-download-menu" role="menu">
                  <button type="button" role="menuitem" onClick={() => void exportPdf('all')}>
                    <strong>PDF — all work</strong>
                    <span>Fitted page around everything on the board</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    disabled={!selectedShapeId}
                    onClick={() => void exportPdf('selection')}
                  >
                    <strong>PDF — selection</strong>
                    <span>
                      {selectedShapeId
                        ? 'Fitted page around the selected item'
                        : 'Select something on the board first'}
                    </span>
                  </button>
                  <button type="button" role="menuitem" onClick={exportEditable}>
                    <strong>Editable board (.sosboard)</strong>
                    <span>Re-open later in STUDENTOS Boards</span>
                  </button>
                </div>
              </>
            ) : null}
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            title="Full screen"
            onClick={() => void enterFullscreen()}
          >
            <Maximize2 size={16} aria-hidden />
            <span className="board-btn-label">Full screen</span>
          </Button>
          <Button type="button" size="sm" title="Save" onClick={() => void persist()}>
            <Save size={16} aria-hidden />
            <span className="board-btn-label">Save</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="danger"
            title="Delete board"
            onClick={() => {
              if (!accessToken || !confirm('Delete this board permanently?')) return;
              void deleteBoard(accessToken, id).then(() => navigate('/app/boards'));
            }}
          >
            <Trash2 size={16} aria-hidden />
            <span className="board-btn-label">Delete</span>
          </Button>
        </div>
      </header>

      {error ? (
        <Alert tone="danger" title="Error">
          {error}
        </Alert>
      ) : null}

      <div className="board-editor-stage">
        <BoardCanvas
          document={doc}
          onChange={scheduleSave}
          onRequestImage={() => fileInputRef.current?.click()}
          onSelectionChange={setSelectedShapeId}
          className="board-editor-canvas"
        />
      </div>

      {assets.length > 0 ? (
        <details className="board-editor-assets" aria-label="Uploaded files">
          <summary>Files on this board ({assets.length})</summary>
          <ul>
            {assets.map((asset) => (
              <li key={asset.id}>
                <a href={asset.url} target="_blank" rel="noreferrer">
                  {asset.originalName}
                </a>
                <span className="muted">
                  {asset.mimeType} · {(asset.sizeBytes / 1024).toFixed(0)} KB
                </span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
