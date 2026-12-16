'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ManagedDatabase, ProjectMap, Service } from '@/lib/api';
import {
  DOMAIN_GAP,
  NODE_H,
  NODE_W,
  Pos,
  autoLayout,
  mergePositions,
  wire,
} from '@/lib/map-layout';
import { Svg } from '@/components/icons';
import { StatusText, formatCpu } from '@/components/ui';
import { useI18n, useTypeLabel } from '@/i18n';

export type MapSelection = { kind: 'service' | 'database'; id: string };

type View = { x: number; y: number; zoom: number };

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 1.6;
const DRAG_THRESHOLD = 4;
const PILL_H = 26;

const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));

function loadSaved(key: string): Record<string, Pos> {
  try {
    const raw = localStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, Pos>) : {};
  } catch {
    return {};
  }
}

export function ServiceIcon({ service, size = 16 }: { service: Service; size?: number }) {
  if (service.deployKind === 'compose') {
    return (
      <Svg size={size}>
        <path d="m12 3 9 5-9 5-9-5 9-5Z" />
        <path d="m3 13 9 5 9-5" />
      </Svg>
    );
  }
  return service.type === 'FRONTEND' ? (
    <Svg size={size}>
      <rect x="3" y="4" width="18" height="13" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </Svg>
  ) : (
    <Svg size={size}>
      <rect x="3" y="4" width="18" height="7" rx="2" />
      <rect x="3" y="13" width="18" height="7" rx="2" />
      <path d="M7 7.5h.01M7 16.5h.01" />
    </Svg>
  );
}

export function DatabaseIcon({ size = 16 }: { size?: number }) {
  return (
    <Svg size={size}>
      <ellipse cx="12" cy="5.5" rx="8" ry="2.5" />
      <path d="M4 5.5v13c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5v-13" />
      <path d="M4 12c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5" />
    </Svg>
  );
}

/**
 * The project as a diagram: public domains → services → databases. Blocks
 * can be dragged; positions are remembered per project in this browser.
 */
export function ProjectMapCanvas({
  projectId,
  services,
  databases,
  map,
  selected,
  onSelect,
}: {
  projectId: string;
  services: Service[];
  databases: ManagedDatabase[];
  map: ProjectMap | null;
  selected: MapSelection | null;
  onSelect: (s: MapSelection | null) => void;
}) {
  const { t } = useI18n();
  const typeLabel = useTypeLabel();
  const storageKey = `map:${projectId}`;
  const links = useMemo(() => map?.links ?? [], [map]);

  const signature = [
    services.map((s) => s.id).join(','),
    databases.map((d) => d.id).join(','),
    links.map((l) => `${l.serviceId}>${l.databaseId}`).join(','),
  ].join('|');
  const auto = useMemo(
    () => autoLayout(services.map((s) => s.id), databases.map((d) => d.id), links),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- signature covers the ids
    [signature],
  );

  const [saved, setSaved] = useState<Record<string, Pos>>({});
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const pos = useMemo(() => mergePositions(auto, saved), [auto, saved]);
  const [view, setView] = useState<View>({ x: 0, y: 0, zoom: 1 });
  const box = useRef<HTMLDivElement>(null);
  const fitted = useRef<string | null>(null);

  useEffect(() => {
    setSaved(loadSaved(storageKey));
    setLoadedFor(storageKey);
  }, [storageKey]);

  useEffect(() => {
    if (loadedFor !== storageKey) return;
    try {
      if (Object.keys(saved).length === 0) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, JSON.stringify(saved));
    } catch {
      /* storage full or disabled — positions just won't persist */
    }
  }, [saved, loadedFor, storageKey]);

  const domainsBy = useMemo(() => {
    const out = new Map<string, ProjectMap['domains']>();
    for (const d of map?.domains ?? []) {
      out.set(d.serviceId, [...(out.get(d.serviceId) ?? []), d]);
    }
    return out;
  }, [map]);

  const fit = useCallback(() => {
    const el = box.current;
    const all = Object.entries(pos);
    if (!el || all.length === 0) return;
    const xs = all.map(([, p]) => p.x);
    const ys = all.map(([id, p]) => (domainsBy.has(id) ? p.y - DOMAIN_GAP : p.y));
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const w = Math.max(...xs) + NODE_W - minX;
    const h = Math.max(...all.map(([, p]) => p.y)) + NODE_H - minY;
    const pad = 48;
    const zoom = clampZoom(
      Math.min(1, (el.clientWidth - pad * 2) / w, (el.clientHeight - pad * 2) / h),
    );
    setView({
      zoom,
      x: (el.clientWidth - w * zoom) / 2 - minX * zoom,
      y: (el.clientHeight - h * zoom) / 2 - minY * zoom,
    });
  }, [pos, domainsBy]);

  useEffect(() => {
    if (loadedFor !== storageKey || fitted.current === signature) return;
    fitted.current = signature;
    fit();
  }, [fit, loadedFor, storageKey, signature]);

  // Ctrl/⌘ + wheel zooms around the cursor; a plain wheel still scrolls the page.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      setView((v) => {
        const zoom = clampZoom(v.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1));
        const k = zoom / v.zoom;
        return { zoom, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k };
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const gesture = useRef<{
    target: MapSelection | null;
    sx: number;
    sy: number;
    origin: Pos;
    moved: boolean;
  } | null>(null);

  function onPointerDown(e: React.PointerEvent, target: MapSelection | null) {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = {
      target,
      sx: e.clientX,
      sy: e.clientY,
      origin: target ? pos[target.id] : { x: view.x, y: view.y },
      moved: false,
    };
  }

  function onPointerMove(e: React.PointerEvent) {
    const g = gesture.current;
    if (!g) return;
    const dx = e.clientX - g.sx;
    const dy = e.clientY - g.sy;
    if (!g.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    g.moved = true;
    if (g.target) {
      const id = g.target.id;
      const next = {
        x: Math.round(g.origin.x + dx / view.zoom),
        y: Math.round(g.origin.y + dy / view.zoom),
      };
      setSaved((prev) => ({ ...prev, [id]: next }));
    } else {
      setView((v) => ({ ...v, x: g.origin.x + dx, y: g.origin.y + dy }));
    }
  }

  function onPointerUp() {
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    if (g.moved && g.target) {
      setSaved((prev) =>
        Object.fromEntries(Object.entries(prev).filter(([id]) => id in auto)),
      );
    }
    if (!g.moved) onSelect(g.target);
  }

  function zoomBy(factor: number) {
    const el = box.current;
    if (!el) return;
    const cx = el.clientWidth / 2;
    const cy = el.clientHeight / 2;
    setView((v) => {
      const zoom = clampZoom(v.zoom * factor);
      const k = zoom / v.zoom;
      return { zoom, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k };
    });
  }

  function arrange() {
    setSaved({});
    fitted.current = null;
  }

  const isSelected = (kind: MapSelection['kind'], id: string) =>
    selected?.kind === kind && selected.id === id;
  const touches = (serviceId: string, databaseId: string) =>
    isSelected('service', serviceId) || isSelected('database', databaseId);
  const statusOf = new Map(services.map((s) => [s.id, s.status]));
  const empty = services.length === 0 && databases.length === 0;

  return (
    <div
      ref={box}
      onPointerDown={(e) => onPointerDown(e, null)}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className="map-canvas relative touch-none select-none overflow-hidden rounded-xl border border-white/[0.09] bg-card"
      style={{ height: 'clamp(420px, calc(100vh - 290px), 720px)' }}
    >
      {empty ? (
        <p className="absolute inset-0 grid place-items-center px-6 text-center text-sm text-neutral-500">
          {t('map.empty')}
        </p>
      ) : (
        <div
          className="absolute left-0 top-0 origin-top-left"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` }}
        >
          <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width="1" height="1">
            {services.map((s) => {
              const p = pos[s.id];
              if (!p || !domainsBy.has(s.id)) return null;
              const x = p.x + NODE_W / 2;
              return (
                <path
                  key={`d-${s.id}`}
                  d={wire({ x, y: p.y - DOMAIN_GAP + PILL_H + 6 }, { x, y: p.y })}
                  className={isSelected('service', s.id) ? 'map-wire map-wire-on' : 'map-wire'}
                />
              );
            })}
            {links.map((l) => {
              const a = pos[l.serviceId];
              const b = pos[l.databaseId];
              if (!a || !b) return null;
              const on = touches(l.serviceId, l.databaseId);
              const flowing = statusOf.get(l.serviceId) === 'RUNNING';
              return (
                <path
                  key={`l-${l.serviceId}-${l.databaseId}`}
                  d={wire(
                    { x: a.x + NODE_W / 2, y: a.y + NODE_H },
                    { x: b.x + NODE_W / 2, y: b.y },
                  )}
                  className={`map-wire ${on ? 'map-wire-on' : ''} ${flowing ? 'map-flow' : ''}`}
                />
              );
            })}
          </svg>

          {services.map((s) => {
            const p = pos[s.id];
            const list = domainsBy.get(s.id);
            if (!p || !list) return null;
            const first = list[0];
            return (
              <a
                key={`pill-${s.id}`}
                href={`${first.https ? 'https' : 'http'}://${first.host}`}
                target="_blank"
                rel="noopener noreferrer"
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute flex max-w-[260px] -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/10 bg-card px-3 font-mono text-[11px] text-neutral-300 shadow-soft transition-colors hover:text-white"
                style={{ left: p.x + NODE_W / 2, top: p.y - DOMAIN_GAP, height: PILL_H }}
                title={list.map((d) => d.host).join('\n')}
              >
                <Svg size={12} className="shrink-0 text-neutral-500">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
                </Svg>
                <span className="truncate">{first.host}</span>
                {list.length > 1 && <span className="text-neutral-500">+{list.length - 1}</span>}
              </a>
            );
          })}

          {services.map((s) => (
            <MapNode
              key={s.id}
              pos={pos[s.id]}
              selected={isSelected('service', s.id)}
              onPointerDown={(e) => onPointerDown(e, { kind: 'service', id: s.id })}
              onActivate={() => onSelect({ kind: 'service', id: s.id })}
              icon={<ServiceIcon service={s} />}
              title={s.name}
              subtitle={`${typeLabel(s.type)} · ${s.deployKind ?? 'git'}`}
              meta={`${formatCpu(s.cpuLimit)} · ${s.memLimit} MB`}
              status={s.status}
            />
          ))}
          {databases.map((d) => (
            <MapNode
              key={d.id}
              pos={pos[d.id]}
              selected={isSelected('database', d.id)}
              onPointerDown={(e) => onPointerDown(e, { kind: 'database', id: d.id })}
              onActivate={() => onSelect({ kind: 'database', id: d.id })}
              icon={<DatabaseIcon />}
              title={d.name}
              subtitle={`${d.engine === 'POSTGRES' ? 'PostgreSQL' : 'MySQL'} ${d.version}`}
              meta={d.dbName}
              status={d.status}
            />
          ))}
        </div>
      )}

      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute bottom-3 right-3 flex items-center gap-0.5 rounded-lg border border-white/10 bg-card p-0.5 text-neutral-400 shadow-soft"
      >
        <ToolButton label={t('map.zoomOut')} onClick={() => zoomBy(1 / 1.2)}>
          <path d="M5 12h14" />
        </ToolButton>
        <span className="w-11 text-center font-mono text-[11px]">{Math.round(view.zoom * 100)}%</span>
        <ToolButton label={t('map.zoomIn')} onClick={() => zoomBy(1.2)}>
          <path d="M12 5v14M5 12h14" />
        </ToolButton>
        <span className="mx-0.5 h-4 w-px bg-white/10" />
        <ToolButton label={t('map.fit')} onClick={fit}>
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        </ToolButton>
        <ToolButton label={t('map.arrange')} onClick={arrange}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="8.5" y="14" width="7" height="7" rx="1.5" />
        </ToolButton>
      </div>
      {!empty && (
        <p className="pointer-events-none absolute bottom-4 left-4 text-[11px] text-neutral-600">
          {t('map.hint')}
        </p>
      )}
    </div>
  );
}

function ToolButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="grid h-7 w-7 place-items-center rounded-md transition-colors hover:bg-white/[0.06] hover:text-white"
    >
      <Svg size={14}>{children}</Svg>
    </button>
  );
}

function MapNode({
  pos,
  selected,
  onPointerDown,
  onActivate,
  icon,
  title,
  subtitle,
  meta,
  status,
}: {
  pos: Pos | undefined;
  selected: boolean;
  onPointerDown: (e: React.PointerEvent) => void;
  onActivate: () => void;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  meta: string;
  status: string;
}) {
  if (!pos) return null;
  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      onPointerDown={onPointerDown}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onActivate();
        }
      }}
      className={`map-node absolute flex cursor-grab flex-col justify-between rounded-xl border bg-card px-3.5 py-3 shadow-soft outline-none active:cursor-grabbing ${
        selected ? 'map-node-on' : 'border-white/10 hover:border-white/20'
      }`}
      style={{ left: pos.x, top: pos.y, width: NODE_W, height: NODE_H }}
    >
      <div className="flex items-center gap-2.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-neutral-300">
          {icon}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-white">{title}</span>
          <span className="block truncate text-xs text-neutral-500">{subtitle}</span>
        </span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate font-mono text-[11px] text-neutral-500">{meta}</span>
        <StatusText status={status} className="shrink-0" />
      </div>
    </div>
  );
}
