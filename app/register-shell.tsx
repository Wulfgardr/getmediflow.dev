import type { ReactNode } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { Marchio } from './riga/marchio';
import { copy, type Locale } from './mediflow-copy';

export const routes = {
  home: { it: '/', en: '/en' },
  project: { it: '/progetto', en: '/en/project' },
  record: { it: '/scheda', en: '/en/record' },
  notes: { it: '/novita', en: '/en/changes' },
  development: { it: '/come-fatto', en: '/en/how-its-made' },
  map: { it: '/mappa', en: '/en/map' },
  simulation: { it: '/prototipo', en: '/en/simulation' },
  notFound: { it: '/404', en: '/en/404' },
} as const;

type Route = keyof typeof routes;
export type SitePage = Exclude<Route, 'notFound'>;
type Theme = 'system' | 'light' | 'dark';

export const sitePages = [
  {
    id: 'simulation',
    routes: routes.simulation,
    label: { it: copy.it.nav.simulation, en: copy.en.nav.simulation },
  },
  {
    id: 'map',
    routes: routes.map,
    label: { it: copy.it.nav.map, en: copy.en.nav.map },
  },
  {
    id: 'notes',
    routes: routes.notes,
    label: { it: copy.it.nav.release, en: copy.en.nav.release },
  },
  {
    id: 'development',
    routes: routes.development,
    label: { it: 'Come è fatto', en: 'How it’s made' },
  },
] as const;

const appearanceLabels = {
  it: {
    system: 'Aspetto: sistema',
    light: 'Aspetto: chiaro',
    dark: 'Aspetto: scuro',
  },
  en: {
    system: 'Appearance: system',
    light: 'Appearance: light',
    dark: 'Appearance: dark',
  },
};

export function LanguageSwitch({
  locale,
  page,
}: {
  locale: Locale;
  page: Route;
}) {
  const target = locale === 'it' ? 'en' : 'it';
  return (
    <a
      href={routes[page][target]}
      lang={target}
      hrefLang={target}
      title={target === 'en' ? 'English' : 'Italiano'}
    >
      {target === 'en' ? 'EN' : 'IT'}
    </a>
  );
}

export function RegisterShell({
  locale,
  page,
  appearance,
  children,
}: {
  locale: Locale;
  page: Route;
  appearance?: { theme: Theme; toggle: () => void };
  children: ReactNode;
}) {
  const it = locale === 'it';
  const ThemeIcon =
    appearance?.theme === 'light'
      ? Sun
      : appearance?.theme === 'dark'
        ? Moon
        : Monitor;
  const principale =
    page === 'home' ||
    page === 'map' ||
    page === 'record' ||
    page === 'project';
  const contenuto = (
    <main id="main" tabIndex={-1}>
      {children}
    </main>
  );
  const home = routes.home[locale];
  const current = (id: Route) => (id === page ? 'page' : undefined);
  return (
    <div
      className="edizione"
      lang={locale}
      data-pagina={page}
      data-theme={appearance?.theme ?? 'system'}
    >
      <a className="skip" href="#main">
        {it ? 'Vai al contenuto' : 'Skip to content'}
      </a>
      <header id="testata">
        <div className="spazio nav">
          <div className="firma">
            <Marchio href={home} />
            {page === 'home' && (
              <small>{it ? 'Cartella clinica' : 'Medical record'}</small>
            )}
          </div>
          <nav aria-label={it ? 'Navigazione principale' : 'Main navigation'}>
            <a href={routes.record[locale]} aria-current={current('record')}>
              {it ? 'La scheda' : 'The record'}
            </a>
            <a href={routes.map[locale]} aria-current={current('map')}>
              {it ? 'Mappa del codice' : 'Code map'}
            </a>
            <a href={routes.project[locale]} aria-current={current('project')}>
              {it ? 'Il progetto' : 'The project'}
            </a>
          </nav>
          <div className="preferenze">
            <LanguageSwitch locale={locale} page={page} />
            {appearance && (
              <button
                type="button"
                className="cambia-tema theme-control"
                onClick={appearance.toggle}
                aria-label={
                  (it ? 'Cambia aspetto. ' : 'Change appearance. ') +
                  appearanceLabels[locale][appearance.theme]
                }
                title={appearanceLabels[locale][appearance.theme]}
              >
                <ThemeIcon size={18} strokeWidth={1.7} aria-hidden />
              </button>
            )}
          </div>
        </div>
      </header>
      {principale ? (
        contenuto
      ) : (
        <div
          className="site explorer-site registro-interno riga-sito appendice"
          lang={locale}
          data-theme={appearance?.theme ?? 'system'}
        >
          {contenuto}
        </div>
      )}
      <footer className="spazio fondo">
        <div>
          <Marchio href={home} />
          <p>{copy[locale].footer.text}</p>
        </div>
        <nav aria-label={it ? 'Altre pagine' : 'Other pages'}>
          {sitePages.map((item) => (
            <a
              href={item.routes[locale]}
              key={item.id}
              aria-current={current(item.id)}
            >
              {item.label[locale]}
            </a>
          ))}
          <a href="https://github.com/Wulfgardr/mediflow">GitHub</a>
        </nav>
      </footer>
    </div>
  );
}
