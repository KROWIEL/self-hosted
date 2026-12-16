'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Deployment,
  ManagedDatabase,
  ProjectMap,
  Service,
  ServiceStats,
  deployService,
  getServiceStats,
  listDeployments,
  powerService,
} from '@/lib/api';
import { ActionMenu } from '@/components/action-menu';
import { DatabaseIcon, MapSelection, ServiceIcon } from '@/components/project-map';
import { StatusBadge, StatusDot, formatCpu, useConfirmDialog } from '@/components/ui';
import { useToast } from '@/components/toast';
import { useErrorText, useI18n, useTypeLabel } from '@/i18n';
import { useServiceLogs } from '@/lib/use-service-logs';

const POLL_MS = 5000;
const LOG_LINES = 80;

function ago(iso: string, lang: string): string {
  const s = (Date.parse(iso) - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
  const abs = Math.abs(s);
  if (abs < 60) return rtf.format(Math.round(s), 'second');
  if (abs < 3600) return rtf.format(Math.round(s / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(s / 3600), 'hour');
  return rtf.format(Math.round(s / 86400), 'day');
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-white/[0.08] px-4 py-3.5">
      <h3 className="mb-2 text-[11px] font-medium uppercase tracking-wider text-neutral-500">
        {title}
      </h3>
      {children}
    </section>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1 text-sm">
      <span className="text-neutral-500">{label}</span>
      <span className="min-w-0 truncate text-right font-mono text-xs text-neutral-200">{value}</span>
    </div>
  );
}

/** Right-hand panel of the project map: details of the selected block. */
export function MapInspector({
  selection,
  services,
  databases,
  map,
  onSelect,
  onChanged,
  onManageDatabases,
}: {
  selection: MapSelection | null;
  services: Service[];
  databases: ManagedDatabase[];
  map: ProjectMap | null;
  onSelect: (s: MapSelection | null) => void;
  onChanged: () => void;
  onManageDatabases: () => void;
}) {
  const links = map?.links ?? [];
  const service =
    selection?.kind === 'service' ? services.find((s) => s.id === selection.id) : undefined;
  const database =
    selection?.kind === 'database' ? databases.find((d) => d.id === selection.id) : undefined;

  return (
    <aside
      className="glass flex flex-col overflow-y-auto rounded-xl"
      style={{ maxHeight: 'clamp(420px, calc(100vh - 290px), 720px)' }}
    >
      {service ? (
        <ServiceInspector
          key={service.id}
          service={service}
          domains={(map?.domains ?? []).filter((d) => d.serviceId === service.id)}
          databases={databases.filter((d) =>
            links.some((l) => l.serviceId === service.id && l.databaseId === d.id),
          )}
          onSelect={onSelect}
          onChanged={onChanged}
        />
      ) : database ? (
        <DatabaseInspector
          database={database}
          users={services.filter((s) =>
            links.some((l) => l.databaseId === database.id && l.serviceId === s.id),
          )}
          onSelect={onSelect}
          onManage={onManageDatabases}
        />
      ) : (
        <Overview services={services} databases={databases} map={map} />
      )}
    </aside>
  );
}

function Header({
  icon,
  title,
  subtitle,
  status,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  status: string;
}) {
  return (
    <div className="flex items-start gap-3 px-4 pb-3 pt-4">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-neutral-300">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h2 className="truncate text-base font-semibold text-white">{title}</h2>
          <StatusBadge status={status} />
        </div>
        <p className="mt-0.5 truncate text-xs text-neutral-500">{subtitle}</p>
      </div>
    </div>
  );
}

function ServiceInspector({
  service,
  domains,
  databases,
  onSelect,
  onChanged,
}: {
  service: Service;
  domains: ProjectMap['domains'];
  databases: ManagedDatabase[];
  onSelect: (s: MapSelection | null) => void;
  onChanged: () => void;
}) {
  const { t, lang } = useI18n();
  const typeLabel = useTypeLabel();
  const errorText = useErrorText();
  const toast = useToast();
  const { confirm, dialog } = useConfirmDialog();
  const [stats, setStats] = useState<ServiceStats | null>(null);
  const [deploys, setDeploys] = useState<Deployment[]>([]);
  const [busy, setBusy] = useState(false);
  const logs = useServiceLogs(service.id, t('service.logsEnded'), true);
  const logBox = useRef<HTMLPreElement>(null);

  useEffect(() => {
    let alive = true;
    const poll = () => {
      getServiceStats(service.id)
        .then((s) => alive && setStats(s))
        .catch(() => alive && setStats(null));
      listDeployments(service.id)
        .then((d) => alive && setDeploys(d.slice(0, 4)))
        .catch(() => {
          /* keep the last list */
        });
    };
    poll();
    const timer = setInterval(poll, POLL_MS);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [service.id]);

  useEffect(() => {
    const el = logBox.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [logs.lines]);

  async function run(
    action: () => Promise<unknown>,
    question: { title: string; message: string; confirmLabel: string },
    done: string,
  ) {
    if (!(await confirm(question))) return;
    setBusy(true);
    try {
      await action();
      toast.success(done);
      onChanged();
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  const power = (action: 'start' | 'stop' | 'restart') =>
    run(
      () => powerService(service.id, action),
      {
        title: t(`service.${action}`),
        message: t(`service.${action}Confirm`),
        confirmLabel: t(`service.${action}`),
      },
      t('map.actionSent'),
    );

  const source =
    service.deployKind === 'image'
      ? service.image ?? ''
      : service.repoUrl
        ? `${service.repoUrl.replace(/^https?:\/\//, '')} @ ${service.branch}`
        : typeLabel(service.type);

  return (
    <>
      <Header
        icon={<ServiceIcon service={service} size={18} />}
        title={service.name}
        subtitle={source}
        status={service.status}
      />
      <div className="flex items-center gap-2 px-4 pb-4">
        <button
          disabled={busy}
          onClick={() =>
            run(
              () => deployService(service.id),
              {
                title: t('service.deploy'),
                message: t('service.deployConfirm'),
                confirmLabel: t('service.deploy'),
              },
              t('map.deployStarted'),
            )
          }
          className="btn-primary btn-sm flex-1"
        >
          {t('service.deploy')}
        </button>
        <Link href={`/services/${service.id}`} className="btn-ghost btn-sm flex-1">
          {t('map.openService')}
        </Link>
        <ActionMenu
          items={[
            { label: t('service.start'), onClick: () => power('start'), disabled: busy },
            { label: t('service.stop'), onClick: () => power('stop'), disabled: busy },
            { label: t('service.restart'), onClick: () => power('restart'), disabled: busy },
          ]}
        />
      </div>

      <Section title={t('map.resources')}>
        <Row
          label="CPU"
          value={`${stats?.running ? stats.cpuPerc ?? '—' : '—'} / ${formatCpu(service.cpuLimit)}`}
        />
        <Row
          label={t('map.memory')}
          value={stats?.running ? stats.memUsage ?? '—' : `— / ${service.memLimit} MB`}
        />
      </Section>

      {(domains.length > 0 || databases.length > 0) && (
        <Section title={t('map.connections')}>
          <ul className="space-y-1">
            {domains.map((d) => (
              <li key={d.host} className="flex items-center gap-2 text-sm">
                <span className="text-neutral-500">↑</span>
                <a
                  href={`${d.https ? 'https' : 'http'}://${d.host}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="truncate font-mono text-xs text-neutral-200 hover:text-white"
                >
                  {d.host}
                </a>
              </li>
            ))}
            {databases.map((d) => (
              <li key={d.id}>
                <button
                  onClick={() => onSelect({ kind: 'database', id: d.id })}
                  className="flex items-center gap-2 text-sm text-neutral-200 hover:text-white"
                >
                  <span className="text-neutral-500">↓</span>
                  <StatusDot status={d.status} />
                  {d.name}
                </button>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title={t('map.recentDeploys')}>
        {deploys.length === 0 ? (
          <p className="text-sm text-neutral-500">{t('map.noDeploys')}</p>
        ) : (
          <ul className="space-y-1.5">
            {deploys.map((d) => (
              <li key={d.id} className="flex items-center gap-2 text-sm">
                <StatusDot status={d.status} />
                <span className="truncate font-mono text-xs text-neutral-300">
                  {d.commitSha?.slice(0, 7) ?? d.imageTag ?? d.id.slice(0, 7)}
                </span>
                <span className="ml-auto shrink-0 text-xs text-neutral-500">
                  {ago(d.createdAt, lang)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={t('service.logs')}>
        <pre
          ref={logBox}
          className="h-44 overflow-auto rounded-lg border border-white/[0.08] bg-page p-2.5 font-mono text-[11px] leading-relaxed text-neutral-300"
        >
          {logs.lines.length === 0
            ? logs.streaming
              ? t('service.logsConnecting')
              : t('service.logsEmpty')
            : logs.lines.slice(-LOG_LINES).join('\n')}
        </pre>
      </Section>
      {dialog}
    </>
  );
}

function DatabaseInspector({
  database,
  users,
  onSelect,
  onManage,
}: {
  database: ManagedDatabase;
  users: Service[];
  onSelect: (s: MapSelection | null) => void;
  onManage: () => void;
}) {
  const { t } = useI18n();
  const engine = database.engine === 'POSTGRES' ? 'PostgreSQL' : 'MySQL';
  return (
    <>
      <Header
        icon={<DatabaseIcon size={18} />}
        title={database.name}
        subtitle={`${engine} ${database.version}`}
        status={database.status}
      />
      <div className="px-4 pb-4">
        <button onClick={onManage} className="btn-ghost btn-sm w-full">
          {t('map.manageDatabase')}
        </button>
      </div>
      <Section title={t('map.details')}>
        <Row label={t('map.address')} value={`${database.host}:${database.port}`} />
        <Row label={t('map.dbName')} value={database.dbName} />
        <Row label={t('map.dbUser')} value={database.username} />
      </Section>
      <Section title={t('map.usedBy')}>
        {users.length === 0 ? (
          <p className="text-sm leading-relaxed text-neutral-500">{t('map.notUsed')}</p>
        ) : (
          <ul className="space-y-1">
            {users.map((s) => (
              <li key={s.id}>
                <button
                  onClick={() => onSelect({ kind: 'service', id: s.id })}
                  className="flex items-center gap-2 text-sm text-neutral-200 hover:text-white"
                >
                  <StatusDot status={s.status} />
                  {s.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}

function Overview({
  services,
  databases,
  map,
}: {
  services: Service[];
  databases: ManagedDatabase[];
  map: ProjectMap | null;
}) {
  const { t } = useI18n();
  const running = services.filter((s) => s.status === 'RUNNING').length;
  const failing = services.filter((s) => s.status === 'ERROR').length;
  return (
    <>
      <div className="px-4 pb-3 pt-4">
        <h2 className="text-base font-semibold text-white">{t('map.overview')}</h2>
        <p className="mt-1 text-xs leading-relaxed text-neutral-500">{t('map.overviewHint')}</p>
      </div>
      <Section title={t('map.summary')}>
        <Row label={t('project.services')} value={t('map.runningOf', { n: running, total: services.length })} />
        {failing > 0 && <Row label={t('status.ERROR')} value={failing} />}
        <Row label={t('map.databases')} value={databases.length} />
        <Row label={t('map.domains')} value={map?.domains.length ?? 0} />
        <Row label={t('map.links')} value={map?.links.length ?? 0} />
      </Section>
      <Section title={t('map.legend')}>
        <ul className="space-y-2 text-xs text-neutral-400">
          <li className="flex items-center gap-2">
            <svg width="28" height="6" className="shrink-0">
              <path d="M0 3h28" className="map-wire map-flow" />
            </svg>
            {t('map.legendFlow')}
          </li>
          <li className="flex items-center gap-2">
            <svg width="28" height="6" className="shrink-0">
              <path d="M0 3h28" className="map-wire" />
            </svg>
            {t('map.legendIdle')}
          </li>
        </ul>
      </Section>
    </>
  );
}
