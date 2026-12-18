import {
  useCallback,
  useEffect,
  useRef,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { GripVertical, Trash2 } from 'lucide-react';

const REORDER_MIME = 'application/x-studentos-reorder';
const DRAG_THRESHOLD_PX = 4;

type Props = {
  itemCount: number;
  onReorder: (from: number, to: number) => void;
  onRemove?: (index: number) => void;
  renderItem: (index: number) => ReactNode;
  getKey: (index: number) => string;
  emptyHint?: string;
};

type CardRect = {
  left: number;
  top: number;
  right: number;
  bottom: number;
  cx: number;
  cy: number;
};

type DragSession = {
  from: number;
  pointerId: number;
  offsetX: number;
  offsetY: number;
  startX: number;
  startY: number;
  active: boolean;
  ghost: HTMLDivElement;
  source: HTMLDivElement;
};

/**
 * iLovePDF-style reorder: zero React updates while dragging.
 * Ghost + drop highlights are pure DOM / rAF.
 */
export function SortableBoard({
  itemCount,
  onReorder,
  onRemove,
  renderItem,
  getKey,
  emptyHint = 'Drag cards to change order',
}: Props) {
  const boardRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sessionRef = useRef<DragSession | null>(null);
  const overRef = useRef<number | null>(null);
  const rectsRef = useRef<(CardRect | null)[]>([]);
  const rafRef = useRef(0);
  const pendingPtr = useRef<{ x: number; y: number } | null>(null);
  const onReorderRef = useRef(onReorder);
  onReorderRef.current = onReorder;

  const cacheRects = useCallback(() => {
    rectsRef.current = cardRefs.current.map((el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        left: r.left,
        top: r.top,
        right: r.right,
        bottom: r.bottom,
        cx: r.left + r.width / 2,
        cy: r.top + r.height / 2,
      };
    });
  }, []);

  const hitIndex = useCallback((clientX: number, clientY: number, skip: number) => {
    let best = skip;
    let bestDist = Number.POSITIVE_INFINITY;
    const rects = rectsRef.current;
    for (let i = 0; i < rects.length; i += 1) {
      if (i === skip) continue;
      const r = rects[i];
      if (!r) continue;
      // Prefer the card the pointer is actually inside; else nearest center.
      if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
        return i;
      }
      const dist = (r.cx - clientX) ** 2 + (r.cy - clientY) ** 2;
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    return best;
  }, []);

  const paintOver = useCallback((next: number | null, from: number) => {
    const prev = overRef.current;
    if (prev === next) return;
    if (prev != null && prev !== from) {
      cardRefs.current[prev]?.classList.remove('is-drop-target');
    }
    if (next != null && next !== from) {
      cardRefs.current[next]?.classList.add('is-drop-target');
    }
    overRef.current = next;
  }, []);

  const teardown = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    pendingPtr.current = null;
    const s = sessionRef.current;
    if (s) {
      s.source.classList.remove('is-dragging');
      s.ghost.remove();
      try {
        s.source.releasePointerCapture(s.pointerId);
      } catch {
        /* already released */
      }
    }
    const from = s?.from ?? -1;
    const prevOver = overRef.current;
    if (prevOver != null && prevOver !== from) {
      cardRefs.current[prevOver]?.classList.remove('is-drop-target');
    }
    sessionRef.current = null;
    overRef.current = null;
    document.body.classList.remove('pdf-is-reordering');
  }, []);

  const flushMove = useCallback(() => {
    rafRef.current = 0;
    const s = sessionRef.current;
    const ptr = pendingPtr.current;
    if (!s || !ptr) return;
    pendingPtr.current = null;

    const { x, y } = ptr;
    if (!s.active) {
      const dx = x - s.startX;
      const dy = y - s.startY;
      if (dx * dx + dy * dy < DRAG_THRESHOLD_PX * DRAG_THRESHOLD_PX) return;
      s.active = true;
      s.source.classList.add('is-dragging');
      s.ghost.style.visibility = 'visible';
      document.body.classList.add('pdf-is-reordering');
      cacheRects();
    }

    s.ghost.style.transform = `translate3d(${x - s.offsetX}px, ${y - s.offsetY}px, 0) scale(1.04)`;
    paintOver(hitIndex(x, y, s.from), s.from);
  }, [cacheRects, hitIndex, paintOver]);

  const scheduleMove = useCallback(
    (x: number, y: number) => {
      pendingPtr.current = { x, y };
      if (!rafRef.current) {
        rafRef.current = requestAnimationFrame(flushMove);
      }
    },
    [flushMove],
  );

  function endDrag(commit: boolean) {
    const s = sessionRef.current;
    if (!s) return;
    const from = s.from;
    const to = overRef.current;
    const didDrag = s.active;
    teardown();
    if (commit && didDrag && to != null && to !== from) {
      onReorderRef.current(from, to);
    }
  }

  function onPointerDown(index: number, e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, textarea, select')) return;
    if (sessionRef.current) endDrag(false);

    const el = cardRefs.current[index];
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const ghost = document.createElement('div');
    ghost.className = 'pdf-drag-ghost';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.width = `${rect.width}px`;
    ghost.style.height = `${rect.height}px`;
    ghost.style.transform = `translate3d(${rect.left}px, ${rect.top}px, 0)`;
    ghost.style.visibility = 'hidden';

    const thumb = el.querySelector('.pdf-thumb');
    if (thumb) {
      ghost.appendChild(thumb.cloneNode(true));
    } else {
      const clone = el.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('.pdf-card-tools, .pdf-drag-handle').forEach((n) => n.remove());
      while (clone.firstChild) ghost.appendChild(clone.firstChild);
    }
    document.body.appendChild(ghost);

    const session: DragSession = {
      from: index,
      pointerId: e.pointerId,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      startX: e.clientX,
      startY: e.clientY,
      active: false,
      ghost,
      source: el,
    };
    sessionRef.current = session;
    overRef.current = index;
    cacheRects();
    el.setPointerCapture(e.pointerId);
    e.preventDefault();
  }

  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const s = sessionRef.current;
    if (!s || e.pointerId !== s.pointerId) return;
    scheduleMove(e.clientX, e.clientY);
  }

  function onPointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    const s = sessionRef.current;
    if (!s || e.pointerId !== s.pointerId) return;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      flushMove();
    }
    endDrag(true);
  }

  function onPointerCancel(e: ReactPointerEvent<HTMLDivElement>) {
    const s = sessionRef.current;
    if (!s || e.pointerId !== s.pointerId) return;
    endDrag(false);
  }

  useEffect(() => () => teardown(), [teardown]);

  useEffect(() => {
    teardown();
  }, [itemCount, teardown]);

  if (itemCount === 0) return null;

  cardRefs.current.length = itemCount;

  return (
    <div
      ref={boardRef}
      className="pdf-preview-board pdf-sortable-board"
      role="list"
      aria-label={emptyHint}
    >
      {Array.from({ length: itemCount }, (_, index) => (
        <div
          key={getKey(index)}
          ref={(node) => {
            cardRefs.current[index] = node;
          }}
          role="listitem"
          className="pdf-preview-card pdf-sortable-card"
          onPointerDown={(e) => onPointerDown(index, e)}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
        >
          <span className="pdf-drag-handle" aria-hidden title="Drag to reorder">
            <GripVertical size={16} />
          </span>
          {renderItem(index)}
          {onRemove ? (
            <div className="pdf-card-tools">
              <button
                type="button"
                className="pdf-mini danger"
                aria-label="Remove"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(index);
                }}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ) : null}
        </div>
      ))}
      {itemCount > 1 ? <p className="pdf-drag-hint">{emptyHint}</p> : null}
    </div>
  );
}

/** Kept so stage file-drop handlers ignore legacy HTML5 reorder MIME if present. */
export function isInternalReorderDrag(e: DragEvent) {
  return Array.from(e.dataTransfer.types).includes(REORDER_MIME);
}
