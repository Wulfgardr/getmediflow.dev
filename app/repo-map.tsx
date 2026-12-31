import { Cartelle } from './riga/cartelle';
import { Aree, Percorsi } from './percorsi';
import { SiteShell } from './site-shell';
import {
  AtlasAttribution,
  AtlasCredits,
  SourceProvenance,
} from './development-page';
import atlas from '../public/mappa/atlas.json';
import type { Locale } from './mediflow-copy';
import { release } from './release-state';

const guide = {
  it: [
    'Presentazione',
    'Da dove iniziare',
    'Architettura',
    'Mappa della repository',
    'Come contribuire',
    'Manuale',
    'Configurare iPhone e iPad',
    'Provare l’app su iPhone e iPad',
    'Limiti noti',
  ],
  en: [
    'Overview',
    'Getting started',
    'Architecture',
    'Repository layout',
    'Contributing',
    'User manual',
    'Setting up iPhone and iPad',
    'Testing the iPhone and iPad app',
    'Known limitations',
  ],
};
export default function RepoMap({ locale }: { locale: Locale }) {
  const it = locale === 'it';
  const date = new Intl.DateTimeFormat(it ? 'it-IT' : 'en-GB', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(atlas.revisionDate));
  return (
    <SiteShell locale={locale} page="map">
      <section className="spazio mappa" id="mappa">
        <header className="titmappa">
          <div>
            <h1>{it ? 'Mappa del codice' : 'Code map'}</h1>
            <p>
              {it
                ? 'Che cosa viene registrato e con quali controlli?'
                : 'What gets saved, and what checks are in place?'}
            </p>
          </div>
          <div className="revisione">
            <span>
              {it ? 'Codice in sviluppo del ' : 'Development code from '}
              <a href={atlas.repository + '/tree/' + atlas.revision}>{date}</a>
            </span>
            <span>
              {it ? 'Versione pubblicata ' : 'Published version '}
              <a href={release.publishedUrl}>{release.published}</a>
            </span>
            <a className="testo" href="#aree">
              {it
                ? 'Vai ai ' + atlas.structures.length + ' argomenti'
                : 'Browse all ' + atlas.structures.length + ' topics'}{' '}
              <span aria-hidden>↓</span>
            </a>
          </div>
        </header>
        <Percorsi data={atlas} locale={locale} />
      </section>
      <section className="spazio catalogo" id="aree">
        <Aree data={atlas} locale={locale} />
        <div className="provenienza">
          <p>
            {it
              ? 'Per le parti «In prova» manca una verifica pubblica del percorso completo. Le funzioni «Da attivare» sono disabilitate all’avvio.'
              : 'Items marked “In testing” still need a public end-to-end check. Optional features are off by default.'}
          </p>
          <AtlasAttribution locale={locale} />
          <SourceProvenance locale={locale} />
        </div>
      </section>
      <Cartelle locale={locale} />
      <section className="spazio guide" id="fonti">
        <h2>{it ? 'Fonti per orientarsi' : 'Where to start reading'}</h2>
        <div>
          {atlas.guide.map((s, i) => (
            <a className="out" key={s.path} href={s.url}>
              {guide[locale][i]}
            </a>
          ))}
        </div>
        <AtlasCredits locale={locale} />
      </section>
    </SiteShell>
  );
}
