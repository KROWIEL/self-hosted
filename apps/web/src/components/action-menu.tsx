'use client';

import { ReactNode, useEffect, useRef, useState } from 'react';
import { Svg } from '@/components/icons';
import { useI18n } from '@/i18n';

export interface MenuItem {
  label: string;
  onClick: () => void;
  icon?: ReactNode;
  disabled?: boolean;
  danger?: boolean;
  /** Draws a divider above this item. */
  separated?: boolean;
}

/** A «…» button that opens a short list of secondary actions. */
export function ActionMenu({
  items,
  className = '',
  align = 'right',
}: {
  items: MenuItem[];
  className?: string;
  align?: 'left' | 'right';
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    list.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function onListKey(e: React.KeyboardEvent) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const buttons = [
      ...(list.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []),
    ];
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const next = e.key === 'ArrowDown' ? at + 1 : at - 1;
    buttons[(next + buttons.length) % buttons.length]?.focus();
  }

  return (
    <div ref={root} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('common.moreActions')}
        title={t('common.moreActions')}
        className="btn-ghost px-2.5"
      >
        <Svg size={16}>
          <circle cx="5" cy="12" r="1" />
          <circle cx="12" cy="12" r="1" />
          <circle cx="19" cy="12" r="1" />
        </Svg>
      </button>
      {open && (
        <div
          ref={list}
          role="menu"
          onKeyDown={onListKey}
          className={`absolute top-full z-30 mt-1.5 min-w-[190px] rounded-xl border border-white/10 bg-card p-1 shadow-soft ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {items.map((item) => (
            <div key={item.label}>
              {item.separated && <div className="my-1 h-px bg-white/[0.08]" />}
              <button
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={() => {
                  setOpen(false);
                  item.onClick();
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm outline-none transition-colors focus-visible:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-40 ${
                  item.danger
                    ? 'text-red-300 hover:bg-red-400/10'
                    : 'text-neutral-200 hover:bg-white/[0.06]'
                }`}
              >
                {item.icon && <span className="text-neutral-500">{item.icon}</span>}
                {item.label}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
