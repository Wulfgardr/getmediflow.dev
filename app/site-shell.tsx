'use client';

import { useEffect, useState, type ReactNode } from 'react';
import type { Locale } from './mediflow-copy';
import { RegisterShell, routes, type SitePage } from './register-shell';

export function SiteShell({
  locale,
  page,
  children,
}: {
  locale: Locale;
  page: SitePage;
  children: ReactNode;
}) {
  const [theme, setTheme] = useState<'system' | 'light' | 'dark'>('system');
  useEffect(() => {
    if (page !== 'map' && page !== 'development') return;
    const oldPanel = page === 'map' ? '#_R_qdi_-panel' : '#_R_3idi_-panel';
    function followOldLink() {
      if (location.hash === oldPanel)
        location.replace(
          routes.map[locale] + location.search + '#area-documents',
        );
    }
    followOldLink();
    window.addEventListener('hashchange', followOldLink);
    return () => window.removeEventListener('hashchange', followOldLink);
  }, [locale, page]);
  const toggle = () =>
    setTheme(
      theme === 'system' ? 'light' : theme === 'light' ? 'dark' : 'system',
    );
  return (
    <RegisterShell locale={locale} page={page} appearance={{ theme, toggle }}>
      {children}
    </RegisterShell>
  );
}
