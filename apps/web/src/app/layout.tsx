import type { Metadata } from 'next';
import { headers } from 'next/headers';
import './globals.css';
import { LanguageProvider } from '@/i18n';
import { ToastProvider } from '@/components/toast';
import { BrandingApplier } from '@/components/branding';
import { THEME_SCRIPT } from '@/lib/theme';

export const metadata: Metadata = {
  title: 'Self-Hosted Panel',
  description: 'Deploy your SaaS projects from git into Docker.',
};

// Nonce-based CSP (see src/middleware.ts) requires dynamic rendering: Next only
// stamps the per-request nonce onto <script> tags when a page is rendered at
// request time. Statically prerendered pages have no nonce, so under
// `script-src 'nonce-...' 'strict-dynamic'` their scripts would be blocked and
// the app would never hydrate. Forcing dynamic rendering here cascades to every
// route under this root layout.
export const dynamic = 'force-dynamic';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = headers().get('x-nonce') ?? undefined;
  return (
    // The theme script sets data-theme before React hydrates.
    <html lang="ru" suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="relative min-h-screen overflow-x-hidden font-sans">
        <LanguageProvider>
          <BrandingApplier />
          <ToastProvider>{children}</ToastProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
