import type { CSSProperties } from 'react';
import {
  Bold,
  Highlighter,
  Italic,
  Link2,
  List,
  Underline,
} from 'lucide-react';
import { cn } from '../lib/cn';
import type { TextFormat } from './types';

type Props = {
  format: TextFormat;
  className?: string;
  style?: CSSProperties;
  onChange: (next: TextFormat) => void;
};

function normalizeLink(raw: string): string | undefined {
  const value = raw.trim();
  if (!value) return undefined;
  if (/^https?:\/\//i.test(value)) return value;
  return `https://${value}`;
}

export function TextFormatBar({ format, className, style, onChange }: Props) {
  const toggle = (key: keyof TextFormat) => {
    if (key === 'link') return;
    onChange({ ...format, [key]: !format[key] });
  };

  const editLink = () => {
    const current = format.link ?? '';
    const next = window.prompt('Link URL (leave empty to remove)', current);
    if (next === null) return;
    onChange({ ...format, link: normalizeLink(next) });
  };

  const items: {
    key: keyof TextFormat;
    label: string;
    icon: typeof Bold;
    active: boolean;
    onClick: () => void;
  }[] = [
    {
      key: 'bold',
      label: 'Bold',
      icon: Bold,
      active: Boolean(format.bold),
      onClick: () => toggle('bold'),
    },
    {
      key: 'italic',
      label: 'Italic',
      icon: Italic,
      active: Boolean(format.italic),
      onClick: () => toggle('italic'),
    },
    {
      key: 'underline',
      label: 'Underline',
      icon: Underline,
      active: Boolean(format.underline),
      onClick: () => toggle('underline'),
    },
    {
      key: 'link',
      label: format.link ? 'Edit link' : 'Add link',
      icon: Link2,
      active: Boolean(format.link),
      onClick: editLink,
    },
    {
      key: 'bulletList',
      label: 'Bulleted list',
      icon: List,
      active: Boolean(format.bulletList),
      onClick: () => toggle('bulletList'),
    },
    {
      key: 'highlight',
      label: 'Highlight',
      icon: Highlighter,
      active: Boolean(format.highlight),
      onClick: () => toggle('highlight'),
    },
  ];

  return (
    <div
      className={cn('sos-text-format-bar', className)}
      style={style}
      role="toolbar"
      aria-label="Text formatting"
      onMouseDown={(e) => e.preventDefault()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {items.map(({ key, label, icon: Icon, active, onClick }) => (
        <button
          key={key}
          type="button"
          className={cn('sos-text-format-btn', active && 'active')}
          title={label}
          aria-label={label}
          aria-pressed={active}
          onClick={onClick}
        >
          <Icon size={16} strokeWidth={2.2} aria-hidden />
        </button>
      ))}
    </div>
  );
}
