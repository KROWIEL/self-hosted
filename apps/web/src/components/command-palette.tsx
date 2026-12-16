'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Project, listProjects } from '@/lib/api';
import { TKey, useI18n } from '@/i18n';

type Page = { href: string; label: TKey };
type Entry = { href: string; title: string; hint: string; group: TKey };

/** Matches every word of the query against the entry, in any order. */
export function matches(entry: Pick<Entry, 'title' | 'hint'>, query: string): boolean {
  const hay = `${entry.title} ${entry.hint}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => hay.includes(word));
}

export function CommandPalette({ pages, onClose }: { pages: Page[]; onClose: () => void }) {
  const { t } = useI18n();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [projects, setProjects] = useState<Project[]>([]);
  const [cursor, setCursor] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    listProjects()
      .then(setProjects)
      .catch(() => {
        /* pages stay searchable without the API */
      });
  }, []);

  const entries = useMemo<Entry[]>(
    () => [
      ...pages.map((p) => ({ href: p.href, title: t(p.label), hint: '', group: 'palette.pages' as TKey })),
      ...projects.map((p) => ({
        href: `/projects/${p.id}`,
        title: p.name,
        hint: t('palette.servicesCount', { n: p.services.length }),
        group: 'palette.projects' as TKey,
      })),
      ...projects.flatMap((p) =>
        p.services.map((s) => ({
          href: `/services/${s.id}`,
          title: s.name,
          hint: p.name,
          group: 'palette.services' as TKey,
        })),
      ),
    ],
    [pages, projects, t],
  );

  const shown = useMemo(() => entries.filter((e) => matches(e, query)).slice(0, 50), [entries, query]);

  useEffect(() => setCursor(0), [query]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${cursor}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [cursor]);

  function go(entry: Entry | undefined) {
    if (!entry) return;
    onClose();
    router.push(entry.href);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCursor((c) => Math.min(c + 1, shown.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCursor((c) => Math.max(c - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      go(shown[cursor]);
    } else if (e.key === 'Escape') {
      onClose();
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-start justify-center bg-black/40 p-4 pt-[12vh]" onClick={onClose}>
      <div
        role="dialog"
        aria-label={t('nav.search')}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/[0.09] bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={t('palette.placeholder')}
          className="w-full border-b border-white/[0.09] bg-transparent px-5 py-4 text-[15px] text-white placeholder-neutral-500 outline-none"
        />
        <ul ref={listRef} className="max-h-[50vh] overflow-y-auto p-2">
          {shown.length === 0 && <li className="px-3 py-6 text-center text-sm text-neutral-500">{t('palette.empty')}</li>}
          {shown.map((e, i) => (
            <li key={e.href}>
              {(i === 0 || shown[i - 1].group !== e.group) && (
                <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  {t(e.group)}
                </p>
              )}
              <button
                data-index={i}
                onMouseMove={() => setCursor(i)}
                onClick={() => go(e)}
                className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm ${
                  i === cursor ? 'bg-white/[0.07] text-white' : 'text-neutral-300'
                }`}
              >
                <span className="truncate">{e.title}</span>
                {e.hint && <span className="shrink-0 text-xs text-neutral-500">{e.hint}</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>,
    document.body,
  );
}
