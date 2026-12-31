import { repository as git, type Locale } from '../mediflow-copy';
import codice from './codice.json';
import { testi } from './testi';

const folders = Object.entries(codice.counts).sort(
  ([, one], [, other]) => one - other,
);
const mostFiles = Math.max(...folders.map(([, count]) => count));

export function Cartelle({ locale }: { locale: Locale }) {
  const t = testi[locale];

  const longDate = (date: string) =>
    new Intl.DateTimeFormat(locale === 'it' ? 'it-IT' : 'en-GB', {
      dateStyle: 'long',
      timeZone: 'UTC',
    }).format(new Date(date));
  return (
    <section className="spazio volumi" id="codice">
      <h2>{t.codeTitle}</h2>
      <dl className="file-per-cartella">
        {[...folders].reverse().map(([name, count]) => (
          <div key={name}>
            <dt>
              <code>{name}</code>
            </dt>
            <dd>
              <svg
                viewBox={`0 0 ${mostFiles} 1`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <rect width={count} height="1" fill="currentColor" />
              </svg>
              {count}
            </dd>
          </div>
        ))}
      </dl>
      <p className="didascalia">
        {t.snapshot} {longDate(codice.date)}.{' '}
        <a href={`${git}/tree/${codice.revision}`}>
          <code>{codice.revision.slice(0, 9)}</code>
        </a>
      </p>
    </section>
  );
}
