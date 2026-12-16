'use client';

import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n';
import { Svg } from '@/components/icons';
import { THEME_KEY, ThemeChoice, readThemeChoice, resolveTheme } from '@/lib/theme';

const OPTIONS: { value: ThemeChoice; label: 'theme.system' | 'theme.light' | 'theme.dark'; icon: JSX.Element }[] = [
  {
    value: 'system',
    label: 'theme.system',
    icon: (
      <Svg size={14}>
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M8 20h8M12 16v4" />
      </Svg>
    ),
  },
  {
    value: 'light',
    label: 'theme.light',
    icon: (
      <Svg size={14}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </Svg>
    ),
  },
  {
    value: 'dark',
    label: 'theme.dark',
    icon: (
      <Svg size={14}>
        <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />
      </Svg>
    ),
  },
];

function apply(choice: ThemeChoice) {
  document.documentElement.dataset.theme = resolveTheme(choice);
}

export function ThemeSwitcher() {
  const { t } = useI18n();
  const [choice, setChoice] = useState<ThemeChoice>('system');

  useEffect(() => setChoice(readThemeChoice()), []);

  // While following the system, follow it live too.
  useEffect(() => {
    if (choice !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => apply('system');
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [choice]);

  function select(next: ThemeChoice) {
    setChoice(next);
    try {
      if (next === 'system') localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, next);
    } catch {
      /* ignore storage failures (private mode) */
    }
    apply(next);
  }

  return (
    <div className="inline-flex rounded-lg bg-white/[0.06] p-0.5">
      {OPTIONS.map((o) => {
        const active = choice === o.value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => select(o.value)}
            aria-pressed={active}
            aria-label={t(o.label)}
            title={t(o.label)}
            className={`grid h-6 w-6 place-items-center rounded-md transition-colors ${
              active ? 'bg-card text-white shadow-soft' : 'text-neutral-500 hover:text-white'
            }`}
          >
            {o.icon}
          </button>
        );
      })}
    </div>
  );
}
