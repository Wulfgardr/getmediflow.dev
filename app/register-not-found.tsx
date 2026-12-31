import type { Locale } from './mediflow-copy';
import { RegisterShell } from './register-shell';

export const notFoundTitle = '404 · MediFlow';

export default function RegisterNotFound({ locale }: { locale: Locale }) {
  return (
    <RegisterShell locale={locale} page="notFound">
      <section className="explorer-intro">
        <h1>404</h1>
        <p className="bozza-terra">
          {locale === 'it'
            ? 'Qui non c’è niente. Il marchio in alto riporta alla home di MediFlow.'
            : 'Nothing lives at this address. The logo above takes you back to MediFlow.'}
        </p>
      </section>
    </RegisterShell>
  );
}
