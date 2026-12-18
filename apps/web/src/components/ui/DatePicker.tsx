import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/cn';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const PANEL_WIDTH = 292;
const PANEL_ESTIMATE_HEIGHT = 320;
const VIEWPORT_GAP = 8;

type Props = {
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  min?: string;
  max?: string;
  placeholder?: string;
  className?: string;
  'aria-label'?: string;
};

function parseIso(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return null;
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return date;
}

function toIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function formatDisplay(value: string): string {
  const date = parseIso(value);
  if (!date) return '';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function clampMonth(year: number, month: number): { year: number; month: number } {
  if (month < 0) return { year: year - 1, month: 11 };
  if (month > 11) return { year: year + 1, month: 0 };
  return { year, month };
}

function buildGrid(year: number, month: number): Array<Date | null> {
  const first = new Date(year, month, 1);
  const startPad = first.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Array<Date | null> = [];
  for (let i = 0; i < startPad; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, month, day));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

type PanelPos = { top: number; left: number; placement: 'below' | 'above' };

function panelWidthForViewport(): number {
  const vw = window.innerWidth;
  if (vw <= 380) return Math.max(260, vw - 12);
  if (vw <= 640) return Math.min(320, vw - 16);
  return Math.min(PANEL_WIDTH, vw - 16);
}

function computePosition(trigger: DOMRect): PanelPos {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = panelWidthForViewport();
  const spaceBelow = vh - trigger.bottom - VIEWPORT_GAP;
  const spaceAbove = trigger.top - VIEWPORT_GAP;
  const placement: 'below' | 'above' =
    spaceBelow >= Math.min(PANEL_ESTIMATE_HEIGHT, vh * 0.5) || spaceBelow >= spaceAbove
      ? 'below'
      : 'above';

  let left = vw <= 640 ? Math.max(VIEWPORT_GAP, (vw - width) / 2) : trigger.left;
  if (left + width > vw - VIEWPORT_GAP) {
    left = Math.max(VIEWPORT_GAP, vw - width - VIEWPORT_GAP);
  }
  left = Math.max(VIEWPORT_GAP, left);

  const top =
    placement === 'below'
      ? Math.min(trigger.bottom + VIEWPORT_GAP, Math.max(VIEWPORT_GAP, vh - 120))
      : Math.max(VIEWPORT_GAP, trigger.top - PANEL_ESTIMATE_HEIGHT - VIEWPORT_GAP);

  return { top, left, placement };
}

export function DatePicker({
  id,
  name,
  value,
  onChange,
  required,
  disabled,
  min,
  max,
  placeholder = 'Select date',
  className,
  'aria-label': ariaLabel,
}: Props) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const panelId = `${fieldId}-panel`;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const selected = parseIso(value);
  const today = startOfDay(new Date());
  const minDate = min ? parseIso(min) : null;
  const maxDate = max ? parseIso(max) : null;

  const initialView = selected ?? today;
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(initialView.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialView.getMonth());
  const [pos, setPos] = useState<PanelPos | null>(null);

  function updatePosition() {
    const trigger = triggerRef.current?.getBoundingClientRect();
    if (!trigger) return;
    const next = computePosition(trigger);
    const panel = panelRef.current;
    if (panel && next.placement === 'above') {
      const height = panel.getBoundingClientRect().height || PANEL_ESTIMATE_HEIGHT;
      next.top = Math.max(VIEWPORT_GAP, trigger.top - height - VIEWPORT_GAP);
    }
    setPos(next);
  }

  useEffect(() => {
    if (!open) return;
    const focus = selected ?? today;
    setViewYear(focus.getFullYear());
    setViewMonth(focus.getMonth());
  }, [open, value]);

  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    updatePosition();
    function onReposition() {
      updatePosition();
    }
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);
    return () => {
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
  }, [open, viewMonth, viewYear]);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      const target = event.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const cells = useMemo(() => buildGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  function isDisabled(date: Date): boolean {
    const day = startOfDay(date);
    if (minDate && day < startOfDay(minDate)) return true;
    if (maxDate && day > startOfDay(maxDate)) return true;
    return false;
  }

  function shiftMonth(delta: number) {
    const next = clampMonth(viewYear, viewMonth + delta);
    setViewYear(next.year);
    setViewMonth(next.month);
  }

  function pick(date: Date) {
    if (isDisabled(date)) return;
    onChange(toIso(date));
    setOpen(false);
  }

  function onTriggerKey(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setOpen(true);
    }
  }

  const label = formatDisplay(value) || placeholder;
  const width = typeof window !== 'undefined' ? panelWidthForViewport() : PANEL_WIDTH;
  const panelStyle: CSSProperties = pos
    ? {
        position: 'fixed',
        top: pos.top,
        left: pos.left,
        width,
        maxHeight: typeof window !== 'undefined' ? Math.min(520, window.innerHeight - 24) : 520,
        zIndex: 1200,
      }
    : {
        position: 'fixed',
        top: 0,
        left: 0,
        width,
        zIndex: 1200,
        visibility: 'hidden',
        pointerEvents: 'none',
      };

  const panel =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={panelRef}
            id={panelId}
            className={cn('date-picker-panel', pos?.placement === 'above' && 'above')}
            style={panelStyle}
            role="dialog"
            aria-modal="false"
            aria-label="Choose date"
          >
            <div className="date-picker-toolbar">
              <button
                type="button"
                className="date-picker-nav"
                aria-label="Previous month"
                onClick={() => shiftMonth(-1)}
              >
                <ChevronLeft size={16} aria-hidden />
              </button>
              <p className="date-picker-month">
                {MONTHS[viewMonth]} {viewYear}
              </p>
              <button
                type="button"
                className="date-picker-nav"
                aria-label="Next month"
                onClick={() => shiftMonth(1)}
              >
                <ChevronRight size={16} aria-hidden />
              </button>
            </div>

            <div className="date-picker-weekdays" aria-hidden>
              {WEEKDAYS.map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>

            <div className="date-picker-grid" role="grid" aria-label={`${MONTHS[viewMonth]} ${viewYear}`}>
              {cells.map((date, index) => {
                if (!date) {
                  return <span key={`empty-${index}`} className="date-picker-cell empty" />;
                }
                const iso = toIso(date);
                const selectedDay = selected ? sameDay(date, selected) : false;
                const todayDay = sameDay(date, today);
                const disabledDay = isDisabled(date);
                return (
                  <button
                    key={iso}
                    type="button"
                    role="gridcell"
                    className={cn(
                      'date-picker-cell',
                      selectedDay && 'selected',
                      todayDay && !selectedDay && 'today',
                    )}
                    disabled={disabledDay}
                    aria-selected={selectedDay}
                    aria-current={todayDay ? 'date' : undefined}
                    onClick={() => pick(date)}
                  >
                    {date.getDate()}
                  </button>
                );
              })}
            </div>

            <div className="date-picker-footer">
              <button
                type="button"
                className="date-picker-footer-btn"
                onClick={() => {
                  if (!isDisabled(today)) {
                    onChange(toIso(today));
                    setOpen(false);
                  }
                }}
                disabled={isDisabled(today)}
              >
              </button>
              {!required ? (
                <button
                  type="button"
                  className="date-picker-footer-btn ghost"
                  onClick={() => {
                    onChange('');
                    setOpen(false);
                  }}
                >
                  Clear
                </button>
              ) : (
                <span />
              )}
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div ref={rootRef} className={cn('date-picker', open && 'open', className)}>
      <input
        type="text"
        tabIndex={-1}
        aria-hidden
        name={name}
        value={value}
        required={required}
        readOnly
        className="date-picker-mirror"
        onFocus={() => triggerRef.current?.focus()}
      />
      <button
        ref={triggerRef}
        type="button"
        id={fieldId}
        className={cn('date-picker-trigger', !value && 'placeholder')}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={ariaLabel ?? placeholder}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={onTriggerKey}
      >
        <span>{label}</span>
        <span className="date-picker-trigger-icon" aria-hidden>
          <CalendarDays size={16} strokeWidth={2.1} />
        </span>
      </button>
      {panel}
    </div>
  );
}
