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
import { CalendarClock, ChevronLeft, ChevronRight } from 'lucide-react';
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

const PANEL_WIDTH = 448;
const PANEL_ESTIMATE_HEIGHT = 390;
const VIEWPORT_GAP = 8;
const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5); // 0,5,...,55

type Props = {
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  'aria-label'?: string;
};

type Parts = {
  year: number;
  month: number;
  day: number;
  hour24: number;
  minute: number;
};

function pad(n: number) {
  return String(n).padStart(2, '0');
}

function parseLocalDateTime(value: string): Parts | null {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour24 = Number(m[4]);
  const minute = Number(m[5]);
  if (!year || !month || !day || hour24 > 23 || minute > 59) return null;
  return { year, month, day, hour24, minute };
}

function toLocalDateTime(parts: Parts): string {
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour24)}:${pad(parts.minute)}`;
}

function toDate(parts: Pick<Parts, 'year' | 'month' | 'day'>): Date {
  return new Date(parts.year, parts.month - 1, parts.day);
}

function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatDisplay(value: string): string {
  const parts = parseLocalDateTime(value);
  if (!parts) return '';
  const date = toDate(parts);
  const dateLabel = date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const hour12 = ((parts.hour24 + 11) % 12) + 1;
  const ampm = parts.hour24 >= 12 ? 'PM' : 'AM';
  return `${dateLabel} · ${hour12}:${pad(parts.minute)} ${ampm}`;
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
  for (let day = 1; day <= daysInMonth; day += 1) cells.push(new Date(year, month, day));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function hour24From12(hour12: number, ampm: 'AM' | 'PM'): number {
  if (ampm === 'AM') return hour12 === 12 ? 0 : hour12;
  return hour12 === 12 ? 12 : hour12 + 12;
}

function hour12From24(hour24: number): number {
  return ((hour24 + 11) % 12) + 1;
}

function ampmFrom24(hour24: number): 'AM' | 'PM' {
  return hour24 >= 12 ? 'PM' : 'AM';
}

type PanelPos = { top: number; left: number; placement: 'below' | 'above' };

function panelWidthForViewport(): number {
  const vw = window.innerWidth;
  if (vw <= 380) return Math.max(260, vw - 12);
  if (vw <= 640) return Math.min(360, vw - 16);
  return Math.min(PANEL_WIDTH, vw - 16);
}

function computePosition(trigger: DOMRect): PanelPos {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = panelWidthForViewport();
  const spaceBelow = vh - trigger.bottom - VIEWPORT_GAP;
  const spaceAbove = trigger.top - VIEWPORT_GAP;
  const placement: 'below' | 'above' =
    spaceBelow >= Math.min(PANEL_ESTIMATE_HEIGHT, vh * 0.55) || spaceBelow >= spaceAbove
      ? 'below'
      : 'above';

  // Center on narrow screens so the panel never clips.
  let left =
    vw <= 640
      ? Math.max(VIEWPORT_GAP, (vw - width) / 2)
      : trigger.left;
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

export function DateTimePicker({
  id,
  name,
  value,
  onChange,
  required,
  disabled,
  placeholder = 'Select date & time',
  className,
  'aria-label': ariaLabel,
}: Props) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const panelId = `${fieldId}-panel`;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const hourColRef = useRef<HTMLDivElement>(null);
  const minuteColRef = useRef<HTMLDivElement>(null);

  const parsed = parseLocalDateTime(value);
  const now = new Date();
  const fallback: Parts = {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
    hour24: now.getHours(),
    minute: Math.round(now.getMinutes() / 5) * 5 % 60,
  };
  const working = parsed ?? fallback;

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(working.year);
  const [viewMonth, setViewMonth] = useState(working.month - 1);
  const [draftDate, setDraftDate] = useState(toIsoDate(toDate(working)));
  const [hour12, setHour12] = useState(hour12From24(working.hour24));
  const [minute, setMinute] = useState(Math.round(working.minute / 5) * 5 % 60);
  const [ampm, setAmpm] = useState<'AM' | 'PM'>(ampmFrom24(working.hour24));
  const [pos, setPos] = useState<PanelPos | null>(null);

  function syncFromValue() {
    const next = parseLocalDateTime(value) ?? fallback;
    setViewYear(next.year);
    setViewMonth(next.month - 1);
    setDraftDate(toIsoDate(toDate(next)));
    setHour12(hour12From24(next.hour24));
    setMinute(Math.round(next.minute / 5) * 5 % 60);
    setAmpm(ampmFrom24(next.hour24));
  }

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
    syncFromValue();
  }, [open, value]);

  useEffect(() => {
    if (!open) return;
    const hourBtn = hourColRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    const minuteBtn = minuteColRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    hourBtn?.scrollIntoView({ block: 'center' });
    minuteBtn?.scrollIntoView({ block: 'center' });
  }, [open, hour12, minute]);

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
  const selectedDate = parseLocalDateTime(`${draftDate}T00:00`)
    ? toDate({
        year: Number(draftDate.slice(0, 4)),
        month: Number(draftDate.slice(5, 7)),
        day: Number(draftDate.slice(8, 10)),
      })
    : null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  function shiftMonth(delta: number) {
    const next = clampMonth(viewYear, viewMonth + delta);
    setViewYear(next.year);
    setViewMonth(next.month);
  }

  function commit(parts?: Partial<Parts>) {
    const baseDate = selectedDate ?? today;
    const next: Parts = {
      year: baseDate.getFullYear(),
      month: baseDate.getMonth() + 1,
      day: baseDate.getDate(),
      hour24: hour24From12(hour12, ampm),
      minute,
      ...parts,
    };
    onChange(toLocalDateTime(next));
  }

  function applyAndClose() {
    commit();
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
        maxHeight: typeof window !== 'undefined' ? Math.min(560, window.innerHeight - 24) : 560,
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
            className={cn('date-picker-panel date-time-picker-panel', pos?.placement === 'above' && 'above')}
            style={panelStyle}
            role="dialog"
            aria-modal="false"
            aria-label="Choose date and time"
          >
            <div className="date-time-picker-body">
              <div className="date-time-picker-calendar">
                <div className="date-picker-toolbar">
                  <button type="button" className="date-picker-nav" aria-label="Previous month" onClick={() => shiftMonth(-1)}>
                    <ChevronLeft size={16} aria-hidden />
                  </button>
                  <p className="date-picker-month">
                    {MONTHS[viewMonth]} {viewYear}
                  </p>
                  <button type="button" className="date-picker-nav" aria-label="Next month" onClick={() => shiftMonth(1)}>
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
                    if (!date) return <span key={`empty-${index}`} className="date-picker-cell empty" />;
                    const iso = toIsoDate(date);
                    const selectedDay = selectedDate ? sameDay(date, selectedDate) : false;
                    const todayDay = sameDay(date, today);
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
                        aria-selected={selectedDay}
                        onClick={() => setDraftDate(iso)}
                      >
                        {date.getDate()}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="date-time-picker-time" aria-label="Time">
                <div className="date-time-preview" aria-live="polite">
                  <span className="date-time-preview-digits">
                    {pad(hour12)}
                    <span className="date-time-preview-colon">:</span>
                    {pad(minute)}
                  </span>
                  <span className="date-time-preview-ampm">{ampm}</span>
                </div>

                <div className="date-time-ampm" role="group" aria-label="AM or PM">
                  {(['AM', 'PM'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      className={cn('date-time-ampm-btn', ampm === p && 'selected')}
                      aria-pressed={ampm === p}
                      onClick={() => setAmpm(p)}
                    >
                      {p}
                    </button>
                  ))}
                </div>

                <div className="date-time-columns">
                  <div className="date-time-col-wrap">
                    <span className="date-time-col-label">Hour</span>
                    <div ref={hourColRef} className="date-time-col" role="listbox" aria-label="Hour">
                      {HOURS.map((h) => (
                        <button
                          key={h}
                          type="button"
                          role="option"
                          aria-selected={hour12 === h}
                          className={cn('date-time-chip', hour12 === h && 'selected')}
                          onClick={() => setHour12(h)}
                        >
                          {pad(h)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="date-time-col-wrap">
                    <span className="date-time-col-label">Min</span>
                    <div ref={minuteColRef} className="date-time-col" role="listbox" aria-label="Minute">
                      {MINUTES.map((m) => (
                        <button
                          key={m}
                          type="button"
                          role="option"
                          aria-selected={minute === m}
                          className={cn('date-time-chip', minute === m && 'selected')}
                          onClick={() => setMinute(m)}
                        >
                          {pad(m)}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="date-picker-footer">
              <button
                type="button"
                className="date-picker-footer-btn"
                onClick={() => {
                  const t = new Date();
                  setDraftDate(toIsoDate(t));
                  setViewYear(t.getFullYear());
                  setViewMonth(t.getMonth());
                  setHour12(hour12From24(t.getHours()));
                  setMinute(Math.round(t.getMinutes() / 5) * 5 % 60);
                  setAmpm(ampmFrom24(t.getHours()));
                }}
              >
                Now
              </button>
              <div className="date-picker-footer-actions">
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
                ) : null}
                <button type="button" className="date-picker-footer-btn primary" onClick={applyAndClose}>
                  Apply
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div ref={rootRef} className={cn('date-picker date-time-picker', open && 'open', className)}>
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
          <CalendarClock size={16} strokeWidth={2.1} />
        </span>
      </button>
      {panel}
    </div>
  );
}
