'use client';

import { ReactNode, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  getMustChangePassword,
  isAuthed,
  logout,
} from '@/lib/api';
import { TKey, useI18n } from '@/i18n';
import { LangSwitcher } from '@/components/lang-switcher';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { CommandPalette } from '@/components/command-palette';
import { useBranding, safeLogoUrl } from '@/components/branding';
import { Svg, type IconProps } from '@/components/icons';

const Icon = {
  projects: (p: IconProps) => (
    <Svg {...p}>
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </Svg>
  ),
  nodes: (p: IconProps) => (
    <Svg {...p}>
      <rect x="3" y="4" width="18" height="7" rx="1.5" />
      <rect x="3" y="13" width="18" height="7" rx="1.5" />
      <path d="M7 7.5h.01M7 16.5h.01" />
    </Svg>
  ),
  tunnels: (p: IconProps) => (
    <Svg {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
    </Svg>
  ),
  templates: (p: IconProps) => (
    <Svg {...p}>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 13 9 5 9-5" />
    </Svg>
  ),
  catalog: (p: IconProps) => (
    <Svg {...p}>
      <path d="M4 6h6v6H4zM14 6h6v6h-6zM4 16h6v6H4zM14 16h6v6h-6z" />
    </Svg>
  ),
  git: (p: IconProps) => (
    <Svg {...p}>
      <circle cx="7" cy="7" r="2.5" />
      <circle cx="7" cy="17" r="2.5" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M7 9.5v5M17 11.5c0 3-4 2.5-7 3" />
    </Svg>
  ),
  settings: (p: IconProps) => (
    <Svg {...p}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 7 19.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.7H3a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 4.6 7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z" />
    </Svg>
  ),
  logout: (p: IconProps) => (
    <Svg {...p}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
    </Svg>
  ),
  menu: (p: IconProps) => (
    <Svg {...p}>
      <path d="M4 6h16M4 12h16M4 18h16" />
    </Svg>
  ),
  close: (p: IconProps) => (
    <Svg {...p}>
      <path d="M18 6 6 18M6 6l12 12" />
    </Svg>
  ),
  chevronLeft: (p: IconProps) => (
    <Svg {...p}>
      <path d="m15 18-6-6 6-6" />
    </Svg>
  ),
  audit: (p: IconProps) => (
    <Svg {...p}>
      <path d="M8 3h8a2 2 0 0 1 2 2v15l-3-2-3 2-3-2-3 2V5a2 2 0 0 1 2-2Z" />
      <path d="M9 8h6M9 12h5" />
    </Svg>
  ),
  alerts: (p: IconProps) => (
    <Svg {...p}>
      <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </Svg>
  ),
  offsite: (p: IconProps) => (
    <Svg {...p}>
      <path d="M7 18a4 4 0 0 1-.8-7.9 5.5 5.5 0 0 1 10.6-1.6A4.5 4.5 0 0 1 17 18" />
      <path d="M12 13v6M9.5 15.5 12 13l2.5 2.5" />
    </Svg>
  ),
  cert: (p: IconProps) => (
    <Svg {...p}>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </Svg>
  ),
  key: (p: IconProps) => (
    <Svg {...p}>
      <circle cx="7.5" cy="15.5" r="4.5" />
      <path d="m10.5 12.5 8-8M17 4l3 3M15 6l2 2" />
    </Svg>
  ),
  brush: (p: IconProps) => (
    <Svg {...p}>
      <path d="M3 21c2 0 3-1 3-3a2 2 0 0 0-2-2c-1.5 0-3 1-3 3 0 1 .5 2 2 2Z" />
      <path d="M6.5 16.5 16 7a2.1 2.1 0 0 1 3 3l-9.5 9.5" />
    </Svg>
  ),
  metrics: (p: IconProps) => (
    <Svg {...p}>
      <path d="M3 3v18h18" />
      <path d="m7 14 3-4 3 3 4-6" />
    </Svg>
  ),
  sso: (p: IconProps) => (
    <Svg {...p}>
      <path d="M12 3a9 9 0 1 0 9 9" />
      <path d="M12 7v5l3 2" />
      <path d="M16 3h5v5" />
      <path d="m21 3-5 5" />
    </Svg>
  ),
  preview: (p: IconProps) => (
    <Svg {...p}>
      <circle cx="6" cy="6" r="2.5" />
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="18" cy="9" r="2.5" />
      <path d="M6 8.5v7M8.5 6H14a3 3 0 0 1 3 3v0" />
    </Svg>
  ),
  gitApps: (p: IconProps) => (
    <Svg {...p}>
      <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.9a3.4 3.4 0 0 0-1-2.6c3.2-.4 6.5-1.6 6.5-7A5.4 5.4 0 0 0 19 4.8 5 5 0 0 0 18.9 1S17.7.6 15 2.5a10.5 10.5 0 0 0-6 0C6.3.6 5.1 1 5.1 1A5 5 0 0 0 5 4.8 5.4 5.4 0 0 0 3.5 8.5c0 5.4 3.3 6.6 6.5 7a3.4 3.4 0 0 0-1 2.6V22" />
    </Svg>
  ),
  mail: (p: IconProps) => (
    <Svg {...p}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </Svg>
  ),
  invite: (p: IconProps) => (
    <Svg {...p}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M19 8v6M22 11h-6" />
    </Svg>
  ),
  search: (p: IconProps) => (
    <Svg {...p}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </Svg>
  ),
};

type NavItem = {
  href: string;
  label: TKey;
  icon: (p: IconProps) => ReactNode;
};

type NavGroup = { title?: TKey; items: NavItem[] };

const NAV: NavGroup[] = [
  {
    items: [
      { href: '/dashboard', label: 'nav.projects', icon: Icon.projects },
      { href: '/templates', label: 'nav.templates', icon: Icon.templates },
      { href: '/catalog', label: 'nav.catalog', icon: Icon.catalog },
      { href: '/previews', label: 'nav.previews', icon: Icon.preview },
    ],
  },
  {
    title: 'nav.group.infrastructure',
    items: [
      { href: '/nodes', label: 'nav.nodes', icon: Icon.nodes },
      { href: '/tunnels', label: 'nav.tunnels', icon: Icon.tunnels },
      { href: '/certificates', label: 'nav.certificates', icon: Icon.cert },
      { href: '/offsite', label: 'nav.offsite', icon: Icon.offsite },
      { href: '/metrics', label: 'nav.metrics', icon: Icon.metrics },
    ],
  },
  {
    title: 'nav.group.access',
    items: [
      { href: '/git-credentials', label: 'nav.git', icon: Icon.git },
      { href: '/git-apps', label: 'nav.gitApps', icon: Icon.gitApps },
      { href: '/api-tokens', label: 'nav.apiTokens', icon: Icon.key },
      { href: '/sso', label: 'nav.sso', icon: Icon.sso },
      { href: '/invites', label: 'nav.invites', icon: Icon.invite },
    ],
  },
  {
    title: 'nav.group.workspace',
    items: [
      { href: '/alerts', label: 'nav.alerts', icon: Icon.alerts },
      { href: '/email', label: 'nav.email', icon: Icon.mail },
      { href: '/audit', label: 'nav.audit', icon: Icon.audit },
      { href: '/white-label', label: 'nav.whiteLabel', icon: Icon.brush },
    ],
  },
];

const ALL_PAGES: NavItem[] = [
  ...NAV.flatMap((g) => g.items),
  { href: '/settings', label: 'nav.settings', icon: Icon.settings },
];

const COLLAPSE_KEY = 'sidebarCollapsed';

function Brand() {
  const brand = useBranding();
  const logo = safeLogoUrl(brand.logoUrl);
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5">
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logo}
          alt=""
          className="h-8 w-8 rounded-xl object-cover"
        />
      ) : (
        <span
          className="flex h-8 w-8 items-center justify-center rounded-[9px]"
          style={{ background: 'var(--accent)' }}
        >
          <span className="h-3 w-3 rounded-[4px] bg-snow" />
        </span>
      )}
      <span className="text-[15px] font-semibold tracking-tight text-white">
        {brand.appName}
      </span>
    </Link>
  );
}

/**
 * Client-side auth guard + app chrome. A collapsible left sidebar that becomes
 * an off-canvas drawer on small screens and can be hidden on desktop. Redirects
 * to /login when unauthenticated, and to /settings when the account must change
 * a weak password.
 */
export function AppShell({
  children,
  wide = false,
}: {
  children: ReactNode;
  /** Use the full panel width (the project map) instead of the reading width. */
  wide?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isAuthed()) {
      router.replace('/login');
      return;
    }
    // Soft-force weak-password accounts to the settings page to fix it.
    if (getMustChangePassword() && pathname !== '/settings') {
      router.replace('/settings');
      return;
    }
    setReady(true);
  }, [router, pathname]);

  if (!ready) return null;

  return <AppChrome wide={wide}>{children}</AppChrome>;
}

function AppChrome({ children, wide }: { children: ReactNode; wide: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useI18n();
  const brand = useBranding();
  const [open, setOpen] = useState(false); // mobile drawer
  const [collapsed, setCollapsed] = useState(false); // desktop hide
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Hydrate the desktop collapse preference after mount.
  useEffect(() => {
    setCollapsed(localStorage.getItem(COLLAPSE_KEY) === '1');
  }, []);

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  function setCollapsedPersist(value: boolean) {
    setCollapsed(value);
    try {
      if (value) localStorage.setItem(COLLAPSE_KEY, '1');
      else localStorage.removeItem(COLLAPSE_KEY);
    } catch {
      /* ignore storage failures */
    }
  }

  // Ctrl/Cmd+K opens the command palette from anywhere in the panel.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const linkClass = (active: boolean) =>
    `flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm transition-colors ${
      active
        ? 'bg-card font-semibold text-white shadow-soft ring-1 ring-white/[0.09]'
        : 'text-neutral-400 hover:bg-white/[0.05] hover:text-white'
    }`;

  const isActive = (href: string) => pathname?.startsWith(href) ?? false;

  return (
    <div className="min-h-screen">
      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-white/10 bg-page/90 px-4 py-3 backdrop-blur md:hidden">
        <button
          onClick={() => setOpen(true)}
          aria-label={t('nav.openMenu')}
          className="rounded-lg p-1.5 text-neutral-300 transition-colors hover:bg-white/5 hover:text-white"
        >
          <Icon.menu />
        </button>
        <Brand />
      </header>

      {/* Desktop reopen button (only while collapsed) */}
      {collapsed && (
        <button
          onClick={() => setCollapsedPersist(false)}
          aria-label={t('nav.expand')}
          className="fixed left-3 top-3 z-30 hidden rounded-lg border border-white/10 bg-card p-2 text-neutral-300 shadow-soft transition-colors hover:text-white md:inline-flex"
        >
          <Icon.menu />
        </button>
      )}

      {/* Drawer overlay (mobile only) */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-60 flex-col bg-page transition-transform duration-300 ${
          open ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'md:-translate-x-full' : 'md:translate-x-0'}`}
      >
        <div className="flex items-center justify-between px-4 pb-3 pt-4">
          <Brand />
          <button
            onClick={() => setCollapsedPersist(true)}
            aria-label={t('nav.collapse')}
            className="hidden rounded-lg p-1.5 text-neutral-500 transition-colors hover:bg-white/5 hover:text-white md:inline-flex"
          >
            <Icon.chevronLeft />
          </button>
          <button
            onClick={() => setOpen(false)}
            aria-label={t('nav.closeMenu')}
            className="rounded-lg p-1.5 text-neutral-400 transition-colors hover:bg-white/5 hover:text-white md:hidden"
          >
            <Icon.close />
          </button>
        </div>

        <div className="px-3 pb-1">
          <button
            onClick={() => setPaletteOpen(true)}
            className="flex w-full items-center gap-2 rounded-[9px] border border-white/[0.09] bg-card px-2.5 py-1.5 text-sm text-neutral-500 shadow-soft transition-colors hover:text-white"
          >
            <Icon.search className="shrink-0" />
            <span className="flex-1 text-left">{t('nav.search')}</span>
            <kbd className="rounded border border-white/15 px-1.5 font-mono text-[11px]">
              Ctrl K
            </kbd>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-2">
          {NAV.map((group, gi) => (
            <div key={gi} className={gi > 0 ? 'mt-3' : ''}>
              {group.title && (
                <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  {t(group.title)}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const ItemIcon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link key={item.href} href={item.href} className={linkClass(active)}>
                      <ItemIcon className={`shrink-0 ${active ? 'text-[color:var(--accent)]' : ''}`} />
                      <span className="flex-1">{t(item.label)}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="space-y-0.5 border-t border-white/[0.09] px-3 py-3">
          <Link href="/settings" className={linkClass(isActive('/settings'))}>
            <Icon.settings className="shrink-0" />
            <span>{t('nav.settings')}</span>
          </Link>
          <button
            onClick={() => {
              logout();
              router.replace('/login');
            }}
            className={`${linkClass(false)} w-full`}
          >
            <Icon.logout className="shrink-0" />
            <span>{t('common.signOut')}</span>
          </button>
          <div className="flex items-center justify-between px-1 pt-2">
            <ThemeSwitcher />
            <LangSwitcher />
          </div>
          {brand.showPoweredBy && (
            <p className="px-3 pt-1 text-center text-[11px] text-neutral-600">
              {t('brand.poweredBy')}
            </p>
          )}
        </div>
      </aside>

      {/* Main content sits on its own panel next to the sidebar */}
      <div className={collapsed ? 'md:pl-0' : 'md:pl-60'}>
        <div className="min-h-screen md:p-2.5 md:pl-0">
          <div className="min-h-[calc(100vh-1.25rem)] bg-panel md:rounded-[14px] md:border md:border-white/[0.09]">
            <main className={`mx-auto animate-fade-up p-6 py-8 ${wide ? '' : 'max-w-6xl'}`}>
              {children}
            </main>
          </div>
        </div>
      </div>

      {paletteOpen && (
        <CommandPalette pages={ALL_PAGES} onClose={() => setPaletteOpen(false)} />
      )}
    </div>
  );
}