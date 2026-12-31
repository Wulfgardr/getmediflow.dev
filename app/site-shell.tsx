'use client';

import { useState, type ReactNode } from 'react';
import type { Locale } from './mediflow-copy';
import { RegisterShell, type SitePage } from './register-shell';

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
