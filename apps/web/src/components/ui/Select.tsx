import {
  Children,
  isValidElement,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';

type OptionItem = {
  value: string;
  label: string;
  disabled?: boolean;
};

type Props = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> & {
  compact?: boolean;
  children?: ReactNode;
};

const PANEL_ESTIMATE = 280;
const VIEWPORT_GAP = 8;

function collectOptions(children: ReactNode): OptionItem[] {
  const items: OptionItem[] = [];

  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    if (child.type !== 'option') return;
    const props = child.props as {
      value?: string | number;
      disabled?: boolean;
      children?: ReactNode;
    };
    const label = String(props.children ?? props.value ?? '').trim();
    const value = props.value === undefined || props.value === null ? label : String(props.value);
    items.push({
      value,
      label: label || value,
      disabled: Boolean(props.disabled),
    });
  });

  return items;
}

function makeChangeEvent(value: string): ChangeEvent<HTMLSelectElement> {
  return {
    target: { value } as HTMLSelectElement,
    currentTarget: { value } as HTMLSelectElement,
  } as ChangeEvent<HTMLSelectElement>;
}

export function Select({
  id,
  name,
  value,
  defaultValue,
  onChange,
  children,
  className,
  compact,
  disabled,
  required,
  'aria-label': ariaLabel,
  ...rest
}: Props) {
  const reactId = useId();
  const listboxId = `${reactId}-listbox`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [panelStyle, setPanelStyle] = useState<CSSProperties>({});
  const [activeIndex, setActiveIndex] = useState(0);
  const [internalValue, setInternalValue] = useState(String(defaultValue ?? ''));

  const options = useMemo(() => collectOptions(children), [children]);
  const controlled = value !== undefined;
  const currentValue = controlled ? String(value ?? '') : internalValue;
  const selected = options.find((o) => o.value === currentValue) ?? null;
  const displayLabel = selected?.label || 'Select…';
  const placeholderSelected = !selected || selected.value === '';

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_GAP;
    const openUp = spaceBelow < Math.min(PANEL_ESTIMATE, 220) && rect.top > spaceBelow;
    const maxHeight = Math.max(160, Math.min(320, openUp ? rect.top - VIEWPORT_GAP : spaceBelow));
    setPanelStyle({
      position: 'fixed',
      left: Math.max(VIEWPORT_GAP, Math.min(rect.left, window.innerWidth - rect.width - VIEWPORT_GAP)),
      width: Math.max(rect.width, compact ? 160 : 220),
      top: openUp ? undefined : rect.bottom + 6,
      bottom: openUp ? window.innerHeight - rect.top + 6 : undefined,
      maxHeight,
      zIndex: 1200,
    });
  }, [open, compact, options.length]);

  useEffect(() => {
    if (!open) return;
    const selectedIdx = Math.max(
      0,
      options.findIndex((o) => o.value === currentValue && !o.disabled),
    );
    setActiveIndex(selectedIdx === -1 ? 0 : selectedIdx);
    // Focus listbox for keyboard navigation after open.
    requestAnimationFrame(() => panelRef.current?.focus());

    function onPointer(event: MouseEvent) {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    function onReposition() {
      setOpen(false);
    }
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
  }, [open, options, currentValue]);

  function commit(next: string) {
    if (!controlled) setInternalValue(next);
    onChange?.(makeChangeEvent(next));
    setOpen(false);
    triggerRef.current?.focus();
  }

  function onTriggerKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setOpen(true);
    }
  }

  function onPanelKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((i) => {
        let next = i;
        for (let step = 0; step < options.length; step += 1) {
          next = (next + 1) % options.length;
          if (!options[next]?.disabled) return next;
        }
        return i;
      });
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((i) => {
        let next = i;
        for (let step = 0; step < options.length; step += 1) {
          next = (next - 1 + options.length) % options.length;
          if (!options[next]?.disabled) return next;
        }
        return i;
      });
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const opt = options[activeIndex];
      if (opt && !opt.disabled) commit(opt.value);
    }
  }

  return (
    <span className={cn('select-wrap', compact && 'select-wrap-compact', open && 'select-wrap-open')}>
      {/* Native select kept for forms / accessibility / required validation */}
      <select
        id={id}
        name={name}
        value={currentValue}
        required={required}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        className="select-native-mirror"
        onChange={(e) => {
          if (!controlled) setInternalValue(e.target.value);
          onChange?.(e);
        }}
        {...rest}
      >
        {children}
      </select>

      <button
        ref={triggerRef}
        type="button"
        id={id ? `${id}-trigger` : undefined}
        className={cn(
          'select-trigger',
          compact && 'select-trigger-compact',
          open && 'select-trigger-open',
          placeholderSelected && 'select-trigger-placeholder',
          className,
        )}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((v) => !v)}
        onKeyDown={onTriggerKeyDown}
      >
        <span className="select-trigger-label">{displayLabel}</span>
        <span className={cn('select-trigger-icon', open && 'select-trigger-icon-open')} aria-hidden>
          <ChevronDown size={16} strokeWidth={2.25} />
        </span>
      </button>

      {open
        ? createPortal(
            <div
              ref={panelRef}
              id={listboxId}
              className="select-panel"
              style={panelStyle}
              role="listbox"
              tabIndex={-1}
              aria-activedescendant={`${listboxId}-opt-${activeIndex}`}
              onKeyDown={onPanelKeyDown}
            >
              <div className="select-panel-scroll">
                {options.map((opt, index) => {
                  const isSelected = opt.value === currentValue;
                  const isActive = index === activeIndex;
                  return (
                    <button
                      key={`${opt.value}-${index}`}
                      id={`${listboxId}-opt-${index}`}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      disabled={opt.disabled}
                      className={cn(
                        'select-option',
                        isSelected && 'select-option-selected',
                        isActive && 'select-option-active',
                      )}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => {
                        if (!opt.disabled) commit(opt.value);
                      }}
                    >
                      <span className="select-option-label">{opt.label}</span>
                      {isSelected ? (
                        <Check className="select-option-check" size={15} strokeWidth={2.5} aria-hidden />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>,
            document.body,
          )
        : null}
    </span>
  );
}
